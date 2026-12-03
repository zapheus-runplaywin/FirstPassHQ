# The Messages screenshots in docs/user-guide.md, through fixtures/wrap.mjs.
# Usage: python3 msg-shots.py <outDir> [name ...]   (env SHOOT, BASE as guide-tabs.py)
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
OUT = sys.argv[1] if len(sys.argv) > 1 else 'msg'
ONLY = set(sys.argv[2:])
os.makedirs(OUT, exist_ok=True)
U = lambda n: '00000000-0000-0000-0000-%012d' % n
T = [
 ('inbox', 'messages.mjs', 'member', dict(path='/messages', height=700)),
 ('inbox-search', 'messages.mjs', 'member', dict(path='/messages', height=460, fill=[['Search messages', 'uniform']])),
 ('inbox-empty', 'messages.mjs', 'empty', dict(path='/messages', height=520)),
 ('inbox-archived', 'messages.mjs', 'member', dict(path='/messages', height=560, click=['Archived'])),
 ('messages-sent', 'messages.mjs', 'coach', dict(path='/messages', height=600, click=['Sent'])),
 ('messages-guardian', 'messages.mjs', 'guardian', dict(path='/messages', height=700)),
 ('message-mark-unread', 'messages.mjs', 'member', dict(path='/messages/' + U(902), height=400)),
 ('read-receipts', 'messages.mjs', 'coach', dict(path='/messages/' + U(901), height=700, scroll=110)),
 ('new-message-coach', 'messages.mjs', 'coach', dict(path='/messages/new', height=700)),
 ('chat-groups', 'chat-groups.mjs', 'coach', dict(path='/messages', height=700, cachedClub=True, click=['Groups', 'Hidden groups'])),
 ('admin-groups-tab', 'chat-groups.mjs', 'admin', dict(path='/messages', height=700, cachedClub=True, click=['Groups'])),
 ('chat-group', 'chat-groups.mjs', 'coach', dict(path='/messages/group/' + U(701), height=700, cachedClub=True)),
 ('chat-group-swipe', 'chat-groups.mjs', 'coach', dict(path='/messages/group/' + U(701), height=700, cachedClub=True, drag=[250, 380, 120, 382])),
 ('message-question-guardian', 'message-questions.mjs', 'guardian', dict(path='/messages/' + U(901), height=700)),
 ('chat-block', 'chat-blocks.mjs', 'member', dict(path='/messages/' + U(901), height=700, cachedClub=True, click=['Block Sam Rivera'])),
 ('message-guardian-notice', 'guardian-history.mjs', 'notice', dict(path='/messages/' + U(950), height=460)),
 ('message-question-inbox', 'message-questions.mjs', 'athlete', dict(path='/messages', height=600)),
 ('tablet-messages', 'messages.mjs', 'member', dict(path='/messages', width=1180, height=700, settle=800, click=['Training moves to Lords Oval tonight, 6:30 start. Bring a light and dark top, and plenty of water. Discs are in the shed if you need one.'])),
]
def run(t):
    name, fix, mode, shot = t
    env = dict(os.environ, FIX=fix, SHOTS=json.dumps([dict(name=name, **shot)]), DEBUG='1')
    if mode: env['MODE'] = mode
    r = subprocess.run(['node', os.environ.get('SHOOT', 'shoot.mjs'), 'fixtures/wrap.mjs', OUT] + ([os.environ['BASE']] if os.environ.get('BASE') else []), env=env, capture_output=True, text=True)
    err = [l for l in (r.stdout + r.stderr).splitlines() if l.startswith('PAGEERROR') or 'Error' in l[:40]]
    return name, err[:2]
todo = [t for t in T if not ONLY or t[0] in ONLY]
with ThreadPoolExecutor(5) as ex:
    for name, err in ex.map(run, todo):
        if err: print(name, err)
print('done', len(todo))
