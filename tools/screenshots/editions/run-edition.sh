#!/bin/bash
# Shoots and crops the edition copies of the guide screens changed since build 557.
# Usage: run-edition.sh <edition dir (patched shoot.mjs + fixtures)> <port of the edition's web export> <guide images dir> <out dir>
set -e
cd "$1"; PORT=$2; G=$3; OUT=$4; mkdir -p "$OUT"
run(){ f=$1; shift; d=shots/$(echo "$f $*" | tr ' =' '--'); mkdir -p $d; env "$@" node shoot.mjs fixtures/$f.mjs $d http://127.0.0.1:$PORT 2>&1 | grep -v unhandled | head -3 || true; }
m(){ python3 /tmp/claude-0/ed/match.py $G/$1.png $OUT/$1.png "${@:2}"; }
for x in athlete manager guest physio coach; do run user-guide MODE=$x; done
run preferred-name MODE=committee; run roles MODE=home; run club-settings MODE=pilot; run date-of-birth MODE=under13
run club-password AS_NEW=1; run club-password AS_NEW=apple; run registers MODE=settings; run optional-squads MODE=off
run todo MODE=admin; run record-access MODE=home
# crops
m home-athlete shots/user-guide-MODE-athlete/athlete-home.png; m manager-home shots/user-guide-MODE-manager/*.png
m guest-home shots/user-guide-MODE-guest/*.png; m physio-home shots/user-guide-MODE-physio/*.png; m coach-home shots/user-guide-MODE-coach/*.png
m committee-home shots/preferred-name-MODE-committee/committee-home.png; m your-details shots/preferred-name-MODE-committee/your-details.png
m home-two-roles shots/roles-MODE-home/*.png; m club-settings-features shots/club-settings-MODE-pilot/club-settings-features.png
m club-settings-pilot shots/club-settings-MODE-pilot/club-settings-pilot.png; m join-under-13 shots/date-of-birth-MODE-under13/*.png
m join shots/club-password-AS_NEW-1/*.png; m join-hidden-email shots/club-password-AS_NEW-apple/*.png
m club-settings-registers shots/registers-MODE-settings/*.png; m club-settings-squads shots/optional-squads-MODE-off/club-settings-squads.png
m admin-home shots/todo-MODE-admin/*.png; m guardian-home shots/record-access-MODE-home/*.png
