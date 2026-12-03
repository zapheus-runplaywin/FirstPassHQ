// Home screen to-do list. MODE=athlete|coach|admin|clear.
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'athlete';
const base = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: null, status: 'approved' };
const people = {
  athlete: { ...base, id: uuid(10), email: 'alex@example.com', full_name: 'Alex Nguyen', role: 'athlete' },
  clear: { ...base, id: uuid(10), email: 'alex@example.com', full_name: 'Alex Nguyen', role: 'athlete' },
  coach: { ...base, id: uuid(2), email: 'cam@example.com', full_name: 'Cam Roberts', role: 'coach' },
  admin: { ...base, id: uuid(1), email: 'matt@example.com', full_name: 'Matt', role: 'admin' },
};
const me = people[mode];
export const user = { id: me.id, email: me.email };

const squad = { id: uuid(101), name: 'Open Squad', sort_order: 1, kind: 'squad', season: 2026, squad_id: null };
const memberships = mode === 'coach'
  ? [{ team_role: 'coach', coach_title: 'head_coach', selection: null, team: squad }]
  : mode === 'admin' ? [] : [{ team_role: 'athlete', coach_title: null, selection: null, team: squad }];

const ago = (days) => new Date(Date.now() - days * 86400000).toISOString();
const day = (days) => ago(-days).slice(0, 10);
const injury = (n, athlete, name, area, status, expected) => ({
  id: uuid(n), athlete_id: uuid(athlete), athlete_name: name, body_area: area, description: '', injured_on: day(-20),
  restrictions: null, expected_return: expected, status, coach_endorsed_by: null, cleared_at: null, created_at: ago(20), last_update_at: ago(2),
});
const injuries = {
  athlete: [{ ...injury(801, 10, 'Alex Nguyen', 'Left ankle', 'injured', day(-2)), can_report: true, waiting_for_me: false }],
  clear: [],
  coach: [
    { ...injury(802, 11, 'Priya Shah', 'Right hamstring', 'clearance_requested', day(0)), can_report: false, waiting_for_me: true },
    { ...injury(803, 12, 'Lena Ortiz', 'Right shoulder', 'injured', null), can_report: false, waiting_for_me: false },
  ],
  admin: [
    { ...injury(803, 12, 'Tom Becker', 'Concussion', 'coach_endorsed', day(2)), can_report: false, waiting_for_me: true },
    { ...injury(804, 13, 'Sam Lee', 'Left knee', 'coach_endorsed', day(1)), can_report: false, waiting_for_me: true },
  ],
}[mode];
const unread = { athlete: 2, clear: 0, coach: 1, admin: 0 }[mode];

export function handle({ path, params }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') return params.get('status') ? [me, me, me] : me;
  if (table === 'team_members') return memberships;
  if (table === 'teams') return [squad];
  if (table === 'calendars') return [];
  if (table === 'message_recipients') return Array.from({ length: unread }, () => ({ message_id: uuid(1) }));
  if (table === 'rpc/visible_injuries') return injuries;
  return undefined;
}

export const shots = [{ name: `todo-${mode}`, path: '/', height: 844 }];
