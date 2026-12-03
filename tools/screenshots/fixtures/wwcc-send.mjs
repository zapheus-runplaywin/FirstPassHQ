// Members send in their own Working With Children Check (HQ, 19 November 2026).
// MODE=paused|send|waiting|returned|admin.
//   paused   - a coach's home after their check expired, with Add your card and the to-do
//   send     - the coach entering their renewed card
//   waiting  - the coach's home with the card waiting for an admin
//   returned - the coach's home after an admin sent the card back
//   admin    - an admin's view of the coach, with Card they sent in
// Sample people only.
export { ics } from './colours.mjs';

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'paused';
const base = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: '2026-08-01T00:00:00Z', status: 'approved', preferred_name: null, title: null, head_physio: false, extra_roles: [], date_of_birth: '1988-04-12', wwcc_number: null, wwcc_expires_on: null, wwcc_exempt_reason: null, wwcc_exempted_by: null, wwcc_exempted_at: null, stood_down_at: null, wwcc_card_name: null, wwcc_validated_at: null, wwcc_validated_by: null, wwcc_validation_method: null, wwcc_unit_linked_at: null };
const admin = { ...base, id: uuid(1), email: 'matt@example.com', full_name: 'Matt', role: 'admin', wwcc_number: 'WWC0100001', wwcc_expires_on: '2028-03-01' };
const coach = { ...base, id: uuid(2), email: 'cam@example.com', full_name: 'Cam Roberts', role: 'coach', wwcc_number: '0277341', wwcc_expires_on: '2026-11-10' };
const me = mode === 'admin' ? admin : coach;
export const user = { id: me.id, email: me.email };

const squad = { id: uuid(103), name: '17 & Under Squad', sort_order: 3, kind: 'squad', season: 2026, squad_id: null, archived: false, selections_completed_at: null };
const mine = {
  id: uuid(601), card_number: '1355782', expires_on: '2029-11-17', card_name: 'Cameron J Roberts',
  submitted_at: '2026-11-19T06:10:00Z',
  status: mode === 'returned' ? 'returned' : 'waiting',
  decided_at: mode === 'returned' ? '2026-11-19T09:00:00Z' : null,
  return_note: mode === 'returned' ? 'The Screening Unit shows a different expiry date. Check your card.' : null,
};
const theirs = { id: mine.id, profile_id: coach.id, member_name: 'Cam Roberts', card_number: mine.card_number, expires_on: mine.expires_on, card_name: mine.card_name, submitted_at: mine.submitted_at };

export function handle({ method, path, params, single }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') {
    if (method === 'HEAD') return [{}];
    if (single) return params.get('id') === `eq.${admin.id}` ? admin : coach;
    return [admin, coach];
  }
  if (table === 'rpc/my_wwcc_submission') return mode === 'waiting' || mode === 'returned' ? mine : null;
  if (table === 'rpc/submit_my_wwcc') return mine.id;
  if (table === 'rpc/admin_wwcc_submissions') return mode === 'admin' ? [theirs] : [];
  if (table === 'rpc/admin_wwcc_applications') return [];
  if (table === 'rpc/my_wwcc_application') return null;
  if (table === 'rpc/admin_volunteer_exemptions') return [];
  if (table === 'rpc/admin_date_of_birth_record') return null;
  if (table === 'rpc/my_volunteer_exemption') return null;
  if (table === 'rpc/admin_safety_todos') return { wwcc_missing: 1, wwcc_expiring: 0, minors_without_guardian: 0, turning_18: 0, wwcc_people: 1 };
  if (table === 'team_members') {
    return [{ team_id: squad.id, profile_id: coach.id, team_role: 'coach', coach_title: 'head_coach', selection: null, team: squad }];
  }
  if (table === 'screening_notices' || table === 'stand_downs' || table === 'guardianships') return [];
  if (table === 'teams') return [squad];
  if (table === 'calendars' || table === 'team_captains' || table === 'message_recipients') return [];
  if (table === 'rpc/is_club_captain') return false;
  return undefined;
}

export const shots = {
  paused: [{ name: 'role-paused', path: '/', height: 1100, wait: 3000 }],
  send: [{ name: 'wwcc-send', path: '/wwcc', fill: [['As on the card', '1355782'], ['DD/MM/YYYY', '17/11/2029']], wait: 3000 }],
  waiting: [{ name: 'wwcc-sent-waiting', path: '/', height: 1100, wait: 3000 }],
  returned: [{ name: 'wwcc-sent-returned', path: '/', height: 1100, wait: 3000 }],
  admin: [{ name: 'member-wwcc-sent', path: `/admin/${coach.id}`, height: 4000, fullPage: true, click: ['Checked online'] }],
}[mode];
