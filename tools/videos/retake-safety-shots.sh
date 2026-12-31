#!/bin/bash
# retake-safety-shots.sh: takes again the app screens the two child safety process guides show (wc01 and cs01),
# into source/shots/chk-*.png and safe-*.png. Phones are 390 points wide, and the tablets 860 so they can be read
# in a video. Needs the web app already built and served on $PORT, as retake-feature-shots.sh does. Sample people only.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/../.." && pwd); PORT=${PORT:-8099}; RAW=$(mktemp -d)
export TZ=Australia/Perth; export CLOCK_SHIFT_HOURS=$((19 - 10#$(date +%H)))  # evening, when clubs meet
[ -n "${CHROMIUM:-}" ] || { [ -x /opt/pw-browsers/chromium ] && export CHROMIUM=/opt/pw-browsers/chromium; } || true
# shoot <shots, with commas> <fixture they come from> <its MODE>
shoot() { (cd "$ROOT" && env ONLY="$1" FROM="$2" MODE="$3" node tools/screenshots/shoot.mjs tools/screenshots/fixtures/safety-guide.mjs "$RAW" "http://127.0.0.1:$PORT" > "$RAW/$1.log" 2>&1) || echo "Failed: $1" >&2; }
( shoot chk-officer wwcc-records officer; shoot chk-dates committee-checks admin; shoot chk-approve approve-without-wwcc coach
  shoot chk-which screening-choice steps; shoot chk-declaration volunteer-exemption declaration
  shoot chk-applied wwcc-application declaration; shoot chk-applied-open wwcc-application open; shoot chk-helper volunteers home ) &
( shoot chk-paused wwcc-send paused; shoot chk-send wwcc-send send; shoot chk-waiting wwcc-send waiting
  shoot chk-card,chk-how,chk-register,chk-confirm wwcc-steps check; shoot chk-notice,chk-notice-confirm,chk-told wwcc-steps notice
  shoot chk-todos committee-wwcc todos; shoot chk-stood stand-down stooddown ) &
( shoot chk-report-tablet,safe-under-18s-tablet reports admin
  shoot safe-posts concerns settings; shoot safe-contacts,safe-raise,safe-raise-who,safe-raise-name concerns raise
  shoot safe-register concerns register; shoot safe-concern concerns concern; shoot safe-clocks concerns clocks
  shoot safe-escalation concerns escalation; shoot safe-times concerns times; shoot safe-wellbeing concerns wellbeing ) &
( shoot safe-conduct code-of-conduct admin; shoot safe-training integrity committee; shoot safe-under-13 join-steps under13
  shoot safe-parent-code join-steps guardian; shoot safe-date date-of-birth admin; shoot safe-locked link-codes locked
  shoot safe-link link-codes admin; shoot safe-verify guardian-history verify; shoot safe-consent consents consent
  shoot safe-copies messages guardian; shoot safe-open messages member; shoot safe-chat chat-groups coach
  shoot safe-viewed record-access guardian; shoot safe-changed record-access activity ) &
wait
[ "$(ls "$RAW"/*.png | wc -l)" = 47 ] || { echo "Some screens are missing; see $RAW" >&2; exit 1; }
cp "$RAW"/chk-*.png "$RAW"/safe-*.png "$(dirname "$0")/source/shots/"
echo "47 screenshots, taken in $RAW"
