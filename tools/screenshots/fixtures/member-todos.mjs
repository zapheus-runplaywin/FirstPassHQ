// Member to-dos that open the job (Matt, 18 November 2026). MODE=list|join|dob|done|alldone.
// list: Approve 2 join requests opens just the two people waiting.
// join: one join request opens that member's page with the To do card above the approval.
// dob: Add a date of birth for one athlete opens their page scrolled to Date of birth.
// done: an old join request to-do for someone already approved says Done.
// alldone: Sort out Working With Children Checks after someone else sorted them says All done.
// Sample people only.
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'list';
const blank = {
  preferred_name: null, title: null, head_physio: false, playhq_email: null, extra_roles: [],
  requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false,
  rejection_reason: null, verified_at: '2026-08-01T00:00:00Z', date_of_birth: '1985-04-02',
  declared_date_of_birth: null, guardian_email: null, wwcc_number: null, wwcc_expires_on: null,
  wwcc_exempt_reason: null, wwcc_exempted_by: null, wwcc_exempted_at: null, wwcc_card_name: null,
  wwcc_validated_at: null, wwcc_validated_by: null, wwcc_validation_method: null, wwcc_unit_linked_at: null,
  stood_down_at: null, verification_method: null, verification_note: null, volunteer_task: null,
  volunteer_from: null, volunteer_until: null, volunteer_screening: null, declared_wwcc_number: null,
  status: 'approved',
};
const card = {
  wwcc_number: '1234567A', wwcc_expires_on: '2029-06-30', wwcc_validated_at: '2026-06-01T00:00:00Z',
  wwcc_unit_linked_at: '2026-06-01T00:00:00Z',
};
const admin = { ...blank, ...card, id: uuid(1), email: 'robin@example.com', full_name: 'Robin Admin', role: 'admin' };
const squad = { id: uuid(101), name: 'Open Squad', sort_order: 1, kind: 'squad', season: 2026, squad_id: null, archived: false };
const nico = {
  ...blank, id: uuid(21), email: 'nico@example.com', full_name: 'Nico Ferris', role: 'guest', status: 'pending',
  requested_role: 'athlete', requested_team_id: squad.id, join_requested_at: '2026-11-17T09:00:00Z',
  declared_date_of_birth: '2003-07-14', date_of_birth: null, verified_at: null,
};
const priya = {
  ...blank, id: uuid(22), email: 'priya@example.com', full_name: 'Priya Shah', role: 'guest', status: 'pending',
  requested_role: 'coach', requested_team_id: squad.id, join_requested_at: '2026-11-16T09:00:00Z',
  declared_wwcc_number: '7654321B', verified_at: null,
};
const nadia = { ...blank, id: uuid(23), email: 'nadia@example.com', full_name: 'Nadia Okafor', role: 'athlete', date_of_birth: null };
const sam = { ...blank, id: uuid(24), email: 'sam@example.com', full_name: 'Sam Lee', role: 'athlete', join_requested_at: '2026-11-10T09:00:00Z' };
const coach = { ...blank, ...card, id: uuid(25), email: 'casey@example.com', full_name: 'Casey Brown', role: 'coach' };

const people = {
  list: [admin, nico, priya, nadia, sam, coach],
  join: [admin, nico, nadia, sam, coach],
  dob: [admin, nadia, sam, coach],
  done: [admin, sam, coach],
  alldone: [admin, sam, coach],
}[mode];

export const user = { id: admin.id, email: admin.email };

export function handle({ path, params, single }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') {
    const id = params.get('id')?.replace('eq.', '');
    if (id) {
      const one = people.find((p) => p.id === id);
      return single ? (one ?? null) : one ? [one] : [];
    }
    if (params.get('status') === 'eq.pending') return people.filter((p) => p.status === 'pending' && p.join_requested_at);
    if (params.get('status') === 'eq.approved') return people.filter((p) => p.status === 'approved');
    return people;
  }
  if (table === 'teams') return [squad];
  if (table === 'team_members') return params.get('profile_id') === `eq.${admin.id}` ? [] : [];
  if (table === 'calendars') return [];
  if (table === 'rpc/admin_date_of_birth_record') return null;
  return undefined;
}

export const shots = {
  list: [{ name: 'todo-members-list', path: '/admin?todo=join' }],
  join: [{ name: 'todo-member-join', path: `/admin/${nico.id}?todo=join` }],
  dob: [{ name: 'todo-member-dob', path: '/admin?todo=dob', wait: 4000 }],
  done: [{ name: 'todo-member-done', path: `/admin/${sam.id}?todo=join` }],
  alldone: [{ name: 'todo-members-all-done', path: '/admin?todo=wwcc' }],
}[mode];
