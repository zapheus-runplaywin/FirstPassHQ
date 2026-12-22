// Attendance. MODE=coach|manager|committee|admin (an admin who also plays, ACC-19).
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'coach';
const base = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: null, status: 'approved', extra_roles: [], wwcc_number: 'WWC0100002', wwcc_expires_on: '2028-03-01', stood_down_at: null };
const people = {
  coach: { ...base, id: uuid(2), email: 'cam@example.com', full_name: 'Cam Roberts', role: 'coach' },
  manager: { ...base, id: uuid(4), email: 'jess@example.com', full_name: 'Jess Patel', role: 'manager' },
  committee: { ...base, id: uuid(3), email: 'kim@example.com', full_name: 'Kim Walsh', role: 'committee' },
  // Alex Nguyen, first on the register, is an admin who also plays.
  admin: { ...base, id: uuid(500), email: 'alex@example.com', full_name: 'Alex Nguyen', role: 'admin', extra_roles: ['athlete'] },
};
const me = people[mode];
export const user = { id: me.id, email: me.email };

const openSquad = { id: uuid(101), name: 'Mixed Open Squad', sort_order: 1, kind: 'squad', season: 2026, squad_id: null };
const memberships = {
  coach: [{ team_role: 'coach', coach_title: 'head_coach', selection: null, team: openSquad }],
  manager: [{ team_role: 'manager', coach_title: null, selection: null, team: openSquad }],
  committee: [],
  admin: [{ team_role: 'athlete', coach_title: null, selection: null, team: openSquad }],
}[mode];

const names = ['Alex Nguyen', 'Bo Tran', 'Kai Thompson', 'Lena Ortiz', 'Jordan Kim', 'Priya Shah', 'Riley Evans', 'Sam Lee', 'Tom Becker'];
const roster = names.map((full_name, i) => ({ profile_id: uuid(500 + i), full_name, team_role: 'athlete', coach_title: null, selection: null }));

const now = Date.now();
const ago = (hours) => new Date(now - hours * 3600000).toISOString();
const sessions = [
  { id: uuid(701), team_id: uuid(101), team_name: 'Mixed Open Squad', name: 'Tuesday training', held_at: ago(1.2), taken_by_name: 'Cam Roberts', present_count: 7, marked_count: 9, can_edit: mode !== 'committee' },
  { id: uuid(702), team_id: uuid(101), team_name: 'Mixed Open Squad', name: 'Sunday scrimmage', held_at: ago(50), taken_by_name: 'Jess Patel', present_count: 9, marked_count: 9, can_edit: mode !== 'committee' },
  { id: uuid(703), team_id: uuid(101), team_name: 'Mixed Open Squad', name: 'Thursday training', held_at: ago(120), taken_by_name: 'Cam Roberts', present_count: 6, marked_count: 9, can_edit: mode !== 'committee' },
  { id: uuid(704), team_id: uuid(102), team_name: '17 & Under Squad', name: 'U17 skills session', held_at: ago(26), taken_by_name: 'Mia Lopez', present_count: 11, marked_count: 12, can_edit: false },
];
const visibleSessions = mode === 'committee' ? sessions : sessions.slice(0, 3);
const register = roster.map((r, i) => ({ profile_id: r.profile_id, full_name: r.full_name, present: ![2, 6].includes(i) }));
const summary = roster.map((r, i) => ({ profile_id: r.profile_id, full_name: r.full_name, session_count: 12, present_count: [12, 11, 7, 10, 12, 9, 5, 11, 10][i], last_present_at: ago(1.2 + (i % 3) * 48) }));

