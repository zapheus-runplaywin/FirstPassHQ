#!/usr/bin/env python3
"""Tests scripts/check-secrets.py, which scans tracked files for committed
secrets, private keys and signing files (docs/specs/engineering-rules.md,
ENG-11). Run by the "Tests" workflow."""

from __future__ import annotations

import base64
import importlib.util
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('check_secrets', ROOT / 'scripts' / 'check-secrets.py')
scanner = importlib.util.module_from_spec(spec)
spec.loader.exec_module(scanner)


def make_jwt(payload: dict) -> str:
    def b64(obj: dict) -> str:
        raw = json.dumps(obj, separators=(',', ':')).encode('utf-8')
        return base64.urlsafe_b64encode(raw).decode('ascii').rstrip('=')

    return f'{b64({"alg": "HS256", "typ": "JWT"})}.{b64(payload)}.{"a" * 32}'


def main() -> int:
    failures = 0

    def check(label: str, ok: bool, detail: str = '') -> None:
        nonlocal failures
        print(('PASS ' if ok else 'FAIL ') + label + (f' ({detail})' if detail and not ok else ''))
        if not ok:
            failures += 1

    # 1. Real repository passes cleanly.
    repo_problems = scanner.scan_repository(ROOT)
    check('repository has no committed secrets or signing files', not repo_problems, '; '.join(repo_problems[:5]))

    # 2. Forbidden file paths are caught; allowed ones pass.
    check('catches .env', bool(scanner.path_problems('.env')))
    check('catches .env.local', bool(scanner.path_problems('.env.local')))
    check('allows .env.example', not scanner.path_problems('.env.example'))
    check('catches .p8 signing key', bool(scanner.path_problems('AuthKey.p8')))
    check('catches .p12 certificate', bool(scanner.path_problems('certs/apple.p12')))
    check('catches .pem file', bool(scanner.path_problems('private.pem')))
    check('catches .keystore file', bool(scanner.path_problems('android/release.keystore')))
    check('catches service account JSON', bool(scanner.path_problems('play-service-account.json')))
    check('allows public google-services.json', not scanner.path_problems('google-services.json'))

    # 3. Synthetic secret patterns are caught (built dynamically so this file stays clean).
    pem = '-----BEGIN ' + 'EC PRIVATE KEY-----\n' + 'MIGHAgEAMBMGByqGSM49AgEGCCqGSM49\n-----END ' + 'EC PRIVATE KEY-----'
    dummy_pem = '-----BEGIN ' + 'PRIVATE KEY-----\nnotakey\n-----END ' + 'PRIVATE KEY-----'
    sb_secret = 'sb_' + 'secret_' + 'A' * 24
    sbp_token = 'sbp_' + '0123456789abcdef' * 2 + '01234567'
    gh_token = 'ghp_' + 'A' * 36
    gh_pat = 'github_' + 'pat_' + 'A' * 44
    google_secret = 'GOCSPX' + '-' + 'A' * 24
    aws_key = 'AKIA' + '1234567890ABCDEF'
    service_jwt = make_jwt({'iss': 'supabase', 'ref': 'abcdefghij', 'role': 'service_role'})
    anon_jwt = make_jwt({'iss': 'supabase', 'ref': 'abcdefghij', 'role': 'anon'})

    check('catches PEM private key block', bool(scanner.text_problems('x.ts', pem)))
    check('allows short dummy non-key PEM in unit tests', not scanner.text_problems('x.test.ts', dummy_pem))
    check('catches Supabase sb_secret key', bool(scanner.text_problems('x.ts', sb_secret)))
    check('allows bare sb_secret_ prefix check in SDK code',
          not scanner.text_problems('x.js', "key.startsWith('sb_' + 'secret_')"))
    check('catches Supabase sbp access token', bool(scanner.text_problems('x.sh', sbp_token)))
    check('catches GitHub classic token', bool(scanner.text_problems('x.sh', gh_token)))
    check('catches GitHub fine-grained PAT', bool(scanner.text_problems('x.sh', gh_pat)))
    check('catches Google OAuth client secret', bool(scanner.text_problems('x.json', google_secret)))
    check('catches AWS access key ID', bool(scanner.text_problems('x.ts', aws_key)))
    check('catches Supabase service_role JWT', bool(scanner.text_problems('x.ts', service_jwt)))
    check('allows Supabase public anon JWT (ENG-11)', not scanner.text_problems('x.ts', anon_jwt))

    # 4. Real Postgres credentials vs. safe local/placeholder URLs.
    real_pg = 'postgresql://' + 'postgres:R3alPr0dPass99@db.abcd.supabase.co:5432/postgres'
    local_pg = 'postgresql://' + 'postgres:postgres@localhost:5432/postgres'
    doc_pg = 'postgresql://' + 'postgres:<password>@db.abcd.supabase.co:5432/postgres'
    check('catches Postgres URL with real password', bool(scanner.text_problems('x.sh', real_pg)))
    check('allows localhost Postgres URL', not scanner.text_problems('x.sh', local_pg))
    check('allows placeholder Postgres URL in docs', not scanner.text_problems('x.md', doc_pg))

    # 5. Never echoes the secret value in reported problems.
    reported = '\n'.join(scanner.text_problems('x.ts', f'{sb_secret}\n{service_jwt}\n{real_pg}'))
    check('never prints the secret value',
          sb_secret not in reported and service_jwt not in reported and 'R3alPr0dPass99' not in reported)

    return 1 if failures else 0


if __name__ == '__main__':
    sys.exit(main())
