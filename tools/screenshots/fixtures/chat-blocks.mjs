// Blocking in chat groups (HQ 20261125400000_chat_blocks.sql, Matt 2026-11-25). MODE=member|officer.
// member: Dee Walker, a manager, opens Sam Rivera's post in a group and taps Block (chat-block.png),
//   and Blocked people (chat-blocked-people.png).
// officer: an admin's Concerns > Blocks in chat groups, one waiting and one followed up (chat-blocks-register.png).
// The feature starts off, so this exports a club profile with it on and every shot sets cachedClub.
// Sample people only. Dates are relative to today.
import { thunderProfile } from './thunder-club.mjs';

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'member';
export const clubProfile = { ...thunderProfile, features: { chatGroups: true } };

const base = {
  playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false,
  rejection_reason: null, verified_at: '2026-09-01T00:00:00Z', status: 'approved', preferred_name: null, title: null,
  extra_roles: [], date_of_birth: '1985-01-01', wwcc_number: 'WWC1', wwcc_expires_on: '2028-01-01', stood_down_at: null,
};
const people = {
  member: { ...base, id: uuid(6), email: 'dee@example.com', full_name: 'Dee Walker', role: 'manager' },
  officer: { ...base, id: uuid(1), email: 'matt@example.com', full_name: 'Matt', role: 'admin' },
};
const me = people[mode];
export const user = { id: me.id, email: me.email };

const u17Squad = { id: uuid(104), name: '17 & Under Squad', sort_order: 4, kind: 'squad', season: 2026, squad_id: null, archived: false, pilot: false };
const memberships = mode === 'member' ? [{ team_role: 'manager', coach_title: null, selection: null, team: u17Squad }] : [];

const now = Date.now();
const ago = (minutes) => new Date(now - minutes * 60000).toISOString();

const post = {
  id: uuid(901), sender_id: uuid(11), sender_name: 'Sam Rivera',
  body: 'Whoever left the kit bag in my car, it’s staying there until you sort out the scorer roster.',
  audience: 'chat', audience_role: null, audience_label: '17 & Under Squad coaches and managers',
  created_at: ago(90), answer_options: null, removed_at: null, removed_by_name: null,
};
const copy = { read_at: ago(80), for_children: null, for_child_names: null, chat_group_id: uuid(702), archived_at: null, unread: false };

const register = [
  {
    id: uuid(951), created_at: ago(60 * 3), blocker_name: 'Mia Chen', blocked_name: 'Sam Rivera',
    blocker_under_18: true, blocked_under_18: false, group_name: '17 & Under coaches and captains',
    unblocked_at: null, followed_up_at: null, followed_up_by_name: null, follow_up_note: null,
  },
  {
    id: uuid(952), created_at: ago(60 * 24 * 6), blocker_name: 'Dee Walker', blocked_name: 'Jo Bennett',
    blocker_under_18: false, blocked_under_18: false, group_name: '17 & Under Squad coaches and managers',
    unblocked_at: ago(60 * 24 * 2), followed_up_at: ago(60 * 24 * 5), followed_up_by_name: 'Priya Shah',
    follow_up_note: 'Talked to Dee: a disagreement about the scorer roster, sorted at the committee meeting.',
  },
];

let blocked = false;
export function handle({ path, single }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') return single ? me : [me];
  if (table === 'team_members') return memberships;
  if (table === 'team_captains') return [];
  if (table === 'teams') return [u17Squad];
  if (table === 'calendars') return [];
  if (table === 'messages') return single ? post : [post];
  if (table === 'message_recipients') return single ? copy : [copy];
  if (table === 'rpc/mark_message_read') return null;
  if (table === 'rpc/chat_member_blocked') return blocked;
  if (table === 'rpc/block_chat_member') { blocked = true; return uuid(953); }
  if (table === 'rpc/my_chat_blocks') {
    return [
      { profile_id: uuid(11), name: 'Sam Rivera', blocked_at: ago(60 * 24), group_name: '17 & Under Squad coaches and managers' },
    ];
  }
  if (table === 'rpc/chat_block_register') return register;
  if (table === 'rpc/chat_blocks_waiting') return [{ waiting: 1, newest: uuid(951) }];
  if (table === 'rpc/concern_register') return [];
  return undefined;
}

export const shots = {
  member: [
    { name: 'chat-block', path: `/messages/${uuid(901)}`, height: 844, cachedClub: true, click: ['Block Sam Rivera'] },
    { name: 'chat-blocked-people', path: '/messages/blocked', height: 700, cachedClub: true },
  ],
  officer: [
    { name: 'chat-blocks-register', path: '/concerns/blocks', height: 1000, cachedClub: true },
  ],
}[mode];
