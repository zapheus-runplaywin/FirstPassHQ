# The guide's screenshots of lists and pages with a line of status on them (the closing sweep of
# the HQ redesign, 26 November 2026: status is bold with a ! in a circle, or green with a tick,
# and never the club's colour). Through fixtures/wrap.mjs, like member-tabs.py.
# Usage: python3 guide-status.py <outDir> [name ...]   (HEIGHT=1800 to see a whole screen while choosing where a shot starts)
# Each is 390 wide and 700 or less tall (2x: at most 1400 px). Copy to docs/user-guide/ by name.
# The member page's own shots (member-screening-notice, member-wwcc-validation, member-wwcc-application-open,
# member-volunteer-exempt, member-link-request, todo-member-dob) are in member-tabs.py, and tablet-members in guide-tabs.py.
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
OUT = sys.argv[1] if len(sys.argv) > 1 else 'sw1'
ONLY = set(sys.argv[2:])
TALL = os.environ.get('HEIGHT')
os.makedirs(OUT, exist_ok=True)
# name, fixture, MODE, the fixture's shot to start from (or None), shot options
T = [
 ('members', 'user-guide.mjs', 'members', None, dict(path='/admin', height=700)),
 ('todo-members-list', 'member-todos.mjs', 'list', 'todo-members-list', dict(height=420)),
 ('todo-member-join', 'member-todos.mjs', 'join', 'todo-member-join', dict(height=700)),
 ('injuries-coach', 'injuries.mjs', 'coach', None, dict(path='/injuries', height=700)),
 ('injuries-committee', 'injuries.mjs', 'committee', None, dict(path='/injuries', height=700, scroll=62)),
 ('tablet-injuries', 'injuries.mjs', 'coach', None, dict(path='/injuries', width=1180, height=700, settle=800, click=['Priya Shah · Right hamstring'])),
 ('concerns-register', 'concerns.mjs', 'register', 'concerns-register', dict(height=700, fullPage=False)),
 ('concern', 'concerns.mjs', 'concern', 'concern', dict(height=700, fullPage=False)),
 ('wellbeing-flags', 'concerns.mjs', 'wellbeing', 'wellbeing-flags', dict(height=700)),
 ('message-access-answer', 'concerns.mjs', 'access-answer', 'message-access-answer', dict(height=700, scroll=75)),
 ('medical-team', 'medical.mjs', 'team', 'medical-team', dict(height=700, scroll=100)),
 ('medical-check', 'medical.mjs', 'check', 'medical-check', dict(height=625, scroll=2000)),
 ('check-ins-coach', 'check-ins.mjs', 'coach', '5-coach-board', dict(height=700)),
 ('check-ins-overview', 'check-ins.mjs', 'committee', '8-committee-overview', dict(height=700)),
 ('check-ins-athlete-history', 'check-ins.mjs', 'coach', '6-athlete-history', dict(height=700, to='The last four weeks. Scores are 1 (bad) to 5 (good).')),
 ('awards', 'awards.mjs', 'athlete', '2-awards', dict(height=650)),
 ('awards-coach', 'awards.mjs', 'coach', '4-coach-awards', dict(height=650)),
 ('award-results', 'reports.mjs', '', 'award-full-results', dict(height=700)),
 ('attendance-session', 'attendance.mjs', 'coach', '4-session', dict(height=700)),
 ('attendance-athletes', 'attendance.mjs', 'coach', '5-athletes', dict(height=700, click=['Athletes'])),
 ('attendance-athlete', 'attendance.mjs', 'coach', '6-athlete', dict(height=540)),
 ('attendance-warning', 'attendance.mjs', 'manager', '7-warning', dict(height=700, to='Session')),
 ('attendance-family', 'family-attendance.mjs', '', 'attendance-family', dict(height=700)),
 ('training-guardian', 'integrity.mjs', 'guardian', 'training-guardian', dict(height=700)),
 ('read-receipts', 'messages.mjs', 'coach', '5-read-receipts', dict(height=700, scroll=110)),
 ('admin-chat-group-warning', 'chat-groups.mjs', 'admin', 'admin-chat-group', dict(height=560, click=['Admins', 'Child Safety Officer', '17 & Under Squad', 'Save'], to='Everyone in 17 & Under Squad, all admins and the Child Safety Officer, plus 1 person')),
]
def run(t):
    name, fix, mode, like, opts = t
    shot = dict(name=name, **opts)
    if like: shot['like'] = like
    if TALL:
        shot['height'] = int(TALL); shot.pop('to', None); shot.pop('scroll', None)
    env = dict(os.environ, FIX=fix, SHOTS=json.dumps([shot]), DEBUG='1')
    if mode: env['MODE'] = mode
    else: env.pop('MODE', None)
    r = subprocess.run(['node', os.environ.get('SHOOT', 'shoot.mjs'), 'fixtures/wrap.mjs', OUT] + ([os.environ['BASE']] if os.environ.get('BASE') else []), env=env, capture_output=True, text=True)
    err = [l for l in (r.stdout + r.stderr).splitlines() if l.startswith('PAGEERROR') or 'Error' in l[:60]]
    return name, err[:2]
todo = [t for t in T if not ONLY or t[0] in ONLY]
with ThreadPoolExecutor(5) as ex:
    for name, err in ex.map(run, todo):
        if err: print(name, err)
print('done', len(todo))
