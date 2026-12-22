// Squad phase: an admin's squads, one complete, one with teams named.
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
export const user = { id: uuid(1), email: 'admin@example.com' };
const me = { id: user.id, email: user.email, full_name: 'Matt', playhq_email: null, role: 'admin', status: 'approved', requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: null };

const squad = (n, name, sort, done = null) => ({ id: uuid(100 + n), name, sort_order: sort, kind: 'squad', season: 2026, squad_id: null, selections_completed_at: done });
const team = (n, name, squadN, sort) => ({ id: uuid(200 + n), name, sort_order: sort, kind: 'team', season: 2026, squad_id: uuid(100 + squadN), selections_completed_at: null });
const teams = [
  squad(1, 'Mixed Open Squad', 1, '2026-10-05T02:00:00Z'),
  squad(2, 'Open Squad', 2),
  squad(3, '20 & Under Squad', 3),
  team(1, 'Mixed Open', 1, 1),
  team(2, 'Open A', 2, 1),
  team(3, 'Open', 2, 2),
];

export function handle({ path, params }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') return me;
  if (table === 'team_members') return [];
  if (table === 'teams') return params.get('archived') === 'eq.true' ? [] : teams;
  if (table === 'calendars') return [];
  if (table === 'rpc/club_team_template') return 'ammna_state_teams';
  if (table === 'rpc/set_selections_complete') return null;
  return undefined;
}

export const shots = [
  { name: '1-squads', path: '/admin/squads', height: 1200 },
  { name: '2-confirm', path: '/admin/squads', height: 1200, click: ['Mark squad phase complete'] },
];
