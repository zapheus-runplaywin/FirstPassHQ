#!/usr/bin/env python3
"""Checks that the specifications in docs/specs still point at code, tests,
guide sections and manual features that exist (Matt, 3 December 2026: "These
specs will become the source of truth").

A spec is a Markdown file in docs/specs. Each rule in it is a heading
`### <PREFIX>-<n> <title>` followed by bullet lines:

    - Decided: who decided it, when, and where (required)
    - Code: `path`, `path::text` or `db:function_name` (optional)
    - Tests: the same kinds of reference, `none` for a known gap, or
      `not testable: <reason>` for a rule no test can hold, such as a priority
      (required)
    - Guide: [title](../user-guide.md#anchor) (optional)
    - Manual: `feature-id` from tools/guides/manual.yaml (optional)

This check fails when:
- a referenced file is missing, or a `path::text` file no longer contains the
  text (so renaming or deleting a test the spec relies on fails here, and the
  spec has to be looked at in the same pull request);
- a `db:` function is defined by no migration;
- a guide anchor or a relative link leads nowhere, or a manual feature id is
  not in tools/guides/manual.yaml;
- a rule id is repeated, has another file's prefix, or a rule lacks its
  Decided or Tests line;
- a database test file, edge function or browser test is cited by no spec, so
  a new feature can't arrive without a spec rule;
- a spec is missing from the index in docs/specs/README.md;
- the number of rules with `Tests: none` differs from the count recorded in
  docs/specs/README.md (`<!-- known-gaps: N -->`), so gaps only go down
  deliberately;
- AGENTS.md stops pointing at docs/specs.

Run by the "Tests" workflow; scripts/test-check-specs.py tests it."""

from __future__ import annotations

import re
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

RULE = re.compile(r'^### ([A-Z]+)-(\d+) (\S.*)$')
FIELD = re.compile(r'^- (Decided|Code|Tests|Guide|Manual|Superseded|Why|Not built):\s*(.*)$')
TICKS = re.compile(r'`([^`]+)`')
LINK = re.compile(r'\]\(([^)\s]+)\)')
PREFIX_LINE = re.compile(r'^\*\*Rule prefix:\*\* ([A-Z]+)\s*$', re.M)
GAPS = re.compile(r'<!-- known-gaps: (\d+) -->')

# Every file here must be cited by at least one spec.
MUST_BE_CITED = [
    ('supabase/tests', '*.sql'),
    ('e2e/specs', '*.spec.ts'),
]


def slug(heading: str) -> str:
    """The anchor GitHub gives a Markdown heading."""
    text = heading.strip().lower()
    out = []
    for ch in text:
        if ch in ' -':
            out.append('-')
        elif ch == '_' or ch.isalnum() or unicodedata.category(ch).startswith('L'):
            out.append(ch)
    return ''.join(out)


def anchors(markdown: str) -> set[str]:
    seen: dict[str, int] = {}
    found = set()
    in_code = False
    for line in markdown.splitlines():
        if line.startswith('```'):
            in_code = not in_code
            continue
        if in_code:
            continue
        m = re.match(r'^(#{1,6})\s+(.*?)\s*#*\s*$', line)
        if not m:
            continue
        base = slug(m.group(2))
        n = seen.get(base, 0)
        seen[base] = n + 1
        found.add(base if n == 0 else f'{base}-{n}')
    return found


def manual_ids(root: Path) -> set[str] | None:
    path = root / 'tools' / 'guides' / 'manual.yaml'
    if not path.exists():
        return None
    # Feature and part ids, without needing PyYAML.
    return set(re.findall(r'^\s*-\s+id:\s*([\w-]+)\s*$', path.read_text(encoding='utf-8'), re.M))


def migration_functions(root: Path) -> set[str]:
    names: set[str] = set()
    for path in sorted((root / 'supabase' / 'migrations').glob('*.sql')):
        names.update(re.findall(r'(?i)function\s+public\.([a-z0-9_]+)\s*\(',
                                path.read_text(encoding='utf-8')))
    return names