const isoDay = (offset) => { const d = new Date(now + offset * 86400000); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const away = [
  { id: uuid(801), athlete_id: uuid(502), athlete_name: 'Kai Thompson', from_day: isoDay(0), to_day: isoDay(2), category: 'Planned event', reason: 'School camp', reported_by_name: 'Dana Thompson' },
  { id: uuid(802), athlete_id: uuid(506), athlete_name: 'Riley Evans', from_day: isoDay(0), to_day: isoDay(0), category: 'Personal illness', reason: null, reported_by_name: 'Riley Evans' },
];
const later = [
  { id: uuid(803), athlete_id: uuid(503), athlete_name: 'Lena Ortiz', from_day: isoDay(9), to_day: isoDay(16), category: 'Planned holidays', reason: 'Bali', reported_by_name: 'Chris Ortiz' },
];

// REVIEW=1: new and withdrawn absences waiting for the coach or manager to review.
const review = process.env.REVIEW === '1';
const toReview = [
  { ...away[0], withdrawn: false, changed_at: ago(3) },
  { ...later[0], withdrawn: false, changed_at: ago(20) },
  { id: uuid(804), athlete_id: uuid(507), athlete_name: 'Sam Lee', from_day: isoDay(3), to_day: isoDay(3), category: 'School or uni exam', reason: null, reported_by_name: 'Sam Lee', withdrawn: true, changed_at: ago(26) },
];

const pad = (n) => String(n).padStart(2, '0');
// Times relative to now, so one event is always on when the screenshot is taken.
const stamp = (minutes) => { const d = new Date(now + minutes * 60000); return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`; };
const vevent = (uid, from, to, title) => ['BEGIN:VEVENT', `UID:${uid}`, `DTSTART:${stamp(from)}`, `DTEND:${stamp(to)}`, `SUMMARY:${title}`, 'END:VEVENT'].join('\r\n');
export const ics = (url) => ['BEGIN:VCALENDAR', 'VERSION:2.0',
  ...(url.includes('club')
    ? [vevent('c1', -20, 100, 'Club fitness testing')]
    : [
        vevent('m1', -30, 90, 'Mixed Open training'),
        // Earlier sessions (ATT-10): the skills session has its register, the others don't yet.
        vevent('m2', -2 * 1440 - 60, -2 * 1440 + 60, 'Scrimmage'),
        vevent('m3', -5 * 1440 - 60, -5 * 1440 + 60, 'Skills session'),
        vevent('m4', -7 * 1440 - 60, -7 * 1440 + 60, 'Shooting practice'),
      ]),
  'END:VCALENDAR'].join('\r\n');

export function handle({ path, params, body }) {
  const table = path.replace('/rest/v1/', '');
  // The register asks which of its athletes have no sign-in: none here.
  if (table === 'profiles' && params.get('no_sign_in')) return [];
  if (table === 'profiles') return me;
  if (table === 'team_members') return memberships;
  if (table === 'teams') return [openSquad, { id: uuid(102), name: 'Open Squad', sort_order: 2, kind: 'squad', season: 2026, squad_id: null }, { id: uuid(104), name: '17 & Under Squad', sort_order: 4, kind: 'squad', season: 2026, squad_id: null }];
  if (table === 'calendars') return [
    { id: uuid(600), name: 'West Coast Thunder', url: 'https://cal.test/club.ics', committee_only: false, color: null, team: null, calendar_audiences: [{ kind: 'everyone', role: null, post: null, team_id: null, team: null }] },
    ...(mode === 'committee' ? [] : [{ id: uuid(601), name: 'Squad', url: 'https://cal.test/mixed.ics', committee_only: false, color: null, team: { name: 'Mixed Open Squad', kind: 'squad' } }]),
  ];
  if (table === 'message_recipients') return [];
  // Bo is injured (shown on the register to coaches and the committee, not managers).
  if (table === 'rpc/visible_injuries') return mode === 'manager' ? [] : [{ id: uuid(901), athlete_id: uuid(501), athlete_name: 'Bo Tran', body_area: 'Left ankle', description: 'Rolled it.', injured_on: isoDay(-5), restrictions: 'No jumping', expected_return: isoDay(10), status: 'injured', coach_endorsed_by: null, cleared_at: null, created_at: ago(120), last_update_at: ago(120), can_report: false, waiting_for_me: false }];
  if (table === 'rpc/attendance_roster') return roster.map(({ profile_id, full_name }) => ({ profile_id, full_name }));
  if (table === 'rpc/nearby_attendance_sessions') return mode === 'manager' ? [{ id: uuid(701), name: 'Tuesday training', held_at: ago(1.2), taken_by_name: 'Cam Roberts' }] : [];
  if (table === 'rpc/attendance_sessions_list') {
    const id = params.get('id')?.replace(/^eq\./, '');
    return id ? sessions.find((s) => s.id === id) : visibleSessions;
  }
  if (table === 'rpc/attendance_register') return register;
  // Thursday's event has its register; the rest have none yet, and no record is linked yet.
  if (table === 'rpc/attendance_events_taken') {
    const keys = body?.p_event_keys ?? [];
    return keys.filter((k) => k.startsWith('m3:')).map((event_key) => ({ event_key, team_id: uuid(101), club_wide: false, session_id: uuid(703) }));
  }
  if (table === 'rpc/attendance_session_event_key') return null;
  if (table === 'rpc/athlete_attendance_summary') return summary;
  // Everyone taking attendance sees that Bo is injured and when he's expected back, never the injury itself (2026-11-19).
  if (table === 'rpc/injured_on') return [{ profile_id: uuid(501), expected_return: isoDay(10) }];
  // Kai and Riley's parents reported them away (finding 12).
  if (table === 'rpc/absences_on') return away.map(({ athlete_id, category, reason, from_day, to_day, reported_by_name }) => ({ profile_id: athlete_id, category, reason, from_day, to_day, reported_by_name }));
  if (table === 'rpc/upcoming_absences') return mode === 'committee' ? [] : away.concat(later);
  if (table === 'rpc/absences_to_review') return review && mode !== 'committee' ? toReview : [];
  if (table === 'rpc/mark_absences_reviewed') return null;
  if (table === 'rpc/athlete_attendance') {
    return sessions.slice(0, 3).concat([{ ...sessions[1], id: uuid(705), name: 'Tuesday training', held_at: ago(170) }]).map((s, i) => ({ session_id: s.id, team_name: s.team_name, name: s.name, held_at: s.held_at, present: i !== 2 }));
  }
  return undefined;
}

export const shots = review ? [
  { name: 'r1-home', path: '/', height: 900 },
  { name: 'r2-to-review', path: '/attendance', height: 1200 },
  { name: 'r3-reviewed', path: '/attendance', height: 900, click: ['Mark as reviewed'] },
] : {
  coach: [
    { name: '1-coach-home', path: '/', height: 760 },
    { name: '2-take-attendance', path: '/attendance/new', height: 844, then: { press: ['Alex Nguyen: Present', 'Lena Ortiz: Present', 'Jordan Kim: Present'] } },
    // Change opens who and what it is for.
    { name: '2a-session-open', path: '/attendance/new', height: 1000, click: ['Change'] },
    { name: '2b-register-notes', path: '/attendance/new', height: 2700 },
    // A date in the name: is it that day's event? (ATT-10)
    { name: '2c-date-in-name', path: '/attendance/new', height: 1100, click: ['Change'], then: { fill: { 'For example, Tuesday training': `Shooting ${new Date(now - 7 * 86400000).getDate()}/${new Date(now - 7 * 86400000).getMonth() + 1}` } } },
    { name: '3-sessions', path: '/attendance', height: 844 },
    { name: '4-session', path: `/attendance/${uuid(701)}`, height: 1000 },
    { name: '4b-session-link', path: `/attendance/${uuid(701)}`, height: 1000 },
    { name: '5-athletes', path: '/attendance', height: 1000, click: ['Athletes'] },
    { name: '6-athlete', path: `/attendance/athlete/${uuid(502)}?name=Kai%20Thompson`, height: 700 },
  ],
  manager: [{ name: '7-warning', path: '/attendance/new', height: 1100 }],
  committee: [
    { name: '8-committee-sessions', path: '/attendance', height: 900 },
    { name: '9-committee-whole-club', path: '/attendance/new', height: 1250, click: ['Whole club'] },
  ],
  admin: [{ name: '10-admin-own-line', path: '/attendance/new', height: 1400, click: ['Mixed Open Squad'] }],
}[mode];
