# Store screenshots, step 1: takes each app screen the store images show, in the generic
# edition (Bayside Netball Club, FirstPass HQ's own look), sample people only.
# Phones at 390 x 800 points, 3x; tablets upright (820 x 1180) and on their side (1180 x 820), 2x.
# Usage (from tools/screenshots, with a web export served at BASE whose __common-*.js has the
# club code and name swapped to BAYSIDE / Bayside Netball Club, as for the PDF editions):
#   BASE=http://127.0.0.1:8098 python3 ../store/shoot.py <outDir> [name ...]
# compose.mjs then puts each into the store frames.
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
OUT = sys.argv[1]
ONLY = set(sys.argv[2:])
os.makedirs(OUT, exist_ok=True)
PHONE = dict(width=390, height=800)
UP = dict(width=820, height=1180)
SIDE = dict(width=1180, height=820)
# name, fixture, environment, scale, shot options
T = [
 ('today', 'user-guide.mjs', {'MODE': 'coach'}, 3, dict(path='/', **PHONE)),
 ('read-receipts', 'messages.mjs', {'MODE': 'coach'}, 3, dict(like='5-read-receipts', **PHONE)),
 ('injury', 'injuries.mjs', {'MODE': 'athlete'}, 3, dict(like='3-athlete-injury', **PHONE)),
 ('consent', 'consents.mjs', {'MODE': 'consent'}, 3, dict(like='consent', **PHONE)),
 ('family', 'guardian-card.mjs', {'MODE': 'home'}, 3, dict(path='/family', **PHONE)),
 ('attendance', 'attendance.mjs', {'MODE': 'coach'}, 3, dict(path='/attendance/new', then={'press': ['Alex Nguyen: Present', 'Lena Ortiz: Present', 'Jordan Kim: Present']}, **PHONE)),
 ('calendar', 'committee.mjs', {}, 3, dict(path='/calendar', wait=3500, **PHONE)),
 ('game-day', 'game-day-card.mjs', {'PHASE': 'before'}, 3, dict(like='game-day-card', **PHONE)),
 ('tablet-today', 'user-guide.mjs', {'MODE': 'manager'}, 2, dict(path='/', **SIDE)),
 ('tablet-team', 'user-guide.mjs', {'MODE': 'coach'}, 2, dict(path='/team', **SIDE)),
 ('tablet-calendar', 'committee.mjs', {}, 2, dict(path='/calendar', wait=3500, **SIDE)),
 ('tablet-injuries', 'injuries.mjs', {'MODE': 'coach'}, 2, dict(path='/injuries', settle=1500, click=['Priya Shah · Right hamstring'], **SIDE)),
 ('tablet-attendance', 'attendance.mjs', {'MODE': 'coach'}, 2, dict(path='/attendance/new', then={'press': ['Alex Nguyen: Present', 'Lena Ortiz: Present', 'Jordan Kim: Present']}, **SIDE)),
 ('tablet-today-up', 'user-guide.mjs', {'MODE': 'manager'}, 2, dict(path='/', **UP)),
 ('tablet-team-up', 'user-guide.mjs', {'MODE': 'coach'}, 2, dict(path='/team', **UP)),
 ('tablet-attendance-up', 'attendance.mjs', {'MODE': 'coach'}, 2, dict(path='/attendance/new', then={'press': ['Alex Nguyen: Present', 'Lena Ortiz: Present', 'Jordan Kim: Present']}, **UP)),
 ('tablet-calendar-up', 'committee.mjs', {}, 2, dict(path='/calendar', wait=3500, **UP)),
]
def run(t):
    name, fix, extra, scale, shot = t
    env = dict(os.environ, FIX=fix, ED='generic', SCALE=str(scale), SHOTS=json.dumps([dict(name=name, **shot)]), DEBUG='1')
    for k in ('MODE', 'PHASE', 'FEATURES'): env.pop(k, None)
    env.update(extra)
    r = subprocess.run(['node', 'shoot-ed.mjs', 'fixtures/wrap.mjs', OUT] + ([os.environ['BASE']] if os.environ.get('BASE') else []), env=env, capture_output=True, text=True)
    err = [l for l in (r.stdout + r.stderr).splitlines() if l.startswith('PAGEERROR') or 'Error' in l[:40]]
    return name, err[:2]
todo = [t for t in T if not ONLY or t[0] in ONLY]
with ThreadPoolExecutor(4) as ex:
    for name, err in ex.map(run, todo):
        if err: print(name, err)
print('done', len(todo))
