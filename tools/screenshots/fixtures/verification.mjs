// Verification codes and rejection reasons. MODE=admin|pending|rejected.
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'admin';
const base = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: null };
const admin = { ...base, id: uuid(1), email: 'matt@example.com', full_name: 'Matt', role: 'admin', status: 'approved' };
const guardian = {
  ...base, id: uuid(20), email: 'sam.l@gmail.example', full_name: 'Sam Lee', role: 'guest',
  status: mode === 'rejected' ? 'rejected' : 'pending', playhq_email: 'sam.lee@example.com',
  requested_role: mode === 'pending' ? 'coach' : 'guardian', requested_team_id: uuid(104), join_requested_at: '2026-10-07T08:00:00Z',
  rejection_reason: mode === 'rejected' ? 'playhq_email_mismatch' : null,
};
const squads = [
  { id: uuid(101), name: 'Mixed Open Squad', sort_order: 1, kind: 'squad', season: 2026, squad_id: null },
  { id: uuid(104), name: '17 & Under Squad', sort_order: 4, kind: 'squad', season: 2026, squad_id: null },
];
const me = mode === 'admin' ? admin : guardian;
export const user = { id: me.id, email: me.email };
const eq = (params, key) => params.get(key)?.replace(/^eq\./, '');

export function handle({ path, params }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') {
    const id = eq(params, 'id');
    if (id) return [admin, guardian].find((p) => p.id === id);
    return [guardian];
  }
  if (table === 'teams') return squads;
  if (table === 'team_members' || table === 'guardianships' || table === 'calendars') return [];
  if (table === 'rpc/my_verification_code') return '482917';
  return undefined;
}

export const shots = {
  admin: [{ name: '1-admin-verify', path: `/admin/${guardian.id}`, height: 1900, click: ["PlayHQ email doesn't match"] }],
  pending: [{ name: '2-waiting-with-code', path: '/', height: 1000 }],
  rejected: [{ name: '3-not-approved-with-reason', path: '/', height: 1000 }],
}[mode];
