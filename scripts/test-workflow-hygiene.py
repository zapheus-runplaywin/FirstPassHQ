#!/usr/bin/env python3
"""Checks workflow hygiene across .github/workflows/*.yml, so small gaps can't
creep back in:

- every third-party action (`uses:`) is pinned to a 40-character commit SHA,
  not a mutable tag like @v7;
- every job pins its runner (`ubuntu-24.04`, never floating `ubuntu-latest`);
- every job sets `timeout-minutes`, so a hung step can't burn GitHub's 6-hour
  default;
- every deploy workflow and Check migrations sets `concurrency`;
- every `scripts/test-*` script on disk is wired into the Tests workflow
  (so a guard test can never be forgotten);
- in Tests's `app` job, both "Packages match the Expo SDK" and "Lint" use
  `!cancelled()`, so a failure in the SDK check never skips Lint and a
  cancelled run stops promptly;
- Purge expired injury records lets a manual run choose deploy and purge
  (default), deploy only, or purge only.

It also checks a few broken workflows are caught. Run by the "Tests"
workflow."""

import re
import sys
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent.parent
WORKFLOWS = ROOT / '.github' / 'workflows'
SCRIPTS = ROOT / 'scripts'

SHA_USE = re.compile(r'^[^/]+/[^@]+@[0-9a-f]{40}$')
NEEDS_CONCURRENCY = {
    'beta-build.yml',
    'calendar-feed-function.yml',
    'check-migrations.yml',
    'deploy-migrations.yml',
    'game-stats-function.yml',
    'hq-mcp-function.yml',
    'mutation-tests.yml',
    'ota-update.yml',
    'playhq-function.yml',
    'publish-guides.yml',
    'purge-expired-injuries.yml',
    'reset-demo-club.yml',
    'revoke-apple-function.yml',
    'tag-build.yml',
    'tests.yml',
}


def workflow_problems(name: str, text: str) -> list[str]:
    data = yaml.safe_load(text) or {}
    found = []

    if name in NEEDS_CONCURRENCY and not data.get('concurrency'):
        found.append(f'{name}: missing concurrency group')

    for job_name, job in (data.get('jobs') or {}).items():
        if not isinstance(job, dict):
            continue
        runner = job.get('runs-on')
        if not runner or str(runner).endswith('-latest'):
            found.append(f'{name} ({job_name}): runs-on must be pinned (got {runner!r})')
        timeout = job.get('timeout-minutes')
        if not isinstance(timeout, int) or timeout <= 0:
            found.append(f'{name} ({job_name}): missing positive timeout-minutes')
        for step in job.get('steps') or []:
            uses = step.get('uses')
            if uses and not str(uses).startswith('./') and not SHA_USE.match(str(uses)):
                found.append(f'{name} ({job_name}): unpinned action {uses}')

    if name == 'tests.yml':
        app_steps = ((data.get('jobs') or {}).get('app') or {}).get('steps') or []
        by_name = {s.get('name'): s for s in app_steps if s.get('name')}
        for step_name in ('Packages match the Expo SDK', 'Lint'):
            cond = str((by_name.get(step_name) or {}).get('if', ''))
            if '!cancelled()' not in cond:
                found.append(f'tests.yml (app): "{step_name}" must use !cancelled() (got {cond!r})')

    if name == 'purge-expired-injuries.yml':
        on = data.get('on', data.get(True)) or {}
        action = (((on.get('workflow_dispatch') or {}).get('inputs') or {}).get('action')) or {}
        opts = action.get('options') or []
        if sorted(opts) != ['deploy and purge', 'deploy only', 'purge only']:
            found.append(f'purge-expired-injuries.yml: action options must be deploy and purge / deploy only / purge only (got {opts})')
        if action.get('default') != 'deploy and purge':
            found.append('purge-expired-injuries.yml: action default must stay "deploy and purge"')
        group = str((data.get('concurrency') or {}).get('group', ''))
        if 'schedule' not in group or 'purge only' not in group:
            found.append('purge-expired-injuries.yml: scheduled and purge-only runs must use a separate concurrency group from deploys')

    return found


def unwired_tests(tests_yml: str, script_names: list[str]) -> list[str]:
    return [name for name in sorted(script_names) if name not in tests_yml]


def main() -> int:
    failures = 0

    def check(label: str, ok: bool, detail: str = '') -> None:
        nonlocal failures
        print(('PASS ' if ok else 'FAIL ') + label + (f' ({detail})' if detail and not ok else ''))
        if not ok:
            failures += 1

    files = sorted(WORKFLOWS.glob('*.yml'))
    check('workflows were found', bool(files))
    for path in files:
        found = workflow_problems(path.name, path.read_text())
        check(f'{path.name}: pinned actions, runner, timeouts and concurrency', not found, '; '.join(found))

    tests_text = (WORKFLOWS / 'tests.yml').read_text()
    disk_tests = [p.name for p in SCRIPTS.glob('test-*') if p.suffix in ('.py', '.sh')]
    missing = unwired_tests(tests_text, disk_tests)
    check('every scripts/test-* file is run by Tests', not missing, ', '.join(missing))

    sample = (
        'on:\n'
        '  push:\n'
        'concurrency:\n'
        '  group: sample\n'
        'jobs:\n'
        '  build:\n'
        '    runs-on: ubuntu-24.04\n'
        '    timeout-minutes: 10\n'
        '    steps:\n'
        '      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1\n'
    )
    check('a clean workflow passes', not workflow_problems('tag-build.yml', sample))
    check('an unpinned action tag is caught',
          bool(workflow_problems('tag-build.yml', sample.replace('@3d3c42e5aac5ba805825da76410c181273ba90b1', '@v7'))))
    check('floating ubuntu-latest is caught',
          bool(workflow_problems('tag-build.yml', sample.replace('ubuntu-24.04', 'ubuntu-latest'))))
    check('floating macos-latest is caught',
          bool(workflow_problems('tag-build.yml', sample.replace('ubuntu-24.04', 'macos-latest'))))
    check('a missing timeout-minutes is caught',
          bool(workflow_problems('tag-build.yml', sample.replace('    timeout-minutes: 10\n', ''))))
    check('a missing concurrency group is caught',
          bool(workflow_problems('tag-build.yml', sample.replace('concurrency:\n  group: sample\n', ''))))
    check('an unwired test script is caught',
          unwired_tests(tests_text, ['test-not-wired.py']) == ['test-not-wired.py'])
    check('Lint without !cancelled() is caught',
          bool(workflow_problems('tests.yml', tests_text.replace(
              '      - name: Lint\n        if: ${{ !cancelled() }}\n',
              '      - name: Lint\n', 1))))

    return 1 if failures else 0


if __name__ == '__main__':
    sys.exit(main())
