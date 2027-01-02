#!/usr/bin/env python3
"""Scans tracked repository files for accidentally committed secrets, keys and
signing files (docs/specs/engineering-rules.md, ENG-11).

Run by the "Tests" workflow on every push, and tested by
scripts/test-check-secrets.py. Never prints the matched secret value.

Scope and limits:
- Scans the tracked files at the checked-out commit (the latest version of
  each file). A secret added in one commit and removed in a later commit of
  the same push is not inspected here.
- Checks for secrets, keys and signing files in FirstPass HQ only; it does
  not check screenshots/fixtures for real members' data or scan other
  FirstPass repositories.
- Name-based secret assignment checks skip unit test files (`__tests__/`,
  `*.test.*`, `*.spec.*`, `scripts/test-*`) where tests legitimately pass
  short dummy values; prefixed tokens, PEM keys, `service_role` JWTs and
  Postgres URLs are still checked in test files.
- Supabase anon / publishable keys are public by design (ENG-11), so JWTs
  are decoded and flagged only when their payload carries role "service_role".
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

# Matches real PEM private key blocks, including indented keys inside YAML and
# passphrase-protected keys with Proc-Type / DEK-Info headers before the body.
PEM_KEY_RE = re.compile(
    r'-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----'
    r'(?:\\n|\r?\n)'
    r'(?:[ \t]*(?:[A-Za-z0-9-]+:[^\r\n]*)?(?:\\n|\r?\n))*'
    r'[ \t]*[A-Za-z0-9+/=]{20,}'
)

SECRET_PATTERNS: list[tuple[str, re.Pattern[str]]] = [
    ('Supabase secret key', re.compile(r'\bsb_secret_[A-Za-z0-9_-]{20,}\b')),
    ('Supabase personal access token', re.compile(r'\bsbp_[0-9a-fA-F]{40}\b')),
    ('Sentry auth token', re.compile(r'\bsntrys_[A-Za-z0-9_=+.-]{20,}\b')),
    ('GitHub token', re.compile(r'\bgh[pousr]_[A-Za-z0-9]{36}\b')),
    ('GitHub fine-grained token', re.compile(r'\bgithub_pat_[A-Za-z0-9_]{40,}\b')),
    ('Google OAuth client secret', re.compile(r'\bGOCSPX-[A-Za-z0-9_-]{20,}\b')),
    ('AWS access key ID', re.compile(r'\b(?:AKIA|ASIA)[0-9A-Z]{16}\b')),
    ('Anthropic API key', re.compile(r'\bsk-ant-api[0-9]{2}-[A-Za-z0-9_-]{20,}\b')),
    ('OpenAI API key', re.compile(r'\bsk-proj-[A-Za-z0-9_-]{20,}\b')),
]

NAMED_SECRET_NAMES = (
    r'SUPABASE(?:_TEST(?:_\d+)?)?_(?:DB_PASSWORD|ACCESS_TOKEN)'
    r'|SUPABASE_SERVICE_ROLE_KEY'
    r'|EXPO_TOKEN'
    r'|PURGE_SECRET'
    r'|DEMO_PASSWORD'
    r'|APPLE_PRIVATE_KEY'
    r'|SENTRY_AUTH_TOKEN'
    r'|RELEASES_TOKEN'
)

NAMED_SECRET_RE = re.compile(
    rf'(?<!\$\{{)(?<![A-Za-z0-9_$])(["\']?)(?P<name>{NAMED_SECRET_NAMES})\1'
    r'(?P<sep>[ \t]*[:=][ \t]*)'
    r'(?P<value>'
    r'"[^"\r\n]*"'
    r"|'[^'\r\n]*'"
    r'|\$\{\{[^\r\n]*?\}\}'
    r'|\$\([^)\r\n]*\)'
    r'|<[^<>\r\n]+>'
    r'|[^\s#,;`\r\n]+'
    r')'
    r'(?P<tail>[^\r\n]*)'
)

# Catches hardcoded shell parameter defaults like ${DEMO_PASSWORD:-<value>}.
SHELL_DEFAULT_SECRET_RE = re.compile(
    rf'\$\{{(?P<name>{NAMED_SECRET_NAMES}):?[-=](?P<value>[^}}\r\n]+)\}}'
)

JWT_RE = re.compile(r'\beyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{10,}\b')

# Mutually exclusive alternatives in each part prevent exponential backtracking
# on lines containing many ${...} segments.
POSTGRES_URL_RE = re.compile(
    r'postgres(?:ql)?://'
    r'(?:\$\{[^{}]+\}|\$(?!\{)|[^$:@/\s\'"`])+:'
    r'((?:\$\{[^{}]+\}|\$(?!\{)|[^$@/\s\'"`])+)@'
    r'((?:\$\{[^{}]+\}|\$(?!\{)|[^$:/\s\'"`])+)'
)

QUICK_TRIGGER_RE = re.compile(
    r'PRIVATE KEY-----|sb_secret_|sbp_|sntrys_|gh[pousr]_|github_pat_|GOCSPX-|AKIA|ASIA|sk-ant-api|sk-proj-'
    r'|eyJ[A-Za-z0-9_-]{8,}\.eyJ|postgres(?:ql)?://'
    rf'|{NAMED_SECRET_NAMES}'
)

SAFE_DB_HOSTS = {'localhost', '127.0.0.1', 'db', 'postgres', 'host', 'example.com'}
SAFE_PLACEHOLDER_WORDS = {
    'postgres', 'password', 'pass', 'secret', 'test', 'changeme', 'example',
    'dummy', 'fake', 'placeholder', 'value', 'token', 'none', 'null',
    'undefined', 'true', 'false', 'your-password', 'your_password',
    'db-password', 'db_password', 'your-token', 'your_token', 'your-secret',
    'your_secret', 'redacted',
}

# Whole-value placeholder / variable-reference forms (never substring matches,
# so a real password like "R3al$Pass99" or "R3al[Pass]99" is still flagged).
PLACEHOLDER_VALUE_RE = re.compile(
    r'^(?:'
    r'<[^<>]+>'
    r'|\[[^\[\]]+\]'
    r'|\{[^{}]+\}'
    r'|\$[A-Za-z_][A-Za-z0-9_]*'
    r'|\$\{[^{}]+\}'
    r'|\$\{\{.*\}\}'
    r'|\$\([^)]+\)'
    r'|\.{3,}'
    r'|\*{3,}'
    r'|x{3,}'
    r')$',
    re.IGNORECASE,
)

CODE_REF_VALUE_RE = re.compile(
    r'^(?:'
    r'process\.env\.[A-Za-z_][A-Za-z0-9_]*'
    r'|os\.environ(?:\.get)?[\[(].*[\])]'
    r'|Deno\.env\.get\(.*\)'
    r'|secrets\.[A-Za-z_][A-Za-z0-9_]*'
    r'|inputs\.[A-Za-z_][A-Za-z0-9_]*'
    r'|env\([^)]*\)'
    r'|string|boolean|number|any|unknown'
    r')$'
)


def decode_jwt_payload(token: str) -> dict | None:
    try:
        payload = token.split('.')[1]
        padded = payload + '=' * (-len(payload) % 4)
        data = json.loads(base64.urlsafe_b64decode(padded))
        return data if isinstance(data, dict) else None
    except Exception:
        return None


def is_test_file(rel_path: str) -> bool:
    p = Path(rel_path)
    parts = set(p.parts)
    name = p.name
    return (
        '__tests__' in parts
        or '.test.' in name
        or '.spec.' in name
        or (len(p.parts) >= 2 and p.parts[0] == 'scripts' and name.startswith('test-'))
    )


def path_problems(rel_path: str) -> list[str]:
    p = Path(rel_path)
    lower = p.name.lower()
    found: list[str] = []
    if (lower == '.env' or lower.startswith('.env.')) and lower not in ALLOWED_ENV_NAMES:
        found.append(f'{rel_path}: committed .env file')
    if p.suffix.lower() in FORBIDDEN_SUFFIXES:
        found.append(f'{rel_path}: committed key/signing file ({p.suffix})')
    if ('service-account' in lower or 'service_account' in lower) and lower.endswith('.json'):
        found.append(f'{rel_path}: committed service account JSON')
    return found


def is_placeholder_value(value: str) -> bool:
    stripped = value.strip()
    if not stripped:
        return True
    if stripped.lower() in SAFE_PLACEHOLDER_WORDS:
        return True
    if PLACEHOLDER_VALUE_RE.match(stripped):
        return True
    if CODE_REF_VALUE_RE.match(stripped):
        return True
    return False


def unquote(raw: str) -> str:
    if len(raw) >= 2 and raw[0] == raw[-1] and raw[0] in ('"', "'"):
        return raw[1:-1]
    return raw


def text_problems(rel_path: str, text: str) -> list[str]:
    if not QUICK_TRIGGER_RE.search(text):
        return []
    found: list[str] = []
    for match in PEM_KEY_RE.finditer(text):
        lineno = text.count('\n', 0, match.start()) + 1
        found.append(f'{rel_path}:{lineno}: private key block')
    check_named = not is_test_file(rel_path)
    for lineno, line in enumerate(text.splitlines(), 1):
        for label, pattern in SECRET_PATTERNS:
            if pattern.search(line):
                found.append(f'{rel_path}:{lineno}: {label}')
        for match in JWT_RE.finditer(line):
            payload = decode_jwt_payload(match.group(0))
            if payload and payload.get('role') == 'service_role':
                found.append(f'{rel_path}:{lineno}: Supabase service_role JWT')
        for match in POSTGRES_URL_RE.finditer(line):
            password, host = match.group(1), match.group(2).lower()
            if host in SAFE_DB_HOSTS or host.endswith('.example') or host.endswith('.local'):
                continue
            if is_placeholder_value(host):
                continue
            if is_placeholder_value(password):
                continue
            found.append(f'{rel_path}:{lineno}: Postgres URL with non-placeholder password')
        if check_named:
            for match in NAMED_SECRET_RE.finditer(line):
                raw_val = match.group('value')
                tail = match.group('tail').strip()
                # Ignore unquoted multi-word prose after ":" (e.g. "# DEMO_PASSWORD: it signs in").
                if (
                    ':' in match.group('sep')
                    and raw_val[0] not in ('"', "'")
                    and tail
                    and not tail.startswith(('#', ',', '}', ']', ')'))
                ):
                    continue
                val = unquote(raw_val).strip()
                if is_placeholder_value(val):
                    continue
                # Trim trailing punctuation that can wrap a placeholder in prose/code.
                if is_placeholder_value(val.rstrip('.,;)}')):
                    continue
                found.append(f"{rel_path}:{lineno}: hardcoded {match.group('name')} value")
            for match in SHELL_DEFAULT_SECRET_RE.finditer(line):
                val = unquote(match.group('value')).strip()
                if is_placeholder_value(val):
                    continue
                found.append(f"{rel_path}:{lineno}: hardcoded {match.group('name')} default value")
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
