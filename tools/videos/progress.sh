#!/bin/bash
# progress.sh: how far build-all.sh has got.
cd "$(dirname "$0")"
OUT=${OUT:-/tmp/videos-out}
echo "$(ls "$OUT"/*.mp4 2>/dev/null | wc -l) of $(grep -vc '^#' videos.tsv) videos built"
pgrep -f build-all.sh > /dev/null && echo "build-all.sh is running" || echo "build-all.sh is NOT running"
tail -n 4 "$OUT/build.log" 2>/dev/null
