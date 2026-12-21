#!/usr/bin/env python3
"""Works out the mutation score of several Stryker reports together.

The "Mutation tests" workflow runs the files in `mutate` (stryker.config.json)
as separate parts, each writing its own reports/mutation/mutation.json. This
reads them all and fails (exit 1) when:

- the score of all of them together is below `thresholds.break`, or
- a file in `mutate` is in no report, so a part was lost or a new file was
  left out of the workflow's parts.

The score is Stryker's own: changes the tests caught (killed or timed out)
over the changes that count (those plus survived and not covered). Ignored
changes and ones that didn't compile or crashed don't count.

  python3 scripts/mutation-score.py reports/*/mutation.json

scripts/test-mutation-workflow.py tests it."""

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CAUGHT = {'Killed', 'Timeout'}
MISSED = {'Survived', 'NoCoverage'}


def tally(reports: list[dict]) -> dict[str, dict[str, int]]:
    """Counts of each status for each file, over every report."""
    files: dict[str, dict[str, int]] = {}
    for report in reports:
        for name, data in (report.get('files') or {}).items():
            counts = files.setdefault(name, {})
            for mutant in data.get('mutants') or []:
                status = mutant.get('status', '')
                counts[status] = counts.get(status, 0) + 1
    return files


def score(files: dict[str, dict[str, int]]) -> float | None:
    caught = sum(n for c in files.values() for s, n in c.items() if s in CAUGHT)
    missed = sum(n for c in files.values() for s, n in c.items() if s in MISSED)
    if caught + missed == 0:
        return None
    return 100 * caught / (caught + missed)


def problems(reports: list[dict], config: dict) -> tuple[list[str], list[str]]:
    """Lines to print, and what fails the run."""
    files = tally(reports)
    lines, found = [], []
    for name in sorted(files):
        c = files[name]
        file_score = score({name: c})
        shown = 'n/a' if file_score is None else f'{file_score:.2f}%'
        survived = c.get('Survived', 0) + c.get('NoCoverage', 0)
        lines.append(f'{name}: {shown} ({survived} not caught of {sum(c.values())} changes)')
    for name in config.get('mutate') or []:
        if name not in files:
            found.append(f'{name} is in `mutate` but in no report: is it in a part of the workflow?')
    floor = (config.get('thresholds') or {}).get('break')
    total = score(files)
    if total is None:
        found.append('no changes that count were found in the reports')
    else:
        lines.append(f'All parts together: {total:.2f}% (floor {floor}%)')
        if floor is not None and total < floor:
            found.append(f'the mutation score {total:.2f}% is below the floor of {floor}%')
    return lines, found


def main(argv: list[str]) -> int:
    if not argv:
        print('usage: mutation-score.py <mutation.json> ...', file=sys.stderr)
        return 2
    config = json.loads((ROOT / 'stryker.config.json').read_text())
    reports = [json.loads(Path(p).read_text()) for p in argv]
    lines, found = problems(reports, config)
    print('\n'.join(lines))
    for f in found:
        print(f'::error::{f}')
    return 1 if found else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
