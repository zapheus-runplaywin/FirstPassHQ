# Every tab screenshot in docs/user-guide.md (Today, Calendar, Messages, Team, Family, Club, Me),
# through fixtures/wrap.mjs. Usage: python3 guide-tabs.py <outDir> [name ...]
# Each is taken at 390 wide and 700 or less tall (2x: at most 1400 px), so the tab bar shows.
# concerns-lights.png is cropped from club-concerns.png (990-1312 px, the Concerns card under Safety and conduct). Copy the rest to
# docs/user-guide/ by name (club-concerns.png itself isn't used in the guide).
import json, os, subprocess, sys
from datetime import datetime, timedelta
from concurrent.futures import ThreadPoolExecutor
OUT = sys.argv[1] if len(sys.argv) > 1 else 'f1'
ONLY = set(sys.argv[2:])
os.makedirs(OUT, exist_ok=True)
# name, fixture, MODE, shot options
# The day a week from today, when the Country trip in calendar-history.mjs is on its second day.
DAY = str((datetime.now() + timedelta(days=7, hours=float(os.environ.get('CLOCK_SHIFT_HOURS', 0)))).day)
T = [
 ('today-athlete', 'user-guide.mjs', 'athlete', dict(path='/', height=700)),
 ('me-athlete', 'user-guide.mjs', 'athlete', dict(path='/me', height=700)),
 ('me-safety', 'user-guide.mjs', 'athlete', dict(path='/me', height=700, scroll=2000)),
 ('my-account', 'user-guide.mjs', 'athlete', dict(path='/me', height=700, scroll=2000, click=['My account'])),
 ('me-help-full', 'roles.mjs', 'home', dict(path='/me', height=1100, click=['Help'])),
 ('me-safety-full', 'user-guide.mjs', 'athlete', dict(path='/me', height=1700)),
 ('me-help', 'roles.mjs', 'home', dict(path='/me', height=700, click=['Help'])),
 # Video tutorials switched on (FEATURES in fixtures/wrap.mjs), for a coach who is also a parent; the card is first in Help.
 ('me-video-tutorials', 'user-guide.mjs', 'athlete', dict(path='/me', height=700, click=['Help'])),
 ('video-tutorials', 'roles.mjs', 'home', dict(path='/me', height=700, click=['Help', 'Video tutorials'])),
 # Playing in the app as a playlist (DOC-11): the coaches' group from its Play all card: the second "13 videos", since For everyone's has 13 too (the fixture's club has some features off).
 ('video-playlist', 'roles.mjs', 'home', dict(path='/me', height=700, settle=2500, click=['Help', 'Video tutorials'], then={'click': [['13 videos', 1]]})),
 # An admin's list, scrolled to its end: every other role's group one row under For other roles.
 ('video-tutorials-admin', 'committee-wwcc.mjs', 'todos', dict(path='/me', height=700, scroll=20000, click=['Help', 'Video tutorials'])),
 ('check-in', 'check-ins.mjs', 'athlete', dict(path='/check-in', height=700)),
 ('hub-two-roles', 'roles.mjs', 'home', dict(path='/team', height=700)),
 ('today-titles', 'concerns.mjs', 'titles', dict(path='/', height=700)),
 ('survey-today', 'surveys.mjs', 'home', dict(path='/', height=560)),
 ('training-athlete-today', 'integrity.mjs', 'athlete', dict(path='/', height=560)),
 ('todo-athlete', 'todo.mjs', 'athlete', dict(path='/', height=620)),
 ('family-guardian', 'guardian-card.mjs', 'home', dict(path='/family', height=700)),
 ('today-guardian', 'guardian-card.mjs', 'home', dict(path='/', height=500)),
 ('consent-today', 'consents.mjs', 'home', dict(path='/', height=620)),
 ('medical-family', 'consents.mjs', 'home', dict(path='/family', height=700)),
 ('conduct-today', 'code-of-conduct.mjs', 'home', dict(path='/', height=640)),
 ('family-attendance', 'record-access.mjs', 'home', dict(path='/family', height=700, scroll=330)),
 ('records-family', 'record-access.mjs', 'home', dict(path='/family', height=700, scroll=2000)),
 ('today-coach', 'user-guide.mjs', 'coach', dict(path='/', height=560)),
 ('team-coach', 'user-guide.mjs', 'coach', dict(path='/team', height=700)),
 ('team-athlete', 'user-guide.mjs', 'athlete', dict(path='/team', height=700)),
 ('role-paused', 'wwcc-send.mjs', 'paused', dict(path='/', height=700, scroll=130)),
 ('wwcc-sent-waiting', 'wwcc-send.mjs', 'waiting', dict(path='/', height=700)),
 ('session-plans-team', 'session-plans.mjs', 'home', dict(path='/team', height=560)),
 ('today-manager', 'user-guide.mjs', 'manager', dict(path='/', height=700)),
 ('team-manager', 'user-guide.mjs', 'manager', dict(path='/team', height=700)),
 ('committee-check-due', 'committee-checks.mjs', 'home', dict(path='/', height=700)),
 ('today-committee', 'preferred-name.mjs', 'committee', dict(path='/', height=500)),
 ('club-committee', 'preferred-name.mjs', 'committee', dict(path='/club', height=620)),
 ('training-committee-today', 'integrity.mjs', 'committee', dict(path='/', height=520)),
 ('club-committee-reports', 'reports.mjs', 'committee', dict(path='/club', height=640)),
 ('today-physio', 'user-guide.mjs', 'physio', dict(path='/', height=700)),
 ('team-physio', 'user-guide.mjs', 'physio', dict(path='/team', height=700)),
 ('today-guest', 'user-guide.mjs', 'guest', dict(path='/', height=700)),
 ('statistician-check-due', 'committee-checks.mjs', 'statistician', dict(path='/', height=700, scroll=70)),
 ('admin-children-injuries-closed', 'committee-checks.mjs', 'lapsed', dict(path='/', height=700)),
 ('today-titles-acting', 'concerns.mjs', 'acting', dict(path='/', height=700)),
 ('safeguarding-me', 'concerns.mjs', 'home', dict(path='/me', height=700)),
 ('admin-safety-todos', 'committee-wwcc.mjs', 'todos', dict(path='/', height=700, scroll=352)),
 ('assessments-todo', 'assessments.mjs', 'coach', dict(path='/', height=620, cachedClub=True)),
 ('concern-clock-todos', 'concerns.mjs', 'clocks', dict(path='/', height=700, scroll=170)),
 ('concerns-urgent-todo', 'concerns.mjs', 'lights', dict(path='/', height=700)),
 ('club-concerns', 'concerns.mjs', 'lights', dict(path='/club', height=1000)),
 ('medical-todo', 'medical.mjs', 'check', dict(path='/', height=560)),
 ('records-removal-stalled', 'club-settings.mjs', 'stalled', dict(path='/', height=680)),
 ('todo-personal', 'todo-alerts.mjs', 'athlete', dict(path='/', height=700, scroll=180)),
 ('today-admin', 'committee-wwcc.mjs', 'todos', dict(path='/', height=700)),
 # club-admin.png and the other Club tab shots come from fixtures/club-hub.mjs (MODE=quiet|waiting).


 # The squad or team on the Team tab itself (27 November 2026): its rows and its people, no second page.
 ('goals-coach', 'goals.mjs', 'coach', dict(path='/team', height=700, scroll=330)),
 ('captains-team-roster', 'captains.mjs', 'coach', dict(path='/team', height=700, scroll=330)),
 ('team-roster-physio', 'team-physios.mjs', 'roster', dict(path='/team', height=700, scroll=2000, click=['Staff'])),
 ('goals-athlete', 'goals.mjs', 'athlete', dict(path='/goals/athlete/00000000-0000-0000-0000-000000000010?team=00000000-0000-0000-0000-000000000101', height=700)),
 # An admin's page for a team, from Club > Squads and teams.
 ('team-admin', 'captains.mjs', 'admin', dict(path='/team/00000000-0000-0000-0000-000000000111', height=700)),
 ('today-tablet', 'user-guide.mjs', 'manager', dict(path='/', width=820, height=700)),
 ('today-tablet-sideways', 'user-guide.mjs', 'manager', dict(path='/', width=1180, height=700)),
 ('team-tablet', 'user-guide.mjs', 'coach', dict(path='/team', width=820, height=700)),
 # A list with what was tapped open beside it (an iPad on its side, 1180 wide).
 ('tablet-messages', 'messages.mjs', 'member', dict(path='/messages', width=1180, height=700, settle=800,
   click=['Training moves to Lords Oval tonight, 6:30 start. Bring a light and dark top, and plenty of water. Discs are in the shed if you need one.'])),
 ('tablet-members', 'user-guide.mjs', 'members', dict(path='/admin', width=1180, height=700, settle=800, click=['Jess Patel'])),
 ('calendar', 'committee.mjs', '', dict(path='/calendar', height=700, wait=3500)),
 # Month lists only the chosen day's events (4 December 2026): day 2 of the three-day Country trip.
 ('calendar-month', 'calendar-history.mjs', '', dict(path='/calendar', height=700, wait=3500, click=['Month', DAY])),
 ('calendar-shared', 'calendar-audiences.mjs', 'physio', dict(path='/calendar', height=700, wait=3500)),
 ('calendar-fixtures', 'awards.mjs', 'athlete', dict(path='/calendar', height=700, wait=3500)),
 ('inbox', 'messages.mjs', 'member', dict(path='/messages', height=700)),
 ('inbox-archived', 'messages.mjs', 'member', dict(path='/messages', height=560, click=['Archived'])),
 ('messages-sent', 'messages.mjs', 'coach', dict(path='/messages', height=700, click=['Sent'])),
 ('messages-guardian', 'messages.mjs', 'guardian', dict(path='/messages', height=700)),
 ('chat-groups', 'chat-groups.mjs', 'coach', dict(path='/messages', height=700, cachedClub=True, click=['Groups', 'Hidden groups'])),
 ('admin-groups-tab', 'chat-groups.mjs', 'admin', dict(path='/messages', height=700, cachedClub=True, click=['Groups'])),
]
def run(t):
    name, fix, mode, shot = t
    shot = dict(shot)
    features = shot.pop('features', None)
    env = dict(os.environ, FIX=fix, SHOTS=json.dumps([dict(name=name, **shot)]), DEBUG='1')
    if features: env['FEATURES'] = json.dumps(features)
    else: env.pop('FEATURES', None)
    if mode: env['MODE'] = mode
    else: env.pop('MODE', None)
    r = subprocess.run(['node', os.environ.get('SHOOT', 'shoot.mjs'), 'fixtures/wrap.mjs', OUT] + ([os.environ['BASE']] if os.environ.get('BASE') else []), env=env, capture_output=True, text=True)
    err = [l for l in (r.stdout + r.stderr).splitlines() if l.startswith('PAGEERROR') or 'Error' in l[:40]]
    return name, err[:2]
todo = [t for t in T if not ONLY or t[0] in ONLY]
with ThreadPoolExecutor(5) as ex:
    for name, err in ex.map(run, todo):
        if err: print(name, err)
print('done', len(todo))
src = os.path.join(OUT, 'club-concerns.png')
if os.path.exists(src):
    from PIL import Image
    Image.open(src).crop((0, 990, 780, 1312)).save(os.path.join(OUT, 'concerns-lights.png'))
