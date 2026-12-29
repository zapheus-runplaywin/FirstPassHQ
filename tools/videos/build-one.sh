#!/bin/bash
# build-one.sh <id>: voices and draws one video from videos.tsv, start to finish, and writes
# $OUT/<file>.mp4 with its script ($OUT/<file>.md) and subtitles ($OUT/<file>.srt).
# WIDE=1 makes the widescreen one for YouTube instead, $OUT/<file>-youtube.mp4 (process guides).
# Needs ./setup.sh to have been run once. See README.md.
set -euo pipefail
cd "$(dirname "$0")/source"
v=$1
OUT=${OUT:-/tmp/videos-out}; LINES=${LINES:-/tmp/vo/lines}; PY=${PY:-/tmp/vo/venv/bin/python}
row=$(awk -F'\t' -v v="$v" '$1 == v' ../videos.tsv)
[ -n "$row" ] || { echo "no video with id $v in videos.tsv"; exit 1; }
name=$(printf '%s' "$row" | cut -f2)${WIDE:+-youtube}; title=$(printf '%s' "$row" | cut -f3)
case $v in injury|injury-short) VODIR=../injury/vo ;; *) VODIR=vo ;; esac
F=/tmp/frames-$v${WIDE:+-wide}
# In a Claude cloud session the browser is here; elsewhere Playwright finds its own.
[ -n "${VIDEO_CHROMIUM:-}" ] || { [ -x /opt/pw-browsers/chromium ] && export VIDEO_CHROMIUM=/opt/pw-browsers/chromium; } || true
mkdir -p "$OUT" "$VODIR"; rm -rf "$F" "$LINES/$v"; mkdir -p "$F"

# 1. The captions, then the voice for each: how long each line takes to say decides how long
#    its caption stays up, so the voice always comes before the frames.
rm -f "$VODIR/$v.js"
node vo-captions.cjs "$F/caps.json" "$v"
$PY vo-synth.py "$F/caps.json" "$LINES" "$VODIR" > "$F/synth.log"

# 2. Every frame, four workers at once.
for i in 0 1 2 3; do node render.cjs "$v" "$F" $i 4 30 & done; wait
test -f "$F/meta.json"

# 3. The spoken lines laid under their captions, then the MP4 (sound at -16 LUFS, faststart).
$PY vo-mix.py "$F/meta.json" "$LINES/$v" "$F/vo.wav"
# "Publish guides" refuses a video over 50 MB, so a long one is made again a little smaller.
for crf in 21 23 25; do
  ffmpeg -nostdin -loglevel error -y -framerate 30 -i "$F/f%06d.jpg" -i "$F/vo.wav" \
    -c:v libx264 -crf $crf -preset medium -pix_fmt yuv420p \
    -af loudnorm=I=-16:TP=-1.5:LRA=11 -c:a aac -b:a 96k -ar 48000 -ac 1 -shortest -movflags +faststart "$F/out.mp4"
  # The widescreen ones aren't published there, so their size doesn't matter.
  if [ -n "${WIDE:-}" ] || [ "$(stat -c %s "$F/out.mp4")" -le $((50 * 1024 * 1024)) ]; then break; fi
done
python3 make-docs.py "$F/meta.json" "$OUT" "$name" "$title"
mv "$F/out.mp4" "$OUT/$name.mp4"   # last, so a file in $OUT is always a whole video
rm -rf "$F" "$LINES/$v"
echo "built $name"
