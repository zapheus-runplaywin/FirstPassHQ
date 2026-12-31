#!/bin/bash
# retake-feature-shots.sh: takes again the real app screenshots in source/shots/, which the videos
# on the newer features show (more-*, milestones-*: game day card, milestones, tests, community
# hours). They come from the screenshot fixtures in tools/screenshots/fixtures/, sample people only,
# in FirstPass HQ's own look with the made-up Bayside Netball Club, never a club's.
# Builds the web app into $WEB first unless it is there already. See README.md.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/../.." && pwd)
WEB=${WEB:-/tmp/web-videos}; RAW=${RAW:-/tmp/feature-shots}; PORT=${PORT:-8099}
[ -n "${CHROMIUM:-}" ] || { [ -x /opt/pw-browsers/chromium ] && export CHROMIUM=/opt/pw-browsers/chromium; } || true
if [ ! -f "$WEB/index.html" ]; then
  (cd "$ROOT" && EXPO_PUBLIC_SUPABASE_URL=https://example.supabase.co EXPO_PUBLIC_SUPABASE_ANON_KEY=x EXPO_OFFLINE=1 \
    EXPO_PUBLIC_CLUB_CODE=BAYSIDE EXPO_PUBLIC_CLUB_NAME='Bayside Netball Club' \
    npx expo export -p web --clear --output-dir "$WEB")
fi
python3 "$ROOT/tools/screenshots/serve.py" "$WEB" "$PORT" > /dev/null 2>&1 & SERVER=$!
trap 'kill $SERVER' EXIT
sleep 2
mkdir -p "$RAW"
shoot() { local fx=$1; shift; (cd "$ROOT" && env "$@" node tools/screenshots/shoot.mjs "tools/screenshots/fixtures/$fx.mjs" "$RAW" "http://127.0.0.1:$PORT" > /dev/null 2>&1); }
for m in athlete child parent admin; do shoot milestones MODE=$m; done
for m in athlete coach admin parent records; do shoot fitness-tests MODE=$m; done
for m in athlete log guardian coach approve committee admin settings; do shoot community-hours MODE=$m; done
for m in list child parent post signups committee waiting waitlist calendar report reminder remind adjust adjusted; do shoot community-opportunities MODE=$m; done
for p in before after edit manager; do shoot game-day-card PHASE=$p; done
for m in roles coachown; do shoot community-hours MODE=$m; done
for m in athlete parent parentday day manager managerday calendar eventathlete coach bringin adminbring admin; do shoot tours MODE=$m; done
for m in moves games game ask fixtures report reportlist; do shoot playing-up MODE=$m; done
for m in athlete minor coach admin; do shoot award-nominations MODE=$m; done

# Each shot the videos use, cropped to the points (half the pixels) they show: name, from, to.
python3 - "$RAW" "$(dirname "$0")/source/shots" <<'PY'
import sys
from pathlib import Path
from PIL import Image
raw, out = Path(sys.argv[1]), Path(sys.argv[2])
out.mkdir(exist_ok=True)
for old in out.glob('*.png'):
    if not old.name.startswith(('sel-', 'eoi-', 'inj-', 'trip-', 'plan-', 'kpi-', 'goal-', 'chk-', 'safe-')):  # the process, injury, tour, session plan, KPI, game goal and child safety scripts below take those
        old.unlink()
SHOTS = {
    'game-day-card': None, 'game-day-card-after': None, 'game-day-edit': (0, 1000), 'game-day-manager': (0, 700),
    'milestones-wall': None, 'milestones-earlier': None, 'milestones-team-card': None, 'milestones-child': None,
    'milestones-leave': (1000, 1400), 'milestones-consent': None, 'milestones-approve': None,
    'milestones-add': None, 'milestones-on-wall': None, 'milestones-details': None,
    'club-settings-newer': None, 'club-settings-club-records': None,
    'tests-goals': None, 'tests-bests': None, 'tests-own-time': None, 'tests-team-card': None, 'tests-home': None,
    'tests-record': None, 'tests-set-goal': None, 'tests-setup': None, 'tests-parent': None,
    'community-hours-athlete': None, 'community-hours-log': None, 'community-hours-guardian': None,
    'community-hours-coach': None, 'community-hours-approve': None, 'community-hours-send-back': None,
    'community-hours-committee': None, 'community-hours-admin': None, 'community-hours-admin-person': (0, 356),
    'community-hours-extra': None, 'community-hours-settings': None,
    'community-opportunities-list': None, 'community-opportunities-committee': None,
    'community-opportunity-child': None, 'community-opportunity-parent': None, 'community-opportunity-adult': None,
    'community-opportunity-post': None, 'community-opportunity-signups': None,
    'community-opportunity-waiting': None, 'community-opportunity-waitlist': None,
    'community-opportunity-calendar': None,
    'community-hours-adjust': None, 'community-hours-adjusted': (0, 800),
    'community-hours-report': None, 'community-hours-reminder': None, 'community-hours-remind': None,
    'club-records': (0, 700), 'club-records-link': (0, 650),
    'community-hours-roles': None, 'community-hours-coach-own': None,
    'tours-roster-athlete': None, 'tours-roster-parent': None, 'tours-roster-parent-day': None, 'tours-roster-day': None, 'tours-tasks-manager': None, 'tours-day-manager': None,
    'tours-calendar': None, 'tours-event-athlete': None, 'tours-going-coach': None,
    'tours-bring-in': None, 'tours-edit-bring-in': None, 'tours-edit-admin': None,
    'playing-up-moves': None, 'playing-up-games': None, 'playing-up-game': None, 'playing-up-ask': None,
    'playing-up-fixtures': None, 'playing-up-report': None, 'playing-up-report-list': None,
    'awards-nominations': None, 'award-nominate': None, 'award-nominate-under-18': None, 'award-score-card': None,
    'award-nominations-step': None, 'award-nominations-dates': None, 'award-score-card-step': None,
    'admin-award-nominations': None,
}
for name, cut in SHOTS.items():
    im = Image.open(raw / f'{name}.png').convert('RGB')
    if cut:
        im = im.crop((0, cut[0] * 2, im.width, min(im.height, cut[1] * 2)))
    im.save(out / f'{name}.png', optimize=True)
print(f'{len(SHOTS)} screenshots in {out}')
PY
# The selections process guides' screens, from the same web app.
PORT=$PORT RAW="$RAW/process" "$ROOT/tools/videos/retake-process-shots.sh"
PORT=$PORT "$ROOT/tools/videos/retake-injury-shots.sh"
PORT=$PORT "$ROOT/tools/videos/retake-tour-shots.sh"
PORT=$PORT "$ROOT/tools/videos/retake-plan-shots.sh"
PORT=$PORT "$ROOT/tools/videos/retake-kpi-shots.sh"
PORT=$PORT "$ROOT/tools/videos/retake-goal-shots.sh"
PORT=$PORT "$ROOT/tools/videos/retake-safety-shots.sh"
