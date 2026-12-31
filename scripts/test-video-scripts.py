#!/usr/bin/env python3
"""Checks the video tutorials' scripts, and how the voice says them.

Every video in docs/videos/ is built from tools/videos/: its captions are its script, shown on
screen and read out by the voice (docs/specs/docs-and-pdfs.md, DOC-12). This checks:

- the pronunciation list (tools/videos/source/vo_say.py) says the words Matt asked about the
  way he asked, and the words spelt one way and said two ways by how they're used;
- every caption of every video can be said: no initials the voice would guess at, no symbol
  it would skip;
- every video opens by saying it has sound ("Sound on, or just read along."), never that it
  has none;
- each video names the next one in its series by its real title, and its "3 of 16" is right;
- the build list (tools/videos/videos.tsv), the scene files and the app's list
  (src/lib/videos.ts) name the same videos, with the same titles;
- each video's length on its card in the app is its MP4's running time, to the half minute;
- there is one set of videos, in FirstPass HQ's own look: no scene names a real club or uses
  West Coast Thunder's black and gold on a phone (Matt, 24 December 2026);
- the voice is given its words by that one list, so there is no second list to fall behind.

Run by the "Tests" workflow."""

import importlib.util
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TOOLS = ROOT / 'tools' / 'videos'


def load(name: str, path: Path):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


voice = load('vo_say', TOOLS / 'source' / 'vo_say.py')
lengths = load('lengths', TOOLS / 'lengths.py')
say = voice.say

failures: list[str] = []


def check(name: str, ok: bool, detail: str = '') -> None:
    print(('PASS ' if ok else 'FAIL ') + name + ('' if ok or not detail else f': {detail}'))
    if not ok:
        failures.append(name)


def said(text: str, expected: str) -> None:
    got = say(text)
    check(f'"{text}" is said "{expected}"', got == expected, f'said "{got}"')


# ---- 1. The pronunciation list ----

# Matt, 7 December 2026: "Ensure that things like to-dos is pronounced "To Do's" and WWC is
# Working with Children".
check('to-dos is said "to do’s"',
      say('Your to-dos open the exact job.') == "Your to do's open the exact job.")
check('WWC is said "Working with Children"',
      say('The WWC Registration Officer keeps the cards.')
      == 'The Working with Children Registration Officer keeps the cards.')
said('**To-dos** show first.', "To do's show first.")
said('Tap the to-do.', 'Tap the to do.')
said('Record their WWCC.', 'Rekord their Working with Children Check.')

# Words spelt one way and said two ways.
said('You record a step.', 'You rekord a step.')
said('It goes on their injury record.', 'It goes on their injury record.')
said('Their records are kept.', 'Their records are kept.')
said('An admin records the renewal.', 'An admin rekords the renewal.')
said('Next video: **Record keeping**.', 'Next video: Record keeping.')
said('Use it when you plan sessions.', 'Yooz it when you plan sessions.')
said('If your club uses chat groups.', 'If your club yoozes chat groups.')
said('It is of no use.', 'It is of no use.')
said('Tap **Close question** when you have what you need.', 'Tap Cloze question when you have what you need.')
said('A bar shows how close each is.', 'A bar shows how close each is.')
said('Follow your games live.', 'Follow your games lyve.')
said('See who has read it.', 'See who has red it.')
# Matt, 29 December 2026: "when it was first read" is past, whatever sits between.
said('The app keeps when it was first read.', 'The app keeps when it was first red.')
said('Athletes only read the score.', 'Athletes only reed the score.')
said('**Not read yet** comes first.', 'Not red yet comes first.')
said('Plans are read only.', 'Plans are reed only.')
said('You can read them.', 'You can reed them.')
said('Sound on, or just read along.', 'Sound on, or just reed along.')
said('In case it’s a duplicate.', "In case it's a duplikit.")
said('**Duplicate** sets up the same award.', 'Duplicate sets up the same award.')

