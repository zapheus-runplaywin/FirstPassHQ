// Whole squad and team chat groups (HQ 20261205100000_whole_squad_team_chat_groups.sql, Matt
// 2026-12-05). MODE=admin|link.
//   admin: Club setup > Chat groups > Squad and team groups, with 20 & Under Squad switched on
//     and the warning about its under 18s showing (admin-team-chat-groups.png, crop to 1400 px).
//   link: Club setup > Chat groups, showing the Squad and team groups card (PR only).
// The feature starts off, so this exports a club profile with chat groups on and every shot sets
// cachedClub. Sample people only.
import { thunderProfile } from './thunder-club.mjs';

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'admin';
export const clubProfile = { ...thunderProfile, features: { chatGroups: true } };

const me = {
  playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false,
  rejection_reason: null, verified_at: '2026-09-01T00:00:00Z', status: 'approved', preferred_name: null, title: null,
  extra_roles: [], date_of_birth: '1985-01-01', wwcc_number: 'WWC1', wwcc_expires_on: '2028-01-01', stood_down_at: null,
  id: uuid(1), email: 'matt@example.com', full_name: 'Matt', role: 'admin',
};
export const user = { id: me.id, email: me.email };

const row = (n, name, kind, extra = {}) => ({
  team_id: uuid(n), team_name: name, team_kind: kind, squad_id: null, group_id: null, is_on: false,
  include_guardians: true, turned_on_at: null, turned_on_by_name: null, member_count: 0, under_18_count: 0,
  guardian_count: 0, coach_count: 2, post_count: 0, unread_posts: 0, unread_people: 0, ...extra,
});
const rows = [
  row(101, 'Mixed Open Squad', 'squad', { is_on: true, group_id: uuid(901), member_count: 18, post_count: 42, unread_posts: 6 }),
  row(103, '20 & Under Squad', 'squad', { member_count: 24, under_18_count: 7, guardian_count: 9 }),
  row(104, '17 & Under Squad', 'squad', { member_count: 31, under_18_count: 16, guardian_count: 19, coach_count: 3 }),
  row(111, 'Open A', 'team', { member_count: 12 }),
  row(113, '20 & Under', 'team', { is_on: true, group_id: uuid(902), member_count: 19, under_18_count: 5, guardian_count: 7, post_count: 15 }),
];

export function handle({ path, single }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') return single ? me : [me];
  if (table === 'team_members' || table === 'team_captains' || table === 'calendars') return [];
  if (table === 'teams') return [];
  if (table === 'rpc/admin_team_chat_groups') return rows;
  if (table === 'rpc/admin_chat_groups') return [];
  if (table === 'rpc/chat_club_reaction') return null;
  if (table === 'rpc/admin_pilot_settings') return [{ pilot_features: [], pilot_team_ids: [] }];
  if (table === 'rpc/admin_set_team_chat_group') return null;
  return undefined;
}

export const shots = {
  admin: [
    { name: 'admin-team-chat-groups', path: '/admin/chat-groups/teams', height: 1500, cachedClub: true, toggle: ['20 & Under Squad whole squad'] },
  ],
  link: [{ name: 'admin-chat-groups-link', path: '/admin/chat-groups', height: 1300, cachedClub: true }],
}[mode];
