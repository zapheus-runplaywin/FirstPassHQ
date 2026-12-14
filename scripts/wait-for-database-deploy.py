#!/usr/bin/env python3
"""Waits for this commit's "Deploy migrations" run before an edge function
deploys (docs/specs/releases-and-environments.md, REL-6; flaw 4 of
docs/architecture/review-2026-12-05.md).

A function and the migration it calls often merge together. Both workflows
start from the same push, so without this the function could reach the
database before the database function it calls exists. Each function
workflow runs this first, then deploys to the test project, then to live.

- No "Deploy migrations" run for this commit (the merge changed no
  migration): go straight on, after a short grace period in case the run is
  still being created.
- A run still going: wait for it, up to WAIT_MINUTES (default 30).
- The newest run finished green: go on. Red, cancelled or timed out: stop,
  so the function isn't deployed against a database that lacks what it
  calls. Fix the database deploy, then run the function workflow by hand.

Reads GITHUB_REPOSITORY, GITHUB_SHA and GITHUB_TOKEN (the job needs
`actions: read`). Tested by scripts/test-wait-for-database-deploy.py."""

import json
import os
import sys
import time
import urllib.request

WORKFLOW = 'deploy-migrations.yml'
GRACE_SECONDS = 60


def decide(runs: list[dict], waited: float, limit: float) -> str:
    """'go', 'wait' or 'stop', from this commit's runs (newest first) and the
    seconds waited so far."""
    if not runs:
        return 'go' if waited >= GRACE_SECONDS else 'wait'
    newest = runs[0]
    if newest.get('status') != 'completed':
        return 'stop' if waited >= limit else 'wait'
    return 'go' if newest.get('conclusion') == 'success' else 'stop'


def fetch(repo: str, sha: str, token: str) -> list[dict]:
    url = f'https://api.github.com/repos/{repo}/actions/workflows/{WORKFLOW}/runs?head_sha={sha}&per_page=20'
    request = urllib.request.Request(url, headers={
        'Authorization': f'Bearer {token}',
        'Accept': 'application/vnd.github+json',
    })
    with urllib.request.urlopen(request, timeout=30) as answer:
        runs = json.load(answer).get('workflow_runs', [])
    return sorted(runs, key=lambda run: run.get('created_at', ''), reverse=True)


def main() -> int:
    repo, sha, token = os.environ['GITHUB_REPOSITORY'], os.environ['GITHUB_SHA'], os.environ['GITHUB_TOKEN']
    limit = float(os.environ.get('WAIT_MINUTES', '30')) * 60
    started = time.monotonic()
    while True:
        runs = fetch(repo, sha, token)
        waited = time.monotonic() - started
        verdict = decide(runs, waited, limit)
        if verdict == 'go':
            print('The database deploy for this commit finished green.' if runs
                  else 'No database deploy for this commit: nothing to wait for.')
            return 0
        if verdict == 'stop':
            newest = runs[0] if runs else {}
            print(f"::error::The database deploy for this commit is {newest.get('conclusion') or 'still running'}"
                  f" ({newest.get('html_url', 'no link')}), so the function was not deployed. Fix the database"
                  ' deploy, then run this workflow by hand.')
            return 1
        print(f'Waiting for the database deploy ({int(waited)} s so far)...', flush=True)
        time.sleep(20)


if __name__ == '__main__':
    sys.exit(main())
