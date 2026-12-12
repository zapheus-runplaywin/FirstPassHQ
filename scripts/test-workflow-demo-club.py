#!/usr/bin/env python3
"""Checks how the workflows reach the demo club's own Supabase project
(docs/environments.md, "The demo club"), a free project in a Supabase account
of its own since 30 November 2026.

For every workflow it checks that:
- only a job named deploy-demo, or the Reset demo club workflow, reads the
  demo project's secrets (SUPABASE_DEMO_...);
- a deploy-demo job refuses the live and test project ids and reads no other
  project's token or database password;
- Deploy migrations runs deploy-demo only after the test project took the
  migrations, and the live deploy only after deploy-demo did, so with no test
  project a migration is tried on the demo project first; in the function
  workflows nothing waits for deploy-demo; and Deploy game stats function and Deploy calendar feed function
  deploy to the demo project too;
- Check demo club (twice a week, with Matt's yes on 30 November 2026) only
  checks its setup and signs in, with the demo project's secrets alone.

It also checks a few broken workflows are caught. Run by the "Tests"
workflow."""

import re
import sys
from pathlib import Path

WORKFLOWS = Path(__file__).resolve().parent.parent / '.github' / 'workflows'
JOB = 'deploy-demo'
RESET = 'reset-demo-club.yml'
CHECK = 'check-demo-club.yml'
DEMO_SECRET = re.compile(r'secrets\.SUPABASE_DEMO_')
# Another project's token or database password: live, test or a test club.
OTHER_ACCESS = re.compile(r'secrets(\.SUPABASE_(TEST_)?(ACCESS_TOKEN|DB_PASSWORD)\b|\[format\()')
NEEDS_DEMO = ['deploy-migrations.yml', 'game-stats-function.yml', 'calendar-feed-function.yml']


def jobs(text: str) -> dict[str, str]:
    """The text of each job under `jobs:`, by name, without comments."""
    body = text.split('\njobs:\n', 1)[1] if '\njobs:\n' in text else ''
    found: dict[str, str] = {}
    name = None
    for line in body.splitlines():
        head = re.match(r'^  ([A-Za-z0-9_-]+):\s*$', line)
        if head:
            name = head.group(1)
            found[name] = ''
        elif name and not line.strip().startswith('#'):
            found[name] += line + '\n'
    return found


def problems(file: str, text: str) -> list[str]:
    found = []
    all_jobs = jobs(text)
    for name, job in all_jobs.items():
        needs = re.search(r'^    needs:\s*(.+)$', job, re.M)
        waits = bool(needs and re.search(rf'\b{JOB}\b', needs.group(1)))
        if file == 'deploy-migrations.yml' and name == 'deploy':
            if not waits or f"needs.{JOB}.result == 'success'" not in job:
                found.append(f'the live deploy goes ahead without {JOB}')
        elif waits:
            found.append(f'{name} waits for {JOB}')
        if name != JOB:
            if DEMO_SECRET.search(job) and file not in (RESET, CHECK):
                found.append(f"{name} reads the demo project's secrets")
            continue
        if OTHER_ACCESS.search(job):
            found.append(f"{JOB} reads another project's token or database password")
        for who, secret in (('live', 'SUPABASE_PROJECT_ID'), ('test', 'SUPABASE_TEST_PROJECT_ID')):
            var = who.upper() + '_PROJECT_ID'
            if f'{var}: ${{{{ secrets.{secret} }}}}' not in job or f'"$DEMO_PROJECT_ID" = "${var}"' not in job:
                found.append(f"{JOB} doesn't refuse the {who} project id")
        if 'SUPABASE_PROJECT_ID: ${{ secrets.SUPABASE_DEMO_PROJECT_ID }}' not in job:
            found.append(f"{JOB} doesn't use the demo project's id")
        if file == 'deploy-migrations.yml':
            if not needs or 'deploy-test' not in needs.group(1):
                found.append(f'{JOB} runs before the test project took the migrations')
            if "needs.deploy-test.result == 'success'" not in job:
                found.append(f'{JOB} runs when the test deploy failed')
    if file == CHECK:
        job = all_jobs.get('sign-in', '')
        if OTHER_ACCESS.search(job):
            found.append(f"{CHECK} reads another project's token or database password")
        if '"$SUPABASE_PROJECT_ID" = "$LIVE_PROJECT_ID"' not in job or '"$SUPABASE_PROJECT_ID" = "$TEST_PROJECT_ID"' not in job:
            found.append(f"{CHECK} doesn't refuse the live and test project ids")
        if 'run: scripts/check-demo-sign-in.sh' not in job or len(re.findall(r'^\s+(- )?run:', job, re.M)) != 2:
            found.append(f'{CHECK} does more than check its setup and sign in')
    if file in NEEDS_DEMO and JOB not in all_jobs:
        found.append(f'{file} has no {JOB} job')
    return found


failed = 0


