#!/usr/bin/env python3
"""Tests scripts/check-specs.py, the check that keeps the specifications in
docs/specs joined to the code, tests, user guide and manual they point at
(docs/specs/README.md).

Builds a small repository in a temporary folder with one spec that passes,
then breaks it one way at a time and checks each break is caught: a renamed
file, a renamed test, a database function no migration defines, a guide
heading or manual feature that's gone, a rule without its Decided or Tests
line, a repeated id, an uncited test file, browser test or edge function, a
spec missing from the index, a known-gaps count that's wrong, and AGENTS.md
no longer pointing at the specs. Run by the "Tests" workflow."""

import importlib.util
import shutil
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('check_specs', HERE / 'check-specs.py')
check_specs = importlib.util.module_from_spec(spec)
spec.loader.exec_module(check_specs)

failures = []


def check(ok, message):
    print(('PASS ' if ok else 'FAIL ') + message)
    if not ok:
        failures.append(message)


RULES = """# Sample

**Rule prefix:** SAM

## Intent

What the sample area is for.

## Rules

### SAM-1 A child is locked until a parent is linked
The rule.
- Decided: Matt, 3 December 2026 (#1)
- Code: `src/lib/locks.ts::isLocked`, `db:is_locked`
- Tests: `src/lib/__tests__/locks.test.ts::locks a child with no parent`, `supabase/tests/locks.sql::a locked child sees nothing`, `e2e/specs/locked.spec.ts`, `supabase/functions/notify`
- Guide: [Locked children](../user-guide.md#locked-children)
- Manual: `locked-until-linked`

### SAM-2 A gap we know about
The rule.
- Decided: Matt, 3 December 2026 (#2)
- Tests: none yet
"""

FILES = {
    'docs/specs/README.md': '# Specifications\n\n<!-- known-gaps: 1 -->\n\n| [sample.md](sample.md) | SAM |\n',
    'docs/specs/sample.md': RULES,
    'docs/user-guide.md': '# Guide\n\n## Locked children\n\nText.\n',
    'tools/guides/manual.yaml': 'parts:\n  - id: safety\n    features:\n      - id: locked-until-linked\n',
    'supabase/migrations/20260101000000_locks.sql': 'create or replace function public.is_locked(p uuid)\nreturns boolean language sql as $$ select true $$;\n',
    'supabase/tests/locks.sql': "select pg_temp.ok('a locked child sees nothing', true, true);\n",
    'supabase/functions/notify/index.ts': 'export {};\n',
    'e2e/specs/locked.spec.ts': "test('a locked child', () => {});\n",
    'src/lib/locks.ts': 'export function isLocked() { return true; }\n',
    'src/lib/__tests__/locks.test.ts': "it('locks a child with no parent', () => {});\n",
    'AGENTS.md': 'Read the specs in `docs/specs/` before changing an area.\n',
}


def build(folder: Path, changes=None) -> Path:
    root = folder / 'repo'
    if root.exists():
        shutil.rmtree(root)
    files = dict(FILES)
    files.update(changes or {})
    for name, text in files.items():
        if text is None:
            continue
        path = root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding='utf-8')
    return root


def problems(folder: Path, changes=None) -> list[str]:
    return check_specs.check(build(folder, changes))[0]


def caught(folder: Path, changes, *words) -> bool:
    found = problems(folder, changes)
    return any(all(w in p for w in words) for p in found)