# Initials, numbers and symbols.
said('Season KPIs and a KPI.', "Season K P I's and a K P I.")
said('Save reports as PDFs.', "Save reports as P D F's.")
said('Copy the AI-ready guide.', 'Copy the A-I ready guide.')
said('Ask an AI assistant.', 'Ask an A-I assistant.')
said('In WA, a parent volunteers.', 'In W A, a parent volunteers.')
said('Call Police on 000.', 'Call Police on triple zero.')
said('Up to 4,000 characters.', 'Up to 4,000 characters.')
said('Kids Helpline, 1800 55 1800.', 'Kids Helpline, one eight hundred, five five, one eight hundred.')
said('Quote C-0007.', 'Quote C, zero zero zero seven.')
said('Under 18s’ flags and under 18s.', "Under eighteens' flags and under eighteens.")
said('A photo, up to 10 MB.', 'A photo, up to 10 megabytes.')
said('Copy the link on playhq.com.', 'Copy the link on Play HQ dot com.')
said('FirstPass Vantage & Vision', 'First Pass Vantage and Vision')
said('Tap the ✕ to take them off.', 'Tap the cross to take them off.')
said('1½ hours', 'one and a half hours')
said('Add your own 1 km or 2 km time.', 'Add your own one kilometre or 2 kilometre time.')
said('A Bronco of 4:58 against a goal of 4:50.', 'A Bronco of 4 58 against a goal of 4 50.')
said('Extra hours, such as for AUSTEAM.', 'Extra hours, such as for Aus team.')
said('Arrive by 11:00 am.', 'Arrive by 11 am.')
# Matt, 29 December 2026: the voice pauses only where the caption has punctuation, so a button's
# name gets no comma of its own.
said('Tap **Mark the rest present** to finish.', 'Tap Mark the rest present to finish.')
said('Open the **To do** card.', 'Open the To do card.')
check('initials with no rule are reported', voice.unknown_initials('Send the XYZ form to the AGM.') == ['XYZ'])
check('HQ is left as written', say('HQ opens on Today.') == 'HQ opens on Today.' and voice.unknown_initials('HQ') == [])

synth = (TOOLS / 'source' / 'vo-synth.py').read_text()
pauses = load('vo_pauses', TOOLS / 'source' / 'vo_pauses.py')
# Fourteen words of half a second each, with a comma after the seventh: 3.5 seconds in.
words = 'aa bb cc dd ee ff gg, hh ii jj kk ll mm nn.'.split()
stray = lambda gaps, seconds: pauses.unwanted(gaps, seconds, words, [2] * 14)
check('a pause at a comma is kept', stray([(3.5, 3.9)], 7.4) == [])
check('a pause with no punctuation is closed up', stray([(1.0, 1.3), (3.8, 4.2)], 7.7) == [(1.0, 1.3)])
check('one comma explains one pause, the longest', stray([(3.5, 3.9), (4.4, 4.6)], 7.6) == [(4.4, 4.6)])
check('the voice closes up stray pauses in every line', 'close_up(' in synth)
check('the voice gets its words from the one list', 'from vo_say import say' in synth and 'SAY =' not in synth)

# ---- 2. Every caption of every video ----

rows = [line.split('\t') for line in (TOOLS / 'videos.tsv').read_text().splitlines()
        if line and not line.startswith('#')]
ids = [row[0] for row in rows]
files = {row[0]: row[1] for row in rows}
titles = {row[0]: row[2] for row in rows}
captions: dict[str, list[str]] = json.loads(
    subprocess.run(['node', str(TOOLS / 'captions.cjs')], check=True, capture_output=True, text=True).stdout)
engine_ids = [v for v in ids if not v.startswith('injury')]

check('every video in the build list has a script', all(captions.get(v) for v in ids))
scene_files = sorted(p.stem for p in (TOOLS / 'source' / 'scenes').glob('*.js'))
check('the build list and the scene files name the same videos', sorted(engine_ids) == scene_files,
      str(sorted(set(engine_ids) ^ set(scene_files))))
check('the build list names each video and each file once',
      len(set(ids)) == len(ids) and len(set(files.values())) == len(ids))

guessed = sorted({f'{v}: {word}' for v in ids for line in captions[v] for word in voice.unknown_initials(line)})
check('no caption has initials the voice would guess at', not guessed, ', '.join(guessed[:8]))
ODD = re.compile(r"[^A-Za-z0-9 ,.'?!:;\"()\-]")
lines = {line for v in ids for line in captions[v]}
check('every line with its own spoken words is still a caption', set(voice.SPOKEN) <= lines,
      ', '.join(sorted(set(voice.SPOKEN) - lines)[:3]))
skipped = sorted({f'{v}: {mark}' for v in ids for line in captions[v] for mark in ODD.findall(say(line))})
check('no caption has a symbol the voice would skip', not skipped, ', '.join(skipped[:8]))
check('no video says it has no sound',
      not [v for v in ids if any('No sound needed' in line for line in captions[v])])
OPENING = 'Sound on, or just read along.'
quiet = [v for v in ids if v != 'injury-short' and captions[v][1] != OPENING]
check('every video opens with "Sound on, or just read along."', not quiet, ', '.join(quiet[:8]))

