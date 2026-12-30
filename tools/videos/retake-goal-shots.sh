#!/bin/bash
# retake-goal-shots.sh: takes again the app screens the game goals process guide shows (gg01), into
# source/shots/goal-*.png. Each is one person's phone at one point in the week.
# Needs the web app already built and served on $PORT, as retake-feature-shots.sh does. Sample people only.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/../.." && pwd); PORT=${PORT:-8099}; RAW=$(mktemp -d)
[ -n "${CHROMIUM:-}" ] || { [ -x /opt/pw-browsers/chromium ] && export CHROMIUM=/opt/pw-browsers/chromium; } || true
# shoot <shots, with commas> <whose phone> <how far the week has got>
shoot() { (cd "$ROOT" && env ONLY="$1" "$2" "$3" node tools/screenshots/shoot.mjs tools/screenshots/fixtures/goal-guide.mjs "$RAW" "http://127.0.0.1:$PORT" > "$RAW/$1.log" 2>&1) || echo "Failed: $1" >&2; }
( shoot goal-lookup,goal-import MODE=dana PHASE=sunday; shoot goal-todo-team,goal-team-first MODE=casey PHASE=sunday
  shoot goal-team-second MODE=casey PHASE=onegoal; shoot goal-say,goal-say-typed MODE=priya PHASE=comment
  shoot goal-my-team,goal-own-first MODE=jordan PHASE=own ) &
( shoot goal-own-second MODE=jordan PHASE=oneown; shoot goal-ella,goal-ella-edit MODE=ella PHASE=own
  shoot goal-people,goal-athlete,goal-coach-adds MODE=casey PHASE=wednesday; shoot goal-mia-before,goal-mia MODE=mia PHASE=thursday ) &
( shoot goal-todo-reflect,goal-reflect-first MODE=jordan PHASE=played; shoot goal-reflect-second MODE=jordan PHASE=reflectedone
  shoot goal-review-first MODE=casey PHASE=reflected; shoot goal-review-second MODE=casey PHASE=reviewedone ) &
( shoot goal-todo-comment,goal-look,goal-reflected,goal-comment MODE=casey PHASE=reviewed
  shoot goal-family,goal-child,goal-parent-games MODE=logan PHASE=commented
  shoot goal-casey-said,goal-next-open,goal-next MODE=jordan PHASE=next ) &
wait
[ "$(ls "$RAW"/goal-*.png | wc -l)" = 32 ] || { echo "Some screens are missing; see $RAW" >&2; exit 1; }
cp "$RAW"/goal-*.png "$(dirname "$0")/source/shots/"
echo "32 screenshots, taken in $RAW"
