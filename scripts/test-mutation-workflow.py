#!/usr/bin/env python3
"""Checks the "Mutation tests" workflow (.github/workflows/mutation-tests.yml)
and scripts/mutation-score.py, which judges its parts together:

- it only runs by hand (workflow_dispatch), never on a push, pull request or
  schedule (docs/specs/engineering-rules.md, ENG-7);
- its parts name every file in `mutate` in stryker.config.json exactly once,
  so no file is left out and none is tested twice;
- each part keeps its own incremental results as an artifact that any branch
  can read, starts from the newest one, and never uses the Actions cache
  (which other branches can't read and GitHub empties after 7 days unread,
  so every run was a full run and the 21 December 2026 run hit its limit);
- the score job runs after the parts and judges them with mutation-score.py;
- mutation-score.py fails below the floor and when a file has no report.

Run by the "Tests" workflow."""

import importlib.util
import json
import sys
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent.parent
WORKFLOW = ROOT / '.github' / 'workflows' / 'mutation-tests.yml'

spec = importlib.util.spec_from_file_location('mutation_score', ROOT / 'scripts' / 'mutation-score.py')
mutation_score = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mutation_score)


def triggers(data: dict) -> dict:
    # PyYAML reads the key `on` as True.
    on = data.get('on', data.get(True))
    if isinstance(on, str):
        on = {on: None}
    if isinstance(on, list):
        on = {name: None for name in on}
    return on or {}


def workflow_problems(text: str, config: dict) -> list[str]:
    found = []
    data = yaml.safe_load(text) or {}
    on = triggers(data)
    if set(on) != {'workflow_dispatch'}:
        found.append(f'Mutation tests must only run by hand, found triggers {sorted(map(str, on))}')

    jobs = data.get('jobs') or {}
    parts_job = jobs.get('mutation') or {}
    include = ((parts_job.get('strategy') or {}).get('matrix') or {}).get('include') or []
    if not include:
        found.append('the mutation job must list its parts under strategy.matrix.include')
    if (parts_job.get('strategy') or {}).get('fail-fast', True):
        found.append('fail-fast must be off, so one part failing keeps the others running and their results')

    named: dict[str, int] = {}
    part_names = []
    for part in include:
        part_names.append(part.get('part'))
        for name in str(part.get('mutate', '')).split(','):
            if name.strip():
                named[name.strip()] = named.get(name.strip(), 0) + 1
    if len(set(part_names)) != len(part_names) or None in part_names:
        found.append('every part needs its own name')
    for name in config.get('mutate') or []:
        if named.get(name, 0) == 0:
            found.append(f'{name} is in `mutate` but in no part of the workflow')
        elif named[name] > 1:
            found.append(f'{name} is in more than one part')
    for name in named:
        if name not in (config.get('mutate') or []):
            found.append(f'{name} is in a part but not in `mutate` in stryker.config.json')

    env = parts_job.get('env') or {}
    if '${{ matrix.part }}' not in str(env.get('INCREMENTAL', '')):
        found.append('each part must keep its own incremental file, named for the part')
    if '${{ matrix.part }}' not in str(env.get('RESULTS', '')):
        found.append('each part must keep its results under an artifact named for the part')

    steps = parts_job.get('steps') or []
    runs = [str(s.get('run', '')) for s in steps]
    uses = [str(s.get('uses', '')) for s in steps]
    if any('actions/cache' in u for u in uses):
        found.append('results must not go in the Actions cache: other branches cannot read it and it empties after 7 days')
    if not any('actions/artifacts?name=$RESULTS' in r and 'expired' in r for r in runs):
        found.append("each part must start from the newest unexpired artifact of that part's results")
    if not any('stryker run' in r and '--mutate "$MUTATE"' in r and '--incrementalFile "$INCREMENTAL"' in r for r in runs):
        found.append('each part must run Stryker on its own files with its own incremental file')
    keep = [s for s in steps if 'upload-artifact' in str(s.get('uses', ''))
            and (s.get('with') or {}).get('name') == '${{ env.RESULTS }}']
    if not keep:
        found.append("each part must upload its incremental results as an artifact")
    elif (keep[0].get('with') or {}).get('retention-days') != 90:
        found.append('the results must be kept for 90 days')

    score_job = jobs.get('score') or {}
    if score_job.get('needs') != 'mutation':
        found.append('the score job must wait for every part')
    if not any('scripts/mutation-score.py' in str(s.get('run', '')) for s in score_job.get('steps') or []):
        found.append('the score job must judge all the parts together with scripts/mutation-score.py')
    return found


