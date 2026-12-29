// The app screens in the injuries process guide (tools/videos, pi01), taken by tools/videos/retake-injury-shots.sh.
// Sample people only. One injury to one 16 year old, Jordan Lee, runs through the whole guide.
// WHO is whose phone it is: jordan, logan (Jordan's parent), casey (coach), finley (physio), morgan (committee), dana (admin).
// STAGE is how far the injury has got: new, confirmed, healing, asked, endorsed, physio (cleared by the physio), or concussion.
// FROM=<fixture> takes a screen another fixture already sets up, with this guide's names (MODE is that fixture's).
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const { WHO = 'jordan', STAGE = 'new', FROM } = process.env;

const NAMES = {
  consents: { 'Riley Morgan': 'Jordan Lee', 'Jamie Morgan': 'Charlie Lee', 'Alex Morgan': 'Logan Lee' },
  'record-access': { 'Riley Morgan': 'Jordan Lee', 'Alex Morgan': 'Logan Lee', 'Jordan Ellis': 'Casey Morris', 'Sam Patel': 'Finley Grant', 'Casey Nguyen': 'Morgan Hale', '"Matt"': '"Dana Price"' },
  attendance: { 'Bo Tran': 'Jordan Lee', 'Jordan Kim': 'Bo Tran', 'Cam Roberts': 'Casey Morris', 'Jess Patel': 'Sam Rivera', 'Mixed Open Squad': '17 & Under Squad', 'Mixed Open': '17 & Under' },
  'user-guide': { 'Alex Nguyen': 'Jordan Lee', 'Jordan Kim': 'Alex Nguyen', 'Cam Roberts': 'Casey Morris', 'Jess Patel': 'Sam Rivera', 'Ria Kaur': 'Finley Grant', 'Mixed Open Squad': '17 & Under Squad', 'Mixed Open': '17 & Under Gold' },
  concerns: { '"Matt"': '"Dana Price"' },
}[FROM] ?? {};
// Each name is swapped once, in one pass, so a new name is never swapped again.
const swap = (text) => (Object.keys(NAMES).length ? text.replace(new RegExp(Object.keys(NAMES).join('|'), 'g'), (n) => NAMES[n]) : text);
const renamed = (data) => (data == null || data.__file ? data : JSON.parse(swap(JSON.stringify(data))));
const { ONLY } = process.env;
delete process.env.ONLY;
const other = FROM ? await import(`./${FROM}.mjs`) : null;
if (ONLY) process.env.ONLY = ONLY;

const base = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: '2026-08-01T00:00:00Z', status: 'approved', preferred_name: null, title: null, head_physio: false, extra_roles: [], date_of_birth: '1985-01-01', wwcc_number: 'WWC0012345E', wwcc_expires_on: '2029-06-30', stood_down_at: null };
const sixteen = new Date(Date.now() - 16.4 * 365.25 * 86400000).toISOString().slice(0, 10);
const people = {
  jordan: { ...base, id: uuid(10), email: 'jordan@example.com', full_name: 'Jordan Lee', role: 'athlete', under_17: true, date_of_birth: sixteen, wwcc_number: null, wwcc_expires_on: null },
  logan: { ...base, id: uuid(7), email: 'logan@example.com', full_name: 'Logan Lee', role: 'guardian', wwcc_number: null, wwcc_expires_on: null },
  casey: { ...base, id: uuid(2), email: 'casey@example.com', full_name: 'Casey Morris', role: 'coach' },
  finley: { ...base, id: uuid(6), email: 'finley@example.com', full_name: 'Finley Grant', role: 'physio' },
  morgan: { ...base, id: uuid(3), email: 'morgan@example.com', full_name: 'Morgan Hale', role: 'committee' },
  dana: { ...base, id: uuid(1), email: 'dana@example.com', full_name: 'Dana Price', role: 'admin' },
};
const me = people[WHO];
export const user = other ? other.user : { id: me.id, email: me.email };
export const ics = other?.ics && ((url) => swap(other.ics(url)));

const squad = { id: uuid(104), name: '17 & Under Squad', sort_order: 4, kind: 'squad', season: 2026, squad_id: null };
const inSquad = { jordan: ['athlete', null], casey: ['coach', 'head_coach'], finley: ['physio', null] }[WHO];
const memberships = inSquad ? [{ team_role: inSquad[0], coach_title: inSquad[1], selection: null, team: squad }] : [];

