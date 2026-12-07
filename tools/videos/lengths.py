#!/usr/bin/env python3
"""How long each video tutorial runs, as its card in the app says it.

    python3 tools/videos/lengths.py          lists each video's length beside the app's label
    python3 tools/videos/lengths.py --write  sets every `length` in src/lib/videos.ts from its MP4

A label is the MP4's running time to the nearest half minute ("1½ minutes", "2 minutes").
scripts/test-video-scripts.py checks the app's labels against the MP4s with the same rule, so
run this with --write after a video is rebuilt.
"""
import re
import struct
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
APP = ROOT / 'src' / 'lib' / 'videos.ts'
VIDEOS = ROOT / 'docs' / 'videos'


def mp4_seconds(path: Path) -> float:
    """An MP4's running time, from its movie header (moov > mvhd)."""
    with path.open('rb') as handle:
        size_left = path.stat().st_size
        position = 0
        while position + 8 <= size_left:
            handle.seek(position)
            size, kind = struct.unpack('>I4s', handle.read(8))
            header = 8
            if size == 1:
                size = struct.unpack('>Q', handle.read(8))[0]
                header = 16
            elif size == 0:
                size = size_left - position
            if size < 8:
                break
            if kind == b'moov':
                moov = handle.read(size - header)
                at = 0
                while at + 8 <= len(moov):
                    child_size, child = struct.unpack('>I4s', moov[at:at + 8])
                    if child == b'mvhd':
                        body = moov[at + 8:at + child_size]
                        if body[0] == 1:
                            timescale, duration = struct.unpack('>IQ', body[20:32])
                        else:
                            timescale, duration = struct.unpack('>II', body[12:20])
                        return duration / timescale
                    if child_size < 8:
                        break
                    at += child_size
            position += size
    raise ValueError(f'{path.name} has no movie header')


def label(seconds: float) -> str:
    """Running time to the nearest half minute, as the card says it."""
    halves = max(1, round(seconds / 30))
    minutes, half = divmod(halves, 2)
    if half:
        return f'{minutes}½ minutes' if minutes else '½ minute'
    return '1 minute' if minutes == 1 else f'{minutes} minutes'


ENTRY = re.compile(r"(file: '([a-z0-9-]+)',.*?length: ')([^']*)(')", re.S)


def app_lengths() -> dict[str, str]:
    """Each video's label in the app's list, by file name."""
    return {m.group(2): m.group(3) for m in ENTRY.finditer(APP.read_text())}


def main() -> None:
    write = '--write' in sys.argv
    text = APP.read_text()
    changed = 0

    def fix(match: re.Match) -> str:
        nonlocal changed
        mp4 = VIDEOS / f'{match.group(2)}.mp4'
        if not mp4.exists():
            print(f'MISSING docs/videos/{mp4.name}')
            return match.group(0)
        seconds = mp4_seconds(mp4)
        right = label(seconds)
        if right != match.group(3):
            changed += 1
            print(f'{match.group(2)}: {seconds:.0f} s is "{right}", the app says "{match.group(3)}"')
        return match.group(1) + right + match.group(4)

    fixed = ENTRY.sub(fix, text)
    if write and fixed != text:
        APP.write_text(fixed)
    print(f'{changed} label(s) {"changed" if write else "differ"}')


if __name__ == '__main__':
    main()
