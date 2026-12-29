#!/bin/bash
# retake-injury-shots.sh: takes again the app screens the injuries process guide shows (pi01), into
# source/shots/inj-*.png. Phones are 390 points wide, and the tablet 860 so it can be read in a video.
# Needs the web app already built and served on $PORT, as retake-feature-shots.sh does. Sample people only.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/../.." && pwd); PORT=${PORT:-8099}; RAW=$(mktemp -d)
[ -n "${CHROMIUM:-}" ] || { [ -x /opt/pw-browsers/chromium ] && export CHROMIUM=/opt/pw-browsers/chromium; } || true
# shoot <shots, with commas> <setting> ...: those screens, on that person's phone, at that point in the injury.
shoot() { local only=$1; shift; (cd "$ROOT" && env ONLY="$only" "$@" node tools/screenshots/shoot.mjs tools/screenshots/fixtures/injury-guide.mjs "$RAW" "http://127.0.0.1:$PORT" > "$RAW/$only.log" 2>&1) || echo "Failed: $only" >&2; }
( shoot inj-settings-clearance,inj-settings-committee FROM=concerns MODE=injurycommittee
  shoot inj-consent FROM=consents MODE=consent; shoot inj-viewed FROM=record-access MODE=guardian
  shoot inj-register FROM=attendance MODE=coach; shoot inj-team FROM=user-guide MODE=manager ) &
( shoot inj-log,inj-logged WHO=casey; shoot inj-new WHO=logan
  shoot inj-list,inj-confirm WHO=finley STAGE=new
  shoot inj-open-logan-concussion WHO=logan STAGE=concussion ) &
( shoot inj-update WHO=logan STAGE=confirmed; shoot inj-ask WHO=logan STAGE=healing
  shoot inj-clear WHO=finley STAGE=healing; shoot inj-open-casey-physio WHO=casey STAGE=physio
  shoot inj-open-logan-asked WHO=logan STAGE=asked ) &
( shoot inj-open-casey-asked WHO=casey STAGE=asked; shoot inj-open-morgan-endorsed WHO=morgan STAGE=endorsed
  shoot inj-open-morgan-physio WHO=morgan STAGE=physio
  shoot inj-report-tablet WHO=dana ) &
wait
[ "$(ls "$RAW"/inj-*.png | wc -l)" = 21 ] || { echo "Some screens are missing; see $RAW" >&2; exit 1; }
cp "$RAW"/inj-*.png "$(dirname "$0")/source/shots/"
echo "21 screenshots, taken in $RAW"