# ---- 2b. The real screenshots the newer videos show ----

shots_dir = TOOLS / 'source' / 'shots'
used = set()
# The process guides (pg01 to pg03) share their steps, and show tablets as well as phones.
for scene in [*(TOOLS / 'source' / 'scenes').glob('*.js'), TOOLS / 'source' / 'process-steps.js']:
    used |= set(re.findall(r"\b(?:shot|rtablet|ptablet)\('([a-z0-9-]+)'|\btablet: \['([a-z0-9-]+)'", scene.read_text()))
used = {phone or tablet for phone, tablet in used}
# A step on a tablet can go on to another screen: [..., 'sel-guest-home'].
used |= set(re.findall(r"\], '(sel-[a-z-]+)'\]", (TOOLS / 'source' / 'process-steps.js').read_text()))
# The selector mode video gives a tablet step its screen by name: tscene(..., 'sel-guest-pin', [...]).
used |= set(re.findall(r"\btscene\([^\n]*?, '(sel-[a-z-]+)'", (TOOLS / 'source' / 'scenes' / 'sm01.js').read_text()))
# The expressions of interest guide swaps in its own screens for the steps it shares.
used |= set(re.findall(r"'(eoi-[a-z-]+)'", (TOOLS / 'source' / 'process-steps.js').read_text()))
# The tours guide shows part of one screen on its own: <img src="shots/trip-todo-sam.png">.
used |= set(re.findall(r'src="shots/([a-z0-9-]+)\.png"', (TOOLS / 'source' / 'scenes' / 'pt01.js').read_text()))
# The session plans guide moves to a second screen on the tablet.
used |= set(re.findall(r"\], '(plan-[a-z-]+)'\]", (TOOLS / 'source' / 'scenes' / 'ps01.js').read_text()))
have = {p.stem for p in shots_dir.glob('*.png')}
check('every screenshot a video shows is in source/shots', used <= have, ', '.join(sorted(used - have)[:8]))
check('every screenshot in source/shots is shown by a video', have <= used, ', '.join(sorted(have - used)[:8]))
retake = (TOOLS / 'retake-feature-shots.sh').read_text()
retaken = set(re.findall(r"'([a-z0-9-]+)': ", retake))
if 'retake-process-shots.sh"' in retake:  # it runs that one too, for the process guides
    lists = re.findall(r'\bshoot ((?:sel|eoi)-[a-z0-9,-]+)', (TOOLS / 'retake-process-shots.sh').read_text())
    retaken |= {name for some in lists for name in some.split(',')}
if 'retake-injury-shots.sh"' in retake:  # and this one, for the injuries guide
    retaken |= {name for some in re.findall(r'\bshoot (inj-[a-z0-9,-]+)', (TOOLS / 'retake-injury-shots.sh').read_text())
                for name in some.split(',')}
if 'retake-tour-shots.sh"' in retake:  # and this one, for the tours guide
    retaken |= {name for some in re.findall(r'\bshoot (trip-[a-z0-9,-]+)', (TOOLS / 'retake-tour-shots.sh').read_text())
                for name in some.split(',')}
if 'retake-plan-shots.sh"' in retake:  # and this one, for the session plans guide
    retaken |= {name for some in re.findall(r'\bshoot (plan-[a-z0-9,-]+)', (TOOLS / 'retake-plan-shots.sh').read_text())
                for name in some.split(',')}
if 'retake-kpi-shots.sh"' in retake:  # and this one, for the season KPIs guide
    retaken |= {name for some in re.findall(r'\bshoot (kpi-[a-z0-9,-]+)', (TOOLS / 'retake-kpi-shots.sh').read_text())
                for name in some.split(',')}
if 'retake-goal-shots.sh"' in retake:  # and this one, for the game goals guide
    retaken |= {name for some in re.findall(r'\bshoot (goal-[a-z0-9,-]+)', (TOOLS / 'retake-goal-shots.sh').read_text())
                for name in some.split(',')}
if 'retake-safety-shots.sh"' in retake:  # and this one, for the two child safety guides
    retaken |= {name for some in re.findall(r'\bshoot ((?:chk|safe)-[a-z0-9,-]+)', (TOOLS / 'retake-safety-shots.sh').read_text())
                for name in some.split(',')}
check('retake-feature-shots.sh takes every screenshot again', have <= retaken, ', '.join(sorted(have - retaken)[:8]))

# ---- 3. Each series: "3 of 16", and the next video by its real title ----

