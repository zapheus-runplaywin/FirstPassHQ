#!/bin/bash
# retake-process-shots.sh: takes again the app screens the selections process guides show (pg01, pg02),
# into source/shots/sel-*.png: phones 390 points wide, tablets 860 so they can be read in a video.
# Needs the web app already built in $WEB and served on $PORT, as retake-feature-shots.sh does. Sample people only.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/../.." && pwd); PORT=${PORT:-8099}; RAW=${RAW:-/tmp/process-shots}
[ -n "${CHROMIUM:-}" ] || { [ -x /opt/pw-browsers/chromium ] && export CHROMIUM=/opt/pw-browsers/chromium; } || true
mkdir -p "$RAW"
# shoot <shots, with commas> <setting> ...: each of these settings shows the fixture's screens in its own state.
shoot() { local only=$1; shift; (cd "$ROOT" && env ONLY="$only" "$@" node tools/screenshots/shoot.mjs tools/screenshots/fixtures/process-guide.mjs "$RAW" "http://127.0.0.1:$PORT" > "$RAW/$$-$RANDOM.log" 2>&1) || echo "Failed: $only" >&2; }
rm -f "$RAW"/sel-*.png "$RAW"/*.log
( shoot sel-signed-tablet,sel-propose-tablet,sel-observe,sel-tests MODE=coach
  shoot sel-games,sel-recommend,sel-sign,sel-feedback MODE=coach ) &
( shoot sel-open-dates,sel-open-check MODE=admin
  shoot sel-committee-tablet MODE=admin COMMITTEE=1
  shoot sel-cut-tablet MODE=cut; shoot sel-team-tablet MODE=proposed ) &
( shoot sel-athlete MODE=athlete; shoot sel-feedback-read MODE=athlete FEEDBACK=1
  shoot sel-signoff MODE=auditor SIGN=1; shoot sel-audit-tablet MODE=auditor ) &
wait
[ "$(ls "$RAW"/sel-*.png | wc -l)" = 17 ] || { echo "Some screens are missing; see $RAW/*.log" >&2; exit 1; }
rm -f "$(dirname "$0")"/source/shots/sel-*.png
cp "$RAW"/sel-*.png "$(dirname "$0")/source/shots/"
ls "$(dirname "$0")/source/shots/" | grep -c '^sel-'
