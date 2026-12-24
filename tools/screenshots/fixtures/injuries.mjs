// Injury management. MODE=athlete|coach|committee|admin|physio|minor|guardian|auto.
//   minor    - an athlete under 18 adding a photo of the physio's letter
//   guardian - a verified guardian adding a photo of their child's injury, with consent
//   removed  - an admin looking at a cleared injury whose letter was removed after the keep period
//   logger   - a coach logging an injury at training for one of their athletes
//   concussion - a guardian looking at their child's possible concussion, with its earliest clearance date
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'athlete';
const base = { extra_roles: [], wwcc_number: 'WWC0012345E', wwcc_expires_on: '2029-06-30', date_of_birth: '1990-01-01', playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: null, status: 'approved' };
const people = {
  athlete: { ...base, id: uuid(10), email: 'alex@example.com', full_name: 'Alex Nguyen', role: 'athlete' },
  coach: { ...base, id: uuid(2), email: 'cam@example.com', full_name: 'Cam Roberts', role: 'coach' },
  committee: { ...base, id: uuid(3), email: 'kim@example.com', full_name: 'Kim Walsh', role: 'committee' },
  admin: { ...base, id: uuid(1), email: 'matt@example.com', full_name: 'Matt', role: 'admin' },
  physio: { ...base, id: uuid(6), email: 'ria@example.com', full_name: 'Ria Kaur', role: 'physio' },
  minor: { ...base, id: uuid(10), email: 'alex@example.com', full_name: 'Alex Nguyen', role: 'athlete', under_17: true, date_of_birth: '2010-05-01', wwcc_number: null, wwcc_expires_on: null },
  guardian: { ...base, id: uuid(7), email: 'jamie@example.com', full_name: 'Jamie Nguyen', role: 'guardian', verified_at: '2026-08-01T00:00:00Z' },
  removed: { ...base, id: uuid(1), email: 'matt@example.com', full_name: 'Matt', role: 'admin' },
  logger: { ...base, id: uuid(2), email: 'cam@example.com', full_name: 'Cam Roberts', role: 'coach' },
  concussion: { ...base, id: uuid(7), email: 'jamie@example.com', full_name: 'Jamie Nguyen', role: 'guardian', verified_at: '2026-08-01T00:00:00Z' },
  auto: { ...base, id: uuid(3), email: 'kim@example.com', full_name: 'Kim Walsh', role: 'committee' },
};
const me = people[mode];
export const user = { id: me.id, email: me.email };

const openSquad = { id: uuid(101), name: 'Mixed Open Squad', sort_order: 1, kind: 'squad', season: 2026, squad_id: null };
const memberships = {
  athlete: [{ team_role: 'athlete', coach_title: null, selection: null, team: openSquad }],
  coach: [{ team_role: 'coach', coach_title: 'head_coach', selection: null, team: openSquad }],
  committee: [],
  admin: [],
  physio: [],
  minor: [{ team_role: 'athlete', coach_title: null, selection: null, team: openSquad }],
  guardian: [],
  removed: [],
  logger: [{ team_role: 'coach', coach_title: 'head_coach', selection: null, team: openSquad }],
  concussion: [],
  auto: [],
}[mode];

const now = Date.now();
const ago = (days) => new Date(now - days * 86400000).toISOString();
const day = (days) => ago(-days).slice(0, 10);

const injuries = [
  { id: uuid(801), athlete_id: uuid(10), athlete_name: 'Alex Nguyen', body_area: 'Left ankle', description: 'Rolled it landing a layout at Sunday training.', injured_on: day(-16), restrictions: 'Light jumping only, no layouts', expected_return: day(5), status: 'injured', coach_endorsed_by: null, cleared_at: null, created_at: ago(16), last_update_at: ago(2), seen_physio: true, seen_club_physio: false, seen_physio_name: 'Jo Mitchell', seen_physio_practice: 'Northside Sports Physio', physio_acknowledged_by_name: 'Ria Kaur', physio_acknowledged_at: ago(15.8), has_physio: true },
  { id: uuid(802), athlete_id: uuid(11), athlete_name: 'Priya Shah', body_area: 'Right hamstring', description: 'Strain during sprints.', injured_on: day(-25), restrictions: 'No sprinting', expected_return: day(0), status: 'clearance_requested', coach_endorsed_by: null, cleared_at: null, created_at: ago(25), last_update_at: ago(1) },
  { id: uuid(803), athlete_id: uuid(12), athlete_name: 'Tom Becker', body_area: 'Concussion', description: 'Collision going for a disc.', injured_on: day(-20), restrictions: 'Return-to-play protocol stage 4', expected_return: day(2), status: 'coach_endorsed', coach_endorsed_by: uuid(2), cleared_at: null, created_at: ago(20), last_update_at: ago(0.5) },
  { id: uuid(804), athlete_id: uuid(13), athlete_name: 'Lena Ortiz', body_area: 'Right shoulder', description: 'Sore after a layout bid.', injured_on: day(-6), restrictions: 'No layouts or overhead throws', expected_return: null, status: 'injured', coach_endorsed_by: null, cleared_at: null, created_at: ago(6), last_update_at: ago(6), seen_physio: false, has_physio: true },
  { id: uuid(805), athlete_id: uuid(14), athlete_name: 'Sam Lee', body_area: 'Left knee', description: 'Twisted it cutting.', injured_on: day(-70), restrictions: null, expected_return: day(-30), status: 'cleared', coach_endorsed_by: uuid(2), cleared_at: ago(mode === 'removed' ? 91 : 28), created_at: ago(mode === 'removed' ? 120 : 70), last_update_at: ago(mode === 'removed' ? 91 : 28) },
];

