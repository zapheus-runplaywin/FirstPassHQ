#!/bin/bash
# retake-plan-shots.sh: takes again the app screens the session plans process guide shows (ps01), into
# source/shots/plan-*.png. Each is one person's phone, before, on or after one training session.
# Needs the web app already built and served on $PORT, as retake-feature-shots.sh does. Sample people only.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/../.." && pwd); PORT=${PORT:-8099}; RAW=$(mktemp -d)
[ -n "${CHROMIUM:-}" ] || { [ -x /opt/pw-browsers/chromium ] && export CHROMIUM=/opt/pw-browsers/chromium; } || true
# shoot <shots, with commas> <whose phone> <how far the plan has got>
shoot() { (cd "$ROOT" && env ONLY="$1" "$2" "$3" node tools/screenshots/shoot.mjs tools/screenshots/fixtures/plan-guide.mjs "$RAW" "http://127.0.0.1:$PORT" > "$RAW/$1.log" 2>&1) || echo "Failed: $1" >&2; }
( shoot plan-switch,plan-admin,plan-report-tablet,plan-report-groups WHO=dana STAGE=updated ) &
( shoot plan-session,plan-new,plan-write WHO=casey STAGE=none; shoot plan-session-has WHO=casey STAGE=shared ) &
( shoot plan-files,plan-share,plan-share-ticked WHO=casey STAGE=none; shoot plan-own WHO=casey STAGE=updated ) &
( shoot plan-athlete,plan-read WHO=jordan STAGE=shared; shoot plan-shared,plan-shared-open WHO=casey STAGE=shared ) &
wait
[ "$(ls "$RAW"/plan-*.png | wc -l)" = 16 ] || { echo "Some screens are missing; see $RAW" >&2; exit 1; }
cp "$RAW"/plan-*.png "$(dirname "$0")/source/shots/"
echo "16 screenshots, taken in $RAW"
