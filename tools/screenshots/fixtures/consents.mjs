// Parents' consent and club policies (child-safety audit finding 5).
// MODE=consent|home|admin|off.
//   off     - (2026-11-19) the Consent screen while the club has Daily check-ins
//             and Live streams off: check-in consent given earlier, kept and
//             marked as turned off; no stream question
//   consent - a parent giving consent for their child, with one given earlier
//   home    - a parent's home screen with Give consent in the to-do list
//   admin   - an admin's Safeguarding settings, scrolled to Club policies
// Sample people only.
export { ics } from './colours.mjs';

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'consent';
const base = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: '2026-08-01T00:00:00Z', status: 'approved', preferred_name: null, title: null, head_physio: false, extra_roles: [], date_of_birth: null, wwcc_number: null, wwcc_expires_on: null, wwcc_exempt_reason: null, wwcc_exempted_by: null, wwcc_exempted_at: null, stood_down_at: null };
const admin = { ...base, id: uuid(1), email: 'matt@example.com', full_name: 'Matt', role: 'admin', wwcc_number: 'WWC0100001', wwcc_expires_on: '2028-03-01' };
const parent = { ...base, id: uuid(4), email: 'alex@example.com', full_name: 'Alex Morgan', role: 'guardian' };
const me = mode === 'admin' ? admin : parent;
export const user = { id: me.id, email: me.email };

const policies = { privacy_policy_url: 'https://example.com/privacy', safeguarding_policy_url: 'https://example.com/safeguarding', code_of_conduct_url: 'https://example.com/conduct', policy_version: '2026-1' };
const off = mode === 'off';
const children = off ? [
  { athlete_id: uuid(9), full_name: 'Riley Morgan', data: true, health: false, publish: false, can_consent: true, check_ins_on: false, streams_on: false, needs_consent: true },
] : [
  { athlete_id: uuid(9), full_name: 'Riley Morgan', data: true, health: false, can_consent: true },
  { athlete_id: uuid(8), full_name: 'Jamie Morgan', data: false, health: false, can_consent: true },
];
const history = {
  [uuid(9)]: [
    { kind: 'data', given_by_name: 'Alex Morgan', policy_version: '2026-1', given_at: '2026-10-01T09:30:00Z', withdrawn_at: null, withdrawn_by_name: null },
  ],
};

export function handle({ path, body, single, method }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') {
    if (method === 'HEAD') return [{}];
    if (single) return me;
    return [admin, parent];
  }
  if (table === 'rpc/club_policies') return policies;
  if (table === 'rpc/my_child_consents') return children;
  if (table === 'rpc/child_consent_history') return history[body?.p_athlete_id] ?? [];
  if (table === 'rpc/my_athletes') return children.map((c) => ({ profile_id: c.athlete_id, full_name: c.full_name }));
  if (table === 'rpc/safeguarding_contacts') return { child_safety_officer_id: null, child_safety_officer_name: 'Jo Bennett', complaints_manager_id: null, complaints_manager_name: 'Priya Shah', governing_body_name: 'State netball association', governing_body_phone: '1800 000 000', governing_body_url: 'https://example.com/complaints', policy_url: policies.safeguarding_policy_url };
  if (table === 'rpc/safeguarding_photo_setting') return false;
  if (table === 'rpc/conduct_each_season_setting') return true;
  if (table === 'rpc/admin_volunteer_exemptions') return [];
  if (table === 'rpc/my_volunteer_exemption') return null;
  if (table === 'rpc/new_concerns_count') return 0;
  if (table === 'rpc/is_safeguarding_officer') return false;
  if (table === 'rpc/is_club_captain') return false;
  if (table === 'rpc/admin_safety_todos') return { wwcc_missing: 0, wwcc_expiring: 0, minors_without_guardian: 0, turning_18: 0, exemptions_ending: 0 };
  if (['team_members', 'teams', 'guardianships', 'calendars', 'team_captains', 'message_recipients'].includes(table)) return [];
  return undefined;
}

export const shots = {
  consent: [
    { name: 'consent', path: `/consent/${uuid(9)}`, height: 700 },
    { name: 'consent-exactly', path: `/consent/${uuid(9)}`, height: 700, click: ['See exactly what’s shared'] },
  ],
  home: [{ name: 'consent-home', path: '/', height: 2400, fullPage: true }],
  off: [{ name: 'consent-feature-off', path: `/consent/${uuid(9)}`, height: 700 }],
  admin: [{ name: 'admin-safeguarding-policies', path: '/admin/safeguarding', height: 1000, click: ['Club policies'], to: 'Contacts and policies' }],
}[mode];
