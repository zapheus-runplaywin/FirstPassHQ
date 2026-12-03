// A committee member who also holds another role. MODE=member (admin's view, Roles tab, Coach ticked).
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'member';
const base = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, status: 'approved', preferred_name: null, title: null, wwcc_number: null, wwcc_expires_on: null, date_of_birth: null, verified_at: '2026-03-02T00:00:00Z', wwcc_exempt_reason: null };
const squad = (n, name, sort) => ({ id: uuid(100 + n), name, sort_order: sort, kind: 'squad', season: 2026, squad_id: null, archived: false, selections_completed_at: null });
const squads = [squad(1, 'Mixed Open Squad', 1), squad(2, 'Open Squad', 2), squad(3, '20 & Under Squad', 3)];
const admin = { ...base, id: uuid(1), email: 'sam@example.com', full_name: 'Sam Taylor', role: 'admin', extra_roles: [] };
const kim = { ...base, id: uuid(10), email: 'kim@example.com', full_name: 'Kim Walker', role: 'committee', extra_roles: [], title: 'Secretary', wwcc_number: 'WWC1234567E', wwcc_expires_on: '2029-04-30' };
export const user = { id: admin.id, email: admin.email };
export function handle({ path, params, single }) {
  const table = path.replace('/rest/v1/', '');
  const eq = (key) => params.get(key)?.replace(/^eq\./, '');
  if (table === 'profiles') { const id = eq('id'); if (single) return [admin, kim].find((p) => p.id === id) ?? null; return [admin, kim]; }
  if (table === 'teams') return squads;
  if (table === 'team_members') return [];
  return undefined;
}
export const ics = () => 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nEND:VCALENDAR';
export const shots = [
  { name: 'committee-roles-tab', path: `/admin/${kim.id}`, height: 1600, click: ['Roles'] },
  { name: 'committee-plus-coach', path: `/admin/${kim.id}`, height: 1900, click: ['Roles'], then: { click: ['Coach'] } },
  { name: 'committee-plus-guardian', path: `/admin/${kim.id}`, height: 1900, click: ['Roles'], then: { click: ['Guardian'] } },
];
