// Checking a Working With Children Check and recording a Screening Unit notice,
// each in steps (Matt, 1 December 2026: admins weren't sure what checking a card needs).
// MODE=check (default): a coach with no card, from their Checks tab through the four steps.
// MODE=sent: a coach who sent in their own card: their Checks tab and step 1.
// MODE=notice: a notice that arrives first: finding the member, then each step to the
//              governing body being told. MODE=club: the Club tab entry.
// Sample people only.
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'check';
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
const coach = { ...blank, id: uuid(2), email: 'cam@example.com', full_name: 'Cam Coach', role: 'coach' };
const stats = { ...blank, id: uuid(3), email: 'sam@example.com', full_name: 'Sam Scorer', role: 'statistician' };
const parent = { ...blank, id: uuid(4), email: 'pat@example.com', full_name: 'Pat Parent', role: 'guardian' };
const squad = { id: uuid(101), name: 'Open Squad', sort_order: 1, kind: 'squad', season: 2026, squad_id: null, archived: false };
const people = [me, coach, stats, parent];
const sent = {
  id: uuid(201), profile_id: coach.id, member_name: coach.full_name, card_number: 'WWC2468135',
  expires_on: '2029-09-30', card_name: 'Cameron J Coach', submitted_at: '2026-11-30T02:00:00Z',
};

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
  if (table === 'screening_notices' || table === 'stand_downs') return [];
  if (table === 'rpc/admin_date_of_birth_record') return null;
  if (table === 'rpc/admin_volunteer_exemptions') return [];
  if (table === 'rpc/admin_wwcc_applications') return [];
  if (table === 'rpc/admin_wwcc_submissions') return mode === 'sent' ? [sent] : [];
  if (table === 'rpc/my_wwcc_submission') return single ? null : [];
  if (table === 'rpc/admin_set_member_details' || table === 'rpc/admin_validate_wwcc') return null;
  if (table === 'rpc/admin_record_screening_notice') return uuid(301);
  if (table === 'rpc/admin_screening_notice_reported') return null;
  if (table === 'rpc/safeguarding_contacts') {
    const contacts = {
      child_safety_officer_id: null, child_safety_officer_name: null, complaints_manager_id: null,
      complaints_manager_name: null, governing_body_name: 'Netball WA', governing_body_phone: '08 9380 3700',
      governing_body_url: null, policy_url: null, child_safety_officers: [], complaints_managers: [],
    };
    return single ? contacts : [contacts];
  }
  return undefined;
}

const check = `/admin/wwcc-check?id=${coach.id}`;
const card = { 'As on the card': 'WWC2468135', 'DD/MM/YYYY': '30/09/2029' };
const notice = `/admin/screening-notice?id=${coach.id}`;
const did = 'For example, removed from coaching the same day';
const height = 900;

export const shots = {
  check: [
    { name: 'wwcc-member-card', path: `/admin/${coach.id}`, click: ['Checks'], settle: 800, height },
    { name: 'wwcc-step-1-card', path: check, fill: card, height },
    { name: 'wwcc-step-2-check', path: check, fill: card, click: ['Next', 'Card sighted'], height: 1000 },
    { name: 'wwcc-step-3-register', path: check, fill: card, click: ['Next', 'Card sighted', 'Next', 'Registered'], height },
    { name: 'wwcc-step-4-confirm', path: check, fill: card, click: ['Next', 'Card sighted', 'Next', 'Registered', 'Next'], height },
    { name: 'wwcc-step-done', path: check, fill: card, click: ['Next', 'Card sighted', 'Next', 'Registered', 'Next', 'Record check'], settle: 600, height: 500 },
  ],
  sent: [
    { name: 'wwcc-member-sent', path: `/admin/${coach.id}`, click: ['Checks'], settle: 800, height },
    { name: 'wwcc-step-1-sent', path: check, height },
  ],
  notice: [
    { name: 'notice-step-who', path: '/admin/screening-notice', fill: { 'Name or email': 'cam' }, click: ['Cam Coach'], height },
    { name: 'notice-step-kind', path: notice, click: ['Negative notice'], height: 1100 },
    { name: 'notice-step-when', path: notice, click: ['Negative notice', 'Next'], then: { fill: { [did]: 'Removed from coaching and team chats the same day' } }, height },
    { name: 'notice-step-confirm', path: notice, click: ['Negative notice', 'Next'], then: { fill: { [did]: 'Removed from coaching and team chats the same day' }, click: ['Next'] }, height },
    { name: 'notice-step-told', path: notice, click: ['Negative notice', 'Next'], then: { fill: { [did]: 'Removed from coaching and team chats the same day' }, click: ['Next', 'Record notice and stand down'] }, settle: 600, height },
    { name: 'notice-member', path: `/admin/${coach.id}`, click: ['Checks'], settle: 800, to: 'Screening Unit notices', height: 700 },
  ],
}[mode];
