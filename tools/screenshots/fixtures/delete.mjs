// Deleting members and accounts. MODE=admin|self.
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'admin';
const base = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: null, status: 'approved' };
const admin = { ...base, id: uuid(1), email: 'matt@example.com', full_name: 'Matt', role: 'admin' };
const athlete = { ...base, id: uuid(10), email: 'alex@example.com', full_name: 'Alex Nguyen', role: 'athlete', playhq_email: 'alex.nguyen@example.com' };
const squad = { id: uuid(101), name: 'Mixed Open Squad', sort_order: 1, kind: 'squad', season: 2026, squad_id: null };
const me = mode === 'admin' ? admin : athlete;
export const user = { id: me.id, email: me.email };
const eq = (params, key) => params.get(key)?.replace(/^eq\./, '');

export function handle({ path, params }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') {
    const id = eq(params, 'id');
    if (id) return [admin, athlete].find((p) => p.id === id);
    return [admin, athlete];
  }
  if (table === 'teams') return [squad];
  if (table === 'team_members') {
    if ((params.get('select') ?? '').includes('team:')) return [{ team_role: 'athlete', coach_title: null, selection: null, team: squad }];
    return [{ team_id: squad.id, coach_title: null, selection: null }];
  }
  if (table === 'guardianships' || table === 'calendars' || table === 'message_recipients') return [];
  return undefined;
}

export const shots = {
  admin: [{ name: '1-admin-delete-member', path: `/admin/${athlete.id}`, height: 844, click: ['Delete member'], scroll: 3000 }],
  self: [
    { name: '2-home-delete-account-link', path: '/', height: 844, scroll: 3000 },
    { name: '3-delete-account', path: '/delete-account', height: 844, click: ['Delete my account'] },
  ],
}[mode];