def expect(label: str, got: list[str], want_problem: bool) -> None:
    global failed
    if bool(got) == want_problem:
        print(f'PASS {label}')
    else:
        failed += 1
        print(f'FAIL {label}: {got or "no problems found"}')


GOOD = """name: x
jobs:
  deploy-test:
    runs-on: ubuntu-24.04
  # The demo project.
  deploy-demo:
    needs: [approve-data-loss, deploy-test]
    if: ${{ !cancelled() && needs.deploy-test.result == 'success' }}
    steps:
      - env:
          DEMO_PROJECT_ID: ${{ secrets.SUPABASE_DEMO_PROJECT_ID }}
          TEST_PROJECT_ID: ${{ secrets.SUPABASE_TEST_PROJECT_ID }}
          LIVE_PROJECT_ID: ${{ secrets.SUPABASE_PROJECT_ID }}
        run: |
          if [ "$DEMO_PROJECT_ID" = "$LIVE_PROJECT_ID" ] || [ "$DEMO_PROJECT_ID" = "$TEST_PROJECT_ID" ]; then exit 1; fi
      - env:
          SUPABASE_ACCESS_TOKEN: ${{ secrets.SUPABASE_DEMO_ACCESS_TOKEN }}
          SUPABASE_PROJECT_ID: ${{ secrets.SUPABASE_DEMO_PROJECT_ID }}
  deploy:
    needs: [approve-data-loss, deploy-test, deploy-demo]
    if: ${{ !cancelled() && needs.deploy-test.result == 'success' && needs.deploy-demo.result == 'success' }}
    steps:
      - env:
          SUPABASE_ACCESS_TOKEN: ${{ secrets.SUPABASE_ACCESS_TOKEN }}
"""
F = 'deploy-migrations.yml'

expect('a workflow with a well-kept deploy-demo job passes', problems(F, GOOD), False)
expect(
    "a live deploy that doesn't wait for the demo project is caught",
    problems(F, GOOD.replace('needs: [approve-data-loss, deploy-test, deploy-demo]', 'needs: [approve-data-loss, deploy-test]')),
    True,
)
expect(
    'a live deploy that goes ahead when the demo deploy failed is caught',
    problems(F, GOOD.replace(" && needs.deploy-demo.result == 'success'", '')),
    True,
)
expect(
    'a function deploy that waits for the demo project is caught',
    problems('game-stats-function.yml', GOOD.replace('  deploy:\n', '  deploy-live:\n')),
    True,
)
expect(
    "the live token in deploy-demo is caught",
    problems(F, GOOD.replace('secrets.SUPABASE_DEMO_ACCESS_TOKEN', 'secrets.SUPABASE_DEMO_ACCESS_TOKEN || secrets.SUPABASE_ACCESS_TOKEN')),
    True,
)
expect(
    "a deploy-demo that doesn't refuse the test project is caught",
    problems(F, GOOD.replace(' || [ "$DEMO_PROJECT_ID" = "$TEST_PROJECT_ID" ]', '')),
    True,
)
expect(
    "a deploy-demo that doesn't refuse the live project is caught",
    problems(F, GOOD.replace('[ "$DEMO_PROJECT_ID" = "$LIVE_PROJECT_ID" ] || ', '')),
    True,
)
expect(
    "another job reading the demo project's secrets is caught",
    problems(F, GOOD.replace('secrets.SUPABASE_ACCESS_TOKEN }}\n', 'secrets.SUPABASE_DEMO_ACCESS_TOKEN }}\n')),
    True,
)
expect(
    'a deploy-demo that runs before the test project is caught',
    problems(F, GOOD.replace('    needs: [approve-data-loss, deploy-test]\n    if: ${{ !cancelled()', '    needs: [approve-data-loss]\n    if: ${{ !cancelled()')),
    True,
)
expect(
    'a function workflow without deploy-demo is caught',
    problems('game-stats-function.yml', GOOD.replace('deploy-demo:', 'deploy-other:')),
    True,
)

CHECK_TEXT = (WORKFLOWS / CHECK).read_text(encoding='utf-8')
expect(
    'a demo check that falls back to the live token is caught',
    problems(CHECK, CHECK_TEXT.replace('secrets.SUPABASE_DEMO_ACCESS_TOKEN }}', 'secrets.SUPABASE_DEMO_ACCESS_TOKEN || secrets.SUPABASE_ACCESS_TOKEN }}')),
    True,
)
expect(
    'a demo check that runs something else is caught',
    problems(CHECK, CHECK_TEXT + '      - run: scripts/demo-club-logo.sh upload\n'),
    True,
)

files = sorted(WORKFLOWS.glob('*.yml'))
if not files:
    failed += 1
    print(f'FAIL no workflows found in {WORKFLOWS}')
for path in files:
    expect(f'{path.name} keeps the demo project apart', problems(path.name, path.read_text(encoding='utf-8')), False)

sys.exit(1 if failed else 0)
