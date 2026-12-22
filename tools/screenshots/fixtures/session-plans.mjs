// Session plans. MODE=home|mine|shared|new|filled|plan|athlete|admin|report|pdf.
// home: a head coach's home with the Session plans card (1 new shared).
// mine / shared: the coach's two tabs. new: adding a plan, with sessions
// from the calendar. filled: the same after picking a session and writing.
// plan: one plan as its author. athlete: an athlete's shared plans.
// admin: an admin adding an S&C plan with Run by. report / pdf: the
// governance report on screen and as a PDF.
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'mine';
const base = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: '2026-01-01T00:00:00Z', status: 'approved', extra_roles: [], wwcc_number: 'WWC0100002', wwcc_expires_on: '2028-03-01', stood_down_at: null, date_of_birth: null, preferred_name: null, title: null, head_physio: false };
const people = {
  coach: { ...base, id: uuid(2), email: 'cam@example.com', full_name: 'Cam Roberts', role: 'coach' },
  athlete: { ...base, id: uuid(10), email: 'alex@example.com', full_name: 'Alex Nguyen', role: 'athlete', wwcc_number: null, wwcc_expires_on: null },
  admin: { ...base, id: uuid(1), email: 'sam@example.com', full_name: 'Sam Taylor', role: 'admin' },
};
const who = mode === 'athlete' ? 'athlete' : ['admin', 'report', 'pdf'].includes(mode) ? 'admin' : 'coach';
const me = people[who];
export const user = { id: me.id, email: me.email };

const openSquad = { id: uuid(101), name: 'Mixed Open Squad', sort_order: 1, kind: 'squad', season: 2026, squad_id: null };
const u17 = { id: uuid(102), name: '17 & Under Squad', sort_order: 2, kind: 'squad', season: 2026, squad_id: null };
const open = { id: uuid(103), name: 'Open Squad', sort_order: 3, kind: 'squad', season: 2026, squad_id: null };
const teams = [openSquad, u17, open];
const memberships = {
  coach: [{ team_role: 'coach', coach_title: 'head_coach', selection: null, team: openSquad }],
  athlete: [{ team_role: 'athlete', coach_title: null, selection: null, team: openSquad }],
  admin: [],
}[who];

