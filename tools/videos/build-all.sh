#!/bin/bash
# build-all.sh [id ...]: builds every video in videos.tsv (or just the ids given) that isn't
# in $OUT yet, one after another, so it can be stopped and started again at any time.
# Progress goes to $OUT/build.log; ./progress.sh reads it. Ends with "ALL DONE" or "FAILED: ...".
set -uo pipefail
cd "$(dirname "$0")"
export OUT=${OUT:-/tmp/videos-out}
mkdir -p "$OUT"
ids=("$@"); [ ${#ids[@]} -gt 0 ] || mapfile -t ids < <(grep -v '^#' videos.tsv | cut -f1)
failed=()
for v in "${ids[@]}"; do
  name=$(awk -F'\t' -v v="$v" '$1 == v { print $2 }' videos.tsv)
  [ -n "$name" ] || { echo "no video with id $v" | tee -a "$OUT/build.log"; failed+=("$v"); continue; }
  [ -f "$OUT/$name.mp4" ] && continue
  echo "$(date +%H:%M:%S) building $v $name" >> "$OUT/build.log"
  if ./build-one.sh "$v" >> "$OUT/build.log" 2>&1; then
    echo "$(date +%H:%M:%S) built $v ($(ls "$OUT"/*.mp4 | wc -l) of $(grep -vc '^#' videos.tsv))" >> "$OUT/build.log"
  else
    echo "$(date +%H:%M:%S) FAILED $v" >> "$OUT/build.log"; failed+=("$v")
  fi
done
if [ ${#failed[@]} -gt 0 ]; then echo "FAILED: ${failed[*]}" | tee -a "$OUT/build.log"; exit 1; fi
echo "ALL DONE" | tee -a "$OUT/build.log"
