// Working With Children Check records (child-safety audit finding 7).
// MODE=validate|notice|officer.
//   validate - an admin validating a coach's current card
//   notice   - a coach stood down by an interim negative notice, waiting
//              for the governing body to be told
//   officer  - Safeguarding settings with the WWC Registration Officer
// Sample people only.
export { ics } from './colours.mjs';

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'validate';
const base = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: '2026-08-01T00:00:00Z', status: 'approved', preferred_name: null, title: null, head_physio: false, extra_roles: [], date_of_birth: null, wwcc_number: null, wwcc_expires_on: null, wwcc_exempt_reason: null, wwcc_exempted_by: null, wwcc_exempted_at: null, stood_down_at: null, wwcc_card_name: null, wwcc_validated_at: null, wwcc_validated_by: null, wwcc_validation_method: null, wwcc_unit_linked_at: null };
const admin = { ...base, id: uuid(1), email: 'matt@example.com', full_name: 'Matt', role: 'admin', wwcc_number: 'WWC0100001', wwcc_expires_on: '2028-03-01' };
const kim = { ...base, id: uuid(30), email: 'kim@example.com', full_name: 'Kim Walsh', role: 'committee', title: 'President', wwcc_number: 'WWC7890123', wwcc_expires_on: '2028-02-11' };
const coach = {
  ...base, id: uuid(2), email: 'cam@example.com', full_name: 'Cam Roberts', role: 'coach', wwcc_number: 'WWC0277341', wwcc_expires_on: '2028-05-30',
  ...(mode === 'notice'
    ? { stood_down_at: '2026-10-12T01:30:00Z', wwcc_card_name: 'Cameron J Roberts', wwcc_validated_at: '2026-03-02T02:00:00Z', wwcc_validated_by: uuid(1), wwcc_validation_method: 'online', wwcc_unit_linked_at: '2026-03-02T02:00:00Z' }
    : {}),
};
export const user = { id: admin.id, email: admin.email };

const squad = { id: uuid(103), name: '17 & Under Squad', sort_order: 3, kind: 'squad', season: 2026, squad_id: null, archived: false, selections_completed_at: null };
const notices = mode === 'notice'
  ? [{ id: uuid(401), profile_id: coach.id, member_name: 'Cam Roberts', kind: 'interim_negative_notice', received_on: '2026-10-12', action: 'Stood down from coaching the same day. Squad parents told there is a coach change.', governing_body_told_on: null, governing_body_told_by_name: null, recorded_at: '2026-10-12T01:30:00Z', recorded_by_name: 'Matt' }]
  : [];
const standDowns = mode === 'notice'
  ? [{ id: uuid(301), profile_id: coach.id, member_name: 'Cam Roberts', reason: 'interim_negative_notice', note: 'Stood down from coaching the same day. Squad parents told there is a coach change.', started_at: '2026-10-12T01:30:00Z', started_by_name: 'Matt', lifted_at: null, lifted_by_name: null, lift_note: null }]
  : [];

export function handle({ method, path, params, single }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') {
    if (method === 'HEAD') return [{}];
    if (single) return params.get('id') === `eq.${admin.id}` ? admin : coach;
    return [admin, coach, kim];
  }
  if (table === 'team_members') {
    if (mode === 'notice') return [];
    return [{ team_id: squad.id, profile_id: coach.id, team_role: 'coach', coach_title: 'head_coach', selection: null, team: squad }];
  }
  if (table === 'screening_notices') return notices;
  if (table === 'stand_downs') return standDowns;
  // Several people in each post (HQ 20261121200000): two WWC Registration Officers.
  if (table === 'rpc/admin_safeguarding_posts') return [
    { post: 'child_safety_officer', profile_id: kim.id, name: 'Kim Walsh', can_act: true },
    { post: 'complaints_manager', profile_id: admin.id, name: 'Matt', can_act: true },
    ...(mode === 'officer' ? [{ post: 'wwc_officer', profile_id: kim.id, name: 'Kim Walsh', can_act: true }, { post: 'wwc_officer', profile_id: admin.id, name: 'Matt', can_act: true }] : []),
  ];
  if (table === 'rpc/admin_wwc_officer') return mode === 'officer' ? { officer_id: kim.id, officer_name: 'Kim Walsh' } : null;
  if (table === 'rpc/admin_volunteer_exemptions') return [];
  if (table === 'rpc/admin_date_of_birth_record') return null;
  if (table === 'rpc/safeguarding_contacts') return { child_safety_officer_id: kim.id, child_safety_officer_name: 'Kim Walsh', complaints_manager_id: admin.id, complaints_manager_name: 'Matt', governing_body_name: 'Netball WA', governing_body_phone: '08 9380 3700', governing_body_url: 'https://example.com/complaints', policy_url: 'https://example.com/safeguarding' };
  if (table === 'teams') return [squad];
  if (table === 'guardianships') return [];
  if (table === 'calendars' || table === 'team_captains' || table === 'message_recipients') return [];
  return undefined;
}

export const shots = {
  validate: [{ name: 'member-wwcc-validation', path: `/admin/${coach.id}`, height: 3000, fullPage: true, click: ['Checked online'] }],
  notice: [{ name: 'member-screening-notice', path: `/admin/${coach.id}`, height: 3000, fullPage: true }],
  officer: [{ name: 'admin-wwc-officer', path: '/admin/safeguarding', height: 844, click: ['WWC Registration Officer'] }],
}[mode];
