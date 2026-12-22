// Renaming and removing squads and teams mid-season. Admin.
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
export const user = { id: uuid(1), email: 'admin@example.com' };
const me = { id: user.id, email: user.email, full_name: 'Matt', playhq_email: null, role: 'admin', status: 'approved', requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: null };
const g = (n, name, sort, kind = 'squad', squad = null) => ({ id: uuid(n), name, sort_order: sort, kind, season: 2026, squad_id: squad ? uuid(squad) : null, selections_completed_at: null });
const teams = [g(100, 'Mixed Open Squad', 1), g(101, 'Open Squad', 2), g(200, 'Mixed Open', 1, 'team', 100)];
const removed = [g(104, 'Lightning Academy', 5)];

export function handle({ path, params }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') return me;
  if (table === 'team_members') return [];
  if (table === 'teams') return params.get('archived') === 'eq.true' ? removed : teams;
  if (table === 'calendars') return [];
  return undefined;
}

export const shots = [
  // Both are at the end of the squad's own page since 22 December 2026 (UI-20).
  { name: '5-rename', path: `/team/${uuid(101)}`, height: 844, click: ['Rename'] },
  { name: 'remove-squad', path: `/team/${uuid(101)}`, height: 844, click: ['Remove'] },
];
