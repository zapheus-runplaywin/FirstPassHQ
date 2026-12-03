# Every screenshot of a member's page for admins in docs/user-guide.md, through fixtures/wrap.mjs.
# A member's page is in tabs (Overview, Roles, Checks, Family, History): each shot opens the full
# record where the member is waiting, taps its tab, then scrolls to the part the guide shows.
# Usage: python3 member-tabs.py <outDir> [name ...]   (HEIGHT=1800 to see a whole tab while choosing where a shot starts)
# Each is 390 wide and 700 or less tall (2x: at most 1400 px). Copy to docs/user-guide/ by name.
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
OUT = sys.argv[1] if len(sys.argv) > 1 else 'm12'
ONLY = set(sys.argv[2:])
TALL = os.environ.get('HEIGHT')
os.makedirs(OUT, exist_ok=True)
FULL = 'Full record'
OPEN = 'Open the full record'
# name, fixture, MODE, the fixture's shot to start from, clicks, the text to scroll to the top (or None), height,
# and any shot options to replace
T = [
 ('member-overview', 'stand-down.mjs', 'stooddown', 'member-stood-down', [], None, 700),
 ('member-overview-child', 'link-codes.mjs', 'admin', '5-member-link-request', [], None, 570),
 ('member-new', 'date-of-birth.mjs', 'request', 'member-new', [FULL], None, 700),
 ('member-date-of-birth', 'date-of-birth.mjs', 'request', 'member-new', [FULL, 'Roles'], None, 700),
 ('member-date-checked', 'date-of-birth.mjs', 'request', 'member-new', [FULL, 'Checks'], 'How you checked', 690),
 ('member-guardian-search', 'date-of-birth.mjs', 'request', 'member-new', [FULL, 'Family'], None, 540),
 ('member-approve', 'verification.mjs', 'admin', '1-admin-verify', [OPEN, 'Checks'], 'Verify who they are', 700),
 ('member-under-18', 'link-codes.mjs', 'linked', '7-member-under-18', ['Family'], None, 440),
 ('member-link-request', 'link-codes.mjs', 'admin', '5-member-link-request', ['Family'], None, 640),
 ('member-link-parent', 'link-codes.mjs', 'parent', '6-member-link-parent', [OPEN, 'Family'], None, 540),
 ('member-guardian', 'guardians.mjs', 'admin', '2-guardian-member', ['Family'], None, 360),
 ('member-verify-id', 'guardian-history.mjs', 'verify', 'member-verify-id', [OPEN, 'Checks', 'ID sighted'], 'How you checked', 700),
 ('member-guardian-history', 'guardian-history.mjs', 'history', 'member-guardian-history', ['Family', 'Chris Lee  ✕'], 'Parents and guardians', 700),
 ('member-history', 'guardian-history.mjs', 'history', 'member-guardian-history', ['History'], None, 600, {'then': {}}),
 ('member-wwcc', 'committee-wwcc.mjs', 'coach', 'member-wwcc', [FULL, 'Checks'], None, 700),
 ('member-wwcc-exempt', 'committee-wwcc.mjs', 'exempt', 'member-wwcc-exempt', ['Checks'], None, 505),
 ('member-wwcc-admin', 'committee-wwcc.mjs', 'admin', 'member-wwcc-admin', ['Checks'], None, 452),
 ('member-screening-notice', 'wwcc-records.mjs', 'notice', 'member-screening-notice', ['Checks'], 'Screening Unit notices', 700),
 ('member-wwcc-sent', 'wwcc-send.mjs', 'admin', 'member-wwcc-sent', ['Checks'], 'Working With Children Check', 700),
 ('member-volunteer-exempt', 'volunteer-exemption.mjs', 'admin', 'member-volunteer-exempt', ['Checks'], None, 700),
 ('member-volunteer', 'volunteers.mjs', 'admin', 'member-volunteer-admin', ['Roles'], ['Temporary helper', 1], 700, {'scroll': 130}),
 ('member-visitor-exempt', 'volunteers.mjs', 'admin', 'member-volunteer-admin', ['Checks'], 'Working With Children Check', 700),
 ('member-wwcc-application', 'wwcc-application.mjs', 'record', 'member-wwcc-application', ['Checks', 'Record an application'], 'Check applied for', 700, {'scroll': 150}),
 ('member-wwcc-application-open', 'wwcc-application.mjs', 'open', 'member-wwcc-application-open', ['Checks'], 'Check applied for', 700, {'scroll': 70}),
 ('member-physio', 'team-physios.mjs', 'member', 'member-physio', ['Roles'], 'Physio title', 610),
 ('member-head-physio', 'team-physios.mjs', 'head', 'member-head-physio', ['Roles'], 'Physio title', 520),
 ('no-app-child-admin', 'no-app-child.mjs', 'admin', '3-no-app-child-admin', [OPEN, 'Family', 'Check and add Charlie Lee'], 'Charlie Lee', 680),
 ('records-admin', 'record-access.mjs', 'admin', 'records-member', ['History'], None, 520),
 ('member-title', 'preferred-name.mjs', 'admin', 'member-title', ['Roles'], 'Roles they hold', 610),
 ('member-coach-title', 'member-titles.mjs', 'member', 'member-coach-title', ['Roles'], 'Teams', 700),
 ('member-committee-coach', 'committee-roles.mjs', 'member', 'committee-plus-coach', ['Roles', 'Coach', 'Open Squad'], 'Roles they hold', 700, {'then': {}}),
 ('member-roles', 'roles.mjs', 'admin', 'member-roles', ['Roles'], 'Roles they hold', 700),
 ('delete-member', 'delete.mjs', 'admin', '1-admin-delete-member', ['Delete member'], 'Reason if removing access', 700),
 ('member-stand-down', 'stand-down.mjs', 'standdown', 'member-stand-down', ['Checks', 'Interim negative notice'], 'Stand down', 670, {'fill': [], 'then': {'fill': [['Kept with the record. Only admins see it.', 'Screening Unit letter received 12/10']]}}),
 ('member-stood-down', 'stand-down.mjs', 'stooddown', 'member-stood-down', ['Checks'], 'Stand down', 700, {'scroll': 170}),
 ('member-guest-check', 'calendar-audiences.mjs', 'member', 'member-guest-check', ['Checks'], None, 700),
 ('todo-member-done', 'member-todos.mjs', 'done', 'todo-member-done', [], None, 700),
 ('todo-member-dob', 'member-todos.mjs', 'dob', 'todo-member-dob', [], None, 560),
]
def run(t):
    name, fix, mode, like, click, to, height = t[:7]
    shot = dict(name=name, like=like, click=click, height=int(TALL) if TALL else height, **(t[7] if len(t) > 7 else {}))
    if to and not TALL: shot['to'] = to
    env = dict(os.environ, FIX=fix, MODE=mode, SHOTS=json.dumps([shot]), DEBUG='1')
    r = subprocess.run(['node', os.environ.get('SHOOT', 'shoot.mjs'), 'fixtures/wrap.mjs', OUT] + ([os.environ['BASE']] if os.environ.get('BASE') else []), env=env, capture_output=True, text=True)
    err = [l for l in (r.stdout + r.stderr).splitlines() if l.startswith('PAGEERROR') or 'Error' in l[:60]]
    return name, err[:2]
todo = [t for t in T if not ONLY or t[0] in ONLY]
with ThreadPoolExecutor(5) as ex:
    for name, err in ex.map(run, todo):
        if err: print(name, err)
print('done', len(todo))
