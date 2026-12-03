// Code of conduct accepted each season (child safety audit finding 15).
// MODE=home|self|child|admin|hub.
//   home  - a parent who also coaches, with both code of conduct to-dos
//   self  - accepting for yourself, with last season's acceptance below
//   child - a parent accepting for their child under 18
//   admin - Administration > Code of conduct, who has and hasn't accepted
//   hub   - the Administration menu with the Code of conduct card
// Sample people only.
export { ics } from './colours.mjs';

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'home';
const base = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: '2026-08-01T00:00:00Z', status: 'approved', preferred_name: null, title: null, head_physio: false, extra_roles: [], date_of_birth: null, wwcc_number: null, wwcc_expires_on: null, wwcc_exempt_reason: null, wwcc_exempted_by: null, wwcc_exempted_at: null, stood_down_at: null };
const admin = { ...base, id: uuid(1), email: 'matt@example.com', full_name: 'Matt', role: 'admin', wwcc_number: 'WWC0100001', wwcc_expires_on: '2028-03-01' };
const parent = { ...base, id: uuid(4), email: 'alex@example.com', full_name: 'Alex Morgan', role: 'coach', extra_roles: ['guardian'], wwcc_number: 'WWC0400004', wwcc_expires_on: '2028-05-01', date_of_birth: '1984-02-11' };
const me = mode === 'admin' || mode === 'hub' ? admin : parent;
export const user = { id: me.id, email: me.email };

const url = 'https://example.com/conduct';
const adult = 'I’ve read the club’s code of conduct and I’ll follow it at training, at games and online.';
const forChild = 'I’ve read the club’s code of conduct and gone through it with my child. We’ll both follow it at training, at games and online, and I’ll follow it as a parent or guardian.';
const todos = [
  { profile_id: parent.id, full_name: 'Alex Morgan', for_child: false, statement: adult, code_of_conduct_url: url },
  { profile_id: uuid(9), full_name: 'Riley Morgan', for_child: true, statement: forChild, code_of_conduct_url: url },
];
const history = {
  [parent.id]: [{ season: 2025, accepted_by_name: 'Alex Morgan', accepted_as: 'self', policy_version: '2025-1', statement: adult, accepted_at: '2025-05-12T09:30:00Z' }],
  [uuid(9)]: [],
};
const squad = { id: uuid(101), name: '17 & Under Squad', sort_order: 1, kind: 'squad', season: 2026, squad_id: null };
const status = [
  ['Jamie Fox', 'coach', false, null, null],
  ['Riley Morgan', 'athlete', true, null, null],
  ['Sam Patel', 'athlete', true, null, null],
  ['Casey Lin', 'athlete', true, '2026-10-02T09:00:00Z', 'Dana Lin'],
  ['Jo Bennett', 'committee', false, '2026-10-01T09:00:00Z', 'Jo Bennett'],
  ['Kai Rivers', 'athlete', false, '2026-10-04T09:00:00Z', 'Kai Rivers'],
  ['Priya Shah', 'committee', false, '2026-10-03T09:00:00Z', 'Priya Shah'],
].map(([full_name, role, under_18, accepted_at, accepted_by_name], i) => ({ profile_id: uuid(200 + i), full_name, role, under_18, accepted_at, accepted_by_name }));

export function handle({ path, body, single, method }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') {
    if (method === 'HEAD') return [{}];
    if (single) return me;
    return [admin, parent];
  }
  if (table === 'rpc/my_conduct_todos') return mode === 'admin' || mode === 'hub' ? [] : todos;
  if (table === 'rpc/conduct_history') return history[body?.p_profile_id] ?? [];
  if (table === 'rpc/admin_conduct_status') return status;
  if (table === 'rpc/conduct_each_season_setting') return true;
  if (table === 'rpc/club_policies') return { privacy_policy_url: 'https://example.com/privacy', safeguarding_policy_url: 'https://example.com/safeguarding', code_of_conduct_url: url, policy_version: '2026-1' };
  if (table === 'rpc/my_child_consents') return [{ athlete_id: uuid(9), full_name: 'Riley Morgan', data: true, health: true, can_consent: true }];
  if (table === 'rpc/child_activity_new') return [];
  if (table === 'rpc/my_athletes') return [{ profile_id: uuid(9), full_name: 'Riley Morgan' }];
  if (table === 'rpc/my_volunteer_exemption') return null;
  if (table === 'rpc/new_concerns_count') return 0;
  if (table === 'rpc/is_safeguarding_officer') return false;
  if (table === 'rpc/is_club_captain') return false;
  if (table === 'rpc/admin_safety_todos') return { wwcc_missing: 0, wwcc_expiring: 0, minors_without_guardian: 0, turning_18: 0, exemptions_ending: 0 };
  if (table === 'team_members') return mode === 'home' ? [{ team_role: 'coach', coach_title: 'head_coach', selection: null, team: squad }] : [];
  if (table === 'teams') return [squad];
  if (['guardianships', 'calendars', 'team_captains', 'message_recipients', 'check_ins'].includes(table)) return single ? null : [];
  return undefined;
}

export const shots = {
  home: [{ name: 'conduct-home', path: '/', height: 2400, fullPage: true }],
  self: [{ name: 'conduct', path: `/conduct/${parent.id}`, height: 1400 }],
  child: [{ name: 'conduct-child', path: `/conduct/${uuid(9)}`, height: 1200 }],
  admin: [{ name: 'admin-conduct', path: '/admin/conduct', height: 1400 }],
  hub: [{ name: 'administration', path: '/administration', height: 1400 }],
}[mode];
