// An admin's own record (Matt, 1 December 2026). MODE=today|roles|checks|athlete|own-dob.
// today: an admin with no Working With Children Check is asked for it on Today
//        ("Add your Working With Children Check"), without another role.
// roles: the admin's own page, Roles tab: Roles you hold, no ticks, Main role.
// checks: the admin's own page, Checks tab: their card with Add your card.
// athlete: another admin (with no date of birth on record) given Athlete: the
//          page asks for their date of birth (Matt, 18 December 2026).
// own-dob: the admin's own page, Checks tab, with no date of birth: they add
//          their own (18 or over; other admins are told).
// Sample people only.
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'today';
const blank = {
  preferred_name: null, title: null, head_physio: false, playhq_email: null, extra_roles: [],
  requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false,
  rejection_reason: null, verified_at: '2026-08-01T00:00:00Z', date_of_birth: '1985-04-02',
  declared_date_of_birth: null, guardian_email: null, wwcc_number: null, wwcc_expires_on: null,
  wwcc_exempt_reason: null, wwcc_exempted_by: null, wwcc_exempted_at: null, wwcc_card_name: null,
  wwcc_validated_at: null, wwcc_validated_by: null, wwcc_validation_method: null, wwcc_unit_linked_at: null,
  stood_down_at: null, verification_method: 'id_sighted', verification_note: null, volunteer_task: null,
  volunteer_from: null, volunteer_until: null, volunteer_screening: null, declared_wwcc_number: null,
  status: 'approved',
};
const me = {
  ...blank, id: uuid(1), email: 'robin@example.com', full_name: 'Robin Admin', role: 'admin',
  extra_roles: ['committee'], title: 'Secretary',
  date_of_birth: mode === 'own-dob' ? null : blank.date_of_birth,
};
const other = {
  ...blank, date_of_birth: mode === 'athlete' ? null : blank.date_of_birth, id: uuid(2), email: 'alex@example.com', full_name: 'Alex Admin', role: 'admin',
  wwcc_number: '1234567A', wwcc_expires_on: '2029-06-30', wwcc_validated_at: '2026-06-01T00:00:00Z',
  wwcc_unit_linked_at: '2026-06-01T00:00:00Z',
};
const squad = { id: uuid(101), name: 'Open Squad', sort_order: 1, kind: 'squad', season: 2026, squad_id: null, archived: false };
const people = [me, other];

export const user = { id: me.id, email: me.email };

export function handle({ path, params, single }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') {
    const id = params.get('id')?.replace('eq.', '');
    if (id) {
      const one = people.find((p) => p.id === id);
      return single ? (one ?? null) : one ? [one] : [];
    }
    if (params.get('status') === 'eq.pending') return [];
    return people;
  }
  if (table === 'teams') return [squad];
  if (table === 'team_members' || table === 'guardianships') return [];
  if (table === 'calendars' || table === 'message_recipients') return [];
  if (table === 'rpc/admin_date_of_birth_record') return null;
  if (table === 'rpc/admins_can_be_athletes') return mode === 'athlete';
  if (table === 'rpc/admin_volunteer_exemptions') return [];
  if (table === 'rpc/admin_wwcc_submissions') return [];
  if (table === 'rpc/my_wwcc_submission') return single ? null : [];
  // The admin's own card is on the other admin's list, not this one.
  if (table === 'rpc/admin_safety_todos') {
    return {
      wwcc_missing: 0, wwcc_expiring: 0, minors_without_guardian: 0, turning_18: 0, exemptions_ending: 0,
      athletes_without_date_of_birth: 0, wwcc_to_validate: 0, wwcc_to_link: 0, notices_to_report: 0,
      wwc_officer_missing: 0, wwcc_people: 0, child_safety_officer_missing: 0, complaints_manager_missing: 0,
    };
  }
  return undefined;
}

export const shots = {
  today: [{ name: 'admin-own-wwcc-todo', path: '/', height: 1400, settle: 1500 }],
  roles: [{ name: 'admin-own-roles', path: `/admin/${me.id}`, click: ['Roles'], settle: 800 }],
  checks: [{ name: 'admin-own-checks', path: `/admin/${me.id}`, click: ['Checks'], settle: 800, height: 1100 }],
  athlete: [{ name: 'member-admin-athlete-dob', path: `/admin/${other.id}`, click: ['Roles', 'Athlete'], settle: 800, height: 1400 }],
  'own-dob': [{ name: 'admin-own-date-of-birth', path: `/admin/${me.id}`, click: ['Checks'], then: { fill: [['DD/MM/YYYY', '05/05/1985']] }, settle: 800, height: 1100 }],
}[mode];
