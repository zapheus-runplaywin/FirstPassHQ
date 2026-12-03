#!/usr/bin/env python3
"""Checks every workflow pins the same Supabase CLI release (Matt, 15 October
2026: always run the newest release; docs/specs/engineering-rules.md, ENG-9).

Each supabase/setup-cli step names its release with `version:`, so a bump
changes every pin in one pull request. A step without a pin would take
whatever release is newest on the day, and pins that differ mean one bump was
left half done. The one exception is Check migrations, which applies the
pull request's migrations to a fresh database with the newest release
(`version: latest`), so a new release that can't apply them shows there before
the pins are bumped. Run by the "Tests" workflow."""

import sys
from pathlib import Path

import yaml

WORKFLOWS = Path(__file__).resolve().parent.parent / '.github' / 'workflows'
failures = []


def check(ok, message):
    print(('PASS ' if ok else 'FAIL ') + message)
    if not ok:
        failures.append(message)


pins = {}
unpinned = []
for path in sorted(WORKFLOWS.glob('*.yml')):
    data = yaml.safe_load(path.read_text()) or {}
    for job_name, job in (data.get('jobs') or {}).items():
        for step in job.get('steps') or []:
            if str(step.get('uses', '')).startswith('supabase/setup-cli@'):
                version = str((step.get('with') or {}).get('version', ''))
                where = f'{path.name} ({job_name})'
                if version == 'latest' and path.name == 'check-migrations.yml':
                    continue
                if not version or version == 'latest':
                    unpinned.append(where)
                else:
                    pins.setdefault(version, []).append(where)

check(bool(pins) or bool(unpinned), 'workflows set up the Supabase CLI')
check(not unpinned, 'every Supabase CLI step pins a release'
      + (f": {', '.join(unpinned)}" if unpinned else ''))
check(len(pins) <= 1, 'every workflow pins the same release'
      + (f": {', '.join(f'{v} in {len(w)} step(s)' for v, w in sorted(pins.items()))}" if len(pins) > 1 else ''))

if failures:
    sys.exit(f'{len(failures)} Supabase CLI pin check(s) failed')
print(f'All Supabase CLI pins are {next(iter(pins), "unset")}')