const ago = (days) => new Date(Date.now() - days * 86400000).toISOString();
const day = (days) => ago(-days).slice(0, 10);
// Days since the injury at each stage. The physio expects 2 weeks.
const HURT = { new: 0, confirmed: 2, healing: 9, asked: 15, endorsed: 16, physio: 15, concussion: 9 }[STAGE];
const back = 14 - HURT;
const confirmed = !['new', 'concussion'].includes(STAGE);
// HQ's checks on a physio's clearance of an under 18, in the database's own words (run_clearance_governance_checks).
const CHECKS = [
  ['endorser', 'Cleared by one of the athlete’s physios, not the athlete or their parent'], ['check', 'The physio held a current Working With Children Check'],
  ['proof', 'Proof is attached'], ['letter', 'The proof is the letter or report, not a photo of the injury'],
  ['consent', 'A parent or guardian has given consent for injuries'], ['concussion', 'Not a suspected concussion'],
].map(([key, detail]) => ({ key, passed: true, detail }));
const injury = {
  id: uuid(801), athlete_id: uuid(10), athlete_name: 'Jordan Lee', body_area: 'Left ankle', description: 'Rolled it landing at training. Ice and strapping, sat out the rest.',
  injured_on: day(-HURT), restrictions: 'No jumping', expected_return: STAGE === 'new' ? null : day(back), status: { asked: 'clearance_requested', endorsed: 'coach_endorsed', physio: 'cleared' }[STAGE] ?? 'injured',
  coach_endorsed_by: { endorsed: uuid(2), physio: uuid(6) }[STAGE] ?? null, cleared_at: STAGE === 'physio' ? ago(0.05) : null, created_at: ago(HURT), last_update_at: ago(0.1),
  logged_by_role: 'coach', seen_physio: null, has_physio: true, concussion: false,
  physio_acknowledged_by_name: confirmed ? 'Finley Grant' : null, physio_acknowledged_at: confirmed ? ago(HURT - 0.2) : null,
  ...(STAGE === 'physio' ? {
    cleared_by_physio: true, committee_accepted_at: ago(0.05), committee_accepted_by_name: 'HQ, after governance checks', accepted_automatically: true,
    ...(WHO === 'morgan' ? { can_review_automatic: true, governance_passed: true, governance_checks: CHECKS } : {}),
  } : {}),
  ...(STAGE === 'concussion' ? {
    body_area: 'Head', description: 'Clash of heads at training. Sat out, no return to the session.', restrictions: 'No training or games until cleared', expected_return: day(14),
    concussion: true, earliest_clearance: day(12), needs_physio: true, physio_acknowledged_by_name: 'Finley Grant', physio_acknowledged_at: ago(8),
  } : {}),
  can_report: ['jordan', 'logan'].includes(WHO), can_update: ['jordan', 'logan', 'finley'].includes(WHO),
  can_acknowledge: WHO === 'finley' && STAGE === 'new',
  waiting_for_me: (STAGE === 'asked' && ['casey', 'finley'].includes(WHO)) || (STAGE === 'endorsed' && WHO === 'morgan'),
};
const none = { author_role: null, document_path: null, document_name: null, restrictions: null, expected_return: null, concussion: null };
const letter = (name) => ({ document_path: `${uuid(10)}/${uuid(801)}/${name}`, document_name: name });
// The history, newest first: [the stages it shows at, what it says, how many days ago].
const history = [
  ['physio', { author_name: 'HQ', kind: 'cleared', automatic: true, notes: `Accepted for the record automatically. Governance checks passed: ${CHECKS.map((c) => c.detail).join('; ')}.` }, 0.05],
  ['physio', { author_name: 'Finley Grant', author_role: 'physio', kind: 'coach_endorsed', notes: 'Full strength and pain-free at Thursday training.', ...letter('Clearance report.pdf') }, 0.06],
  ['endorsed', { author_name: 'Casey Morris', kind: 'coach_endorsed', notes: 'Trained fully on Tuesday with no trouble.' }, 0.1],
  ['asked endorsed', { author_name: 'Logan Lee', kind: 'clearance_requested', notes: 'Back to full training this week.', ...letter('Clearance letter.pdf') }, 1],
  ['healing asked endorsed physio', { author_name: 'Logan Lee', kind: 'physio_update', notes: 'Healing well. Light running from this week, still no jumping.', restrictions: 'No jumping', expected_return: day(back), ...letter('Physio letter.pdf') }, HURT - 7],
  ['confirmed healing asked endorsed physio', { author_name: 'Finley Grant', author_role: 'physio', kind: 'physio_acknowledged', notes: 'Seen at training: mild sprain, a little swelling.', expected_return: day(back) }, HURT - 0.2],
  ['concussion', { author_name: 'Finley Grant', author_role: 'physio', kind: 'physio_acknowledged', notes: 'Rest first, and see a doctor.', expected_return: day(14) }, 8],
  ['any', { author_name: 'Casey Morris', author_role: 'coach', kind: 'reported', notes: injury.description, restrictions: injury.restrictions }, HURT],
];
const updates = history.filter(([at]) => at === 'any' || at.split(' ').includes(STAGE)).map(([, u, days], i) => ({ id: uuid(900 + i), ...none, ...u, created_at: ago(days) }));
// Who opened the letter Logan attached when asking for clearance.
const log = [['Casey Morris', 'Coach', 0.6], ['Morgan Hale', 'Committee', 0.05]].map(([viewer_name, viewer_role, days]) =>
  ({ document_path: letter('Clearance letter.pdf').document_path, viewer_name, viewer_role, kind: 'viewed', created_at: ago(days) }));
