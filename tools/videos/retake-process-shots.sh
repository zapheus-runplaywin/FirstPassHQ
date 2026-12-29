#!/bin/bash
# retake-process-shots.sh: takes again the app screens the selections process guides show (pg01 to pg03),
# into source/shots/sel-*.png, and eoi-*.png for the one on expressions of interest (games, not trials).
# Phones are 390 points wide, and tablets 860 so they can be read in a video.
# Needs the web app already built in $WEB and served on $PORT, as retake-feature-shots.sh does. Sample people only.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/../.." && pwd); PORT=${PORT:-8099}; RAW=${RAW:-/tmp/process-shots}
[ -n "${CHROMIUM:-}" ] || { [ -x /opt/pw-browsers/chromium ] && export CHROMIUM=/opt/pw-browsers/chromium; } || true
mkdir -p "$RAW"
# shoot <shots, with commas> <setting> ...: each of these settings shows the fixture's screens in its own state.
shoot() { local only=$1; shift; (cd "$ROOT" && env ONLY="$only" "$@" node tools/screenshots/shoot.mjs tools/screenshots/fixtures/process-guide.mjs "$RAW" "http://127.0.0.1:$PORT" > "$RAW/$$-$RANDOM.log" 2>&1) || echo "Failed: $only" >&2; }
rm -f "$RAW"/sel-*.png "$RAW"/eoi-*.png "$RAW"/*.log
( shoot sel-signed-tablet,sel-propose-tablet,sel-observe,sel-tests MODE=coach
  shoot sel-games,sel-recommend,sel-sign,sel-feedback MODE=coach ) &
( shoot sel-open-dates,sel-open-check,sel-guest-start MODE=admin
  shoot sel-guest-home,sel-guest-sign MODE=tablet
  shoot sel-committee-tablet MODE=admin COMMITTEE=1
  shoot sel-cut-tablet MODE=cut; shoot sel-team-tablet MODE=proposed ) &
( shoot sel-athlete MODE=athlete; shoot sel-feedback-read MODE=athlete FEEDBACK=1
  shoot sel-signoff MODE=auditor SIGN=1; shoot sel-audit-tablet MODE=auditor; shoot sel-agree-tablet MODE=selector ) &
wait
( shoot eoi-observe,eoi-observe-video,eoi-recommend,eoi-sign,eoi-feedback EOI=1 MODE=coach
  shoot eoi-tests EOI=1 MODE=coach ROUND='Fitness testing:2:1'; shoot eoi-games EOI=1 MODE=coach ROUND='Match play:2:2' ) &
( shoot eoi-open-dates,eoi-open-check EOI=1 MODE=admin; shoot eoi-guest-start EOI=1 MODE=admin GUEST=1; shoot eoi-guest-home,eoi-guest-sign EOI=1 MODE=tablet; shoot eoi-join EOI=1 MODE=join
  shoot eoi-committee-tablet EOI=1 MODE=admin COMMITTEE=1 ROUND='Club games:1:2' ) &
( shoot eoi-athlete EOI=1 MODE=athlete; shoot eoi-feedback-read EOI=1 MODE=athlete FEEDBACK=1
  shoot eoi-signoff EOI=1 MODE=auditor SIGN=1; shoot eoi-audit-tablet EOI=1 MODE=auditor; shoot eoi-agree-tablet EOI=1 MODE=selector ) &
wait
# Setting up a tablet for a guest selector (sm01), for admins.
( shoot sel-admin-rounds,sel-admin-guest,sel-admin-used MODE=admin; shoot sel-admin-add MODE=admin ADD=1 ) &
( shoot sel-guest-pin MODE=tablet TABLET=setup; shoot sel-admin-member,sel-admin-check MODE=guest ) &
wait
[ "$(ls "$RAW"/sel-*.png "$RAW"/eoi-*.png | wc -l)" = 47 ] || { echo "Some screens are missing; see $RAW/*.log" >&2; exit 1; }
rm -f "$(dirname "$0")"/source/shots/sel-*.png "$(dirname "$0")"/source/shots/eoi-*.png
cp "$RAW"/sel-*.png "$RAW"/eoi-*.png "$(dirname "$0")/source/shots/"
ls "$(dirname "$0")/source/shots/" | grep -cE '^(sel|eoi)-'
