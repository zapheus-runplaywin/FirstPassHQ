// Working With Children Checks for committee members, and admins exempting
// one with a reason. MODE=todos|coach|exempt|new|admin.
//   todos  - the admin's home with the child-safety to-dos
//   coach  - a coach's WWCC fields on their member page
//   exempt - a committee member exempted, with the reason and who did it
//   new    - a committee member who needs a check (the Exempt choice)
//   admin  - an admin with no check yet (admins need one too, or an exemption)
// Sample people only.
export { ics } from './colours.mjs';

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'exempt';
const base = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: '2026-08-01T00:00:00Z', status: 'approved', preferred_name: null, title: null, extra_roles: [], date_of_birth: null, wwcc_number: null, wwcc_expires_on: null, wwcc_exempt_reason: null, wwcc_exempted_by: null, wwcc_exempted_at: null };
const me = { ...base, id: uuid(1), email: 'matt@example.com', full_name: 'Matt', role: 'admin' };
export const user = { id: me.id, email: me.email };

const people = {
  coach: { ...base, id: uuid(2), email: 'cam@example.com', full_name: 'Cam Roberts', role: 'guest', status: 'pending', requested_role: 'coach', requested_team_id: uuid(103), join_requested_at: '2026-10-10T02:00:00Z' },
  exempt: { ...base, id: uuid(3), email: 'ruth@example.com', full_name: 'Ruth Allen', role: 'committee', title: 'Treasurer', wwcc_exempt_reason: 'Treasurer only. Works from home on the accounts and is never at training or games.', wwcc_exempted_by: uuid(9), wwcc_exempted_at: '2026-10-10T03:00:00Z' },
  admin: { ...base, id: uuid(5), email: 'alex@example.com', full_name: 'Alex Morgan', role: 'admin', title: 'Secretary' },
  new: { ...base, id: uuid(4), email: 'kim@example.com', full_name: 'Kim Walsh', role: 'guest', status: 'pending', requested_role: 'committee', join_requested_at: '2026-10-10T02:00:00Z' },
};
const member = people[mode];
// MODE=todos also has a member with no team or role for 2 years, for the
// to-do and the Members list (crop the /admin shot to members-inactive.png).
const inactive = { ...base, id: uuid(6), email: 'dana@example.com', full_name: 'Dana Price', role: 'athlete', date_of_birth: '2001-03-04', verified_at: '2023-05-01T00:00:00Z' };
const approved = [me, { ...base, id: uuid(9), email: 'jo@example.com', full_name: 'Jo Bennett', role: 'admin' }, people.exempt, ...(mode === 'todos' ? [inactive] : [])];

const squads = [
  { id: uuid(101), name: 'Mixed Open Squad', sort_order: 1, kind: 'squad', season: 2026, squad_id: null },
  { id: uuid(103), name: '17 & Under Squad', sort_order: 3, kind: 'squad', season: 2026, squad_id: null },
];

export function handle({ method, path, params, single }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') {
    if (method === 'HEAD') return [{}];
    if (single) return params.get('id') === `eq.${me.id}` ? me : member;
    return approved;
  }
  if (table === 'rpc/admin_safety_todos') return { wwcc_missing: 3, wwcc_expiring: 1, wwcc_to_validate: 2, wwcc_to_link: 3, wwcc_people: 6, minors_without_guardian: 2, turning_18: 1 };
  // Remove old records is off, so admins are reminded to switch it on.
  if (table === 'rpc/record_retention') return { enabled: false };
  if (table === 'rpc/admin_inactive_members') {
    return mode === 'todos' ? [{ profile_id: inactive.id, member_name: inactive.full_name, last_active: '2024-06-12T00:00:00Z' }] : [];
  }
  if (table === 'teams') return squads;
  if (table === 'team_members') return [];
  if (table === 'guardianships') return [];
  if (table === 'calendars') return [];
  if (table === 'message_recipients') return method === 'HEAD' ? [] : [];
  return undefined;
}

export const shots = {
  todos: [
    { name: 'admin-safety-todos', path: '/', height: 1400, wait: 2500 },
    { name: 'members-inactive', path: '/admin', height: 1400, wait: 2500 },
  ],
  coach: [{ name: 'member-wwcc', path: `/admin/${people.coach.id}`, height: 2000, fullPage: true }],
  exempt: [{ name: 'member-wwcc-exempt', path: `/admin/${people.exempt.id}`, height: 2000, fullPage: true }],
  admin: [{ name: 'member-wwcc-admin', path: `/admin/${people.admin.id}`, height: 2000, fullPage: true }],
  new: [{ name: 'member-wwcc-committee', path: `/admin/${people.new.id}`, height: 1400, fullPage: true }],
}[mode];
