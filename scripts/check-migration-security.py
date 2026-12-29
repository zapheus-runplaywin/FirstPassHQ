#!/usr/bin/env python3
"""Flags migration statements that could expose data to the wrong people.

Usage: check-migration-security.py FILE...

Checks each new migration for:
- a new table in public without row level security turned on in the same file
- a new table in public that the same file neither grants nor revokes
  entirely (`revoke all`)
  (Supabase stopped granting new tables to the app's roles on 30 October
  2026, so a table nobody grants can't be reached from the app)
- a new sequence in public, made by `create sequence` or a serial column,
  that no grant or revoke names, on a table the migration grants (inserts
  that need it would fail; identity columns need no grant)
- row level security being turned off
- tables, functions or policies opened to anon or public (signed-out visitors)
- a security definer function without `set search_path`
- a new function that isn't revoked from public and anon in the same file
  (Supabase lets signed-out visitors call new functions otherwise)

There is no label to skip this check: anything it finds should be fixed.
The two exceptions are by name, below: PRE_REQUEST_CHECKS and TOKEN_CALLS.
Exits with status 1 when anything is found.
"""

import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
check_migrations = __import__('check-migrations')
strip = check_migrations.strip

MIGRATIONS = Path(__file__).parent.parent / 'supabase' / 'migrations'

NAME = r'(?:"?\w+"?\.)?"?(\w+)"?'

# PostgREST runs its pre-request check (pgrst.db_pre_request) before every
# request, as the request's own role, signed-out visitors included, so it must
# keep the default right to run for everyone. Only a function that returns
# nothing can be allowed here, so it can't hand data back
# (docs/specs/ai-connector.md, AI-1).
PRE_REQUEST_CHECKS = {'agent_request_guard'}

# A club tablet in selector mode has no sign-in to run a function as: it holds
# a random token, and this one function opens nothing without it (Matt,
# 29 December 2026; docs/specs/selections.md, SEL-37). Only the exact grant
# below is allowed, on its own line, and what it opens is tested in
# supabase/tests/selector-mode.sql.
TOKEN_CALLS = {
    'selector_mode_call':
        'grant execute on function public.selector_mode_call(text, text, jsonb) to anon, authenticated;',
}

RULES = [
    (r'\bdisable\s+row\s+level\s+security\b', 'turns off row level security'),
    (
        r'\bgrant\b[^;]*\bto\b[^;]*\b(anon|public)\b(?!\.)',
        'grants access to signed-out visitors',
    ),
    (
        r'\bcreate\s+policy\b[^;]*\bto\s+[^;]*\b(anon|public)\b(?!\.)',
        'a policy for signed-out visitors',
    ),
]


def line_of(sql: str, pos: int) -> int:
    return sql.count('\n', 0, pos) + 1


def revokes_from_public_and_anon(statement: str) -> bool:
    grantees = re.split(r'\bfrom\b', statement)[-1]
    return bool(re.search(r'\bpublic\b', grantees)) and bool(re.search(r'\banon\b', grantees))


def states_access(sql: str, table: str) -> bool:
    """Whether the migration grants this public table, or revokes all of it
    because the app reaches it only through functions. A partial revoke
    (say of insert, update and delete) doesn't count: it assumes the old
    automatic grants, so on a new project the table would have no access."""
    return grants_table(sql, table) or bool(re.search(
        r'\brevoke\s+all\b[^;]*?\bon\s+(table\s+)?[^;]*?(public\.|"public"\.)"?'
        + re.escape(table) + r'"?(?!\w)[^;]*;',
        sql,
    ))


def states_sequence_access(sql: str, sequence: str) -> bool:
    """Whether a grant or revoke in the migration names this public sequence."""
    return bool(re.search(
        r'\b(grant|revoke)\b[^;]*?\bon\s+sequence\s+[^;]*?(public\.|"public"\.)"?'
        + re.escape(sequence) + r'"?(?!\w)[^;]*;',
        sql,
    ))


def grants_table(sql: str, table: str) -> bool:
    return bool(re.search(
        r'\bgrant\b[^;]*?\bon\s+(table\s+)?[^;]*?(public\.|"public"\.)"?'
        + re.escape(table) + r'"?(?!\w)[^;]*;',
        sql,
    ))


