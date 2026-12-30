#!/bin/bash
# retake-kpi-shots.sh: takes again the app screens the season KPIs process guide shows (pk01), into
# source/shots/kpi-*.png. Phones are 390 points wide, and the tablet 860 so it can be read in a video.
# Needs the web app already built and served on $PORT, as retake-feature-shots.sh does. Sample people only.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/../.." && pwd); PORT=${PORT:-8099}; RAW=${RAW:-$(mktemp -d)}
[ -n "${CHROMIUM:-}" ] || { [ -x /opt/pw-browsers/chromium ] && export CHROMIUM=/opt/pw-browsers/chromium; } || true
# shoot <shots, with commas> <setting> ...: those screens, on that person's phone, at that point in the season.
shoot() { local only=$1; shift; (cd "$ROOT" && env ONLY="$only" "$@" node tools/screenshots/shoot.mjs tools/screenshots/fixtures/kpi-guide.mjs "$RAW" "http://127.0.0.1:$PORT" > "$RAW/$only.log" 2>&1) || echo "Failed: $only" >&2; }
( shoot kpi-feature,kpi-dates,kpi-report-tablet WHO=dana STAGE=end
  shoot kpi-list-casey WHO=casey; shoot kpi-jordan-empty,kpi-add WHO=casey EMPTY=1; shoot kpi-alex WHO=casey ) &
( shoot kpi-list-morgan,kpi-casey,kpi-sam-edit WHO=morgan
  shoot kpi-list-jordan,kpi-progress WHO=jordan STAGE=progress; shoot kpi-own-view WHO=jordan STAGE=mid ) &
( shoot kpi-todo-casey,kpi-review WHO=casey STAGE=mid; shoot kpi-target WHO=casey STAGE=mid
  shoot kpi-todo-jordan,kpi-confirm WHO=jordan STAGE=confirm; shoot kpi-list-logan,kpi-logan WHO=logan STAGE=confirm ) &
( shoot kpi-result,kpi-result-alex WHO=casey STAGE=end; shoot kpi-result-casey,kpi-result-sam WHO=morgan STAGE=end ) &
wait
[ "$(ls "$RAW"/kpi-*.png | wc -l)" = 24 ] || { echo "Some screens are missing; see $RAW" >&2; exit 1; }
cp "$RAW"/kpi-*.png "$(dirname "$0")/source/shots/"
echo "24 screenshots, taken in $RAW"
