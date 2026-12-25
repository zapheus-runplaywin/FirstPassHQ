#!/bin/bash
# join.sh out.mp4 : joins finished/01..14 in order without re-encoding, and writes whole-video-captions.srt to match
cd "$(dirname "$0")"; ls finished/[01]*.mp4 | sed "s#.*#file '$PWD/&'#" > out/list.txt
ffmpeg -v error -y -f concat -safe 0 -i out/list.txt -c copy -movflags +faststart "$1"; python3 captions.py
