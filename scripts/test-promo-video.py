#!/usr/bin/env python3
"""Checks the YouTube promo video kept in docs/promo-video (DOC-13): every part
is there and whole, its subtitles and the chapter times match the parts, and
none of it goes into the app, the published guides or a build. Run by the
"Tests" workflow."""

import importlib.util
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PROMO = ROOT / 'docs' / 'promo-video'
PARTS = 14

spec = importlib.util.spec_from_file_location('lengths', ROOT / 'tools' / 'videos' / 'lengths.py')
lengths = importlib.util.module_from_spec(spec)
spec.loader.exec_module(lengths)

failures = []


def check(name: str, problems: list[str]) -> None:
    if problems:
        print(f'FAIL {name}: {"; ".join(problems)}')
        failures.append(name)
    else:
        print(f'PASS {name}')


def boxes(path: Path) -> list[bytes]:
    """The MP4's top-level boxes, in order."""
    found = []
    size = path.stat().st_size
    at = 0
    with path.open('rb') as handle:
        while at + 8 <= size:
            handle.seek(at)
            head = handle.read(16)
            length = int.from_bytes(head[:4], 'big')
            if length == 1:
                length = int.from_bytes(head[8:16], 'big')
            if length < 8 or at + length > size:
                return []  # cut short
            found.append(head[4:8])
            at += length
    return found


def cue_times(path: Path) -> list[tuple[float, float]]:
    def seconds(text: str) -> float:
        h, m, s = text.replace(',', '.').split(':')
        return int(h) * 3600 + int(m) * 60 + float(s)

    pattern = r'^(\d\d:\d\d:\d\d,\d{3}) --> (\d\d:\d\d:\d\d,\d{3})$'
    return [(seconds(a), seconds(b)) for a, b in re.findall(pattern, path.read_text(), re.M)]


def cue_words(path: Path) -> list[str]:
    return [block.split('\n', 2)[2].strip() for block in path.read_text().strip().split('\n\n')]


parts = sorted(PROMO.glob('*.mp4'))
numbers = [p.name[:2] for p in parts]
check(
    'the promo video has all 14 parts, numbered in order',
    [] if numbers == [f'{n:02d}' for n in range(1, PARTS + 1)] else [f'found {numbers}'],
)

bad = []
for part in parts:
    kinds = boxes(part)
    if b'moov' not in kinds or b'mdat' not in kinds:
        bad.append(f'{part.name} is not a whole MP4')
    elif kinds.index(b'moov') > kinds.index(b'mdat'):
        bad.append(f'{part.name} does not play until it has all downloaded (faststart)')
    if part.stat().st_size >= 50 * 1024 * 1024:
        bad.append(f'{part.name} is 50 MB or more')
check('each part is a whole MP4 under 50 MB', bad)
if failures:
    sys.exit(1)

durations = [lengths.mp4_seconds(p) for p in parts]
bad = []
words = []
for part, duration in zip(parts, durations):
    subtitles = part.with_suffix('.srt')
    if not subtitles.exists():
        bad.append(f'{part.name} has no subtitles')
        continue
    words += cue_words(subtitles)
    times = cue_times(subtitles)
    if not times or times[-1][0] >= duration or any(a >= b for a, b in times):
        bad.append(f'{subtitles.name} does not fit its part')
whole = PROMO / 'whole-video-captions.srt'
if cue_words(whole) != words:
    bad.append(f'{whole.name} has different words from the parts')
elif not sum(durations[:-1]) <= cue_times(whole)[-1][0] < sum(durations):
    bad.append(f'{whole.name} does not fit the parts joined up')
check('the subtitles match the parts', bad)

text = (PROMO / 'youtube-text.md').read_text()
chapters = [int(m) * 60 + int(s) for m, s in re.findall(r'^(\d+):(\d\d) \S', text, re.M)]
starts = [sum(durations[:i]) for i in range(len(durations))]
bad = []
if len(chapters) != len(starts):
    bad.append(f'{len(chapters)} chapters for {len(starts)} parts')
else:
    bad = [
        f'chapter {i} says {said // 60}:{said % 60:02d}, the part starts at {real:.1f} seconds'
        for i, (said, real) in enumerate(zip(chapters, starts), 1)
        if abs(said - real) > 1
    ]
check('the YouTube chapter times match the parts', bad)

bad = []
for file in [ROOT / 'src' / 'lib' / 'videos.ts', ROOT / 'scripts' / 'build-guides-site.py',
             ROOT / '.github' / 'workflows' / 'publish-guides.yml', ROOT / 'app.json']:
    if 'promo-video' in file.read_text():
        bad.append(f'{file.relative_to(ROOT)} names it')
bad += [f'{p.name} is also in docs/videos' for p in parts if (ROOT / 'docs' / 'videos' / p.name).exists()]
ignored = (ROOT / '.easignore').read_text().split('\n')
bad += [f'.easignore no longer leaves out {folder}' for folder in ('/docs', '/tools') if folder not in ignored]
check('the promo video stays out of the app, the published guides and builds', bad)

sys.exit(1 if failures else 0)
