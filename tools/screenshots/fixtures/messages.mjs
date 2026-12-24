// Group messages and read receipts. MODE=member|guardian|coach|committee|admin|empty.
// empty: an admin with nothing in their inbox yet (inbox-empty.png).
// guardian: a parent's inbox, each copy naming the children it's for, and an HQ notification (messages-guardian.png, crop to 1400 px).
// member also shoots the inbox (HQ 20261121100000_message_archive_and_access.sql): Inbox, Archived
// and Mark all read (inbox.png), the Archived tab (inbox-archived.png), and an open message with
// Archive and Mark as unread (message-mark-unread.png).
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'member';
const base = { extra_roles: [], wwcc_number: 'WWC0012345E', wwcc_expires_on: '2029-06-30', date_of_birth: '1990-01-01', playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: null, status: 'approved' };
const people = {
  member: { ...base, id: uuid(10), email: 'alex@example.com', full_name: 'Alex Nguyen', role: 'athlete' },
  coach: { ...base, id: uuid(2), email: 'cam@example.com', full_name: 'Cam Roberts', role: 'coach' },
  committee: { ...base, id: uuid(3), email: 'jess@example.com', full_name: 'Jess Patel', role: 'committee' },
  admin: { ...base, id: uuid(1), email: 'matt@example.com', full_name: 'Matt', role: 'admin' },
  guardian: { ...base, id: uuid(41), email: 'sam@example.com', full_name: 'Sam Nguyen', role: 'guardian' },
  empty: { ...base, id: uuid(1), email: 'matt@example.com', full_name: 'Matt', role: 'admin' },
};
const me = people[mode];
export const user = { id: me.id, email: me.email };

const openSquad = { id: uuid(101), name: 'Mixed Open Squad', sort_order: 1, kind: 'squad', season: 2026, squad_id: null };
const u17 = { id: uuid(104), name: '17 & Under Squad', sort_order: 4, kind: 'squad', season: 2026, squad_id: null };
const openTeam = { id: uuid(111), name: 'Mixed Open', sort_order: 1, kind: 'team', season: 2026, squad_id: uuid(101) };
const teams = [openSquad, u17, openTeam];

const memberships = {
  member: [{ team_role: 'athlete', coach_title: null, selection: null, team: openSquad }],
  coach: [{ team_role: 'coach', coach_title: 'head_coach', selection: null, team: openSquad }],
  committee: [],
  admin: [],
  guardian: [],
  empty: [],
}[mode];

const now = Date.now();
const ago = (minutes) => new Date(now - minutes * 60000).toISOString();
const messages = [
  { id: uuid(901), sender_id: uuid(2), sender_name: 'Cam Roberts', audience: 'group', audience_role: null, audience_label: 'Mixed Open Squad', created_at: ago(35),
    body: 'Training moves to Lords Oval tonight, 6:30 start. Bring a light and dark top, and plenty of water. Discs are in the shed if you need one.' },
  { id: uuid(902), sender_id: uuid(1), sender_name: 'Matt', audience: 'club', audience_role: null, audience_label: null, created_at: ago(60 * 5),
    body: 'Club AGM is on Thursday 23 October at the Fremantle clubrooms. Everyone is welcome, and there will be pizza.' },
  { id: uuid(903), sender_id: uuid(3), sender_name: 'Jess Patel', audience: 'group', audience_role: null, audience_label: 'Mixed Open Squad', created_at: ago(60 * 30),
    body: 'Uniform orders close Friday. Sizes are on the club noticeboard.' },
  { id: uuid(904), sender_id: uuid(1), sender_name: 'Matt', audience: 'role', audience_role: 'athlete', audience_label: null, created_at: ago(60 * 72),
    body: 'Please check your PlayHQ registration is up to date before the new season.' },
];
const reads = { [uuid(901)]: null, [uuid(902)]: null, [uuid(903)]: ago(60 * 20), [uuid(904)]: ago(60 * 60) };
// Copies the member has archived.
const archivedMessages = [
  { id: uuid(911), sender_id: uuid(2), sender_name: 'Cam Roberts', audience: 'group', audience_role: null, audience_label: 'Mixed Open Squad', created_at: ago(60 * 24 * 6),
    body: 'Bus to the Bunbury carnival leaves the clubrooms at 7am sharp on Saturday.' },
  { id: uuid(912), sender_id: uuid(3), sender_name: 'Jess Patel', audience: 'club', audience_role: null, audience_label: null, created_at: ago(60 * 24 * 9),
    body: 'Thanks to everyone who helped at the sausage sizzle. We raised $1,240 for the junior program.' },
];

const receipts = [
  ['Alex Nguyen', ago(30)], ['Priya Shah', ago(28)], ['Tom Becker', ago(20)], ['Lena Ortiz', ago(12)],
  ['Sam Lee', ago(4)], ['Jordan Kim', null], ['Riley Evans', null], ['Kai Thompson', null],
].map(([full_name, read_at], i) => ({ profile_id: uuid(500 + i), full_name, read_at }));

