// Chat groups (HQ 20261124600000_chat_groups.sql, Matt 2026-11-24). MODE=coach|admin|icons.
// coach: Cam Roberts's Groups tab (chat-groups.png) and the 17 & Under coaches and captains group,
//   with an under-18 captain's post, a post Cam hid (greyed out, as coaches see it), and the box to post in (chat-group.png).
// admin: Administration > Chat groups > New group for a squad's head coaches and managers plus all
//   admins (Matt, 8 December 2026), with the under-18 warning after the first Save (admin-chat-group.png;
//   admin-chat-group-warning in guide-status.py takes a whole squad plus admins and the CSO).
// icons: Matt, an admin in the Selectors group, with its pill open and Icon and colour open: a yellow
//   star in place of the default group icon, with Invert colours on (chat-group-icon.png; Matt, 10 and
//   17 December 2026, MSG-19).
// The feature starts off, so this exports a club profile with it on and every shot sets cachedClub.
// Sample people only. Dates are relative to today.
import { thunderProfile } from './thunder-club.mjs';

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'coach';
export const clubProfile = { ...thunderProfile, features: { chatGroups: true } };

const base = {
  playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false,
  rejection_reason: null, verified_at: '2026-09-01T00:00:00Z', status: 'approved', preferred_name: null, title: null,
  extra_roles: [], date_of_birth: '1985-01-01', wwcc_number: 'WWC1', wwcc_expires_on: '2028-01-01', stood_down_at: null,
};
const people = {
  coach: { ...base, id: uuid(2), email: 'cam@example.com', full_name: 'Cam Roberts', role: 'coach' },
  admin: { ...base, id: uuid(1), email: 'matt@example.com', full_name: 'Matt', role: 'admin' },
};
people.icons = people.admin;
const me = people[mode];
export const user = { id: me.id, email: me.email };

const u17Squad = { id: uuid(104), name: '17 & Under Squad', sort_order: 4, kind: 'squad', season: 2026, squad_id: null, archived: false, pilot: false };
const u17 = { id: uuid(114), name: '17 & Under', sort_order: 4, kind: 'team', season: 2026, squad_id: uuid(104), archived: false, pilot: false };
const openSquad = { id: uuid(101), name: 'Mixed Open Squad', sort_order: 1, kind: 'squad', season: 2026, squad_id: null, archived: false, pilot: false };
const u20Squad = { id: uuid(103), name: '20 & Under Squad', sort_order: 3, kind: 'squad', season: 2026, squad_id: null, archived: false, pilot: false };
const teams = [openSquad, u20Squad, u17Squad, u17];

const memberships = {
  coach: [
    { team_role: 'coach', coach_title: 'head_coach', selection: null, team: u17Squad },
    { team_role: 'coach', coach_title: 'head_coach', selection: null, team: u17 },
  ],
  admin: [],
  icons: [],
}[mode];

const now = Date.now();
const ago = (minutes) => new Date(now - minutes * 60000).toISOString();

const group = (id, kind, name, extra = {}) => ({
  id: uuid(id), kind, name, team_id: null, is_member: true, can_post: true, read_only_reason: null,
  can_remove: true, member_count: 4, hidden: false, unread_count: 0, last_post_at: null, last_post: null,
  last_sender: null, ...extra,
});
const groups = [
  group(701, 'team_captains', '17 & Under coaches and captains', { unread_count: 2, last_post_at: ago(12), last_post: 'Can we run the centre-pass drill first tonight?', last_sender: 'Ella Morris', member_count: 4 }),
  group(702, 'team_staff', '17 & Under Squad coaches and managers', { unread_count: 1, last_post_at: ago(95), last_post: 'Bibs and balls are in the shed, code 4417.', last_sender: 'Dee Walker', member_count: 3 }),
  group(703, 'custom', 'Selectors', { can_remove: true, last_post_at: ago(60 * 26), last_post: 'Trial notes are due Sunday night, thanks all.', last_sender: 'Matt', member_count: 5 }),
  group(704, 'team_physio', '17 & Under Squad coaches and physios', { last_post_at: ago(60 * 50), last_post: 'Ruby is cleared to run, no jumping yet.', last_sender: 'Priya Shah', member_count: 3 }),
  group(705, 'team_staff', '17 & Under coaches and managers', { hidden: true, last_post_at: ago(60 * 80), last_post: 'Scorer roster is up.', last_sender: 'Dee Walker' }),
];

