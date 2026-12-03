#!/usr/bin/env python3
"""Checks the user guide still builds into the role guides and the product
manual (docs/specs/docs-and-pdfs.md, DOC-3 and DOC-4).

The PDFs are built from docs/user-guide.md and tools/guides/manual.yaml by the
builders in tools/guides/. A role guide's build stops when a passage it trims
for that role has changed, or a screen the guide shows is missing, so a guide
change that would break the next PDF build fails here, on the branch, instead
of weeks later at the rebuild. This builds the West Coast Thunder edition's
ten role guides and manual as HTML (no printing, so it needs no browser), and
checks every screen the guide shows exists, has a width and is at most 1400 px
tall, so the guide prints cleanly (AGENTS.md, "User guide").

The Warriors and FirstPass HQ (generic) editions' screens are retaken at each
PDF rebuild; the screens they still need are listed as a note, not a failure.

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
shown = set()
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
    shown.add(file.name)
    if not file.is_file():
        missing.append(path)
        continue
    if Image.open(file).size[1] > 1400:
        tall.append(path)
check(not missing, 'every screen the guide shows is in docs/user-guide/', ', '.join(missing[:10]))
check(not absolute, 'every screen is a relative path, so the guide prints anywhere', ', '.join(absolute[:10]))
check(not unsized, 'every screen has a width', ', '.join(unsized[:10]))
check(not tall, 'every screen is at most 1400 px tall', ', '.join(tall[:10]))

with tempfile.TemporaryDirectory() as out:
    env = dict(os.environ, BUILD_REF='HEAD', GUIDE_CHECK='1')
    for role in ROLES:
        run = subprocess.run(
            [sys.executable, 'build-role-guide.py', 'thunder', str(ROOT), str(ROOT / 'docs' / 'user-guide'),
             os.path.join(out, role)],
            cwd=GUIDES, env=dict(env, ROLE=role), capture_output=True, text=True)
        built = run.returncode == 0 and os.path.isfile(os.path.join(out, role, 'body.html'))
        check(built, f'the {role} guide builds', (run.stderr or run.stdout).strip()[-600:])
    run = subprocess.run(
        [sys.executable, 'build-manual.py', 'thunder', str(ROOT), str(ROOT / 'docs' / 'user-guide'),
         os.path.join(out, 'manual')],
        cwd=GUIDES, env=env, capture_output=True, text=True)
    check(run.returncode == 0, 'the product manual builds', (run.stderr or run.stdout).strip()[-600:])

for edition in ('generic', 'warriors'):
    have = {p.name for p in (ROOT / 'docs' / 'user-guide-editions' / edition).glob('*')}
    needed = sorted(shown - have)
    if needed:
        print(f'NOTE the {edition} edition still needs {len(needed)} screen(s) at the next PDF rebuild: '
              + ', '.join(needed[:10]))

if failures:
    sys.exit(f'{len(failures)} guide build check(s) failed')
print('All guide build checks passed')