// A physio cleared Ben to play; the committee accepts it for the record.
if (mode === 'committee') {
  injuries.push({ id: uuid(807), athlete_id: uuid(15), athlete_name: 'Ben Carter', body_area: 'Right calf', description: 'Tight calf after the Saturday game.', injured_on: day(-12), restrictions: null, expected_return: day(-1), status: 'cleared', coach_endorsed_by: uuid(6), cleared_at: ago(0.2), created_at: ago(12), last_update_at: ago(0.2), cleared_by_physio: true, committee_accepted_at: null, committee_accepted_by_name: null });
}

// HQ's governance checks on physio clearances (Matt, 8 December 2026): Ben's
// passed, so HQ accepted it and the committee looks it over; Mia's has no
// proof, so it waits for the committee with the reason.
const checks = (proof) => [
  { key: 'endorser', passed: true, detail: 'Cleared by one of the athlete’s physios, not the athlete or their parent' },
  proof
    ? { key: 'proof', passed: true, detail: 'Proof is attached' }
    : { key: 'proof', passed: false, detail: 'No proof is attached, such as the physio’s report or letter' },
  { key: 'concussion', passed: true, detail: 'Not a suspected concussion' },
];
if (mode === 'auto') {
  injuries.push({ id: uuid(807), athlete_id: uuid(15), athlete_name: 'Ben Carter', body_area: 'Right calf', description: 'Tight calf after the Saturday game.', injured_on: day(-12), restrictions: null, expected_return: day(-1), status: 'cleared', coach_endorsed_by: uuid(6), cleared_at: ago(0.2), created_at: ago(12), last_update_at: ago(0.2), cleared_by_physio: true, committee_accepted_at: ago(0.2), committee_accepted_by_name: 'HQ, after governance checks', accepted_automatically: true, governance_checks: checks(true), governance_passed: true, can_review_automatic: true });
  injuries.push({ id: uuid(808), athlete_id: uuid(16), athlete_name: 'Mia Russo', body_area: 'Left wrist', description: 'Jarred it falling in a contest.', injured_on: day(-14), restrictions: null, expected_return: day(-2), status: 'cleared', coach_endorsed_by: uuid(6), cleared_at: ago(0.1), created_at: ago(14), last_update_at: ago(0.1), cleared_by_physio: true, committee_accepted_at: null, committee_accepted_by_name: null, governance_checks: checks(false), governance_passed: false });
}

if (mode === 'concussion') {
  injuries.push({ id: uuid(806), athlete_id: uuid(10), athlete_name: 'Alex Nguyen', body_area: 'Head', description: 'Clash of heads in a contest at Thursday training. Sat out, no return to the session.', injured_on: day(-9), restrictions: 'No training or games until cleared', expected_return: day(14), status: 'injured', coach_endorsed_by: null, cleared_at: null, created_at: ago(9), last_update_at: ago(3), concussion: true, earliest_clearance: day(12), needs_physio: true, can_update: true, logged_by_role: 'coach' });
}

function visible() {
  const mine = (i) => i.athlete_id === me.id;
  const family = mode === 'guardian' || mode === 'concussion' ? (i) => i.athlete_id === uuid(10) : mine;
  const list = mode === 'concussion' ? injuries.filter((i) => i.id === uuid(806)) : mode === 'athlete' || mode === 'minor' || mode === 'guardian' ? injuries.filter(family) : injuries;
  return list.map((i) => ({
    ...i,
    can_report: family(i),
    // A new report the physio hasn't acknowledged yet (Lena's shoulder).
    can_acknowledge: mode === 'physio' && i.status === 'injured' && !i.physio_acknowledged_at && i.seen_physio === false,
    can_update: i.can_update ?? (mode === 'physio' && i.status === 'injured' ? true : undefined),
    waiting_for_me:
      ((mode === 'coach' || mode === 'physio') && i.status === 'clearance_requested') ||
      ((mode === 'committee' || mode === 'admin' || mode === 'auto') &&
        (i.status === 'coach_endorsed' || (i.status === 'cleared' && i.cleared_by_physio && !i.committee_accepted_at))),
  }));
}