const posts = [
  { id: uuid(798), sender_id: uuid(5), sender_name: 'Jo Bennett', body: 'Thanks all for a great trial weekend. Squad list goes up Friday.', created_at: ago(60 * 30), mine: false, body_removed: false, removed_by_name: null, read_count: null, recipient_count: null },
  { id: uuid(799), sender_id: uuid(31), sender_name: 'Ella Morris', body: 'Is training still on at 5:30 on Tuesday?', created_at: ago(60 * 7), mine: false, body_removed: false, removed_by_name: null, read_count: null, recipient_count: null },
  { id: uuid(801), sender_id: uuid(2), sender_name: 'Cam Roberts', body: 'Captains, can you two run the warm-up on Thursday? 15 minutes, dynamic stretches then the passing grid.', created_at: ago(60 * 5), mine: true, body_removed: false, removed_by_name: null, read_count: 3, recipient_count: 3 },
  { id: uuid(802), sender_id: uuid(31), sender_name: 'Ella Morris', body: 'Yes, happy to. Can we finish with the centre-pass drill?', created_at: ago(60 * 4), mine: false, body_removed: false, removed_by_name: null, read_count: null, recipient_count: null },
  { id: uuid(803), sender_id: uuid(32), sender_name: 'Mia Chen', body: 'Ruby fell over at training again haha', created_at: ago(60 * 3), mine: false, body_removed: false, removed_by_name: 'Cam Roberts', read_count: null, recipient_count: null },
  { id: uuid(804), sender_id: uuid(5), sender_name: 'Jo Bennett', body: 'Great idea. I’ll bring the cones and the stopwatch.', created_at: ago(30), mine: false, body_removed: false, removed_by_name: null, read_count: null, recipient_count: null },
  { id: uuid(805), sender_id: uuid(31), sender_name: 'Ella Morris', body: 'Can we run the centre-pass drill first tonight?', created_at: ago(12), mine: false, body_removed: false, removed_by_name: null, read_count: null, recipient_count: null },
];
const groupMembers = [
  { profile_id: uuid(2), full_name: 'Cam Roberts', detail: 'Coach', under_18: false },
  { profile_id: uuid(5), full_name: 'Jo Bennett', detail: 'Coach', under_18: false },
  { profile_id: uuid(31), full_name: 'Ella Morris', detail: 'Captain', under_18: true },
  { profile_id: uuid(32), full_name: 'Mia Chen', detail: 'Vice captain', under_18: true },
];

const allPeople = [
  ['Matt', 1], ['Cam Roberts', 2], ['Jo Bennett', 5], ['Dee Walker', 6], ['Sam Rivera', 11], ['Priya Shah', 14],
].map(([full_name, n]) => ({ id: uuid(n), full_name, email: null }));

export function handle({ path, single, body }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') return single ? me : mode === 'admin' ? allPeople : [me];
  if (table === 'team_members') return memberships;
  if (table === 'team_captains') return [];
  if (table === 'teams') return teams;
  if (table === 'calendars') return [];
  if (table === 'message_recipients') return [];
  if (table === 'rpc/my_sent_messages') return [];
  if (table === 'rpc/my_chat_groups') return groups;
  // One open group with its look (20261211200000, 20261217400000).
  if (table === 'rpc/my_chat_group') {
    const look = handle({ path: '/rest/v1/rpc/my_chat_group_icons' }).find((l) => l.group_id === body?.p_group_id);
    return groups.filter((g) => g.id === body?.p_group_id)
      .map((g) => ({ ...g, icon: look?.icon ?? null, colour: look?.colour ?? null, inverted: look?.inverted ?? false }));
  }
  if (table === 'rpc/my_chat_group_icons') return mode === 'icons' ? [{ group_id: uuid(703), icon: 'star', colour: 'yellow', inverted: true }] : [];
  if (table === 'rpc/admin_set_chat_group_icon') return null;
  if (table === 'rpc/admin_set_chat_group_inverted') return null;
  if (table === 'rpc/chat_group_posts') return posts;
  if (table === 'rpc/chat_group_members') return mode === 'icons' ? [{ profile_id: uuid(1), full_name: 'Matt', detail: 'Admin', under_18: false }, { profile_id: uuid(5), full_name: 'Jo Bennett', detail: 'Coach', under_18: false }] : groupMembers;
  if (table === 'rpc/mark_chat_group_read') return 2;
  if (table === 'rpc/remove_chat_post' || table === 'rpc/show_chat_post') return null;
  if (table === 'rpc/admin_chat_groups') return [];
  if (table === 'rpc/admin_chat_group_preview') return [{ member_count: 16, under_18_count: 11 }];
  return undefined;
}

export const shots = {
  coach: [
    { name: 'chat-groups', path: '/messages', height: 1000, cachedClub: true, click: ['Groups', 'Hidden groups'] },
    { name: 'chat-group', path: `/messages/group/${uuid(701)}`, height: 700, cachedClub: true },
    // Cam swipes Jo's post left to show Hide.
    { name: 'chat-group-swipe', path: `/messages/group/${uuid(701)}`, height: 700, cachedClub: true, drag: [250, 380, 120, 382] },
  ],
  admin: [
    // The New group button at the top of the Groups tab, for admins.
    { name: 'admin-groups-tab', path: '/messages', height: 700, cachedClub: true, click: ['Groups'] },
    {
      name: 'admin-chat-group', path: '/admin/chat-groups/edit', height: 1400, cachedClub: true,
      fill: [['Such as Selectors', '17 & Under staff']], click: ['Admins', '17 & Under Squad', 'Coaches', 'Managers', 'Head coaches'],
    },
  ],
  icons: [
    // The pill opened out, then Icon and colour: the chooser, with the yellow star chosen, inverted.
    { name: 'chat-group-icon', path: `/messages/group/${uuid(703)}`, height: 1200, cachedClub: true, click: ['Selectors', 'Icon and colour'] },
  ],
}[mode];