class Spec:
    def __init__(self, path: Path, root: Path):
        self.path = path
        self.name = path.relative_to(root).as_posix()
        self.text = path.read_text(encoding='utf-8')
        m = PREFIX_LINE.search(self.text)
        self.prefix = m.group(1) if m else None
        self.rules: list[dict] = []
        current = None
        for number, line in enumerate(self.text.splitlines(), 1):
            r = RULE.match(line)
            if r:
                current = {'id': f'{r.group(1)}-{r.group(2)}', 'prefix': r.group(1),
                           'title': r.group(3), 'line': number, 'fields': {}}
                self.rules.append(current)
                continue
            if line.startswith('## ') or line.startswith('### '):
                current = None
                continue
            if current is None:
                continue
            f = FIELD.match(line)
            if f:
                current['fields'].setdefault(f.group(1), []).append((number, f.group(2)))


def check(root: Path = ROOT) -> tuple[list[str], dict]:
    problems: list[str] = []
    specs_dir = root / 'docs' / 'specs'
    readme = specs_dir / 'README.md'
    if not readme.exists():
        return [f'{readme.relative_to(root)} is missing'], {}
    guide_path = root / 'docs' / 'user-guide.md'
    guide_anchors = anchors(guide_path.read_text(encoding='utf-8')) if guide_path.exists() else set()
    functions = migration_functions(root)
    manual = manual_ids(root)
    specs = [Spec(p, root) for p in sorted(specs_dir.glob('*.md')) if p.name != 'README.md']
    cited: set[str] = set()
    ids: dict[str, str] = {}
    gaps = 0
    rules = 0

    def ref_ok(where: str, ref: str) -> None:
        ref = ref.strip()
        if ref.startswith('db:'):
            name = ref[3:]
            if name not in functions:
                problems.append(f'{where}: no migration defines function public.{name}')
            return
        path, _, text = ref.partition('::')
        if '/' not in path and not (root / path).exists():
            problems.append(f'{where}: `{ref}` is not a repository path, `path::text` or `db:function`')
            return
        target = root / path
        if not target.exists():
            problems.append(f'{where}: {path} does not exist')
            return
        cited.add(Path(path).as_posix().rstrip('/'))
        if text:
            if target.is_dir():
                problems.append(f'{where}: {path} is a folder, so it can\'t contain "{text}"')
            elif text not in target.read_text(encoding='utf-8', errors='replace'):
                problems.append(f'{where}: {path} no longer contains "{text}"')

    for spec in [*specs, None]:
        doc = spec.text if spec else readme.read_text(encoding='utf-8')
        name = spec.name if spec else readme.relative_to(root).as_posix()
        base = spec.path.parent if spec else readme.parent
        for number, line in enumerate(doc.splitlines(), 1):
            for target in LINK.findall(line):
                if re.match(r'^[a-z]+:', target) or target.startswith('#'):
                    continue
                file_part, _, anchor = target.partition('#')
                resolved = (base / file_part).resolve()
                if not resolved.exists():
                    problems.append(f'{name}:{number}: link to {file_part} leads nowhere')
                    continue
                if anchor and resolved == guide_path.resolve() and anchor not in guide_anchors:
                    problems.append(f'{name}:{number}: the user guide has no heading #{anchor}')
                try:
                    cited.add(resolved.relative_to(root.resolve()).as_posix())
                except ValueError:
                    pass
        if spec is None:
            continue
        if spec.prefix is None:
            problems.append(f'{name}: has no "**Rule prefix:** XXX" line')
        for heading in ('## Intent', '## Rules'):
            if not re.search('^' + re.escape(heading) + r'\s*$', spec.text, re.M):
                problems.append(f'{name}: has no "{heading}" section')
        if not spec.rules:
            problems.append(f'{name}: has no rules')
        for rule in spec.rules:
            rules += 1
            where = f'{name}:{rule["line"]} {rule["id"]}'
            if rule['id'] in ids:
                problems.append(f'{where}: id already used in {ids[rule["id"]]}')
            ids[rule['id']] = name
            if spec.prefix and rule['prefix'] != spec.prefix:
                problems.append(f'{where}: prefix should be {spec.prefix}')
            fields = rule['fields']
            if 'Decided' not in fields:
                problems.append(f'{where}: has no "- Decided:" line')
            if 'Tests' not in fields:
                problems.append(f'{where}: has no "- Tests:" line')
            for kind in ('Code', 'Tests'):
                for number, value in fields.get(kind, []):
                    refs = TICKS.findall(value)
                    if kind == 'Tests' and value.lower().startswith('not testable'):
                        # A rule about priorities or how people work, which no test can hold.
                        if refs:
                            problems.append(f'{name}:{number} {rule["id"]}: "Tests: not testable" lists tests')
                        if not value[len('not testable'):].strip(' :,-'):
                            problems.append(f'{name}:{number} {rule["id"]}: "Tests: not testable" needs a reason')
                        continue
                    if kind == 'Tests' and value.lower().startswith('none'):
                        gaps += 1
                        if refs:
                            problems.append(f'{name}:{number} {rule["id"]}: "Tests: none" lists tests')
                        continue
                    if not refs:
                        problems.append(f'{name}:{number} {rule["id"]}: {kind} line names nothing in backticks')
                    for ref in refs:
                        ref_ok(f'{name}:{number} {rule["id"]}', ref)
            for number, value in fields.get('Manual', []):
                if manual is None:
                    problems.append(f'{name}:{number} {rule["id"]}: tools/guides/manual.yaml is missing')
                    continue
                for ref in TICKS.findall(value):
                    if ref not in manual:
                        problems.append(f'{name}:{number} {rule["id"]}: manual.yaml has no feature "{ref}"')
            for number, value in fields.get('Guide', []):
                if '../user-guide.md#' not in value:
                    problems.append(f'{name}:{number} {rule["id"]}: Guide line has no link to a user guide heading')

    readme_text = readme.read_text(encoding='utf-8')
    for spec in specs:
        if f']({spec.path.name})' not in readme_text:
            problems.append(f'{spec.name} is not in the index in docs/specs/README.md')

    for folder, pattern in MUST_BE_CITED:
        for path in sorted((root / folder).glob(pattern)):
            rel = path.relative_to(root).as_posix()
            if rel not in cited:
                problems.append(f'{rel} is cited by no spec: add it to the rule it tests')
    functions_dir = root / 'supabase' / 'functions'
    if functions_dir.exists():
        for path in sorted(p for p in functions_dir.iterdir() if p.is_dir() and not p.name.startswith(('.', '_'))):
            rel = path.relative_to(root).as_posix()
            if not any(c == rel or c.startswith(rel + '/') for c in cited):
                problems.append(f'{rel} is cited by no spec: add it to the rule it carries out')

    m = GAPS.search(readme.read_text(encoding='utf-8'))
    if not m:
        problems.append('docs/specs/README.md has no "<!-- known-gaps: N -->" count')
    elif int(m.group(1)) != gaps:
        problems.append(f'docs/specs/README.md records {m.group(1)} known gaps but the specs have {gaps} '
                        '"Tests: none" rules: update the count (it should only go down)')

    agents = root / 'AGENTS.md'
    if not agents.exists() or 'docs/specs/' not in agents.read_text(encoding='utf-8'):
        problems.append('AGENTS.md must point at docs/specs/')

    return problems, {'specs': len(specs), 'rules': rules, 'gaps': gaps}


def main() -> None:
    problems, counts = check(ROOT)
    for p in problems:
        print('FAIL ' + p)
    if problems:
        sys.exit(f'{len(problems)} spec problem(s). See docs/specs/README.md, "Changing a spec".')
    print(f'PASS {counts["specs"]} specs, {counts["rules"]} rules, {counts["gaps"]} known gaps: '
          'every reference leads somewhere')


if __name__ == '__main__':
    main()
