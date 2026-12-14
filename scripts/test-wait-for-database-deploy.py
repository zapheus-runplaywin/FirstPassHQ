#!/usr/bin/env python3
"""Tests scripts/wait-for-database-deploy.py's decision, and that every edge
function workflow waits for the database deploy, then deploys to the test
project, then to live (REL-6; flaw 4 of docs/architecture/review-2026-12-05.md).
Run by the "Tests" workflow."""

import importlib.util
import sys
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('wait', ROOT / 'scripts' / 'wait-for-database-deploy.py')
wait = importlib.util.module_from_spec(spec)
spec.loader.exec_module(wait)

FUNCTION_WORKFLOWS = {
    'playhq': 'playhq-function.yml',
    'purge-expired-injuries': 'purge-expired-injuries.yml',
    'revoke-apple': 'revoke-apple-function.yml',
    'game-stats': 'game-stats-function.yml',
    'calendar-feed': 'calendar-feed-function.yml',
    'hq-mcp': 'hq-mcp-function.yml',
}


def needs(job: dict) -> list[str]:
    value = job.get('needs') or []
    return [value] if isinstance(value, str) else list(value)


def order_problems(workflow: str, text: str) -> list[str]:
    jobs = (yaml.safe_load(text) or {}).get('jobs') or {}
    problems = []
    first = jobs.get('database-first')
    if not first:
        return [f'{workflow} has no database-first job']
    if 'wait-for-database-deploy.py' not in str(first.get('steps')):
        problems.append(f'{workflow}: database-first does not wait for the database deploy')
    if (first.get('permissions') or {}).get('actions') != 'read':
        problems.append(f'{workflow}: database-first needs actions: read')
    if 'database-first' not in needs(jobs.get('deploy-test') or {}):
        problems.append(f'{workflow}: the test deploy must wait for database-first')
    if 'deploy-test' not in needs(jobs.get('deploy') or {}):
        problems.append(f'{workflow}: the live deploy must wait for the test deploy')
    if 'deploy-test-clubs' in jobs and 'database-first' not in needs(jobs['deploy-test-clubs']):
        problems.append(f'{workflow}: the test clubs deploy must wait for database-first')
    return problems


def main() -> int:
    failures = []

    def check(name: str, ok: bool) -> None:
        print(('PASS' if ok else 'FAIL') + ': ' + name)
        if not ok:
            failures.append(name)

    green = {'status': 'completed', 'conclusion': 'success'}
    red = {'status': 'completed', 'conclusion': 'failure'}
    running = {'status': 'in_progress', 'conclusion': None}
    check('goes on when this commit has no database deploy, after the grace period',
          wait.decide([], 61, 1800) == 'go')
    check('waits a moment in case the database deploy is still being created',
          wait.decide([], 5, 1800) == 'wait')
    check('waits while the database deploy runs', wait.decide([running], 100, 1800) == 'wait')
    check('goes on once the database deploy is green', wait.decide([green], 100, 1800) == 'go')
    check('stops when the database deploy failed', wait.decide([red], 100, 1800) == 'stop')
    check('stops when the database deploy was cancelled',
          wait.decide([{'status': 'completed', 'conclusion': 'cancelled'}], 100, 1800) == 'stop')
    check('stops when the database deploy takes too long', wait.decide([running], 1801, 1800) == 'stop')
    check('the newest run decides: a green rerun after a red run goes on',
          wait.decide([green, red], 100, 1800) == 'go')

    functions = sorted(p.name for p in (ROOT / 'supabase' / 'functions').iterdir() if p.is_dir())
    check('every edge function is listed here', functions == sorted(FUNCTION_WORKFLOWS))
    for function, workflow in FUNCTION_WORKFLOWS.items():
        problems = order_problems(workflow, (ROOT / '.github' / 'workflows' / workflow).read_text())
        for problem in problems or ['']:
            check(problem or f'{workflow}: database deploy, then test, then live', not problem)

    side_by_side = """jobs:
  database-first:
    permissions: {actions: read}
    steps: [{run: python3 scripts/wait-for-database-deploy.py}]
  deploy-test:
    needs: database-first
  deploy: {}
"""
    check('catches live and test deploying side by side', bool(order_problems('x.yml', side_by_side)))
    check('catches a workflow that does not wait for the database',
          bool(order_problems('x.yml', 'jobs:\n  deploy-test: {}\n  deploy:\n    needs: deploy-test\n')))

    tests = (ROOT / '.github' / 'workflows' / 'tests.yml').read_text()
    check('Tests type-checks every edge function', 'supabase/functions/*/index.ts' in tests)

    print(f'\n{len(failures)} failed' if failures else '\nAll passed')
    return 1 if failures else 0


if __name__ == '__main__':
    sys.exit(main())
