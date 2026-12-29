// The app screens in the selections process guides (tools/videos, pg01 to pg03), taken by
// tools/videos/retake-process-shots.sh. Sample people only. Phones are 390 points wide; tablets 860, so
// they can be read in a video, and tall, so the video can move down them.
// MODE=cut and MODE=proposed are team-allocation.mjs with the names assessments.mjs uses, so one squad and its
// athletes run through the whole guide; every other MODE is assessments.mjs, with only the shots named here.
import { thunderProfile } from './thunder-club.mjs';

// EOI=1 is the same screens for the guide on expressions of interest (pg03), as eoi-*: lower level games,
// not trials. ROUND='<name>:<phase>:<round>' is the round they show. MODE=join is an admin's join request.
const mode = process.env.MODE;
const eoi = process.env.EOI === '1';
const teams = mode === 'cut' || mode === 'proposed';
// assessments.mjs picks its shots by ONLY too, by their names there, so it doesn't see these names.
const { ONLY } = process.env;
delete process.env.ONLY;
if (mode === 'join') process.env.MODE = 'squad';
if (mode === 'guest') process.env.MODE = 'check';
const base = await import(mode === 'guest' ? './wwcc-steps.mjs' : mode === 'join' ? './join-request-team.mjs' : teams ? './team-allocation.mjs' : './assessments.mjs');
if (ONLY) process.env.ONLY = ONLY;
export const user = base.user;
export const clubProfile = base.clubProfile ?? thunderProfile; // shoot.mjs turns it into the made-up club's
// MODE=guest is a guest with no account, on their member page, for the video on starting selector mode (sm01).
// ADD=1 is the round before that guest is one of its selectors.
const NAMES = mode === 'guest' ? {
  'Robin Admin': 'Dana', 'Cam Coach': 'Robin Hart', 'Cameron J Coach': 'Robin Hart', '1985-04-02': '1979-06-14', '"role":"coach"': '"role":"guest","no_sign_in":true',
} : process.env.ADD === '1' ? { 'Dana Wright': 'Kim Doyle', 'Pat Lowe': 'Robin Hart' } : !teams ? { 'Dana Wright': 'Robin Hart' } : {
  'Mixed Open Squad': '17 & Under Squad', 'Mixed Open A': '17 & Under Gold', 'Mixed Open B': '17 & Under Blue',
  'Sam Coach': 'Sam Rivera', 'Jo Assistant': 'Jess Okafor',
  ...(mode === 'cut'
    ? { 'Alex Chen': 'Mia Chen', 'Billie Moore': 'Priya Shah', 'Casey Nguyen': 'Ava Thompson', 'Dana Rossi': 'Zoe Williams',
        'Eli Walker': 'Ruby Patel', 'Frankie Singh': 'Ella Nguyen', 'Georgie Taylor': 'Isla Brown', 'Harper Kelly': 'Lena Ortiz' }
    : { 'Alex Chen': 'Nina Brooks', 'Billie Moore': 'Priya Shah', 'Casey Nguyen': 'Tess Hall', 'Dana Rossi': 'Zoe Williams',
        'Eli Walker': 'Ava Thompson', 'Frankie Singh': 'Ella Nguyen', 'Georgie Taylor': 'Mia Chen', 'Harper Kelly': 'Isla Brown' }),
};
const [roundName, phase, number] = (process.env.ROUND ?? 'Club games:1:1').split(':');
const EOI = !eoi ? {} : {
  '"Trials"': `"${roundName}"`, '"phase":1,"round_number":2': `"phase":${phase},"round_number":${number}`,
  '"trial":1,': '"trial":0,"video":1,', '"context":"trial"': '"context":"video"',
  'the best in the group at trials': 'strong in every game we watched', 'in the last trial': 'in the last game',
  'Seen at two games and a trial.': 'Seen at two games, and one on video.', 'Trial game 2': 'Match play 2', 'Trial game 1': 'Match play 1',
};
// The one asking to join: a 16 year old whose parent asked too.
const JOIN = mode !== 'join' ? {} : {
  'Jordan Reid': 'Mia Chen', 'jordan.reid@example.com': 'lin.chen@example.com', 'jordan@example.com': 'mia@example.com', 'Matt': 'Dana',
  '"declared_date_of_birth":"2002-05-02"': `"declared_date_of_birth":"${new Date().getUTCFullYear() - 16}-05-02"`,
  '"selections_completed_at":"2026-11-20T00:00:00Z"': '"selections_completed_at":null',
  '"requested_team_id":"00000000-0000-0000-0000-000000000101"': '"requested_team_id":"00000000-0000-0000-0000-000000000104"',
};
const renamed = (data) =>
  data === undefined ? data : JSON.parse(Object.entries({ ...NAMES, ...EOI, ...JOIN }).reduce((s, [a, b]) => s.replaceAll(a, b), JSON.stringify(data)));
