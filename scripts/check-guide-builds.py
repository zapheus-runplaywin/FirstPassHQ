#!/usr/bin/env python3
"""Checks the user guide still builds into the role guides and the product
manual (docs/specs/docs-and-pdfs.md, DOC-3 and DOC-4).

The PDFs are built from docs/user-guide.md and tools/guides/manual.yaml by the
builders in tools/guides/. A role guide's build stops when a passage it trims
for that role has changed, or a screen the guide shows is missing, so a guide
change that would break the next PDF build fails here, on the branch, instead
of weeks later at the rebuild. This builds the
ten role guides and manual as HTML (no printing, so it needs no browser), and
checks every screen the guide shows exists, has a width and is at most 1400 px
tall, so the guide prints cleanly (AGENTS.md, "User guide").

There is one guide and one set of screens, in FirstPass HQ's own look with a
made-up club, so no real club is named in it (Matt, 24 December 2026).

Needs Python's markdown, pyyaml and Pillow."""

import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
GUIDES = ROOT / 'tools' / 'guides'
ROLES = ['athletes', 'guardians', 'coaches', 'managers', 'committee', 'physios',
         'guests', 'statisticians', 'temporary-helpers', 'admins']
failures = []


def check(ok, message, detail=''):
    print(('PASS ' if ok else 'FAIL ') + message + (f': {detail}' if detail and not ok else ''))
    if not ok:
        failures.append(message)


guide = (ROOT / 'docs' / 'user-guide.md').read_text()
tags = re.findall(r'<img\b[^>]*>', guide)
check(len(tags) > 400, 'the guide shows its screens with <img> tags', f'{len(tags)} found')
missing, unsized, tall, absolute = [], [], [], []
for tag in tags:
    src = re.search(r'src="([^"]+)"', tag)
    if not src:
        missing.append(tag[:60])
        continue
    path = src.group(1)
    if path.startswith(('/', 'http:', 'https:')):
        absolute.append(path)
        continue
    if not re.search(r'\bwidth="\d+"', tag):
        unsized.append(path)
    file = ROOT / 'docs' / path
    if not file.is_file():
        missing.append(path)
        continue
    if Image.open(file).size[1] > 1400:
        tall.append(path)
check(not missing, 'every screen the guide shows is in docs/user-guide/', ', '.join(missing[:10]))
check(not absolute, 'every screen is a relative path, so the guide prints anywhere', ', '.join(absolute[:10]))
check(not unsized, 'every screen has a width', ', '.join(unsized[:10]))
check(not tall, 'every screen is at most 1400 px tall', ', '.join(tall[:10]))

# A row of a table that runs on to a second line becomes a row of its own, in the wrong column.
lines, broken, fenced, columns = guide.split('\n'), [], False, 0
for number, line in enumerate(lines, 1):
    if line.startswith('```'):
        fenced = not fenced
    if fenced or not line.startswith('|'):
        if columns and line.strip():
            broken.append(f'line {number}')
        columns = 0
        continue
    cells = len(re.split(r'(?<!\\)\|', line.strip()))
    columns = columns or cells
    if cells != columns or not line.rstrip().endswith('|'):
        broken.append(f'line {number}')
check(not broken, 'every row of a table is on one line, with a cell for each column', ', '.join(broken[:10]))

texts = {name: (ROOT / name).read_text() for name in (
    'docs/user-guide.md', 'tools/guides/manual.yaml', 'tools/guides/build-problems-brochure.py',
    'tools/guides/build-role-guide.py', 'tools/guides/cardstyle.py')}
named = sorted(f'{club} in {name}' for name, text in texts.items()
               for club in ('Thunder', 'THUNDER', 'Warriors') if club in text)
check(not named, 'no real club is named in the guide, the manual or the brochure', ', '.join(named))

with tempfile.TemporaryDirectory() as out:
    env = dict(os.environ, BUILD_REF='HEAD', GUIDE_CHECK='1')
    for role in ROLES:
        run = subprocess.run(
            [sys.executable, 'build-role-guide.py', str(ROOT), str(ROOT / 'docs' / 'user-guide'),
             os.path.join(out, role)],
            cwd=GUIDES, env=dict(env, ROLE=role), capture_output=True, text=True)
        built = run.returncode == 0 and os.path.isfile(os.path.join(out, role, 'body.html'))
        check(built, f'the {role} guide builds', (run.stderr or run.stdout).strip()[-600:])
    run = subprocess.run(
        [sys.executable, 'build-manual.py', str(ROOT), str(ROOT / 'docs' / 'user-guide'),
         os.path.join(out, 'manual')],
        cwd=GUIDES, env=env, capture_output=True, text=True)
    check(run.returncode == 0, 'the product manual builds', (run.stderr or run.stdout).strip()[-600:])

if failures:
    sys.exit(f'{len(failures)} guide build check(s) failed')
print('All guide build checks passed')
