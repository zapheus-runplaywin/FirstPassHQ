#!/bin/bash
# install-output.sh: puts the built videos where they are published from, once check-output.py
# passes: the MP4s into docs/videos/, each card's length into src/lib/videos.ts, and the
# scripts (.md) and subtitles (.srt) into the project files folder given as $SCRIPTS.
set -euo pipefail
cd "$(dirname "$0")"
OUT=${OUT:-/tmp/videos-out}; SCRIPTS=${SCRIPTS:-/mnt/project-files/thunder/videos/scripts}
OUT=$OUT python3 check-output.py
grep -v '^#' videos.tsv | cut -f2 | while read -r name; do cp "$OUT/$name.mp4" "../../docs/videos/$name.mp4"; done
python3 lengths.py --write
if mkdir -p "$SCRIPTS" 2>/dev/null; then
  cp "$OUT"/*.md "$OUT"/*.srt "$SCRIPTS"/
  echo "scripts and subtitles copied to $SCRIPTS"
else
  echo "could not write $SCRIPTS: the scripts stay in $OUT"
fi
echo "installed $(grep -vc '^#' videos.tsv) videos into docs/videos"
