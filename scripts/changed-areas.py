#!/usr/bin/env python3
"""Works out which parts of the Tests workflow a push needs (ENG-6; Matt,
19 December 2026).

Everything runs on every push except two groups, which run only when a file
they can see changed:

- browser: the browser smoke tests drive the web build, so they are skipped
  when a push changes only files that never go into it (docs, the database,
  edge functions, scripts, tools, Markdown, other workflows).
- tooling: the tests of the repository's own scripts (the SQL test runner,
  the row count check, the club data export, the first admin code, the
  migration deploy and the demo club reset) run when a script, anything under
  supabase/ outside the edge functions, the assets or a workflow changed.

When in doubt, both run: a push by hand, a first push with nothing to compare,
a comparison GitHub can't give, or 300 or more changed files (where GitHub's
list may be cut short).

Run by the "Tests" workflow, which passes GITHUB_EVENT_NAME, GITHUB_REF_NAME,
GITHUB_SHA, GITHUB_REPOSITORY, GITHUB_TOKEN, BEFORE (the push's previous
commit) and GITHUB_OUTPUT. It writes browser=true|false and tooling=true|false.
"""

import json
import os
import sys
import urllib.request
from fnmatch import fnmatch

# Files that never go into the web build the browser tests drive.
NOT_IN_WEB_BUILD = [
    'docs/*',
    'supabase/*',
    'scripts/*',
    'tools/*',
    '*.md',
    '.github/*',
    '.easignore',
    'LICENSE',
]
# Except the workflow that runs the browser tests.
ALWAYS_BROWSER = ['.github/workflows/tests.yml']

# What the script self-tests read.
TOOLING = [
    'scripts/*',
    'supabase/*',
    'assets/*',
    '.github/*',
]
NOT_TOOLING = ['supabase/functions/*']

ZERO = '0' * 40
LIMIT = 300


def matches(path: str, patterns: list[str]) -> bool:
    return any(fnmatch(path, p) for p in patterns)


def areas(files: list[str] | None) -> dict[str, bool]:
    """Which groups to run for these changed files (None: not known)."""
    if files is None or len(files) >= LIMIT:
        return {'browser': True, 'tooling': True}
    browser = any(
        matches(f, ALWAYS_BROWSER) or not matches(f, NOT_IN_WEB_BUILD) for f in files
    )
    tooling = any(matches(f, TOOLING) and not matches(f, NOT_TOOLING) for f in files)
    return {'browser': browser, 'tooling': tooling}


def base_for(event: str, branch: str, before: str) -> str | None:
    """What to compare the push with, or None to run everything."""
    if event != 'push':
        return None
    if branch == 'main':
        return None if not before or before == ZERO else before
    # A branch: everything it changes since it left main.
    return 'main'


def changed_files(repo: str, base: str, head: str, token: str) -> list[str] | None:
    url = f'https://api.github.com/repos/{repo}/compare/{base}...{head}?per_page=100'
    request = urllib.request.Request(
        url,
        headers={'Authorization': f'Bearer {token}', 'Accept': 'application/vnd.github+json'},
    )
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            data = json.load(response)
    except Exception as error:  # noqa: BLE001 - any failure means run everything
        print(f'Could not compare {base}...{head} ({error}); running everything')
        return None
    files = data.get('files')
    if not isinstance(files, list):
        return None
    return [f['filename'] for f in files]


def main() -> int:
    env = os.environ
    base = base_for(env.get('GITHUB_EVENT_NAME', ''), env.get('GITHUB_REF_NAME', ''), env.get('BEFORE', ''))
    files = None
    if base is not None:
        files = changed_files(env['GITHUB_REPOSITORY'], base, env['GITHUB_SHA'], env.get('GITHUB_TOKEN', ''))
    result = areas(files)
    print(f'{"unknown" if files is None else len(files)} changed files: {result}')
    with open(env['GITHUB_OUTPUT'], 'a', encoding='utf-8') as out:
        for key, value in result.items():
            out.write(f'{key}={"true" if value else "false"}\n')
    return 0


if __name__ == '__main__':
    sys.exit(main())
