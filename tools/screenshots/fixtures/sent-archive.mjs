// Senders archive what they sent (HQ 20261201400000_sender_message_archive.sql, Matt 2026-12-01:
// "Allow author to archive"). Coach Cam Roberts. MODE=inbox|archived|open.
//   inbox:    the Sent chip, with Cam's question swiped left to show Archive -> inbox-sent-swipe.png
//   archived: Archived holding Cam's archived question beside an archived message -> inbox-archived-sent.png
//   open:     Cam's archived question opened, with Move to inbox, the answers and who read it
//             -> message-sent-archived.png
// Sample people only. Dates are relative to today.
import { thunderProfile } from './thunder-club.mjs';

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'inbox';
export const clubProfile = { ...thunderProfile, features: { chatGroups: true } };

const me = {
  playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false,
  rejection_reason: null, verified_at: '2026-09-01T00:00:00Z', status: 'approved', preferred_name: null, title: null,
  extra_roles: [], date_of_birth: '1985-01-01', wwcc_number: 'WWC1', wwcc_expires_on: '2028-01-01', stood_down_at: null,
  id: uuid(2), email: 'cam@example.com', full_name: 'Cam Roberts', role: 'coach',
};
export const user = { id: me.id, email: me.email };

const u17Squad = { id: uuid(104), name: '17 & Under Squad', sort_order: 4, kind: 'squad', season: 2026, squad_id: null, archived: false, pilot: false };
const memberships = [{ team_role: 'coach', coach_title: 'head_coach', selection: null, team: u17Squad }];

const now = Date.now();
const ago = (minutes) => new Date(now - minutes * 60000).toISOString();

const question = {
  id: uuid(901), sender_id: me.id, sender_name: 'Cam Roberts', audience: 'group', audience_role: null,
  audience_label: '17 & Under Squad', created_at: ago(60 * 26), answer_options: ['Yes', 'No'],
  body: 'Extra session this Friday, 5:30 at Lords Oval. Can you make it?',
};
const sentQuestion = { ...question, recipient_count: 5, read_count: 4 };
const sentNotice = {
  id: uuid(905), body: 'Great effort at Sunday’s trials, everyone. Squad list goes up Friday.', audience: 'group',
  audience_role: null, audience_label: '17 & Under Squad', created_at: ago(60 * 6), recipient_count: 14, read_count: 11,
};
const received = {
  id: uuid(902), sender_id: uuid(1), sender_name: 'Matt', audience: 'club', audience_role: null, audience_label: null,
  created_at: ago(60 * 3), body: 'Club AGM is on Thursday at the Fremantle clubrooms. Everyone is welcome.',
};
const archivedCopy = {
  read_at: ago(60 * 40), unread: false, archived_at: ago(60 * 30), for_children: null, for_child_names: null, answer: null,
  message: { ...received, id: uuid(903), created_at: ago(60 * 50), body: 'Grading forms are due back by the end of the month.' },
};

const answer = (name, n, mins, by) => ({ profile_id: name, name, answer: n, answered_by_name: by ?? name, answered_by_parent: !!by, answered_at: ago(mins) });
const answers = {
  options: question.answer_options, closed: false, totals_shared: false, can_close: true,
  my_answer: null, my_answer_by_name: null, my_answer_by_parent: false, can_answer_myself: false, children: [],
  totals: [3, 1],
  answers: [
    answer('Ava Chen', 0, 1500), answer('Isla Brown', 0, 1480, 'Sarah Brown'), answer('Mia Torres', 0, 1400),
    answer('Grace Lee', 1, 1450, 'Peter Lee'),
  ],
  not_answered: ['Amelia Ward'],
};

const archivedNow = mode !== 'inbox';

export function handle({ method, path, params, single }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') return single ? me : [me];
  if (table === 'team_members') return memberships;
  if (table === 'team_captains') return [];
  if (table === 'teams') return [u17Squad];
  if (table === 'calendars') return [];
  if (table === 'message_recipients') {
    if (method === 'HEAD' || params.get('unread')) return [];
    // Cam sent the question and has no copy of it.
    if (params.get('message_id')) return single ? null : [];
    if ((params.get('archived_at') ?? '').startsWith('not.')) return [archivedCopy];
    return [{ read_at: null, unread: true, archived_at: null, for_children: null, for_child_names: null, answer: null, message: received }];
  }
  if (table === 'messages') return single ? question : [question];
  if (table === 'rpc/my_sent_messages') return archivedNow ? [sentNotice] : [sentNotice, sentQuestion];
  if (table === 'rpc/my_archived_sent_messages') return archivedNow ? [{ ...sentQuestion, archived_at: ago(60) }] : [];
  if (table === 'rpc/sent_message_archived') return archivedNow;
  if (table === 'rpc/message_question') return answers;
  if (table === 'rpc/message_receipts') {
    const names = ['Ava Chen', 'Grace Lee', 'Isla Brown', 'Mia Torres', 'Amelia Ward'];
    return names.map((full_name, i) => ({ profile_id: uuid(500 + i), full_name, read_at: i < 4 ? ago(1500 - i * 60) : null }));
  }
  if (table === 'rpc/mark_message_read') return null;
  if (table === 'rpc/my_chat_groups') return [];
  if (table === 'rpc/my_pinned_chat_groups') return [];
  if (table === 'rpc/my_muted_chat_groups') return [];
  if (table === 'rpc/my_child_consents') return [];
  return undefined;
}

export const shots = {
  inbox: [
    { name: 'inbox-sent-find', path: '/messages', height: 760, cachedClub: true, click: ['Sent'] },
    { name: 'inbox-sent-swipe', path: '/messages', height: 760, cachedClub: true, click: ['Sent'], drag: [330, Number(process.env.ROW_Y ?? 400), 230, Number(process.env.ROW_Y ?? 400)] },
  ],
  archived: [{ name: 'inbox-archived-sent', path: '/messages', height: 760, cachedClub: true, click: ['Archived'] }],
  open: [{ name: 'message-sent-archived', path: `/messages/${uuid(901)}`, height: 1300, cachedClub: true }],
}[mode];
