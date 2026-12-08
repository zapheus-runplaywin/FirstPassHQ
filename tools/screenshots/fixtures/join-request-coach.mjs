// A coach's place and title when approving them (8 December 2026). A coach
// asked to join Open Squad, whose squad phase is still on: the request's
// summary places them in Open A under Team to join and makes them an
// Assistant Coach under Coach title. MODE=coach.
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;

const base = {
  playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false,
  rejection_reason: null, verified_at: null, status: 'approved', date_of_birth: null, declared_date_of_birth: null,
  guardian_email: null, wwcc_number: null, wwcc_expires_on: null, wwcc_exempt_reason: null, extra_roles: [],
};
const p = (n, full_name, role, extra = {}) => ({ ...base, id: uuid(n), email: `${full_name.split(' ')[0].toLowerCase()}@example.com`, full_name, role, ...extra });

const admin = p(1, 'Matt', 'admin', { verified_at: '2026-09-01T00:00:00Z', wwcc_number: 'WWC0000001', wwcc_expires_on: '2028-06-01' });
const group = (n, name, sort_order, extra = {}) => ({
  id: uuid(n), name, sort_order, kind: 'squad', season: 2026, squad_id: null, archived: false, selections_completed_at: null, ...extra,
});
const open = group(101, 'Open Squad', 1);
const teams = [
  group(100, 'Mixed Open Squad', 0),
  open,
  group(103, '20 & Under Squad', 3),
  group(104, '17 & Under Squad', 4),
  group(201, 'Open A', 1, { kind: 'team', squad_id: open.id }),
  group(202, 'Open B', 2, { kind: 'team', squad_id: open.id }),
];
const person = p(10, 'Casey Ward', 'guest', {
  status: 'pending', requested_role: 'coach', requested_team_id: open.id,
  join_requested_at: '2026-12-07T02:00:00Z', verified_at: '2026-12-07T03:00:00Z', verification_method: 'playhq',
  declared_date_of_birth: '1988-05-02', playhq_email: 'casey.ward@example.com',
  wwcc_number: 'WWC0100002', wwcc_expires_on: '2028-06-01',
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

export const shots = [
  { name: 'join-request-coach', path: `/admin/${person.id}`, height: 1400, click: ['Open A', 'Assistant Coach'], settle: 500 },
];