with tempfile.TemporaryDirectory() as tmp:
    t = Path(tmp)

    found, counts = check_specs.check(build(t))
    check(found == [], 'a spec whose every reference leads somewhere passes' + (f' (got {found})' if found else ''))
    check(counts == {'specs': 1, 'rules': 2, 'gaps': 1}, 'counts the specs, rules and known gaps')

    # References that stop leading anywhere.
    check(caught(t, {'src/lib/locks.ts': None}, 'src/lib/locks.ts does not exist'),
          'a file the spec names that was renamed or deleted')
    check(caught(t, {'src/lib/__tests__/locks.test.ts': "it('locks a child', () => {});\n"},
                 'no longer contains "locks a child with no parent"'),
          'a test the spec names that was renamed')
    check(caught(t, {'supabase/migrations/20260101000000_locks.sql': '-- nothing\n'},
                 'no migration defines function public.is_locked'),
          'a database function no migration defines')
    check(caught(t, {'docs/user-guide.md': '# Guide\n\n## Locked members\n'},
                 'the user guide has no heading #locked-children'),
          'a guide heading that was renamed')
    check(caught(t, {'tools/guides/manual.yaml': 'parts:\n  - id: safety\n'},
                 'manual.yaml has no feature "locked-until-linked"'),
          'a manual feature that was removed')
    check(caught(t, {'docs/specs/sample.md': RULES.replace('- Code: `src/lib/locks.ts::isLocked`, `db:is_locked`', '- Code: src/lib/locks.ts')},
                 'Code line names nothing in backticks'),
          'a Code line without a reference in backticks')

    # Rules that are incomplete or clash.
    check(caught(t, {'docs/specs/sample.md': RULES.replace('- Decided: Matt, 3 December 2026 (#1)\n', '')},
                 'SAM-1', 'has no "- Decided:" line'),
          'a rule without its Decided line')
    check(caught(t, {'docs/specs/sample.md': RULES.replace('- Tests: none yet\n', '')},
                 'SAM-2', 'has no "- Tests:" line'),
          'a rule without its Tests line')
    check(caught(t, {'docs/specs/sample.md': RULES.replace('### SAM-2', '### SAM-1')},
                 'SAM-1', 'id already used'),
          'a rule id used twice')
    check(caught(t, {'docs/specs/sample.md': RULES.replace('### SAM-2', '### OTH-2')},
                 'prefix should be SAM'),
          'a rule with another spec\'s prefix')
    check(caught(t, {'docs/specs/sample.md': RULES.replace('**Rule prefix:** SAM\n', '')},
                 'has no "**Rule prefix:** XXX" line'),
          'a spec without its prefix line')
    check(caught(t, {'docs/specs/sample.md': RULES.replace('## Intent\n', '')},
                 'has no "## Intent" section'),
          'a spec without its intent')

    # Things that must be cited by a spec.
    check(caught(t, {'supabase/tests/new-feature.sql': 'select 1;\n'},
                 'supabase/tests/new-feature.sql is cited by no spec'),
          'a new database test file no spec cites')
    check(caught(t, {'e2e/specs/new.spec.ts': 'test("x", () => {});\n'},
                 'e2e/specs/new.spec.ts is cited by no spec'),
          'a new browser test no spec cites')
    check(caught(t, {'supabase/functions/new-fn/index.ts': 'export {};\n'},
                 'supabase/functions/new-fn is cited by no spec'),
          'a new edge function no spec cites')
    check(caught(t, {'docs/specs/other.md': RULES.replace('SAM', 'OTH').replace('# Sample', '# Other')},
                 'docs/specs/other.md is not in the index'),
          'a new spec missing from the index')

    # Known gaps only change on purpose.
    check(caught(t, {'docs/specs/README.md': FILES['docs/specs/README.md'].replace('known-gaps: 1', 'known-gaps: 0')},
                 'records 0 known gaps but the specs have 1'),
          'a new "Tests: none" without raising the known-gaps count')
    check(caught(t, {'docs/specs/sample.md': RULES.replace('- Tests: none yet', '- Tests: `supabase/tests/locks.sql`')},
                 'records 1 known gaps but the specs have 0'),
          'a closed gap without lowering the count')
    check(caught(t, {'docs/specs/sample.md': RULES.replace('- Tests: none yet', '- Tests: none, `x.ts`')},
                 '"Tests: none" lists tests'),
          '"Tests: none" that also lists tests')

    check(problems(t, {'docs/specs/sample.md': RULES.replace('- Tests: none yet', '- Tests: not testable: a priority, not a behaviour'),
                       'docs/specs/README.md': FILES['docs/specs/README.md'].replace('known-gaps: 1', 'known-gaps: 0')}) == [],
          'a rule no test can hold, with its reason, is not a gap')
    check(caught(t, {'docs/specs/sample.md': RULES.replace('- Tests: none yet', '- Tests: not testable'),
                     'docs/specs/README.md': FILES['docs/specs/README.md'].replace('known-gaps: 1', 'known-gaps: 0')},
                 '"Tests: not testable" needs a reason'),
          '"Tests: not testable" without a reason')

    # Links and the pointer from AGENTS.md.
    check(caught(t, {'docs/specs/sample.md': RULES + '\nSee [the plan](plan.md).\n'},
                 'link to plan.md leads nowhere'),
          'a link to a file that isn\'t there')
    check(caught(t, {'AGENTS.md': 'Nothing about specs.\n'}, 'AGENTS.md must point at docs/specs/'),
          'AGENTS.md no longer pointing at the specs')

# The repository's own specs pass.
own, counts = check_specs.check(HERE.parent)
check(own == [], f'the repository\'s own specs pass ({counts.get("specs", 0)} specs, {counts.get("rules", 0)} rules)'
      + (f': {own[:5]}' if own else ''))

if failures:
    sys.exit(f'{len(failures)} spec check test(s) failed')
print('All spec check tests passed')
