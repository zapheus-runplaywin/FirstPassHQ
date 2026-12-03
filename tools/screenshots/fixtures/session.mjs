// A session's page and the shortcuts under Next up (HQ redesign item 5, 25 November 2026).
// MODE=athlete|coach|parent. The phone's clock is pinned to Tuesday 24 November 2026,
// 4:10 pm in Perth, with the squad's training at 6:00 pm, so the shots don't depend on
// when they are taken. Sample people only.
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'athlete';
const CLOCK = '2026-11-24T08:10:00Z';
const DAY = '2026-11-24';
const base = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: '2026-02-01T00:00:00Z', status: 'approved', extra_roles: [], preferred_name: null, title: null, head_physio: false, date_of_birth: '1990-05-05', wwcc_number: 'WWC0100002', wwcc_expires_on: '2028-03-01', wwcc_exempt_reason: null, stood_down_at: null };
const people = {
  athlete: { ...base, id: uuid(5), email: 'alex@example.com', full_name: 'Alex Nguyen', role: 'athlete', date_of_birth: '2001-03-09', wwcc_number: null, wwcc_expires_on: null },
  coach: { ...base, id: uuid(2), email: 'cam@example.com', full_name: 'Cam Roberts', role: 'coach' },
  parent: { ...base, id: uuid(7), email: 'dana@example.com', full_name: 'Dana Morgan', role: 'guardian', wwcc_number: null, wwcc_expires_on: null },
};
const me = people[mode];
export const user = { id: me.id, email: me.email };

const squad = { id: uuid(101), name: 'Mixed Open Squad', sort_order: 1, kind: 'squad', season: 2026, squad_id: null, selections_completed_at: null };
const teamRole = { athlete: 'athlete', coach: 'coach', parent: 'guardian' }[mode];
const memberships = [{ team_role: teamRole, coach_title: mode === 'coach' ? 'head_coach' : null, selection: null, team: squad }];

const children = [
  { athlete_id: uuid(9), full_name: 'Riley Morgan', data: true, health: true, publish: false, can_consent: true },
  { athlete_id: uuid(10), full_name: 'Jesse Morgan', data: true, health: true, publish: false, can_consent: true },
];

const plan = { id: uuid(701), team_id: squad.id, team_name: squad.name, title: 'Centre pass set plays', session_on: DAY, starts_at: '18:00', ends_at: '19:30', author_name: 'Cam Roberts', author_position: 'Head Coach', file_count: 1, is_new: false };

const vevent = (uid, from, to, title, where) => ['BEGIN:VEVENT', `UID:${uid}`, `DTSTART:${from}`, `DTEND:${to}`, `SUMMARY:${title}`, ...(where ? [`LOCATION:${where}`] : []), 'END:VEVENT'].join('\r\n');
export const ics = (url) => ['BEGIN:VCALENDAR', 'VERSION:2.0',
  ...(url.includes('club')
    ? [vevent('c1', '20261128T010000Z', '20261128T040000Z', 'Club presentation day', 'Thunder Clubrooms, 12 Stadium Road, Jolimont')]
    : [
      vevent('s1', '20261124T100000Z', '20261124T113000Z', 'Tuesday training', 'State Netball Centre, 200 Selby Street, Jolimont'),
      vevent('s2', '20261126T100000Z', '20261126T113000Z', 'Thursday training', 'State Netball Centre, 200 Selby Street, Jolimont'),
    ]),
  'END:VCALENDAR'].join('\r\n');

export function handle({ path }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') return me;
  if (table === 'team_members') return memberships;
  if (table === 'teams') return [squad];
  if (table === 'calendars') return [
    { id: uuid(600), name: 'West Coast Thunder', url: 'https://cal.test/club.ics', color: null, team: null, calendar_audiences: [{ kind: 'everyone', role: null, post: null, team_id: null, team: null }] },
    { id: uuid(601), name: 'Mixed Open Squad', url: 'https://cal.test/squad.ics', color: null, team: null, calendar_audiences: [{ kind: 'team', role: null, post: null, team_id: squad.id, team: { kind: 'squad' } }] },
  ];
  if (table === 'message_recipients') return [];
  if (table === 'rpc/visible_injuries') return [];
  if (table === 'rpc/my_child_consents') return mode === 'parent' ? children : [];
  if (table === 'rpc/child_activity_new') return [];
  if (table === 'rpc/my_medical_reviews') return [];
  if (table === 'rpc/shared_session_plans') return mode === 'coach' ? [] : [plan];
  if (table === 'session_plans') return mode === 'coach' ? [plan] : [];
  if (table === 'rpc/session_plan_summary') return [{ can_add: mode === 'coach', shared: mode === 'coach' ? 0 : 1, new_shared: 0 }];
  if (table === 'rpc/check_in_summary') return mode === 'coach'
    ? [{ team_id: squad.id, team_name: squad.name, team_kind: 'squad', squad_id: null, athlete_count: 12, checked_in_count: 9, flagged_count: 2 }]
    : [];
  return undefined;
}

const at = { clock: CLOCK, timezone: 'Australia/Perth' };
const H = { athlete: [570, 600], coach: [690, 560], parent: [700, 600] }[mode];
export const shots = [
  { name: `session-${mode}`, path: '/', height: H[0], click: ['Tuesday training'], ...at },
  { name: `today-next-up-${mode}`, path: '/', height: H[1], ...at },
];