series = lambda v: re.match(r'([a-z-]+?)-\d\d-', files[v]).group(1)
wrong_next, wrong_number, wrong_total = [], [], []
for i, v in enumerate(engine_ids):
    source = (TOOLS / 'source' / 'scenes' / f'{v}.js').read_text()
    mine = [x for x in engine_ids if series(x) == series(v)]
    place = mine.index(v) + 1
    number = re.search(r'\btitle\((\d+),', source)
    if not number or int(number.group(1)) != place or not titles[v].startswith(f'{place}. '):
        wrong_number.append(v)
    total = re.search(r'SERIES\.total = (\d+)', source)
    if (int(total.group(1)) if total else 16) != len(mine):
        wrong_total.append(v)
    following = mine[place] if place < len(mine) else None
    last = captions[v][-1].replace('’', "'")
    if following:
        name = titles[following].split('. ', 1)[1]
        if not last.startswith(f'Next video: **{name}**.'):
            wrong_next.append(v)
    elif last.startswith('Next video'):
        wrong_next.append(v)
check('each video\'s number is its place in its series', not wrong_number, ', '.join(wrong_number[:8]))
check('each video says how many are in its series', not wrong_total, ', '.join(wrong_total[:8]))
check('each video names the next one by its real title', not wrong_next, ', '.join(wrong_next[:8]))

# ---- 4. The app's list ----

app = (ROOT / 'src' / 'lib' / 'videos.ts').read_text()
listed = re.findall(r"file: '([a-z0-9-]+)',\s*title: '([^']*)'", app)
check('the app lists the videos in the build list, and only those',
      sorted(name for name, _ in listed) == sorted(files.values()),
      str(sorted(set(name for name, _ in listed) ^ set(files.values()))[:8]))
by_file = {name: title for name, title in listed}
plain = lambda text: re.sub(r'^\d+\. ', '', text).replace('’', "'")
renamed = sorted(v for v in engine_ids if plain(titles[v]) != plain(by_file.get(files[v], '')))
# Three cards say whose it is, where the video's own title screen doesn't need to.
KNOWN = {'a03': 'Your daily check-in', 'p01': 'Getting started as a parent', 'p08': 'Your child’s medical details'}
check('each video\'s card in the app carries its title',
      not [v for v in renamed if KNOWN.get(v) != by_file.get(files[v])], ', '.join(renamed[:8]))

labels = lengths.app_lengths()
off = []
for name in files.values():
    mp4 = ROOT / 'docs' / 'videos' / f'{name}.mp4'
    if not mp4.exists():
        off.append(f'{name} (no MP4)')
    elif lengths.label(lengths.mp4_seconds(mp4)) != labels.get(name):
        off.append(f'{name} ({lengths.label(lengths.mp4_seconds(mp4))}, not {labels.get(name)})')
check('each card\'s length is its video\'s running time, to the half minute', not off, ', '.join(off[:8]))
check('a length is said to the nearest half minute',
      [lengths.label(s) for s in (20, 61, 89, 91, 108, 397)]
      == ['½ minute', '1 minute', '1½ minutes', '1½ minutes', '2 minutes', '6½ minutes'])

# ---- 5. One set, in FirstPass HQ's own look (Matt, 24 December 2026: "Just one with FP HQ branding") ----

drawn = [*(TOOLS / 'source' / 'scenes').glob('*.js'), *(TOOLS / 'injury').glob('*.js'), *(TOOLS / 'injury').glob('*.html'),
         TOOLS / 'source' / 'common.js', TOOLS / 'source' / 'index.html', TOOLS / 'videos.tsv']
named = [f'{club} in {p.name}' for p in drawn for club in ('thunder', 'warriors') if club in p.read_text().lower()]
check('no video names a real club', not named, ', '.join(sorted(named)[:8]))
# The phone screens were drawn in Thunder's gold (#FFCD00) on black until then. They take the app's
# own colours from the variables in index.html, so no scene writes either of those itself.
thunder_look = [p.name for p in drawn if re.search(r'#ffcd00|background:\s*(?:#000(?:000)?\b|black\b)', p.read_text(), re.I)]
check('no video is drawn in one club’s colours', not thunder_look, ', '.join(sorted(thunder_look)[:8]))
retake = (TOOLS / 'retake-feature-shots.sh').read_text()
check('the videos\' screenshots are taken with the made-up club', "EXPO_PUBLIC_CLUB_CODE=BAYSIDE" in retake)

if failures:
    sys.exit(f'{len(failures)} video script check(s) failed')
print('All video script checks passed')