const now = Date.now();
const day = (offset) => { const d = new Date(now + offset * 86400000); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const ago = (days) => new Date(now - days * 86400000).toISOString();

const plan = (n, o) => ({
  id: uuid(700 + n), team_id: openSquad.id, team_name: 'Mixed Open Squad', starts_at: '18:00:00', ends_at: '19:30:00',
  location: 'Main court', notes: null, run_by: null, share_team_coaches: true, share_athletes: true,
  author_id: people.coach.id, author_name: 'Cam Roberts', author_position: 'Head coach', copied_from: null,
  created_at: ago(-o.offset + 0.1), edited_at: null, edited_by_name: null, ...o, session_on: day(o.offset),
});
const mine = [
  plan(1, { title: 'Tuesday training', offset: -1, file_count: 2, notes: 'Warm up (15 min): dynamic stretches, ladder footwork.\n\nDrills (45 min):\n1. 3v2 attack through the centre third\n2. Defensive hold on the circle edge\n3. Shooter and feeder pairs, 10 shots each\n\nGame play (25 min): 7v7, focus on reading the second phase.\n\nCool down and notes: Kai to rest the ankle; Lena back to full training.' }),
  plan(2, { title: 'Sunday scrimmage', offset: -3, file_count: 0, starts_at: '09:00:00', ends_at: '11:00:00' }),
  plan(3, { title: 'Thursday training', offset: 2, file_count: 1, share_athletes: false }),
];
const shared = [
  { ...plan(11, { title: 'Conditioning circuit', offset: -2, starts_at: '07:00:00', ends_at: '08:00:00', author_name: 'Sam Taylor', author_position: 'Admin', run_by: 'Peak Performance S&C', file_count: 1 }), author_id: people.admin.id, is_new: true },
  { ...plan(12, { title: 'Shooting clinic', offset: -6, team_id: u17.id, team_name: '17 & Under Squad', author_name: 'Mia Lopez', author_position: 'Head coach', file_count: 0 }), author_id: uuid(5), is_new: false },
];
const files = [
  { id: uuid(801), plan_id: uuid(701), path: `${uuid(701)}/${uuid(901)}/whiteboard.jpg`, name: 'whiteboard.jpg', content_type: 'image/jpeg', size_bytes: 820000, added_by_name: 'Cam Roberts', created_at: ago(1) },
  { id: uuid(802), plan_id: uuid(701), path: `${uuid(701)}/${uuid(902)}/Term 4 drills.docx`, name: 'Term 4 drills.docx', content_type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', size_bytes: 54000, added_by_name: 'Cam Roberts', created_at: ago(1) },
];
const coaches = [
  { profile_id: uuid(5), full_name: 'Mia Lopez', groups: '17 & Under Squad', team_ids: [uuid(102)] },
  { profile_id: uuid(6), full_name: 'Tom Becker', groups: 'Open Squad', team_ids: [uuid(103)] },
  { profile_id: uuid(7), full_name: 'Priya Shah', groups: 'Mixed Open Squad', team_ids: [uuid(101)] },
];

const report = [
  ...mine.map((p) => ({ ...p, has_notes: !!p.notes || p.file_count === 0 })),
  { ...shared[0], has_notes: true },
  { ...plan(21, { title: 'Wednesday training', offset: -8, author_name: 'Priya Shah', author_position: 'Assistant coach', file_count: 1 }), has_notes: false },
  { ...plan(22, { title: 'Ball skills', offset: -13, team_id: u17.id, team_name: '17 & Under Squad', author_name: 'Mia Lopez', author_position: 'Head coach', file_count: 0 }), has_notes: true },
].filter((r) => r.session_on <= day(0));

const pad = (n) => String(n).padStart(2, '0');
const stamp = (d, h, m) => { const x = new Date(now + d * 86400000); return `${x.getFullYear()}${pad(x.getMonth() + 1)}${pad(x.getDate())}T${pad(h)}${pad(m)}00`; };
const vevent = (uid, d, h1, h2, title, where) => ['BEGIN:VEVENT', `UID:${uid}`, `DTSTART:${stamp(d, h1, 0)}`, `DTEND:${stamp(d, h2, 30)}`, `SUMMARY:${title}`, `LOCATION:${where}`, 'END:VEVENT'].join('\r\n');
export const ics = (url) => ['BEGIN:VCALENDAR', 'VERSION:2.0',
  ...(url.includes('club') ? [vevent('c1', 4, 10, 11, 'Club fitness testing', 'HBF Arena')] : [
    vevent('m1', -1, 18, 19, 'Mixed Open training', 'Main court'),
    vevent('m2', 1, 18, 19, 'Mixed Open training', 'Main court'),
    vevent('m3', -3, 9, 10, 'Sunday scrimmage', 'Court 3'),
  ]),
  'END:VCALENDAR'].join('\r\n');

const summary = {
  coach: { can_add: true, shared: 2, new_shared: 1 },
  athlete: { can_add: false, shared: 2, new_shared: 1 },
  admin: { can_add: true, shared: 0, new_shared: 0 },
}[who];

export function handle({ path, params }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') return params.get('status') ? [me, me] : me;
  if (table === 'team_members') return memberships;
  if (table === 'teams') return teams;
  if (table === 'calendars') return [
    { id: uuid(600), name: 'West Coast Thunder', url: 'https://cal.test/club.ics', committee_only: false, color: null, team: null },
    { id: uuid(601), name: 'Squad', url: 'https://cal.test/mixed.ics', committee_only: false, color: null, team: { name: 'Mixed Open Squad', kind: 'squad' } },
  ];
  if (table === 'fixtures' || table === 'message_recipients' || table === 'personal_tasks') return [];
  if (table === 'rpc/session_plan_summary') return [summary];
  if (table === 'rpc/shared_session_plans') return who === 'athlete' ? [shared[0]] : shared;
  if (table === 'rpc/session_plan_coaches') return coaches;
  if (table === 'rpc/session_plan_report') return report;
  if (table === 'rpc/mark_session_plan_seen') return null;
  if (table === 'session_plans') {
    const id = params.get('id')?.replace(/^eq\./, '');
    if (id) return [...mine, ...shared].find((p) => p.id === id) ?? null;
    return who === 'coach' ? mine.map((p) => ({ ...p, session_plan_files: [{ count: p.file_count }] })) : [];
  }
  if (table === 'session_plan_files') return params.get('plan_id') === `eq.${uuid(701)}` ? files : [];
  if (table === 'session_plan_shares') return params.get('plan_id') === `eq.${uuid(701)}` ? [{ profile_id: uuid(5) }] : [];
  if (table === 'rpc/club_season_start_month') return 5;
  return undefined;
}

export const shots = {
  home: [{ name: 'session-plans-home', path: '/', height: 1400 }],
  mine: [{ name: 'session-plans-mine', path: '/session-plans', height: 844 }],
  shared: [{ name: 'session-plans-shared', path: '/session-plans', height: 844, click: ['Shared with me (1 new)'] }],
  new: [{ name: 'session-plan-new', path: '/session-plans/edit', height: 700, wait: 3500 }],
  filled: [{ name: 'session-plan-filled', path: '/session-plans/edit', height: 2600, wait: 3500, click: ['Mixed Open training'], then: { fill: { 'Warm up, drills, focus areas, anything you want to record': 'Warm up, ladder footwork, 3v2 attack, 7v7 game play.' }, click: ['Share with', 'Its athletes', 'Mia Lopez (17 & Under Squad)'] } }],
  share: [{ name: 'session-plan-share', path: '/session-plans/edit', height: 700, wait: 3500, click: ['Mixed Open training', 'Photos and files', 'Share with', 'Its athletes'], to: 'Photos and files' }],
  plan: [{ name: 'session-plan', path: `/session-plans/${uuid(701)}`, height: 1500 }],
  athlete: [{ name: 'session-plans-athlete', path: '/session-plans', height: 844 }],
  admin: [{ name: 'session-plan-admin', path: '/session-plans/edit', height: 700, wait: 3500, click: ['Open Squad'], then: { fill: { 'For example, Tuesday training': 'Conditioning circuit', 'For example, the S&C partner': 'Peak Performance S&C' } }, to: 'Session' }],
  report: [{ name: 'report-session-plans', path: '/admin/reports/session-plans', height: 2000, wait: 3500 }],
  pdf: [{ name: 'report-session-plans', path: '/admin/reports/session-plans', wait: 3500, download: 'Export PDF' }],
}[mode];
