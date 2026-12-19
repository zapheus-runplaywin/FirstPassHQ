#!/usr/bin/env python3
"""Tests scripts/changed-areas.py, which decides when the Tests workflow skips
the browser smoke tests and the script self-tests (ENG-6). Run by the "Tests"
workflow."""

import importlib.util
import sys
from pathlib import Path

spec = importlib.util.spec_from_file_location(
    'changed_areas', Path(__file__).resolve().parent / 'changed-areas.py'
)
changed = importlib.util.module_from_spec(spec)
spec.loader.exec_module(changed)

failures = []


def check(name: str, got, want) -> None:
    if got == want:
        print(f'PASS {name}')
    else:
        print(f'FAIL {name}: got {got}, want {want}')
        failures.append(name)


both = {'browser': True, 'tooling': True}

check('nothing known runs everything', changed.areas(None), both)
check('300 files or more runs everything', changed.areas(['docs/a.md'] * 300), both)
check('an app file runs the browser tests', changed.areas(['src/app/index.tsx'])['browser'], True)
check('a package change runs the browser tests', changed.areas(['package-lock.json'])['browser'], True)
check('app.json runs the browser tests', changed.areas(['app.json'])['browser'], True)
check('an e2e spec runs the browser tests', changed.areas(['e2e/specs/sign-in.spec.ts'])['browser'], True)
check('the Tests workflow runs the browser tests', changed.areas(['.github/workflows/tests.yml'])['browser'], True)
check(
    'docs, migrations, functions, scripts and Markdown skip the browser tests',
    changed.areas([
        'docs/user-guide.md',
        'docs/pdfs/generic/manual.pdf',
        'supabase/migrations/20261219000000_x.sql',
        'supabase/functions/playhq/index.ts',
        'scripts/run-sql-tests.sh',
        'tools/guides/build-all.sh',
        'README.md',
        '.github/workflows/deploy-migrations.yml',
    ])['browser'],
    False,
)
check('a script runs the self-tests', changed.areas(['scripts/export-club-data.sh'])['tooling'], True)
check('a migration runs the self-tests', changed.areas(['supabase/migrations/20261219000000_x.sql'])['tooling'], True)
check('the demo club runs the self-tests', changed.areas(['supabase/demo-club.sql'])['tooling'], True)
check('an asset runs the self-tests', changed.areas(['assets/logo.png'])['tooling'], True)
check('a workflow runs the self-tests', changed.areas(['.github/workflows/tests.yml'])['tooling'], True)
check(
    'screens, docs and edge functions skip the self-tests',
    changed.areas(['src/app/index.tsx', 'docs/user-guide.md', 'supabase/functions/playhq/index.ts'])['tooling'],
    False,
)
check('a push by hand runs everything', changed.base_for('workflow_dispatch', 'main', 'abc'), None)
check('a branch compares with main', changed.base_for('push', 'claude/x', 'abc'), 'main')
check('main compares with the commit before the push', changed.base_for('push', 'main', 'abc'), 'abc')
check('a first push to main runs everything', changed.base_for('push', 'main', '0' * 40), None)

if failures:
    sys.exit(f'{len(failures)} failed')
print('All changed-areas checks passed')
