// Volunteer exemptions from the Working With Children Check (child-safety
// audit finding 2). MODE=declaration|admin.
//   declaration - a parent volunteer reading the declaration before agreeing
//   admin       - an admin's view of a manager recorded as a parent volunteer
// Sample people only.
export { ics } from './colours.mjs';

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'admin';
const base = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: '2026-08-01T00:00:00Z', status: 'approved', preferred_name: null, title: null, head_physio: false, extra_roles: [], date_of_birth: null, wwcc_number: null, wwcc_expires_on: null, wwcc_exempt_reason: null, wwcc_exempted_by: null, wwcc_exempted_at: null, stood_down_at: null };
const admin = { ...base, id: uuid(1), email: 'matt@example.com', full_name: 'Matt', role: 'admin', wwcc_number: 'WWC0100001', wwcc_expires_on: '2028-03-01' };
const parent = { ...base, id: uuid(2), email: 'riley@example.com', full_name: 'Riley Parker', role: 'manager', extra_roles: ['guardian'] };
const child = { ...base, id: uuid(3), email: 'sam@example.com', full_name: 'Sam Parker', role: 'athlete', date_of_birth: '2011-03-14', under_17: true };
const me = mode === 'declaration' ? parent : admin;
export const user = { id: me.id, email: me.email };

const squad = { id: uuid(103), name: '15 & Under Squad', sort_order: 3, kind: 'squad', season: 2026, squad_id: null, archived: false, selections_completed_at: null };
const declaration = "I volunteer at this club because my child, Sam Parker, is involved in it, and I'm not paid for this role. I don't have a Negative Notice or an Interim Negative Notice under the Working with Children (Screening) Act 2004 (WA), and no other state or territory has refused, suspended or cancelled a working with children clearance for me. I'll tell a club admin straight away if any of that changes. I understand this exemption ends when Sam Parker turns 18 or leaves the club, and doesn't cover overnight camps.";
const exemption = { id: uuid(401), profile_id: parent.id, basis: 'parent_volunteer', child_id: child.id, child_name: 'Sam Parker', set_by_name: 'Matt', set_at: '2026-10-12T02:00:00Z', declared_at: null, declaration_text: null, ended_at: null, ended_by_name: null, end_note: null, valid: false, ends_on: '2029-03-14' };

export function handle({ method, path, params, single }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') {
    if (method === 'HEAD') return [{}];
    if (single) {
      const id = params.get('id');
      return id === `eq.${me.id}` ? me : id === `eq.${child.id}` ? child : parent;
    }
    return [admin, parent, child];
  }
  if (table === 'rpc/my_volunteer_exemption') {
    return mode === 'declaration' ? { ...exemption, declaration_text: declaration } : null;
  }
  if (table === 'rpc/admin_volunteer_exemptions') return [exemption];
  if (table === 'team_members') {
    return [{ team_id: squad.id, profile_id: parent.id, team_role: 'manager', coach_title: null, selection: null, team: squad }];
  }
  if (table === 'guardianships') return [{ guardian_id: parent.id, athlete_id: child.id }];
  if (table === 'stand_downs') return [];
  if (table === 'rpc/admin_safety_todos') return { wwcc_missing: 1, wwcc_expiring: 0, minors_without_guardian: 0, turning_18: 0, exemptions_ending: 0 };
  if (table === 'teams') return [squad];
  if (table === 'calendars') return [];
  if (table === 'team_captains') return [];
  if (table === 'rpc/is_club_captain') return false;
  if (table === 'message_recipients') return [];
  return undefined;
}

export const shots = {
  declaration: [{ name: 'volunteer-declaration', path: '/declaration', wait: 3000 }],
  admin: [{ name: 'member-volunteer-exempt', path: `/admin/${parent.id}`, height: 2400, fullPage: true }],
}[mode];
