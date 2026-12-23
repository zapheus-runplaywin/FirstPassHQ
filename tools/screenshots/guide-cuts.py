"""Retake the guide's pictures: python3 guide-cuts.py <outDir> [image ...]

guide-cuts.tsv says where each picture in docs/user-guide/ comes from: the fixture and its settings,
the shot, and the rows cut from it (top and height, in the picture's own pixels, which are twice the
phone's). This takes the shots and cuts them, so a change to the whole app is one run instead of a
hunt through every fixture. The pictures the other scripts take whole (guide-tabs.py, member-tabs.py,
msg-shots.py, guide-status.py) are not in it: run those beside it.

  ED=thunder|warriors|generic  whose words and colours (shoot-ed.mjs)
  BASE=http://127.0.0.1:8096   where the web build is served
  JOBS=4                       how many fixtures at once
  KEEP=1                       leave shots already taken in <outDir>/shots alone

A screen whose layout has moved is cut in the wrong place, so look at every picture before it goes in,
then correct its row. Each shot leaves a .json beside it with every line of text and how far down it
is, which is the quickest way to find the new top.
"""
import csv, os, subprocess, sys
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.abspath(sys.argv[1])
ONLY = set(sys.argv[2:])
BASE = os.environ.get('BASE', 'http://127.0.0.1:8096')

with open(os.path.join(HERE, 'guide-cuts.tsv'), encoding='utf-8') as f:
    rows = [r for r in csv.DictReader(f, delimiter='\t') if not ONLY or r['image'] in ONLY]
jobs = defaultdict(set)
for r in rows:
    jobs[(r['fixture'], r['settings'])].add(r['shot'])


def folder(job):
    return os.path.join(OUT, 'shots', '_'.join([job[0], *job[1].split()]))


def take(job):
    fixture, settings = job
    where = folder(job)
    want = [s for s in sorted(jobs[job]) if not (os.environ.get('KEEP') and os.path.exists(f'{where}/{s}.png'))]
    if not want:
        return ''
    os.makedirs(where, exist_ok=True)
    env = {'TZ': 'Australia/Perth', **os.environ, 'ONLY': ','.join(want), 'KEEP_GOING': '1', 'TEXTS': '1'}
    env.update(s.split('=', 1) for s in settings.split())
    done = subprocess.run(['node', 'shoot-ed.mjs', f'fixtures/{fixture}.mjs', where, BASE], cwd=HERE, env=env, capture_output=True, text=True)
    return ''.join(f'{fixture} {settings}: {line}\n' for line in (done.stdout + done.stderr).splitlines() if 'FAILED' in line or 'Error' in line)


with ThreadPoolExecutor(int(os.environ.get('JOBS', 4))) as pool:
    problems = ''.join(pool.map(take, sorted(jobs)))
missing = []
for r in rows:
    path = os.path.join(folder((r['fixture'], r['settings'])), r['shot'] + '.png')
    if not os.path.exists(path):
        missing.append(r['image'])
        continue
    im = Image.open(path).convert('RGB')
    top = int(r['top'])
    im.crop((0, top, im.width, min(im.height, top + int(r['height'] or im.height)))).save(os.path.join(OUT, r['image'] + '.png'))
print(f'{len(rows) - len(missing)} pictures cut into {OUT}')
if problems or missing:
    sys.exit(f'{problems}Not taken: {", ".join(missing) or "none"}')
