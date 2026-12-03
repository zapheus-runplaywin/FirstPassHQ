// Questions on messages (HQ 20261120300000_message_questions.sql). MODE=coach|answers|guardian|athlete.
//   coach:    New message with Yes / No / Not sure chosen (full page, crop to 1400 px) -> message-question-new.png
//   answers:  the coach's view of the answers, Not sure first (full page) -> message-question-answers.png
//   guardian: a parent answering for their child -> message-question-guardian.png
//   athlete:  the inbox with a question to answer
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'coach';
const base = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: '2026-01-01T00:00:00Z', status: 'approved', extra_roles: [], wwcc_number: 'WWC1234567', wwcc_expires_on: '2029-01-01', date_of_birth: null };
const people = {
  coach: { ...base, id: uuid(2), email: 'cam@example.com', full_name: 'Cam Roberts', role: 'coach' },
  guardian: { ...base, id: uuid(41), email: 'logan@example.com', full_name: 'Logan Parent', role: 'guardian', wwcc_number: null, wwcc_expires_on: null },
  athlete: { ...base, id: uuid(10), email: 'alex@example.com', full_name: 'Alex Nguyen', role: 'athlete', date_of_birth: '2000-03-01', wwcc_number: null, wwcc_expires_on: null },
};
people.answers = people.coach;
const me = people[mode];
export const user = { id: me.id, email: me.email };

const u17 = { id: uuid(104), name: '17 & Under Squad', sort_order: 4, kind: 'squad', season: 2026, squad_id: null };
const teams = [u17];
const memberships = {
  coach: [{ team_role: 'coach', coach_title: 'head_coach', selection: null, team: u17 }],
  answers: [{ team_role: 'coach', coach_title: 'head_coach', selection: null, team: u17 }],
  guardian: [],
  athlete: [{ team_role: 'athlete', coach_title: null, selection: null, team: u17 }],
}[mode];

const now = Date.now();
const ago = (minutes) => new Date(now - minutes * 60000).toISOString();
const message = {
  id: uuid(901), sender_id: uuid(2), sender_name: 'Cam Roberts', audience: 'group', audience_role: null,
  audience_label: '17 & Under Squad', created_at: ago(90), answer_options: ['Yes', 'No', 'Not sure'],
  body: 'Extra session this Friday, 5:30 at Lords Oval, to work on our zone defence before the semi. Can you make it?',
};
const answer = (name, n, mins, by) => ({ profile_id: name, name, answer: n, answered_by_name: by ?? name, answered_by_parent: !!by, answered_at: ago(mins) });
const question = {
  coach: null,
  answers: {
    options: message.answer_options, closed: false, totals_shared: false, can_close: true,
    my_answer: null, my_answer_by_name: null, my_answer_by_parent: false, can_answer_myself: false, children: [],
    totals: [5, 1, 2],
    answers: [
      answer('Ava Chen', 0, 80), answer('Isla Brown', 0, 75, 'Sarah Brown'), answer('Mia Torres', 0, 60), answer('Ruby Singh', 0, 40), answer('Zoe Walker', 0, 20),
      answer('Grace Lee', 1, 70, 'Peter Lee'), answer('Chloe Martin', 2, 65), answer('Emily Clarke', 2, 30),
    ],
    not_answered: ['Hannah Wright', 'Lily Evans'],
  },
  guardian: {
    options: message.answer_options, closed: false, totals_shared: false, can_close: false,
    my_answer: null, my_answer_by_name: null, my_answer_by_parent: false, can_answer_myself: false,
    children: [{ id: uuid(31), name: 'Isla Brown', answer: null, answered_by_name: null, answered_by_parent: false, answered_at: null }],
    totals: null, answers: null, not_answered: null,
  },
  athlete: null,
}[mode];

const eq = (params, key) => params.get(key)?.replace(/^eq\./, '');

export function handle({ method, path, params, single }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') return me;
  if (table === 'team_members') return memberships;
  if (table === 'teams') return teams;
  if (table === 'calendars') return [];
  if (table === 'message_recipients') {
    const copy = mode === 'guardian'
      ? { read_at: null, for_children: [uuid(31)], for_child_names: ['Isla Brown'], answer: null }
      : { read_at: null, for_children: null, for_child_names: null, answer: null };
    if (method === 'HEAD' || params.get('read_at')) return [message];
    if (eq(params, 'message_id')) return single ? copy : [copy];
    return [{ ...copy, message }];
  }
  if (table === 'messages') return single ? message : [message];
  if (table === 'rpc/message_question') return question;
  if (table === 'rpc/my_sent_messages') return [{ ...message, recipient_count: 10, read_count: 9 }];
  if (table === 'rpc/message_receipts') {
    return ['Ava Chen', 'Chloe Martin', 'Emily Clarke', 'Grace Lee', 'Isla Brown', 'Mia Torres', 'Ruby Singh', 'Zoe Walker', 'Hannah Wright', 'Lily Evans']
      .map((full_name, i) => ({ profile_id: uuid(500 + i), full_name, read_at: i < 9 ? ago(80 - i * 5) : null }));
  }
  if (table === 'rpc/mark_message_read') return null;
  if (table === 'rpc/my_child_consents') return [];
  return undefined;
}

export const shots = {
  coach: [{ name: 'message-question-new', path: '/messages/new', height: 1500, fill: [['Write your message', message.body]], click: ['Yes / No / Not sure'] }],
  answers: [{ name: 'message-question-answers', path: `/messages/${uuid(901)}`, height: 1900 }],
  guardian: [{ name: 'message-question-guardian', path: `/messages/${uuid(901)}`, height: 1200 }],
  athlete: [{ name: 'message-question-inbox', path: '/messages', height: 844 }],
}[mode];
