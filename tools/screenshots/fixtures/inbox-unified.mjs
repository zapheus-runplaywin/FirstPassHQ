// One Inbox (HQ 20261201300000_chat_group_mute_and_inbox.sql, Matt 2026-12-01): messages, chat
// groups and what Cam sent together as plain rows, with a pinned group at the top, one muted
// group, one line of filters (unread, Groups, Messages, Sent), Archived beside the search box,
// and every row swiping to show More and Archive. Every shot is 700 high and used whole.
// Shots (coach Cam Roberts): inbox.png, inbox-swipe.png (a group swiped left), inbox-more.png
// (More open on a group), chat-groups.png (the Groups chip), admin-groups-tab.png (MODE=admin, New),
// tablet-group.png (a group open beside the Inbox on an iPad on its side, 1180 wide).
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
const me = people[mode];
export const user = { id: me.id, email: me.email };

const u17Squad = { id: uuid(104), name: '17 & Under Squad', sort_order: 4, kind: 'squad', season: 2026, squad_id: null, archived: false, pilot: false };
const u17 = { id: uuid(114), name: '17 & Under', sort_order: 4, kind: 'team', season: 2026, squad_id: uuid(104), archived: false, pilot: false };
const memberships = {
  coach: [
    { team_role: 'coach', coach_title: 'head_coach', selection: null, team: u17Squad },
    { team_role: 'coach', coach_title: 'head_coach', selection: null, team: u17 },
  ],
  admin: [],
}[mode];

const now = Date.now();
const ago = (minutes) => new Date(now - minutes * 60000).toISOString();

const group = (id, kind, name, extra = {}) => ({
  id: uuid(id), kind, name, team_id: null, is_member: true, can_post: true, read_only_reason: null,
  can_remove: true, member_count: 4, hidden: false, unread_count: 0, last_post_at: null, last_post: null,
  last_sender: null, ...extra,
});
const groups = [
  group(701, 'team_captains', '17 & Under coaches and captains', { unread_count: 2, last_post_at: ago(60 * 20), last_post: 'Can we run the centre-pass drill first tonight?', last_sender: 'Ella Morris' }),
  group(702, 'team_staff', '17 & Under Squad coaches and managers', { unread_count: 1, last_post_at: ago(95), last_post: 'Bibs and balls are in the shed, code 4417.', last_sender: 'Dee Walker', member_count: 3 }),
  group(703, 'custom', 'Selectors', { unread_count: 4, last_post_at: ago(60 * 3), last_post: 'Trial notes are due Sunday night, thanks all.', last_sender: 'Matt', member_count: 5 }),
  group(705, 'team_staff', '17 & Under coaches and managers', { hidden: true, last_post_at: ago(60 * 80), last_post: 'Scorer roster is up.', last_sender: 'Dee Walker' }),
];
const pinned = [uuid(701)];
const muted = [uuid(703)];

const messages = [
  { id: uuid(902), sender_id: uuid(1), sender_name: 'Matt', audience: 'club', audience_role: null, audience_label: null, created_at: ago(40),
    body: 'Club AGM is on Thursday at the Fremantle clubrooms. Everyone is welcome, and there will be pizza.' },
  { id: uuid(904), sender_id: uuid(1), sender_name: 'Matt', audience: 'role', audience_role: 'coach', audience_label: null, created_at: ago(60 * 30),
    body: 'Coaches, please check your Working With Children Check dates before the new season.' },
];
const reads = { [uuid(902)]: null, [uuid(904)]: ago(60 * 20) };
const sent = [
  { id: uuid(905), body: 'Great effort at Sunday’s trials, everyone. Squad list goes up Friday.', audience: 'group', audience_role: null, audience_label: '17 & Under Squad', created_at: ago(60 * 6), recipient_count: 14, read_count: 11 },
];

// The pinned group's posts, for tablet-group.png.
const post = (id, sender, name, body, minutes, mine = false) => ({
  id: uuid(id), sender_id: uuid(sender), sender_name: name, body, created_at: ago(minutes), mine,
  body_removed: false, removed_by_name: null, read_count: mine ? 3 : null, recipient_count: mine ? 3 : null,
});
const posts = [
  post(801, 2, 'Cam Roberts', 'Captains, can you two run the warm-up on Thursday? 15 minutes, dynamic stretches then the passing grid.', 60 * 5, true),
  post(802, 31, 'Ella Morris', 'Yes, happy to. Can we finish with the centre-pass drill?', 60 * 4),
  post(804, 5, 'Jo Bennett', 'Great idea. I’ll bring the cones and the stopwatch.', 60 * 2),
  post(805, 31, 'Ella Morris', 'Can we run the centre-pass drill first tonight?', 20),
].reverse();
const groupMembers = [
  { profile_id: uuid(2), full_name: 'Cam Roberts', detail: 'Coach', under_18: false },
  { profile_id: uuid(5), full_name: 'Jo Bennett', detail: 'Coach', under_18: false },
  { profile_id: uuid(31), full_name: 'Ella Morris', detail: 'Captain', under_18: true },
  { profile_id: uuid(32), full_name: 'Mia Chen', detail: 'Vice captain', under_18: true },
];

export function handle({ method, path, params, single, body }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') return single ? me : [me];
  if (table === 'team_members') return memberships;
  if (table === 'team_captains') return [];
  if (table === 'teams') return [u17Squad, u17];
  if (table === 'calendars') return [];
  if (table === 'message_recipients') {
    if (method === 'HEAD' || params.get('unread')) return messages.filter((m) => !reads[m.id]);
    if ((params.get('archived_at') ?? '').startsWith('not.')) return [];
    return messages.map((message) => ({ read_at: reads[message.id], unread: !reads[message.id], archived_at: null, for_children: null, for_child_names: null, answer: null, message }));
  }
  if (table === 'rpc/my_sent_messages') return mode === 'admin' ? [] : sent;
  if (table === 'rpc/my_chat_groups') return mode === 'admin' ? [] : groups;
  // One open group (20261218200000): the same row, with no icon of its own.
  if (table === 'rpc/my_chat_group') return groups.filter((g) => g.id === body?.p_group_id).map((g) => ({ icon: null, colour: null, inverted: false, ...g }));
  if (table === 'rpc/my_pinned_chat_groups') return pinned.map((group_id) => ({ group_id }));
  if (table === 'rpc/my_muted_chat_groups') return muted.map((group_id) => ({ group_id }));
  if (table === 'rpc/chat_group_posts') return posts;
  if (table === 'rpc/chat_group_members') return groupMembers;
  return undefined;
}

// The first group row (pinned) sits about this far down a 390-wide phone.
export const shots = {
  coach: [
    { name: 'inbox', path: '/messages', height: 700, cachedClub: true },
    { name: 'inbox-swipe', path: '/messages', height: 700, cachedClub: true, drag: [330, 470, 160, 472] },
    { name: 'inbox-more', path: '/messages', height: 700, cachedClub: true, drag: [330, 470, 160, 472], tap: [250, 470] },
    { name: 'chat-groups', path: '/messages', height: 700, cachedClub: true, click: ['Groups'] },
    { name: 'tablet-group', path: '/messages', width: 1180, height: 700, cachedClub: true, settle: 800, click: ['17 & Under coaches and captains'] },
  ],
  admin: [
    { name: 'admin-groups-tab', path: '/messages', height: 700, cachedClub: true, click: ['New'] },
  ],
}[mode];