// The admin's report: the last three months, across the club.
const report = [
  ['Jordan Lee', 'Left ankle', 16, 'cleared', true, false, 'automatic'], ['Priya Shah', 'Right knee', 40, 'injured', true, false, null],
  ['Mia Chen', 'Head', 24, 'clearance_requested', true, true, null], ['Ava Thompson', 'Left wrist', 30, 'coach_endorsed', false, false, null],
  ['Tess Hall', 'Right calf', 55, 'cleared', false, false, 'accepted'], ['Nina Brooks', 'Lower back', 70, 'cleared', false, false, 'accepted'],
].map(([athlete_name, body_area, days, status, under_18, concussion, acceptance], n) => ({
  id: uuid(820 + n), athlete_name, athlete_email: 'x@example.com', body_area, injured_on: day(-days), reported_at: ago(days), status, restrictions: null, expected_return: day(4),
  coach_endorsed_by_name: ['cleared', 'coach_endorsed'].includes(status) ? 'Finley Grant' : null, cleared_by_name: acceptance ? 'Finley Grant' : null, cleared_at: acceptance ? ago(2) : null,
  update_count: 3, document_count: 1, under_18, concussion, team_ids: [n < 3 ? squad.id : uuid(105)], acceptance, accepted_by_name: acceptance === 'accepted' ? 'Morgan Hale' : null,
}));

export function handle(req) {
  if (other) return renamed(other.handle(req));
  const table = req.path.replace('/rest/v1/', '');
  if (table === 'profiles') return me;
  if (table === 'team_members') return memberships;
  if (table === 'teams') return [squad, { ...squad, id: uuid(105), name: 'Open Squad', sort_order: 5 }];
  if (table === 'rpc/visible_injuries') return [injury];
  if (table === 'injury_updates') return updates;
  if (table === 'rpc/can_share_injury') return WHO === 'morgan';
  if (table === 'rpc/injury_document_log') return ['jordan', 'logan', 'dana'].includes(WHO) ? log : { __error: 'Only the athlete, their guardians and admins see who opened documents' };
  if (table === 'rpc/injury_document_rule') return 'letter';
  if (table === 'rpc/my_athletes') return WHO === 'logan' ? [{ profile_id: uuid(10), full_name: 'Jordan Lee' }] : [];
  if (table === 'rpc/injury_loggable_athletes') return ['Alex Nguyen', 'Jordan Lee', 'Mia Chen', 'Priya Shah'].map((athlete_name, i) => ({ athlete_id: uuid([11, 10, 12, 13][i]), athlete_name, logged_as: 'coach' }));
  if (table === 'rpc/log_injury') return uuid(801);
  if (table === 'rpc/injury_report') return report;
  if (table === 'rpc/my_admin_sees_children_injuries') return true;
  if (['calendars', 'message_recipients', 'guardianships', 'team_captains'].includes(table)) return [];
  if (['rpc/mark_logged_injury_seen', 'rpc/log_record_view'].includes(table)) return null;
  return undefined;
}