const docs = (name) => ({ document_path: `${uuid(10)}/${uuid(801)}/${name}`, document_name: name });
const none = { document_path: null, document_name: null, restrictions: null, expected_return: null };
const updates = {
  [uuid(807)]: [
    ...(mode === 'auto'
      ? [{ id: uuid(970), author_name: 'HQ', kind: 'cleared', automatic: true, notes: 'Accepted for the record automatically. Governance checks passed: Cleared by one of the athlete’s physios, not the athlete or their parent; Proof is attached; Not a suspected concussion.', ...none, created_at: ago(0.2) }]
      : []),
    { id: uuid(971), author_name: 'Ria Kaur', author_role: 'physio', kind: 'coach_endorsed', notes: 'Assessed at Thursday training: full strength, hopping and sprinting pain-free.', ...none, ...(mode === 'auto' ? { document_path: `${uuid(15)}/${uuid(807)}/Physio report.pdf`, document_name: 'Physio report.pdf' } : {}), created_at: ago(0.2) },
    { id: uuid(972), author_name: 'Ben Carter', kind: 'reported', notes: 'Tight calf after the Saturday game.', ...none, created_at: ago(12) },
  ],
  [uuid(801)]: [
    { id: uuid(901), author_name: 'Alex Nguyen', kind: 'physio_update', notes: 'Physio says the ligament is healing well. Two more weeks of balance work, then back to full training.', restrictions: 'Light jumping only, no layouts', expected_return: day(5), ...docs('Physio report 3 Oct.pdf'), created_at: ago(2) },
    { id: uuid(903), author_name: 'Ria Kaur', author_role: 'physio', kind: 'physio_acknowledged', notes: 'Saw it at training: lateral ligament sprain, mild swelling. Keep seeing Jo for rehab.', ...none, expected_return: day(5), created_at: ago(15.8) },
    { id: uuid(902), author_name: 'Alex Nguyen', kind: 'reported', notes: 'Rolled it landing a layout at Sunday training. Swollen, saw the physio on Monday.', ...none, restrictions: 'No jumping', created_at: ago(16) },
  ],
  [uuid(802)]: [
    { id: uuid(911), author_name: 'Priya Shah', kind: 'clearance_requested', notes: 'Cleared by my physio for full training and games.', ...none, ...docs('Clearance letter.pdf'), created_at: ago(1) },
    { id: uuid(912), author_name: 'Priya Shah', kind: 'physio_update', notes: 'Strength back to 90%. Can start running drills.', ...none, restrictions: 'No sprinting', expected_return: day(0), created_at: ago(9) },
    { id: uuid(913), author_name: 'Priya Shah', kind: 'reported', notes: 'Strain during sprints.', ...none, created_at: ago(25) },
  ],
  [uuid(803)]: [
    { id: uuid(921), author_name: 'Cam Roberts', kind: 'coach_endorsed', notes: 'Completed a full contact session on Tuesday with no symptoms.', ...none, created_at: ago(0.5) },
    { id: uuid(922), author_name: 'Tom Becker', kind: 'clearance_requested', notes: 'GP has cleared me to return.', ...none, ...docs('GP clearance.jpg'), created_at: ago(2) },
    { id: uuid(923), author_name: 'Tom Becker', kind: 'reported', notes: 'Collision going for a disc.', ...none, created_at: ago(20) },
  ],
};

updates[uuid(806)] = [
  { id: uuid(941), author_name: 'Ria Kaur', author_role: 'physio', kind: 'physio_update', concussion: null, notes: 'Saw the GP on Friday. Symptoms settling; rest, then a graded return once the doctor clears it.', ...none, restrictions: 'No training or games until cleared', expected_return: day(14), created_at: ago(3) },
  { id: uuid(942), author_name: 'Cam Roberts', author_role: 'coach', kind: 'reported', notes: 'Clash of heads in a contest at Thursday training. Sat out, no return to the session.', ...none, created_at: ago(9) },
];

