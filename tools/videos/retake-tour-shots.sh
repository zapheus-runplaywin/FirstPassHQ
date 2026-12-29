#!/bin/bash
# retake-tour-shots.sh: takes again the app screens the tours process guide shows (pt01), into
# source/shots/trip-*.png. Each is one person's phone at one point in the story.
# Needs the web app already built and served on $PORT, as retake-feature-shots.sh does. Sample people only.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/../.." && pwd); PORT=${PORT:-8099}; RAW=$(mktemp -d)
[ -n "${CHROMIUM:-}" ] || { [ -x /opt/pw-browsers/chromium ] && export CHROMIUM=/opt/pw-browsers/chromium; } || true
# shoot <shots, with commas> <whose phone> <how far the story has got>
shoot() { (cd "$ROOT" && env ONLY="$1" "$2" "$3" node tools/screenshots/shoot.mjs tools/screenshots/fixtures/tour-guide.mjs "$RAW" "http://127.0.0.1:$PORT" > "$RAW/$1.log" 2>&1) || echo "Failed: $1" >&2; }
( shoot trip-setup MODE=admin PHASE=going; shoot trip-going MODE=coach PHASE=going; shoot trip-out,trip-bring-in MODE=coach PHASE=out
  shoot trip-picked MODE=coach PHASE=picked; shoot trip-earlier,trip-by-day-sunday MODE=manager PHASE=after ) &
( shoot trip-meals,trip-lunch,trip-time,trip-helper MODE=manager PHASE=meals
  shoot trip-share MODE=manager PHASE=sharing; shoot trip-by-day-friday,trip-by-day-saturday MODE=manager PHASE=friday
  shoot trip-friday-before MODE=manager PHASE=fridaybefore; shoot trip-swap MODE=manager PHASE=shared ) &
( shoot trip-todo-jordan,trip-mine MODE=athlete PHASE=shared; shoot trip-todo-logan,trip-mine-logan MODE=parent PHASE=shared
  shoot trip-todo-today,trip-thursday MODE=athlete PHASE=thursday ) &
( shoot trip-by-day-thursday,trip-ice MODE=manager PHASE=thursdaydone; shoot trip-cant MODE=athlete PHASE=friday
  shoot trip-give,trip-todo-sam MODE=manager PHASE=handedback ) &
wait
[ "$(ls "$RAW"/trip-*.png | wc -l)" = 27 ] || { echo "Some screens are missing; see $RAW" >&2; exit 1; }
cp "$RAW"/trip-*.png "$(dirname "$0")/source/shots/"
echo "27 screenshots, taken in $RAW"
