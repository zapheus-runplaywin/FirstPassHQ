// Paused roles and stand-downs (child-safety audit finding 1).
// MODE=paused|standdown|stooddown.
//   paused    - a coach's home screen after their check expired
//   standdown - an admin about to stand a coach down
//   stooddown - a stood-down coach's page, with an earlier lifted stand-down
// Sample people only.
export { ics } from './colours.mjs';

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'standdown';
const base = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: '2026-08-01T00:00:00Z', status: 'approved', preferred_name: null, title: null, head_physio: false, extra_roles: [], date_of_birth: null, wwcc_number: null, wwcc_expires_on: null, wwcc_exempt_reason: null, wwcc_exempted_by: null, wwcc_exempted_at: null, stood_down_at: null };
const admin = { ...base, id: uuid(1), email: 'matt@example.com', full_name: 'Matt', role: 'admin', wwcc_number: 'WWC0100001', wwcc_expires_on: '2028-03-01' };
const coach = { ...base, id: uuid(2), email: 'cam@example.com', full_name: 'Cam Roberts', role: 'coach', wwcc_number: 'WWC0277341', wwcc_expires_on: mode === 'paused' ? '2026-10-11' : '2028-05-30', stood_down_at: mode === 'stooddown' ? '2026-10-12T01:30:00Z' : null };
const me = mode === 'paused' ? coach : admin;
export const user = { id: me.id, email: me.email };

const squad = { id: uuid(103), name: '17 & Under Squad', sort_order: 3, kind: 'squad', season: 2026, squad_id: null, archived: false, selections_completed_at: null };
const standDowns = mode === 'stooddown'
  ? [
      { id: uuid(301), profile_id: coach.id, member_name: 'Cam Roberts', reason: 'interim_negative_notice', note: 'Screening Unit letter received 12/10', started_at: '2026-10-12T01:30:00Z', started_by_name: 'Matt', lifted_at: null, lifted_by_name: null, lift_note: null },
      { id: uuid(300), profile_id: coach.id, member_name: 'Cam Roberts', reason: 'allegation', note: 'Complaint about conduct at training', started_at: '2025-06-03T02:00:00Z', started_by_name: 'Jo Bennett', lifted_at: '2025-06-20T02:00:00Z', lifted_by_name: 'Jo Bennett', lift_note: 'Looked into by the committee; not upheld' },
    ]
  : [];

export function handle({ method, path, params, single }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') {
    if (method === 'HEAD') return [{}];
    if (single) return params.get('id') === `eq.${me.id}` ? me : coach;
    return [admin, coach];
  }
  if (table === 'team_members') {
    if (mode === 'stooddown') return [];
    return [{ team_id: squad.id, profile_id: coach.id, team_role: 'coach', coach_title: 'head_coach', selection: null, team: squad }];
  }
  if (table === 'stand_downs') return standDowns;
  if (table === 'rpc/admin_safety_todos') return { wwcc_missing: 0, wwcc_expiring: 0, minors_without_guardian: 0, turning_18: 0 };
  if (table === 'teams') return [squad];
  if (table === 'guardianships') return [];
  if (table === 'calendars') return [];
  if (table === 'team_captains') return [];
  if (table === 'rpc/is_club_captain') return false;
  if (table === 'message_recipients') return [];
  return undefined;
}

export const shots = {
  paused: [{ name: 'role-paused', path: '/', wait: 3000 }],
  standdown: [{ name: 'member-stand-down', path: `/admin/${coach.id}`, height: 2400, fullPage: true, click: ['Interim negative notice'], fill: [['Kept with the record. Only admins see it.', 'Screening Unit letter received 12/10']] }],
  stooddown: [{ name: 'member-stood-down', path: `/admin/${coach.id}`, height: 3600, fullPage: true }],
}[mode];
