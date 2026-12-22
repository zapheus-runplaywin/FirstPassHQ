// Which Working With Children Check rule applies to a member, chosen in steps
// (Matt, 1 December 2026, thread "Make unclear jobs step-by-step", job 2).
// MODE=steps (default): a coach who is a parent of an athlete here: their Checks tab,
//   the choices, a short-term visitor's day, and the last step.
// MODE=exempt: a committee member exempt with a reason, and a coach with an open
//   visitor exemption, on their Checks tabs.
// Sample people only.
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'steps';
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
  wwcc_number: '1234567A', wwcc_expires_on: '2029-06-30', wwcc_validated_at: '2026-06-01T00:00:00Z',
  wwcc_unit_linked_at: '2026-06-01T00:00:00Z',
};
const coach = { ...blank, id: uuid(2), email: 'cam@example.com', full_name: 'Cam Coach', role: 'coach', extra_roles: ['guardian'] };
const child = { ...blank, id: uuid(3), email: 'mia@example.com', full_name: 'Mia Coach', role: 'athlete', date_of_birth: '2011-03-14' };
const treasurer = {
  ...blank, id: uuid(4), email: 'terry@example.com', full_name: 'Terry Treasurer', role: 'committee', title: 'Treasurer',
  wwcc_exempt_reason: 'Treasurer only, never at training or games', wwcc_exempted_by: uuid(1), wwcc_exempted_at: '2026-11-20T02:00:00Z',
};
const visitor = { ...blank, id: uuid(5), email: 'vic@example.com', full_name: 'Vic Visitor', role: 'coach' };
const squad = { id: uuid(101), name: 'Open Squad', sort_order: 1, kind: 'squad', season: 2026, squad_id: null, archived: false };
const people = [me, coach, child, treasurer, visitor];
const exemption = {
  id: uuid(201), profile_id: visitor.id, basis: 'short_term_visitor', child_id: null, child_name: null,
  set_by_name: 'Robin Admin', set_at: '2026-11-28T02:00:00Z', declared_at: '2026-11-28T06:00:00Z', declaration_text: null,
  ended_at: null, ended_by_name: null, end_note: null, valid: true, ends_on: '2026-12-10', starts_on: '2026-11-27',
  event_name: null, organiser: null,
};

export const user = { id: me.id, email: me.email };

export function handle({ path, params, single }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') {
    const id = params.get('id')?.replace('eq.', '');
    if (id?.startsWith('in.')) return people.filter((p) => id.includes(p.id));
    if (id) {
      const one = people.find((p) => p.id === id);
      return single ? (one ?? null) : one ? [one] : [];
    }
    if (params.get('status') === 'eq.pending') return [];
    return people;
  }
  if (table === 'teams') return [squad];
  if (table === 'guardianships') return [{ guardian_id: coach.id, athlete_id: child.id }];
  if (table === 'team_members' || table === 'guardian_link_requests') return [];
  if (table === 'calendars' || table === 'message_recipients') return [];
  if (table === 'screening_notices' || table === 'stand_downs') return [];
  if (table === 'rpc/admin_date_of_birth_record') return null;
  if (table === 'rpc/admin_volunteer_exemptions') return mode === 'exempt' ? [exemption] : [];
  if (table === 'rpc/admin_wwcc_applications') return [];
  if (table === 'rpc/admin_wwcc_submissions') return [];
  if (table === 'rpc/my_wwcc_submission') return single ? null : [];
  if (table === 'rpc/admin_set_volunteer_exemption' || table === 'rpc/admin_set_wwcc_exemption') return null;
  return undefined;
}

const steps = `/admin/screening?id=${coach.id}&roles=coach,guardian`;
// Today, picked from the calendar the field opens.
const day = ['Day they arrived in WA', new Date().toDateString()];
const height = 900;

export const shots = {
  steps: [
    { name: 'screening-member', path: `/admin/${coach.id}`, click: ['Checks'], settle: 800, height },
    { name: 'screening-which', path: steps, click: ['Short-term visitor'], height: 1100 },
    { name: 'screening-details', path: steps, click: ['Short-term visitor', 'Next'], then: { press: day }, height },
    { name: 'screening-confirm', path: steps, click: ['Short-term visitor', 'Next'], then: { press: day }, last: { click: ['Next'] }, height },
    { name: 'screening-done', path: steps, click: ['Short-term visitor', 'Next'], then: { press: day }, last: { click: ['Next', 'Record exemption'] }, settle: 600, height: 500 },
  ],
  exempt: [
    { name: 'screening-member-reason', path: `/admin/${treasurer.id}`, click: ['Checks'], settle: 800, height },
    { name: 'screening-member-visitor', path: `/admin/${visitor.id}`, click: ['Checks'], settle: 800, height },
  ],
}[mode];