def earlier_functions(path: Path, folder: Path = MIGRATIONS) -> set[str]:
    """Functions created, or renamed into place, by migrations that sort
    before this one. Replacing one keeps the grants and revokes it already has."""
    names: set[str] = set()
    for other in sorted(folder.glob('*.sql')):
        if other.name >= path.name:
            break
        sql = strip(other.read_text(encoding='utf-8')).lower()
        names.update(
            m.group(2)
            for m in re.finditer(r'\bcreate\s+(or\s+replace\s+)?function\s+' + NAME, sql)
        )
        names.update(
            m.group(1)
            for m in re.finditer(r'\balter\s+function\b[^;]*?\brename\s+to\s+"?(\w+)"?', sql)
        )
    return names


def check(path: Path) -> list[tuple[int, str]]:
    original = path.read_text(encoding='utf-8')
    sql = strip(original).lower()
    found = []

    for pattern, why in RULES:
        for match in re.finditer(pattern, sql):
            if match.group(0) + sql[match.end():sql.find(';', match.end()) + 1] in TOKEN_CALLS.values():
                continue
            found.append((line_of(sql, match.start()), why))

    for match in re.finditer(r'\bcreate\s+table\s+(if\s+not\s+exists\s+)?' + NAME, sql):
        table = match.group(2)
        statement_start = sql.rfind(';', 0, match.start()) + 1
        if not re.match(r'\s*create\s+table\s+(if\s+not\s+exists\s+)?(public\.|"public"\.)', sql[statement_start:]):
            continue
        enabled = re.search(
            r'\balter\s+table\s+(if\s+exists\s+)?(only\s+)?(public\.|"public"\.)"?'
            + re.escape(table)
            + r'"?\s+enable\s+row\s+level\s+security\b',
            sql,
        )
        if not enabled:
            found.append((line_of(sql, match.start()), f'{table} has no row level security'))
        if not states_access(sql, table):
            found.append((line_of(sql, match.start()), f'{table} has no grant or revoke'))
        end = sql.find(';', match.end())
        body = sql[match.end():end if end != -1 else len(sql)]
        if grants_table(sql, table):
            for column in re.finditer(r'[(,]\s*"?(\w+)"?\s+(small|big)?serial\b', body):
                sequence = f'{table}_{column.group(1)}_seq'
                if not states_sequence_access(sql, sequence):
                    found.append((line_of(sql, match.start()), f'{sequence} has no grant or revoke'))

    for match in re.finditer(
        r'\bcreate\s+sequence\s+(if\s+not\s+exists\s+)?(public\.|"public"\.)"?(\w+)"?', sql
    ):
        if not states_sequence_access(sql, match.group(3)):
            found.append((line_of(sql, match.start()), f'{match.group(3)} has no grant or revoke'))

    existing = earlier_functions(path, path.parent)
    for match in re.finditer(r'\bcreate\s+(or\s+replace\s+)?function\s+' + NAME, sql):
        name = match.group(2)
        end = sql.find(';', match.end())
        header = sql[match.start():end if end != -1 else len(sql)]
        line = line_of(sql, match.start())
        if 'security definer' in header and not re.search(r'\bset\s+search_path\b', header):
            found.append((line, f'{name} is security definer without set search_path'))
        if re.search(r'\breturns\s+trigger\b', header) or name in existing:
            continue
        if name in PRE_REQUEST_CHECKS and re.search(r'\breturns\s+void\b', header):
            continue
        revokes = [
            m.group(0)
            for m in re.finditer(
                r'\brevoke\s+(execute|all)\b[^;]*\bfunction\s+(public\.)?"?' + re.escape(name)
                + r'\b[^;]*;',
                sql,
            )
        ]
        if name in TOKEN_CALLS and any(re.search(r'\bfrom\s+public\b', r) for r in revokes):
            continue
        if not any(revokes_from_public_and_anon(r) for r in revokes):
            found.append((line, f'{name} is not revoked from public and anon'))

    return sorted(found)


def main(paths: list[str]) -> int:
    count = 0
    for name in paths:
        path = Path(name)
        lines = path.read_text(encoding='utf-8').splitlines()
        for line, why in check(path):
            print(f'{path}:{line}: {why}: {lines[line - 1].strip()}')
            count += 1
    if count:
        print(f'\n{count} statement(s) above could expose data. Fix them before merging.')
        return 1
    print('No security problems found.')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