updates[uuid(805)] = [
  { id: uuid(931), author_name: 'Kim Walsh', kind: 'cleared', notes: 'Clearance accepted.', ...none, created_at: ago(91) },
  { id: uuid(932), author_name: 'Cam Roberts', kind: 'coach_endorsed', notes: 'Full session with no pain.', ...none, created_at: ago(92) },
  { id: uuid(933), author_name: 'Sam Lee', kind: 'clearance_requested', notes: 'Physio has cleared me to play.', ...none, document_path: `${uuid(14)}/${uuid(805)}/Physio clearance.pdf`, document_name: 'Physio clearance.pdf', document_removed_at: ago(0.6), created_at: ago(94) },
  { id: uuid(934), author_name: 'Sam Lee', kind: 'reported', notes: 'Twisted it cutting.', ...none, created_at: ago(120) },
];

const report = `${uuid(10)}/${uuid(801)}/Physio report 3 Oct.pdf`;
const cleared = `${uuid(14)}/${uuid(805)}/Physio clearance.pdf`;
const log = {
  [uuid(801)]: [
    { document_path: report, viewer_name: 'Cam Roberts', viewer_role: 'Coach', kind: 'viewed', created_at: ago(1.8) },
    { document_path: report, viewer_name: 'Ria Kaur', viewer_role: 'Physio', kind: 'viewed', created_at: ago(1.2) },
    { document_path: report, viewer_name: 'Kim Walsh', viewer_role: 'Committee', kind: 'viewed', created_at: ago(0.3) },
  ],
  [uuid(805)]: [
    { document_path: cleared, viewer_name: 'Cam Roberts', viewer_role: 'Coach', kind: 'viewed', created_at: ago(93) },
    { document_path: cleared, viewer_name: 'Kim Walsh', viewer_role: 'Committee', kind: 'viewed', created_at: ago(91.2) },
  ],
};

const eq = (params, key) => params.get(key)?.replace(/^eq\./, '');

export function handle({ path, params, body }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') return mode === 'admin' && params.get('status') ? [] : me;
  if (table === 'team_members') return memberships;
  if (table === 'teams') return [openSquad];
  if (table === 'calendars') return [];
  if (table === 'message_recipients') return [];
  if (table === 'rpc/visible_injuries') {
    const list = visible();
    if (body?.p_injury_id) return list.filter((i) => i.id === body.p_injury_id);
    return body?.p_include_cleared ? list : list.filter((i) => i.status !== 'cleared' || i.waiting_for_me || i.can_review_automatic);
  }
  if (table === 'injury_updates') return updates[eq(params, 'injury_id')] ?? [];
  if (table === 'rpc/can_share_injury') return ((mode === 'committee' || mode === 'admin') && body?.p_injury_id === uuid(803)) || (mode === 'auto' && body?.p_injury_id === uuid(807));
  if (table === 'rpc/injury_document_log') {
    if (!['athlete', 'minor', 'guardian', 'admin', 'removed'].includes(mode)) return { __error: 'Only the athlete, their guardians and admins see who opened documents' };
    return log[body?.p_injury_id] ?? [];
  }
  if (table === 'rpc/injury_document_rule') return { athlete: 'photos', minor: 'letter', guardian: 'consent' }[mode] ?? null;
  if (table === 'rpc/my_athletes') return mode === 'guardian' ? [{ profile_id: uuid(10), full_name: 'Alex Nguyen' }] : [];
  if (table === 'guardianships') return [];
  if (table === 'rpc/injury_loggable_athletes') {
    return [
      { athlete_id: uuid(10), athlete_name: 'Alex Nguyen', logged_as: 'coach' },
      { athlete_id: uuid(11), athlete_name: 'Priya Shah', logged_as: 'coach' },
      { athlete_id: uuid(13), athlete_name: 'Lena Ortiz', logged_as: 'coach' },
    ];
  }
  if (table === 'rpc/log_injury') return uuid(807);
  if (table === 'rpc/mark_logged_injury_seen') return null;
  if (table === 'rpc/log_record_view') return null;
  if (table === 'rpc/injury_report') {
    return injuries.map((i, n) => ({
      id: i.id, athlete_name: i.athlete_name, athlete_email: 'x@example.com', body_area: i.body_area, injured_on: i.injured_on,
      reported_at: i.created_at, status: i.status, restrictions: i.restrictions, expected_return: i.expected_return,
      coach_endorsed_by_name: i.coach_endorsed_by ? 'Cam Roberts' : null, cleared_by_name: i.cleared_at ? 'Kim Walsh' : null,
      cleared_at: i.cleared_at, update_count: 3 + n, document_count: 1,
      under_18: n < 2, concussion: i.body_area === 'Concussion', team_ids: [uuid(101)],
      acceptance: i.status === 'cleared' ? 'accepted' : null, accepted_by_name: i.status === 'cleared' ? 'Kim Walsh' : null,
    }));
  }
  return undefined;
}

