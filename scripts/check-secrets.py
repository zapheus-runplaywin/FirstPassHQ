#!/usr/bin/env python3
"""Scans tracked repository files for accidentally committed secrets, keys and
signing files (docs/specs/engineering-rules.md, ENG-11).

Run by the "Tests" workflow on every push, and tested by
scripts/test-check-secrets.py. Never prints the matched secret value.

Supabase anon / publishable keys are public by design (ENG-11), so JWTs are
decoded and flagged only when their payload carries role "service_role".
"""

from __future__ import annotations

import base64
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

BINARY_SUFFIXES = {
    '.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.bmp', '.tiff',
    '.mp4', '.mov', '.webm', '.mp3', '.wav', '.m4a', '.ogg',
    '.pdf', '.zip', '.gz', '.tar', '.whl', '.jar',
    '.ttf', '.otf', '.woff', '.woff2',
}

FORBIDDEN_SUFFIXES = {
    '.p8', '.p12', '.pem', '.key', '.jks', '.keystore', '.mobileprovision',
}

ALLOWED_ENV_NAMES = {'.env.example', '.env.sample', '.env.template'}

PEM_KEY_RE = re.compile(
    r'-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----(?:\\n|\r?\n)[A-Za-z0-9+/=]{20,}'
)

SECRET_PATTERNS: list[tuple[str, re.Pattern[str]]] = [
    ('Supabase secret key', re.compile(r'\bsb_secret_[A-Za-z0-9_-]{20,}\b')),
    ('Supabase personal access token', re.compile(r'\bsbp_[0-9a-fA-F]{40}\b')),
    ('GitHub token', re.compile(r'\bgh[pousr]_[A-Za-z0-9]{36}\b')),
    ('GitHub fine-grained token', re.compile(r'\bgithub_pat_[A-Za-z0-9_]{40,}\b')),
    ('Google OAuth client secret', re.compile(r'\bGOCSPX-[A-Za-z0-9_-]{20,}\b')),
    ('AWS access key ID', re.compile(r'\b(?:AKIA|ASIA)[0-9A-Z]{16}\b')),
    ('Anthropic API key', re.compile(r'\bsk-ant-api[0-9]{2}-[A-Za-z0-9_-]{20,}\b')),
    ('OpenAI API key', re.compile(r'\bsk-proj-[A-Za-z0-9_-]{20,}\b')),
]

JWT_RE = re.compile(r'\beyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{10,}\b')

POSTGRES_URL_RE = re.compile(
    r'postgres(?:ql)?://([^:@/\s\'"`]+):([^@/\s\'"`]+)@([^:/\s\'"`]+)'
)
QUICK_TRIGGER_RE = re.compile(
    r'PRIVATE KEY-----|sb_secret_|sbp_|gh[pousr]_|github_pat_|GOCSPX-|AKIA|ASIA|sk-ant-api|sk-proj-|eyJ[A-Za-z0-9_-]{8,}\.eyJ|postgres(?:ql)?://'
)
SAFE_DB_HOSTS = {'localhost', '127.0.0.1', 'db', 'postgres', 'host', 'example.com'}
SAFE_DB_PASSWORDS = {
    'postgres', 'password', 'pass', 'secret', 'test', 'changeme',
    'your-password', 'your_password', 'db-password', 'db_password', 'xxx',
}


def decode_jwt_payload(token: str) -> dict | None:
    try:
        payload = token.split('.')[1]
        padded = payload + '=' * (-len(payload) % 4)
        data = json.loads(base64.urlsafe_b64decode(padded))
        return data if isinstance(data, dict) else None
    except Exception:
        return None


def path_problems(rel_path: str) -> list[str]:
    p = Path(rel_path)
    name = p.name
    lower = name.lower()
    found: list[str] = []
    if (lower == '.env' or lower.startswith('.env.')) and lower not in ALLOWED_ENV_NAMES:
        found.append(f'{rel_path}: committed .env file')
    if p.suffix.lower() in FORBIDDEN_SUFFIXES:
        found.append(f'{rel_path}: committed key/signing file ({p.suffix})')
    if ('service-account' in lower or 'service_account' in lower) and lower.endswith('.json'):
        found.append(f'{rel_path}: committed service account JSON')
    return found


def is_placeholder_password(password: str) -> bool:
    low = password.lower()
    if low in SAFE_DB_PASSWORDS:
        return True
    if any(marker in password for marker in ('<', '>', '$', '{', '}', '...', '***', '[')):
        return True
    return False


def text_problems(rel_path: str, text: str) -> list[str]:
    if not QUICK_TRIGGER_RE.search(text):
        return []
    found: list[str] = []
    for match in PEM_KEY_RE.finditer(text):
        lineno = text.count('\n', 0, match.start()) + 1
        found.append(f'{rel_path}:{lineno}: private key block')
    for lineno, line in enumerate(text.splitlines(), 1):
        for label, pattern in SECRET_PATTERNS:
            if pattern.search(line):
                found.append(f'{rel_path}:{lineno}: {label}')
        for match in JWT_RE.finditer(line):
            payload = decode_jwt_payload(match.group(0))
            if payload and payload.get('role') == 'service_role':
                found.append(f'{rel_path}:{lineno}: Supabase service_role JWT')
        for match in POSTGRES_URL_RE.finditer(line):
            password, host = match.group(2), match.group(3).lower()
            if host in SAFE_DB_HOSTS or host.endswith('.example') or host.endswith('.local'):
                continue
            if any(ch in host for ch in ('<', '>', '$', '{', '}', '...', '[')):
                continue
            if is_placeholder_password(password):
                continue
            found.append(f'{rel_path}:{lineno}: Postgres URL with non-placeholder password')
    return found


def tracked_files(root: Path) -> list[str]:
    out = subprocess.run(
        ['git', 'ls-files', '-z'],
        cwd=root, check=True, capture_output=True,
    ).stdout
    return [item.decode('utf-8', errors='surrogateescape') for item in out.split(b'\0') if item]


def scan_repository(root: Path = ROOT) -> list[str]:
    found: list[str] = []
    for rel_path in tracked_files(root):
        found.extend(path_problems(rel_path))
        full = root / rel_path
        if not full.is_file() or full.suffix.lower() in BINARY_SUFFIXES:
            continue
        raw = full.read_bytes()
        if b'\x00' in raw[:8192]:
            continue
        found.extend(text_problems(rel_path, raw.decode('utf-8', errors='ignore')))
    return found


def main(argv: list[str]) -> int:
    if argv:
        found: list[str] = []
        for arg in argv:
            p = Path(arg)
            found.extend(path_problems(arg))
            if p.is_file() and p.suffix.lower() not in BINARY_SUFFIXES:
                found.extend(text_problems(arg, p.read_text(encoding='utf-8', errors='ignore')))
    else:
        found = scan_repository(ROOT)

    for problem in found:
        print(f'::error::Secret check failed: {problem}')
    if found:
        return 1
    print('PASS no secrets, private keys or signing files found in tracked files')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
