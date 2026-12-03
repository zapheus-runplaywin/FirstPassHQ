// Temporary helpers and the visitor and national event exemptions.
// MODE=join|home|approved|admin.
//   join     - a visiting coach asking to join as a temporary helper
//   home     - their home screen: the steps before they help
//   approved - their home screen once an admin has approved them
//   admin    - an admin's view of their request, with a national event exemption
//              waiting for the declaration and the links to the rules
// Sample people only. Dates are relative to today, so the shots stay current.
export { ics } from './colours.mjs';

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'home';
const day = (offset) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const ddmmyyyy = (iso) => iso.split('-').reverse().join('/');

const base = {
  playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false,
  rejection_reason: null, verified_at: '2026-08-01T00:00:00Z', status: 'approved', preferred_name: null, title: null,
  head_physio: false, extra_roles: [], date_of_birth: null, declared_date_of_birth: null, guardian_email: null,
  wwcc_number: null, wwcc_expires_on: null, wwcc_exempt_reason: null, wwcc_exempted_by: null, wwcc_exempted_at: null,
  wwcc_card_name: null, wwcc_validated_at: null, wwcc_validated_by: null, wwcc_validation_method: null,
  wwcc_unit_linked_at: null, stood_down_at: null, verification_method: null, verification_note: null,
  volunteer_task: null, volunteer_from: null, volunteer_until: null, volunteer_screening: null, declared_wwcc_number: null,
};
const admin = { ...base, id: uuid(1), email: 'matt@example.com', full_name: 'Matt', role: 'admin', wwcc_number: 'WWC0100001', wwcc_expires_on: '2028-03-01' };
const eventStart = day(6);
const approved = mode === 'approved';
const volunteer = {
  ...base,
  id: uuid(60),
  email: 'jordan.reid@example.com',
  full_name: 'Jordan Reid',
  role: approved ? 'volunteer' : 'guest',
  status: approved ? 'approved' : 'pending',
  requested_role: 'volunteer',
  join_requested_at: '2026-10-12T01:00:00Z',
  verified_at: approved ? '2026-10-12T03:00:00Z' : null,
  verification_method: approved ? 'id_sighted' : null,
  declared_date_of_birth: '1984-06-02',
  volunteer_task: 'Guest coach at two junior clinics during the national championships',
  volunteer_from: day(8),
  volunteer_until: day(10),
  volunteer_screening: 'national_event',
};
const me = mode === 'admin' ? admin : volunteer;
export const user = { id: me.id, email: me.email };

const declaration = `I'm not ordinarily resident in Western Australia. I'm in WA for National Netball Championships, organised by Netball Australia, with children from more than one state, territory or country taking part. I'll only do child-related work under this exemption at that event or tour, from ${ddmmyyyy(eventStart)} to ${ddmmyyyy(day(35))}. I haven't used the national event and tour exemption or the short-term visitor exemption anywhere in WA in the last 12 months. I don't have a Negative Notice or an Interim Negative Notice under the Working with Children (Screening) Act 2004 (WA), and no other state or territory has refused, suspended or cancelled a working with children clearance for me. I'll tell a club admin straight away if any of that changes. I understand this exemption ends on ${ddmmyyyy(day(35))}, and that I can't use either exemption again in WA for 12 months after that.`;
const exemption = {
  id: uuid(501), profile_id: volunteer.id, basis: 'national_event', child_id: null, child_name: null,
  set_by_name: 'Matt', set_at: '2026-10-12T02:00:00Z',
  declared_at: approved ? '2026-10-12T02:30:00Z' : null,
  declaration_text: declaration, ended_at: null, ended_by_name: null, end_note: null,
  valid: false, ends_on: day(35), starts_on: eventStart,
  event_name: 'National Netball Championships', organiser: 'Netball Australia',
};
const policies = {
  privacy_policy_url: 'https://example.com/privacy',
  safeguarding_policy_url: 'https://example.com/safeguarding',
  code_of_conduct_url: 'https://example.com/code-of-conduct',
  policy_version: '2026-1',
};

export function handle({ method, path, params, single }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') {
    if (method === 'HEAD') return [{}];
    if (single) return params.get('id') === `eq.${admin.id}` ? admin : volunteer;
    return [admin];
  }
  if (table === 'rpc/my_volunteer_exemption') return mode === 'admin' ? null : exemption;
  if (table === 'rpc/admin_volunteer_exemptions') return [exemption];
  if (table === 'rpc/club_policies') return policies;
  if (table === 'rpc/my_verification_code') return '482915';
  if (table === 'rpc/join_password_required') return false;
  if (table === 'rpc/admin_date_of_birth_record') return { recorded_by_name: null, recorded_at: null };
  if (table === 'policy_acknowledgements') {
    return approved ? { acknowledged_at: '2026-10-12T02:40:00Z' } : null;
  }
  if (table === 'team_members') return [];
  if (table === 'guardianships') return [];
  if (table === 'guardianship_history') return [];
  if (table === 'stand_downs') return [];
  if (table === 'screening_notices') return [];
  if (table === 'teams') return [];
  if (table === 'calendars') return [];
  if (table === 'team_captains') return [];
  if (table === 'rpc/is_club_captain') return false;
  if (table === 'rpc/is_safeguarding_officer') return false;
  if (table === 'message_recipients') return [];
  return undefined;
}

export const shots = {
  join: [{ name: 'join-volunteer', path: '/join', height: 2200 }],
  home: [{ name: 'volunteer-home', path: '/', height: 2000 }],
  approved: [{ name: 'volunteer-approved', path: '/', height: 1800 }],
  admin: [{ name: 'member-volunteer-admin', path: `/admin/${volunteer.id}`, height: 4200 }],
}[mode];