def report(files: dict[str, list[str]]) -> dict:
    return {'files': {name: {'mutants': [{'status': s} for s in statuses]}
                      for name, statuses in files.items()}}


def score_cases() -> list[str]:
    found = []
    config = {'mutate': ['a.ts', 'b.ts'], 'thresholds': {'break': 95}}

    # 19 caught of 20 in a.ts and 20 of 20 in b.ts: 97.5% together, though a.ts
    # alone is 95%. Ignored and crashed changes don't count.
    good = [report({'a.ts': ['Killed'] * 18 + ['Timeout', 'Survived', 'Ignored', 'RuntimeError']}),
            report({'b.ts': ['Killed'] * 20})]
    lines, problems = mutation_score.problems(good, config)
    if problems:
        found.append(f'a passing pair of parts failed: {problems}')
    if not any('97.50%' in line for line in lines):
        found.append(f'the score of both parts together should be 97.50%: {lines}')

    # Below the floor together.
    bad = [report({'a.ts': ['Killed'] * 18 + ['Survived', 'NoCoverage']}),
           report({'b.ts': ['Killed'] * 17 + ['Survived'] * 3})]
    _, problems = mutation_score.problems(bad, config)
    if not any('below the floor' in p for p in problems):
        found.append('a score of 87.5% must fail against a floor of 95%')

    # A part's report is missing.
    _, problems = mutation_score.problems([report({'a.ts': ['Killed'] * 20})], config)
    if not any('b.ts' in p for p in problems):
        found.append('a file with no report must fail the run')

    # No reports at all.
    _, problems = mutation_score.problems([], config)
    if not problems:
        found.append('no reports at all must fail the run')
    return found


def main() -> int:
    config = json.loads((ROOT / 'stryker.config.json').read_text())
    text = WORKFLOW.read_text()
    found = [f'mutation-tests.yml: {p}' for p in workflow_problems(text, config)]

    # The checks must catch broken workflows.
    data = yaml.safe_load(text)
    broken = {
        'a push trigger': text.replace('on:\n  workflow_dispatch:', 'on:\n  workflow_dispatch:\n  push:'),
        'a file left out': text.replace(',src/lib/record-access.ts', ''),
        'a file in two parts': text.replace('mutate: src/lib/safety.ts', 'mutate: src/lib/safety.ts,src/lib/roles.ts'),
        'the Actions cache': text.replace(
            '      - run: npm ci --no-audit --no-fund',
            '      - run: npm ci --no-audit --no-fund\n      - uses: actions/cache/restore@v6', 1),
        'one shared incremental file': text.replace(
            'INCREMENTAL: reports/stryker-incremental-${{ matrix.part }}.json',
            'INCREMENTAL: reports/stryker-incremental.json'),
        'no score job': yaml.safe_dump({**data, 'jobs': {'mutation': data['jobs']['mutation']}}),
    }
    for what, changed in broken.items():
        if changed == text:
            found.append(f'the broken case "{what}" did not change the workflow; update this test')
        elif not workflow_problems(changed, config):
            found.append(f'a workflow with {what} was not caught')

    found += score_cases()

    for f in found:
        print(f'FAIL {f}')
    if found:
        return 1
    print('PASS the Mutation tests workflow runs by hand, in parts that cover every file once, '
          'keeps each part\'s results for 90 days and judges the parts together')
    return 0


if __name__ == '__main__':
    sys.exit(main())
