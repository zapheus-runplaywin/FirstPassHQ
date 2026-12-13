#!/usr/bin/env python3
"""Checks that every workflow job that reads a live secret runs in the
"production" GitHub environment (docs/specs/engineering-rules.md, ENG-13).

The live secrets (the live Supabase token and database password, the Expo
token, the demo club password and the purge secret) are kept only in that
environment, which only `main` can use, so a workflow run from any other
branch can't read them (security audit run 2, setting D, 13 December 2026).
A job that reads one without `environment: production` gets nothing once the
repository copies are gone, and would be a way round that limit while they
are there.

It also checks a few broken workflows are caught. Run by the "Tests"
workflow."""

import re
import sys
from pathlib import Path

WORKFLOWS = Path(__file__).resolve().parent.parent / '.github' / 'workflows'
LIVE_SECRETS = ('SUPABASE_ACCESS_TOKEN', 'SUPABASE_DB_PASSWORD', 'EXPO_TOKEN', 'DEMO_PASSWORD',
                'PURGE_SECRET')
READS = re.compile(r'secrets\.(' + '|'.join(LIVE_SECRETS) + r')\b')


def jobs(text: str) -> dict[str, str]:
    """The text of each job under `jobs:`, by name."""
    body = text.split('\njobs:\n', 1)[1] if '\njobs:\n' in text else ''
    found: dict[str, str] = {}
    name = None
    for line in body.splitlines():
        match = re.match(r'^  ([A-Za-z0-9_-]+):\s*$', line)
        if match:
            name = match.group(1)
            found[name] = ''
        elif name is not None:
            found[name] += line + '\n'
    return found


def problems(text: str) -> list[str]:
    found = []
    for name, job in jobs(text).items():
        secrets = sorted(set(READS.findall(job)))
        if secrets and not re.search(r'^    environment:\s*production\s*$', job, re.M):
            found.append(f'job {name} reads {", ".join(secrets)} outside the production environment')
    return found


failures = 0


def result(ok: bool, label: str, detail: str = '') -> None:
    global failures
    print(('PASS ' if ok else 'FAIL ') + label + (f' ({detail})' if detail and not ok else ''))
    failures += 0 if ok else 1


checked = 0
for path in sorted(WORKFLOWS.glob('*.yml')):
    found = problems(path.read_text())
    checked += 1
    result(not found, f'{path.name}: live secrets only in the production environment', '; '.join(found))
result(checked > 0, 'workflows were found')

BAD = """on: workflow_dispatch
jobs:
  build:
    runs-on: ubuntu-24.04
    steps:
      - run: echo
        env:
          EXPO_TOKEN: ${{ secrets.EXPO_TOKEN }}
"""
GOOD = BAD.replace('    runs-on: ubuntu-24.04\n', '    runs-on: ubuntu-24.04\n    environment: production\n')
TEST_ONLY = BAD.replace('secrets.EXPO_TOKEN', 'secrets.SUPABASE_TEST_ACCESS_TOKEN')
FALLBACK = BAD.replace('secrets.EXPO_TOKEN', 'secrets.SUPABASE_TEST_ACCESS_TOKEN || secrets.SUPABASE_ACCESS_TOKEN')
OTHER_ENV = GOOD.replace('environment: production', 'environment: preview')
result(bool(problems(BAD)), 'a job reading the Expo token with no environment is caught')
result(not problems(GOOD), 'the same job in the production environment passes')
result(not problems(TEST_ONLY), 'a job reading only test project secrets passes')
result(bool(problems(FALLBACK)), 'a test job falling back to the live token is caught')
result(bool(problems(OTHER_ENV)), 'a job in another environment is caught')

sys.exit(1 if failures else 0)