export const shots = {
  athlete: [
    { name: '1-athlete-home', path: '/', height: 700 },
    { name: '2-athlete-report', path: '/injuries/new', height: 1300, click: ['Choose a day', '2 weeks'] },
    { name: '2b-athlete-report-physio', path: '/injuries/new', height: 1700, click: ['Choose a day', '2 weeks'], toggle: ['Seen a physio about it'], then: { click: ['Someone else'] }, last: { fill: [['For example, Dr Sam Lee', 'Jo Mitchell'], ['For example, City Sports Physio', 'Northside Sports Physio']] } },
    // The guide's date-field.png: one field open, cut 760-2160 px.
    { name: 'date-field', path: '/injuries/new', height: 1300, click: ['Choose a day'] },
    { name: '3-athlete-injury', path: `/injuries/${uuid(801)}`, height: 1500 },
    { name: '4-ask-for-clearance', path: `/injuries/${uuid(801)}`, height: 900, click: ['Ask for clearance'] },
  ],
  coach: [
    { name: '5-coach-list', path: '/injuries', height: 1000 },
    { name: '6-coach-endorse', path: `/injuries/${uuid(802)}`, height: 1100 },
  ],
  committee: [
    { name: '7-committee-list', path: '/injuries', height: 1000 },
    { name: '8-committee-accept', path: `/injuries/${uuid(803)}`, height: 1100 },
    { name: 'committee-physio-cleared', path: `/injuries/${uuid(807)}`, height: 1500 },
  ],
  auto: [
    { name: 'injuries-hq-accepted', path: '/injuries', height: 1000 },
    { name: 'clearance-governance-checks', path: `/injuries/${uuid(807)}`, height: 1500 },
    { name: 'clearance-checks-failed', path: `/injuries/${uuid(808)}`, height: 1500 },
  ],
  admin: [
    { name: '9-admin-report', path: '/admin/injuries', height: 1300 },
    { name: '10-administration', path: '/administration', height: 700 },
    { name: '11-admin-report-pdf', path: '/admin/injuries', download: 'Export PDF' },
  ],
  minor: [
    { name: 'injury-letter-photo', path: `/injuries/${uuid(801)}`, height: 1500, click: ['Add physio update'], choose: { button: 'Attach a file', file: 'documents/clearance.jpg' } },
  ],
  guardian: [
    { name: 'injury-photo-consent', path: `/injuries/${uuid(801)}`, height: 1500, click: ['Add physio update'], choose: { button: 'Attach a file', file: 'documents/clearance.jpg' }, then: { click: ['The injury'] } },
  ],
  physio: [
    { name: 'physio-home', path: '/', height: 1000, wait: 3500 },
    { name: 'physio-injuries', path: '/injuries', height: 1000 },
    { name: 'injury-confirm', path: `/injuries/${uuid(804)}`, height: 1500, click: ['Confirm injury'], then: { fill: [['For example, seen at training: mild sprain, no swelling', 'Seen at training: AC joint sprain, full range, sore overhead. Ice after sessions.']], press: ['Expected back'] }, last: { click: ['2 weeks'] } },
    { name: 'physio-update-own', path: `/injuries/${uuid(804)}`, height: 1600, click: ['Add physio update'] },
    { name: 'physio-injury-open', path: `/injuries/${uuid(804)}`, height: 1500 },
    { name: 'physio-sign-off', path: `/injuries/${uuid(804)}`, height: 1500, click: ['Clear to play'], then: { fill: [['For example, full strength and pain-free at training', 'Full range overhead, pain-free throwing and layouts at Thursday training.']] } },
  ],
  removed: [{ name: 'injury-document-removed', path: `/injuries/${uuid(805)}`, height: 1300 }],
  logger: [
    { name: 'injury-log', path: '/injuries/log', height: 1400, click: ['Alex Nguyen'], fill: [['For example, left ankle', 'Head'], ['What happened, where and when, and what first aid was given', 'Clash of heads in a contest at training. Sat out, ice pack, parents called.']], toggle: ['Possible concussion'] },
    { name: 'injury-logged', path: '/injuries/log', height: 800, click: ['Alex Nguyen'], fill: [['For example, left ankle', 'Head'], ['What happened, where and when, and what first aid was given', 'Clash of heads in a contest at training.']], then: { click: ['Log injury'] } },
  ],
  concussion: [{ name: 'injury-concussion', path: `/injuries/${uuid(806)}`, height: 1400 }],
}[mode];
