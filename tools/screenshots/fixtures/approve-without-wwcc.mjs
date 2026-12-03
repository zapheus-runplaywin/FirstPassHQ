// Approving people without a Working With Children Check (29 November 2026).
// MODE=coach|committee: a coach or committee member asking to join with no
// card recorded. The request shows the check as an "i" line, with Approve.
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'coach';
const base = {
  playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false,
  rejection_reason: null, verified_at: null, status: 'approved', date_of_birth: null, declared_date_of_birth: null,
  guardian_email: null, wwcc_number: null, wwcc_expires_on: null, wwcc_exempt_reason: null, extra_roles: [],
};
const p = (n, full_name, role, extra = {}) => ({ ...base, id: uuid(n), email: `${full_name.split(' ')[0].toLowerCase()}@example.com`, full_name, role, ...extra });

const admin = p(1, 'Matt', 'admin', { verified_at: '2026-09-01T00:00:00Z', wwcc_number: 'WWC0000001', wwcc_expires_on: '2028-06-01' });
const squad = { id: uuid(104), name: '17 & Under Squad', sort_order: 4, kind: 'squad', season: 2026, squad_id: null, archived: false };
const teams = [{ ...squad, id: uuid(101), name: 'Mixed Open Squad', sort_order: 1 }, squad];
const person = p(10, 'Jamie Walsh', 'guest', {
  status: 'pending', requested_role: mode, requested_team_id: mode === 'coach' ? squad.id : null,
  join_requested_at: '2026-11-28T02:00:00Z', verified_at: '2026-11-28T03:00:00Z', verification_method: 'playhq',
  declared_date_of_birth: '1988-05-02',
});
const people = [admin, person];
export const user = { id: admin.id, email: admin.email };
const eq = (params, key) => params.get(key)?.replace(/^eq\./, '');

export function handle({ path, params, single }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') {
    const id = eq(params, 'id');
    if (id) return people.find((x) => x.id === id) ?? admin;
    return single ? admin : people.filter((x) => x.status === 'approved');
  }
  if (table === 'teams') return teams;
  if (table === 'team_members' || table === 'guardianships') return [];
  if (table === 'rpc/admin_volunteer_exemptions') return [];
  if (table === 'rpc/admin_date_of_birth_record') return null;
  if (table === 'calendars' || table === 'message_recipients') return [];
  return undefined;
}

export const shots = {
  coach: [{ name: 'join-request-no-wwcc', path: `/admin/${person.id}`, height: 900, settle: 500 }],
  committee: [{ name: 'join-request-committee-no-wwcc', path: `/admin/${person.id}`, height: 900, settle: 500 }],
}[mode];