// A parent's copies, naming the children each is for.
const kids = { jordan: uuid(31), riley: uuid(32) };
const guardianInbox = [
  { message: { ...messages[0], audience_label: '15 & Under Squad' }, for_children: [kids.jordan, kids.riley], for_child_names: ['Jordan Nguyen', 'Riley Nguyen'] },
  // A notice HQ sends by itself, tagged HQ notification rather than Broadcast (Matt, 13 December 2026).
  { message: { id: uuid(907), sender_id: null, sender_name: 'Club safeguarding', audience: 'notice', audience_role: null, audience_label: 'Parents and guardians of Riley Nguyen', created_at: ago(60 * 3), body: 'Alex Nguyen is now linked to Riley Nguyen as a parent or guardian. Changed by Matt today. If this isn’t right, tell the club’s Child Safety Officer or an admin.' }, for_children: null, for_child_names: null },
  { message: { id: uuid(906), sender_id: kids.riley, sender_name: 'Riley Nguyen', audience: 'group', audience_role: null, audience_label: '13 & Under A', created_at: ago(60 * 26), body: 'Team dinner after Saturday’s game, everyone welcome!' }, for_children: [kids.riley], for_child_names: ['Riley Nguyen'] },
  { message: { ...messages[2], sender_name: 'Dee Walker', audience_label: '13 & Under Squad' }, for_children: [kids.riley], for_child_names: ['Riley Nguyen'] },
  { message: { ...messages[1], created_at: ago(60 * 50), body: 'Club AGM is on Thursday 23 October at the clubrooms. Everyone is welcome.' }, for_children: null, for_child_names: null, read: true },
].map(({ read, ...row }) => ({ read_at: read ? ago(60 * 40) : null, unread: !read, answer: null, ...row }));

const eq = (params, key) => params.get(key)?.replace(/^eq\./, '');

export function handle({ method, path, params, single, body }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') return me;
  if (table === 'team_members') return memberships;
  if (table === 'teams') return teams;
  if (table === 'calendars') return [];
  if (mode === 'empty' && (table === 'message_recipients' || table === 'rpc/my_sent_messages')) return [];
  if (table === 'message_recipients' && mode === 'guardian') {
    if (method === 'HEAD' || params.get('unread')) return guardianInbox.filter((r) => r.unread);
    return guardianInbox;
  }
  if (table === 'message_recipients') {
    if (method === 'HEAD' || params.get('read_at') || params.get('unread')) return messages.filter((m) => !reads[m.id]);
    const own = (message) => ({ read_at: reads[message.id], unread: !reads[message.id], archived_at: null, for_children: null, for_child_names: null, answer: null });
    if ((params.get('archived_at') ?? '').startsWith('not.')) {
      return archivedMessages.map((message) => ({ read_at: null, unread: false, archived_at: ago(60 * 24), for_children: null, for_child_names: null, answer: null, message }));
    }
    if (eq(params, 'message_id')) {
      const found = messages.find((m) => m.id === eq(params, 'message_id'));
      return single ? own(found) : [own(found)];
    }
    return messages.map((message) => ({ ...own(message), message }));
  }
  if (table === 'messages') {
    const id = eq(params, 'id');
    const found = messages.find((m) => m.id === id);
    return single ? found : found ? [found] : [];
  }
  if (table === 'rpc/my_sent_messages') {
    return [
      { ...messages[0], recipient_count: 8, read_count: 5 },
      { ...messages[2], id: uuid(905), body: 'Great effort at Sunday’s scrimmage, everyone. Film review on Wednesday after training.', created_at: ago(60 * 50), recipient_count: 8, read_count: 8 },
    ];
  }
  if (table === 'rpc/message_receipts') return receipts;
  if (table === 'rpc/mark_message_read') {
    // Opening a message marks it read, so a list beside it drops its dot.
    if (body?.p_message_id in reads) reads[body.p_message_id] ??= ago(0);
    return null;
  }
  if (table === 'rpc/mark_message_unread') return null;
  if (table === 'rpc/mark_all_messages_read') return 2;
  if (table === 'rpc/archive_message') return null;
  if (table === 'rpc/move_message_to_inbox') return null;
  return undefined;
}

export const shots = {
  member: [
    { name: '1-home-unread', path: '/', height: 900 },
    { name: '2-inbox', path: '/messages', height: 900 },
    { name: '8-inbox-archived', path: '/messages', height: 900, click: ['Archived'] },
    { name: '9-open-message', path: `/messages/${uuid(902)}`, height: 844 },
  ],
  coach: [
    { name: '3-coach-new-message', path: '/messages/new', height: 700 },
    { name: '4-coach-sent', path: '/messages', height: 844, click: ['Sent'] },
    { name: '5-read-receipts', path: `/messages/${uuid(901)}`, height: 1000 },
  ],
  guardian: [{ name: 'messages-guardian', path: '/messages', height: 1400 }],
  committee: [{ name: '7-committee-new-message', path: '/messages/new', height: 700 }],
  admin: [{ name: '6-admin-send-to-role', path: '/messages/new', height: 900, click: ['A role', 'Guardians'] }],
}[mode];