const PAGE = `/injuries/${uuid(801)}`;
const LETTER = { button: 'Attach a file', file: 'documents/clearance.jpg' };
const ITS_THE_LETTER = ['This is a photo of the letter or report'];
const own = [
  { name: 'inj-log', path: '/injuries/log', height: 1300, click: ['Jordan Lee'], fill: [['For example, left ankle', 'Left ankle'], ['What happened, where and when, and what first aid was given', 'Rolled it landing at training. Ice and strapping, sat out the rest.'], ['For example, no jumping or tumbling', 'No jumping']] },
  { name: 'inj-logged', path: '/injuries/log', height: 844, click: ['Jordan Lee'], fill: [['For example, left ankle', 'Left ankle'], ['What happened, where and when, and what first aid was given', 'Rolled it landing at training.']], then: { click: ['Log injury'] } },
  { name: 'inj-new', path: '/injuries/new', height: 1900, fill: [['For example, left ankle', 'Left ankle'], ['How it happened and what the doctor or physio said', 'Rolled it landing in a school game.'], ['For example, no jumping or tumbling', 'No jumping']], click: ['Choose a day', '2 weeks'], toggle: ['Seen a physio about it'], then: { click: ['Someone else'] }, last: { fill: [['For example, Dr Sam Lee', 'Jo Mitchell'], ['For example, City Sports Physio', 'Northside Sports Physio']] } },
  { name: 'inj-list', path: '/injuries', height: 844 },
  { name: `inj-open-${WHO}-${STAGE}`, path: PAGE, height: 1700 },
  { name: 'inj-confirm', path: PAGE, height: 1500, click: ['Confirm injury'], then: { fill: [['For example, seen at training: mild sprain, no swelling', 'Seen at training: mild sprain, a little swelling.']], press: ['Expected back'] }, last: { click: ['2 weeks'] } },
  { name: 'inj-update', path: PAGE, height: 1700, click: ['Add physio update'], choose: LETTER, then: { fill: [['Progress, treatment and what to do next', 'Healing well. Light running from this week, still no jumping.']] }, last: { toggle: ITS_THE_LETTER } },
  { name: 'inj-ask', path: PAGE, height: 1500, click: ['Ask for clearance'], choose: LETTER, then: { fill: [['Anything the coach or committee should know', 'Back to full training this week.']] }, last: { toggle: ITS_THE_LETTER } },
  { name: 'inj-clear', path: PAGE, height: 1700, click: ['Clear to play'], choose: LETTER, then: { fill: [['For example, full strength and pain-free at training', 'Full strength and pain-free at Thursday training.']] }, last: { toggle: ITS_THE_LETTER } },
  { name: 'inj-endorse', path: PAGE, height: 1500, click: ['Endorse clearance'], then: { fill: [['For example, trained fully on Tuesday', 'Trained fully on Tuesday with no trouble.']] } },
  { name: 'inj-accept', path: PAGE, height: 1500, click: ['Accept clearance'] },
  { name: 'inj-report-tablet', path: '/admin/injuries', width: 860, height: 1200 },
];
const borrowed = {
  consents: [{ name: 'inj-consent', path: `/consent/${uuid(9)}`, height: 1100, toggle: ['Injuries and health information'] }],
  'record-access': [{ name: 'inj-viewed', path: `/records/${uuid(9)}?name=Jordan%20Lee`, height: 1300 }],
  attendance: [{ name: 'inj-register', path: '/attendance/new', height: 1500 }],
  'user-guide': [{ name: 'inj-team', path: '/team', height: 1400, wait: 3500 }],
  concerns: [
    { name: 'inj-settings-clearance', path: '/admin/safeguarding', height: 844, click: ['Injury clearances', 'Concussion: earliest return'], to: 'Injury clearances' },
    { name: 'inj-settings-committee', path: '/admin/safeguarding', height: 844, click: ['Injuries are seen by'], to: 'Injury clearances' },
  ],
};
export const shots = other ? borrowed[FROM] : own;