export const handle = (req) =>
  // The first round of all, so it is suggested as Phase 1, Round 1.
  eoi && mode === 'admin' && !process.env.COMMITTEE && !process.env.GUEST && req.path.endsWith('/rpc/admin_selection_rounds') ? [] : renamed(base.handle(req));
// Six weeks of games, picked on the two calendars: tomorrow, then the last day, pressing Next month to reach it.
const later = (days) => new Date(Date.now() + days * 86400000);
const months = later(42).getUTCMonth() - later(0).getUTCMonth() + 12 * (later(42).getUTCFullYear() - later(0).getUTCFullYear());
const games = {
  click: ['17 & Under Squad'],
  then: { fill: [['Such as Trials', roundName]], click: ['Next'], press: ['Starts', ...(later(1).getUTCMonth() === later(0).getUTCMonth() ? [] : ['Next month']), later(1).toDateString(),
    'Ends', ...Array(months).fill('Next month'), later(42).toDateString()] },
};
// The fixture's own shot: [its name in the video]. Tablets get the size above.
const SHOTS = {
  'admin-assessments-open-dates': 'sel-open-dates', 'admin-assessments-open-check': 'sel-open-check',
  'admin-assessments-committee-tablet': 'sel-committee-tablet', 'selection-athlete': 'sel-athlete', 'selection-feedback': 'sel-feedback-read',
  'assessments-observe': 'sel-observe', 'assessments-summary-recommendation': 'sel-recommend', 'assessments-summary-sign': 'sel-sign',
  'assessments-feedback': 'sel-feedback', 'assessments-tests': 'sel-tests', 'assessments-games': 'sel-games',
  'assessments-signed-tablet': 'sel-signed-tablet', 'assessments-propose-tablet': 'sel-propose-tablet',
  'audits-compare-tablet': 'sel-audit-tablet', 'assessments-agree-tablet': 'sel-agree-tablet',
  'admin-selector-mode-start': 'sel-guest-start', 'selector-mode-home': 'sel-guest-home', 'selector-mode-sign': 'sel-guest-sign', 'audits-sign-off': 'sel-signoff',
  'join-request-squad': 'sel-join',
  // Starting selector mode (sm01).
  'admin-assessments-rounds': 'sel-admin-rounds', 'admin-selector-mode-guest': 'sel-admin-guest', 'admin-assessments-round': 'sel-admin-add',
  'wwcc-member-card': 'sel-admin-member', 'wwcc-step-1-card': 'sel-admin-check', 'selector-mode-pin': 'sel-guest-pin',
  'cut-squad-tablet': 'sel-cut-tablet', 'name-team-proposed-tablet': 'sel-team-tablet',
};
// What the expressions of interest guide does differently on a screen: no trial date, an auditor chosen, and video.
const EOI_STEPS = {
  'sel-open-dates': { ...games, last: { click: ['Trials', 'Leave this one out'] } },
  'sel-open-check': { ...games, last: { click: ['Trials', 'Leave this one out', 'Next', 'Next', '+ Ari Kim', 'Next'] } },
};
// The head coach places someone no other selector recommended there, and says why.
const WHY = {
  then: { click: [['Training partner', 2]] },
  last: { fill: { 'For example, we need another defender': 'Zoe joined late and needs more time with our defence before a full season.' } },
};
const taken = base.shots
  .filter((s) => SHOTS[s.name])
  .map((s) => ({ ...s, name: SHOTS[s.name], ...(s.width || SHOTS[s.name].startsWith('sel-guest-') ? { width: 860, height: s.name.startsWith('selector-mode') ? 980 : 1400 } : {}), ...(s.name === 'assessments-propose-tablet' ? WHY : {}) }));
const observe = taken.find((s) => s.name === 'sel-observe');
const start = base.shots.find((s) => s.name === 'admin-selector-mode-start');
const guest = taken.find((s) => s.name === 'sel-admin-guest');
if (guest) guest.then = { fill: { 'Full name': 'Robin Hart', 'DD/MM/YYYY': '14/06/1979' } };
export const shots = !eoi ? [...taken, ...(start ? [{ ...start, name: 'sel-admin-used' }] : [])] : [
  ...taken.map((s) => ({ ...renamed(s), ...EOI_STEPS[s.name], name: s.name.replace('sel-', 'eoi-') })),
  ...(observe ? [{ ...observe, name: 'eoi-observe-video', click: ['Video', ...observe.click.slice(1)] }] : []),
];
