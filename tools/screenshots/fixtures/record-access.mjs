// Who has viewed a child's records (child-safety audit finding 10).
// MODE=guardian|home|admin|activity.
//   guardian - a parent's list of who has viewed their child's records
//   home     - the parent's home screen with Who has viewed their records
//   activity - What's changed for the child (finding 13)
//   admin    - an admin's member page for the child (crop to the card) and the same list
// Sample people only. Times are relative to now, so the shots stay current.
export { ics } from './colours.mjs';

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'guardian';
const base = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: '2026-08-01T00:00:00Z', status: 'approved', preferred_name: null, title: null, head_physio: false, extra_roles: [], date_of_birth: null, declared_date_of_birth: null, guardian_email: null, wwcc_number: null, wwcc_expires_on: null, wwcc_exempt_reason: null, wwcc_exempted_by: null, wwcc_exempted_at: null, wwcc_card_name: null, wwcc_validated_at: null, wwcc_validated_by: null, wwcc_validation_method: null, wwcc_unit_linked_at: null, stood_down_at: null, verification_method: 'id_sighted', verification_note: null, volunteer_task: null, volunteer_from: null, volunteer_until: null, volunteer_screening: null, declared_wwcc_number: null };
const admin = { ...base, id: uuid(1), email: 'matt@example.com', full_name: 'Matt', role: 'admin', wwcc_number: 'WWC0100001', wwcc_expires_on: '2028-03-01' };
const parent = { ...base, id: uuid(4), email: 'alex@example.com', full_name: 'Alex Morgan', role: 'guardian' };
const child = { ...base, id: uuid(9), email: 'riley@example.com', full_name: 'Riley Morgan', role: 'athlete', date_of_birth: '2012-05-20', under_17: true };
const me = mode === 'admin' ? admin : parent;
export const user = { id: me.id, email: me.email };

const ago = (minutes) => new Date(Date.now() - minutes * 60000).toISOString();
const entries = [
  { id: uuid(701), viewer_name: 'Jordan Ellis', viewer_role: 'Coach', kind: 'check_ins', record_id: null, created_at: ago(35) },
  { id: uuid(702), viewer_name: 'Sam Patel', viewer_role: 'Physio', kind: 'injury_document', record_id: uuid(801), created_at: ago(60 * 5) },
  { id: uuid(703), viewer_name: 'Sam Patel', viewer_role: 'Physio', kind: 'injury', record_id: uuid(801), created_at: ago(60 * 5 + 2) },
  { id: uuid(704), viewer_name: 'Jordan Ellis', viewer_role: 'Coach', kind: 'goals', record_id: null, created_at: ago(60 * 26) },
  { id: uuid(705), viewer_name: 'Casey Nguyen', viewer_role: 'Committee', kind: 'injury_document_shared', record_id: uuid(801), created_at: ago(60 * 50) },
  { id: uuid(706), viewer_name: 'Matt', viewer_role: 'Admin', kind: 'member_record', record_id: null, created_at: ago(60 * 24 * 4) },
];
const activity = [
  { kind: 'adult', summary: 'Jamie Fox was added as a coach of 13 & Under Team.', happened_at: ago(60 * 3) },
  { kind: 'shared', summary: 'Casey Nguyen (committee) shared an injury document out of the app.', happened_at: ago(60 * 50) },
  { kind: 'adult', summary: 'Drew Carter is no longer a manager in 13 & Under Squad.', happened_at: ago(60 * 24 * 3) },
  { kind: 'consent', summary: 'Alex Morgan gave consent for daily check-ins.', happened_at: ago(60 * 24 * 9) },
  { kind: 'group', summary: 'Riley Morgan was added to 13 & Under Team.', happened_at: ago(60 * 24 * 12) },
  { kind: 'guardian', summary: 'Alex Morgan was linked as a parent or guardian, by Matt.', happened_at: ago(60 * 24 * 40) },
];
const policies = { privacy_policy_url: 'https://example.com/privacy', safeguarding_policy_url: 'https://example.com/safeguarding', code_of_conduct_url: 'https://example.com/conduct', policy_version: '2026-1' };

export function handle({ path, params, single, method }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') {
    if (method === 'HEAD') return [{}];
    if (single) return params.get('id') === `eq.${child.id}` ? child : me;
    return [admin, parent, child];
  }
  if (table === 'rpc/record_access_history') return entries;
  // What's changed for the child (finding 13).
  if (table === 'rpc/child_activity') return activity;
  if (table === 'rpc/child_activity_new') return [{ athlete_id: child.id, new_count: 2 }];
  if (table === 'rpc/mark_child_activity_seen') return null;
  if (table === 'rpc/can_see_record_access') return true;
  if (table === 'rpc/log_record_view') return null;
  if (table === 'rpc/club_policies') return policies;
  if (table === 'rpc/my_child_consents') return [{ athlete_id: child.id, full_name: child.full_name, data: true, health: true, can_consent: true }];
  if (table === 'rpc/my_athletes') return [{ profile_id: child.id, full_name: child.full_name }];
  if (table === 'rpc/safeguarding_contacts') return { child_safety_officer_id: null, child_safety_officer_name: 'Jo Bennett', complaints_manager_id: null, complaints_manager_name: 'Priya Shah', governing_body_name: 'State netball association', governing_body_phone: '1800 000 000', governing_body_url: 'https://example.com/complaints', policy_url: policies.safeguarding_policy_url };
  if (table === 'rpc/admin_volunteer_exemptions') return [];
  if (table === 'rpc/my_volunteer_exemption') return null;
  if (table === 'rpc/admin_date_of_birth_record') return { recorded_by_name: 'Matt', recorded_at: '2026-08-01T00:00:00Z' };
  if (table === 'rpc/new_concerns_count') return 0;
  if (table === 'rpc/is_safeguarding_officer') return false;
  if (table === 'rpc/is_club_captain') return false;
  if (table === 'rpc/admin_safety_todos') return { wwcc_missing: 0, wwcc_expiring: 0, minors_without_guardian: 0, turning_18: 0, exemptions_ending: 0 };
  if (table === 'guardianships') return [{ guardian_id: parent.id, athlete_id: child.id }];
  if (table === 'guardianship_history') return [];
  if (['team_members', 'teams', 'calendars', 'team_captains', 'message_recipients', 'stand_downs', 'screening_notices', 'policy_acknowledgements'].includes(table)) return [];
  return undefined;
}

export const shots = {
  guardian: [{ name: 'records-guardian', path: `/records/${child.id}?name=Riley%20Morgan`, height: 1500 }],
  home: [{ name: 'records-home', path: '/', height: 2400, fullPage: true }],
  activity: [{ name: 'activity-guardian', path: `/activity/${child.id}?name=Riley%20Morgan`, height: 1100 }],
  admin: [
    { name: 'records-admin', path: `/records/${child.id}?name=Riley%20Morgan`, height: 1500 },
    { name: 'records-member', path: `/admin/${child.id}`, height: 4000 },
  ],
}[mode];
