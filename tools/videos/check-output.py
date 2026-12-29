#!/usr/bin/env python3
"""check-output.py: is every video in $OUT whole and ready to publish?

For each video in videos.tsv: the MP4 exists, is 1080x1920 with a spoken sound track, starts
playing before it has fully downloaded (faststart), runs to its last line, and is under 50 MB. Prints one line per
problem, then the total running time, and exits 1 if anything is wrong.
"""
import json
import os
import re
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = Path(os.environ.get('OUT', '/tmp/videos-out'))
rows = [line.split('\t') for line in (HERE / 'videos.tsv').read_text().splitlines() if line and not line.startswith('#')]
problems, total = [], 0.0
for _id, name, _title in rows:
    mp4 = OUT / f'{name}.mp4'
    if not mp4.exists():
        problems.append(f'{name}: not built')
        continue
    probe = json.loads(subprocess.run(
        ['ffprobe', '-v', 'error', '-show_entries', 'format=duration:stream=codec_type,codec_name,width,height',
         '-of', 'json', str(mp4)], capture_output=True, text=True, check=True).stdout)
    streams = {s['codec_type']: s for s in probe['streams']}
    seconds = float(probe['format']['duration'])
    total += seconds
    video, sound = streams.get('video'), streams.get('audio')
    if not video or (video['width'], video['height']) != (1080, 1920) or video['codec_name'] != 'h264':
        problems.append(f'{name}: picture is not 1080x1920 H.264')
    if not sound or sound['codec_name'] != 'aac':
        problems.append(f'{name}: no AAC sound track')
    else:
        loud = subprocess.run(['ffmpeg', '-nostdin', '-i', str(mp4), '-vn', '-af', 'volumedetect', '-f', 'null', '-'],
                              capture_output=True, text=True).stderr
        mean = [line for line in loud.splitlines() if 'mean_volume' in line]
        if not mean or float(mean[0].split('mean_volume:')[1].split('dB')[0]) < -35:
            problems.append(f'{name}: the sound track is silent')
    head = mp4.read_bytes()[:4096]
    if b'moov' not in head:
        problems.append(f'{name}: not faststart (moov is not at the front)')
    if mp4.stat().st_size >= 50 * 1024 * 1024:
        problems.append(f'{name}: over 50 MB')
    if seconds < 45:
        problems.append(f'{name}: only {seconds:.0f} s long')
    subtitles = OUT / f'{name}.srt'
    if subtitles.exists():  # one was published cut off halfway in December 2026
        ends = re.findall(r'--> (\d+):(\d+):(\d+),(\d+)', subtitles.read_text())
        last = max((int(h) * 3600 + int(m) * 60 + int(sec) + int(ms) / 1000 for h, m, sec, ms in ends), default=0)
        if seconds < last - 0.5:
            problems.append(f'{name}: stops at {seconds:.0f} s, before its last line ends at {last:.0f} s')
    for extra in ('md', 'srt'):
        if not (OUT / f'{name}.{extra}').exists():
            problems.append(f'{name}: no .{extra} script beside it')
for problem in problems:
    print('PROBLEM', problem)
print(f'{len(rows) - len({p.split(":")[0] for p in problems})} of {len(rows)} videos are good; '
      f'{total / 60:.0f} minutes in all')
sys.exit(1 if problems else 0)
