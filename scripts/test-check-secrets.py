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

    # 3. PEM private keys: plain, indented in YAML, passphrase-protected, and dummy test key.
    pem = '-----BEGIN ' + 'EC PRIVATE KEY-----\n' + 'MIGHAgEAMBMGByqGSM49AgEGCCqGSM49\n-----END ' + 'EC PRIVATE KEY-----'
    indented_pem = (
        'secret:\n'
        '  key: |\n'
        '    -----BEGIN ' + 'PRIVATE KEY-----\n'
        '    MIGHAgEAMBMGByqGSM49AgEGCCqGSM49\n'
        '    -----END ' + 'PRIVATE KEY-----\n'
    )
    encrypted_pem = (
        '-----BEGIN ' + 'RSA PRIVATE KEY-----\n'
        'Proc-Type: 4,ENCRYPTED\n'
        'DEK-Info: AES-128-CBC,0123456789ABCDEF0123456789ABCDEF\n'
        '\n'
        'MIIEpAIBAAKCAQEA0Z3VS5JJcds3xfn/\n'
        '-----END ' + 'RSA PRIVATE KEY-----'
    )
    dummy_pem = '-----BEGIN ' + 'PRIVATE KEY-----\nnotakey\n-----END ' + 'PRIVATE KEY-----'

    check('catches PEM private key block', bool(scanner.text_problems('x.ts', pem)))
    check('catches indented PEM private key inside YAML', bool(scanner.text_problems('x.yml', indented_pem)))
    check('catches passphrase-protected PEM private key', bool(scanner.text_problems('x.txt', encrypted_pem)))
    check('allows short dummy non-key PEM in unit tests', not scanner.text_problems('x.test.ts', dummy_pem))

    # 4. Prefixed tokens and JWTs (built dynamically so this file stays clean).
    sb_secret = 'sb_' + 'secret_' + 'A' * 24
    sbp_token = 'sbp_' + '0123456789abcdef' * 2 + '01234567'
    sentry_token = 'sntrys_' + 'eyJpYXQiOjE3MDAwMDAwMDB9_' + 'A' * 24
    gh_token = 'ghp_' + 'A' * 36
    gh_pat = 'github_' + 'pat_' + 'A' * 44
    google_secret = 'GOCSPX' + '-' + 'A' * 24
    aws_key = 'AKIA' + '1234567890ABCDEF'
    service_jwt = make_jwt({'iss': 'supabase', 'ref': 'abcdefghij', 'role': 'service_role'})
    anon_jwt = make_jwt({'iss': 'supabase', 'ref': 'abcdefghij', 'role': 'anon'})

    check('catches Supabase sb_secret key', bool(scanner.text_problems('x.ts', sb_secret)))
    check('allows bare sb_secret_ prefix check in SDK code',
          not scanner.text_problems('x.js', "key.startsWith('sb_' + 'secret_')"))
    check('catches Supabase sbp access token', bool(scanner.text_problems('x.sh', sbp_token)))
    check('catches Sentry auth token', bool(scanner.text_problems('x.sh', sentry_token)))
    check('catches GitHub classic token', bool(scanner.text_problems('x.sh', gh_token)))
    check('catches GitHub fine-grained PAT', bool(scanner.text_problems('x.sh', gh_pat)))
    check('catches Google OAuth client secret', bool(scanner.text_problems('x.json', google_secret)))
    check('catches AWS access key ID', bool(scanner.text_problems('x.ts', aws_key)))
    check('catches Supabase service_role JWT', bool(scanner.text_problems('x.ts', service_jwt)))
    check('allows Supabase public anon JWT (ENG-11)', not scanner.text_problems('x.ts', anon_jwt))

    # 5. Project secrets assigned by name (no fixed prefix).
    check('catches hardcoded SUPABASE_DB_PASSWORD',
          bool(scanner.text_problems('x.sh', 'SUPABASE_' + 'DB_PASSWORD=MyProdDbPass99')))
    check('catches hardcoded EXPO_TOKEN',
          bool(scanner.text_problems('x.yml', 'EXPO_' + 'TOKEN: "k9m2p7q4x8z1w5v3"')))
    check('catches hardcoded named secret in one-line JSON',
          bool(scanner.text_problems('x.json', '{"EXPO_' + 'TOKEN": "k9m2p7q4x8z1w5v3"}')))
    check('catches hardcoded PURGE_SECRET',
          bool(scanner.text_problems('x.sh', 'PURGE_' + 'SECRET=9f8e7d6c5b4a3210')))
    check('catches hardcoded DEMO_PASSWORD',
          bool(scanner.text_problems('x.env.example', 'DEMO_' + 'PASSWORD="PumpkinClub2026!"')))
    check('catches hardcoded shell parameter default for named secret',
          bool(scanner.text_problems('x.sh', 'pw="${DEMO_' + 'PASSWORD:-PumpkinClub2026!}"')))
    check('allows empty or variable shell parameter default for named secret',
          not scanner.text_problems('x.sh', 'a="${DEMO_' + 'PASSWORD:-}"\nb="${DEMO_' + 'PASSWORD:-$FALLBACK}"'))
    check('allows empty named secret assignment',
          not scanner.text_problems('x.sh', 'EXPO_' + 'TOKEN=""\nPURGE_' + 'SECRET='))
    check('allows placeholder named secret assignment',
          not scanner.text_problems('docs/setup.md', 'PURGE_' + 'SECRET=<a long random value>\nEXPO_' + 'TOKEN=...'))
    check('allows shell variable reference for named secret',
          not scanner.text_problems('x.sh', 'SUPABASE_' + 'DB_PASSWORD="$PGPASSWORD"\nEXPO_' + 'TOKEN=${EXPO_TOKEN}'))
    check('allows GitHub Actions secret reference for named secret',
          not scanner.text_problems('.github/workflows/x.yml',
                                    "EXPO_" + "TOKEN: ${{ secrets.EXPO_TOKEN }}\n"
                                    "SUPABASE_" + "ACCESS_TOKEN: ${{ secrets[format('SUPABASE_TEST_{0}_ACCESS_TOKEN', matrix.club)] }}"))
    check('allows bash required-var expansion ${VAR:?}',
          not scanner.text_problems('x.sh', ': "${DEMO_' + 'PASSWORD:?}"'))

    # 6. Real Postgres credentials (including passwords with $ or []) vs. safe placeholders.
    real_pg = 'postgresql://' + 'postgres:R3alPr0dPass99@db.abcd.supabase.co:5432/postgres'
    dollar_pg = 'postgresql://' + 'postgres:R3al$Pass99@db.abcd.supabase.co:5432/postgres'
    bracket_pg = 'postgresql://' + 'postgres:R3al[Pass]99@db.abcd.supabase.co:5432/postgres'
    local_pg = 'postgresql://' + 'postgres:postgres@localhost:5432/postgres'
    doc_pg = 'postgresql://' + 'postgres:<password>@db.abcd.supabase.co:5432/postgres'
    var_pg = 'postgresql://' + 'postgres:$PGPASSWORD@db.abcd.supabase.co:5432/postgres'
    brace_var_pg = 'postgresql://' + 'postgres:${PGPASSWORD}@db.abcd.supabase.co:5432/postgres'
    check('catches Postgres URL with real password', bool(scanner.text_problems('x.sh', real_pg)))
    check('catches Postgres URL with $ inside a real password', bool(scanner.text_problems('x.sh', dollar_pg)))
    check('catches Postgres URL with [] inside a real password', bool(scanner.text_problems('x.sh', bracket_pg)))
    check('allows localhost Postgres URL', not scanner.text_problems('x.sh', local_pg))
    check('allows placeholder <password> Postgres URL in docs', not scanner.text_problems('x.md', doc_pg))
    check('allows $PGPASSWORD Postgres URL', not scanner.text_problems('x.sh', var_pg))
    check('allows ${PGPASSWORD} Postgres URL', not scanner.text_problems('x.sh', brace_var_pg))

    # 7. Linear-time guard: many ${...} segments after postgres:// must not backtrack.
    import time
    started = time.monotonic()
    scanner.text_problems('x.sh', 'postgres://' + '${a}' * 200)
    elapsed = time.monotonic() - started
    check('long postgres:// line with many ${...} parts finishes quickly', elapsed < 0.5, f'{elapsed:.3f}s')

    # 8. Never echoes the secret value in reported problems.
    reported = '\n'.join(scanner.text_problems(
        'x.ts',
        f'{sb_secret}\n{sentry_token}\n{service_jwt}\n{dollar_pg}\nEXPO_' + 'TOKEN=SecretVal998877',
    ))
    check('never prints the secret value',
          sb_secret not in reported
          and sentry_token not in reported
          and service_jwt not in reported
          and 'R3al$Pass99' not in reported
          and 'SecretVal998877' not in reported)

    return 1 if failures else 0


if __name__ == '__main__':
    sys.exit(main())
