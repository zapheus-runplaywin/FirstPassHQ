/**
 * What the message screens (src/app/(tabs)/messages.tsx and [id].tsx) show
 * each kind of member once they're open.
 *
 * Coaches, managers, captains, the committee and admins send messages
 * (`useCanSendMessages`); read receipts are for the sender only (section 11
 * of the user guide, and `message_receipts` in the database). Admins don't
 * read other people's messages (21 November 2026). Members archive their own
 * copy; nothing is deleted.
 * Messages are one way: nobody, and above all no one under 18, gets a reply
 * box or a way to message someone back (AGENTS.md, "No social media features
 * for children"). Every message offers a way to report it.
 */
import { router } from 'expo-router';
import type { ComponentType } from 'react';
import { act, fireEvent, screen, within } from 'expo-router/testing-library';

import MessageScreen from '@/app/messages/[id]';
import MessagesScreen from '@/app/(tabs)/messages';
import { Keyboard, StyleSheet } from 'react-native';

import { BrandFonts, Colors } from '@/constants/theme';
import { forgetPictureEmojis } from '@/lib/picture-emoji';
import { supabase } from '@/lib/supabase';
import type { MessageQuestion } from '@/lib/message-questions';
import type { InboxMessage, Message, MessageReceipt, SentMessage } from '@/lib/types';

import {
  inTabs,
  morePersonas,
  onATablet,
  openScreen,
  personas,
  resetClub,
  setClubLogo,
  settle,
  TEAM,
  colourOf,
  toneOf,
  type Persona,
  type PersonaName,
} from './helpers/harness';

jest.mock('@/lib/club', () => jest.requireActual('./helpers/harness').clubModuleMock());
jest.mock('@/lib/club-choice', () => jest.requireActual('./helpers/harness').clubChoiceModuleMock());
jest.mock('@/constants/club', () => jest.requireActual('./helpers/harness').constantsClubMock());
jest.mock('@/lib/push', () => ({
  usePushNotifications: jest.fn(),
  useTodoNotifications: jest.fn(() => ({ on: true, permission: 'granted', save: jest.fn() })),
  useMessageNotifications: jest.fn(() => ({ settings: { messages: true, chat: true }, save: jest.fn() })),
  openNotificationSettings: jest.fn(),
  unregisterForPush: jest.fn(async () => {}),
}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@/global.css', () => ({}));

type Who = PersonaName | Persona;

const rpcNames = () => ((supabase.rpc as jest.Mock).mock.calls as [string][]).map(([n]) => n);

beforeEach(() => {
  resetClub();
  (supabase.rpc as jest.Mock).mockClear();
});

const MESSAGE: Message = {
  id: 'msg-1',
  sender_id: 'coach',
  sender_name: 'Sample coach',
  body: 'Training moves to 6pm on Thursday',
  audience: 'group',
  audience_role: null,
  audience_label: TEAM.name,
  created_at: '2026-10-17T07:00:00Z',
};

/** A notice HQ sends by itself, such as a parent linked to a child. */
const NOTICE: Message = {
  id: 'msg-notice',
  sender_id: null,
  sender_name: 'Club safeguarding',
  body: 'Logan Parent is now linked to Jordan Junior as a parent or guardian.',
  audience: 'notice',
  audience_role: null,
  audience_label: 'Parents and guardians of Jordan Junior',
  created_at: '2026-10-17T09:00:00Z',
};

const RECEIPTS: MessageReceipt[] = [
  { profile_id: 'athlete', full_name: 'Sample athlete', read_at: '2026-10-17T08:00:00Z' },
  { profile_id: 'child-1', full_name: 'Sample Child', read_at: null },
];

/** Every member who could be messaged or send one, and whether they can send. */
const SENDERS: [string, Who][] = [
  ['coach', 'coach'],
  ['assistant coach', morePersonas.assistantCoach],
  ['manager', 'manager'],
  ['committee member', 'committee'],
  ['admin', 'admin'],
  ['athlete who also coaches', morePersonas.athleteCoach],
  ['club captain', { ...personas.athlete, isClubCaptain: true }],
  [
    'team captain',
    { ...personas.athlete, captaincies: [{ team_id: TEAM.id, profile_id: 'athlete', captain_role: 'captain' }] },
  ],
];

const NOT_SENDERS: [string, Who][] = [
  ['athlete', 'athlete'],
  ['under-18 athlete', morePersonas.under18Athlete],
  ['guardian', 'guardian'],
  ['physio', 'physio'],
  ['guest', 'guest'],
  ['coach whose check lapsed', 'coachExpiredCheck'],
  ['stood-down coach', 'stoodDownCoach'],
  ['stood-down admin', 'stoodDownAdmin'],
];

/**
 * Nothing to write a message or a reply in. The search box over a list is the
 * one box there is: it only sifts the member's own messages and sends nothing.
 */
function noTextBoxes() {
  const boxes = screen.container.queryAll((n) => n.type === 'TextInput');
  expect(boxes.filter((n) => n.props.role !== 'searchbox')).toHaveLength(0);
  for (const box of boxes) expect(box.props.accessibilityLabel).toMatch(/^Search /);
  expect(screen.queryByText(/^Reply/)).toBeNull();
}

// ---------------------------------------------------------------------------
// The messages list

function inboxRow(extra: Partial<InboxMessage> = {}): InboxMessage {
  return { read_at: null, for_children: null, for_child_names: null, message: MESSAGE, ...extra };
}

const SENT: SentMessage[] = [
  {
    id: 'msg-2',
    body: 'Bring a water bottle',
    audience: 'group',
    audience_role: null,
    audience_label: TEAM.name,
    created_at: '2026-10-16T07:00:00Z',
    recipient_count: 12,
    read_count: 9,
  },
];

async function openList(
  who: Who,
  inbox: InboxMessage[] = [inboxRow()],
  rpcs: Record<string, unknown> = {},
) {
  await openScreen(who, { 'messages/index': MessagesScreen }, '/messages', { message_recipients: inbox }, {
    rpcs: { my_sent_messages: SENT, ...rpcs },
  });
}

describe('the messages list', () => {
  it.each(SENDERS)('lets a %s write a message and see what they sent', async (_l, who) => {
    await openList(who);
    expect(screen.getByText('New message')).toBeTruthy();
    // In the Inbox, the button beside the search box goes to Archived.
    expect(screen.getByText('Archived')).toBeTruthy();
    await fireEvent.press(screen.getByHintText('Shows only messages you sent'));
    await settle();
    expect(screen.getByText('Bring a water bottle')).toBeTruthy();
    expect(screen.getByText('Read by 9 of 12')).toBeTruthy();
  });

  it.each(NOT_SENDERS)('gives a %s an inbox only, with no way to write or reply', async (_l, who) => {
    await openList(who);
    expect(screen.queryByText('New message')).toBeNull();
    expect(screen.queryByText('Sent')).toBeNull();
    expect(rpcNames()).not.toContain('my_sent_messages');
    expect(rpcNames()).not.toContain('my_archived_sent_messages');
    expect(screen.getByText('Training moves to 6pm on Thursday')).toBeTruthy();
    noTextBoxes();
  });

  it('shows who sent each message, who it went to, and whether it’s unread', async () => {
    await openList('athlete', [inboxRow(), inboxRow({ read_at: '2026-10-17T09:00:00Z', message: { ...MESSAGE, id: 'msg-3', sender_name: null } })]);
    expect(screen.getByText('Sample coach')).toBeTruthy();
    expect(screen.getByText('Club')).toBeTruthy();
    expect(screen.getAllByText(`To ${TEAM.name}`)).toHaveLength(2);
    expect(screen.getAllByLabelText('Unread')).toHaveLength(1);
  });

  it('tells a guardian which child a copy was for', async () => {
    await openList('guardian', [inboxRow({ for_children: ['child-1'], for_child_names: ['Sample Child'] })]);
    expect(screen.getByText('Your copy, for Sample Child')).toBeTruthy();
  });

  it('tells a guardian when their child sent the message', async () => {
    await openList('guardian', [
      inboxRow({
        for_children: ['child-1'],
        for_child_names: ['Sample Child'],
        message: { ...MESSAGE, sender_id: 'child-1', sender_name: 'Sample Child' },
      }),
    ]);
    expect(screen.getByText('Your copy: Sample Child sent it')).toBeTruthy();
  });

  it('says what an empty inbox is for', async () => {
    await openList('athlete', []);
    expect(screen.getByText('Your inbox is empty')).toBeTruthy();
    expect(
      screen.getByText(
        'Messages from your coaches, managers, captains and the club arrive here, with your chat groups and what you send. Ones you archive are in Archived.',
      ),
    ).toBeTruthy();
    // Nothing to search, filter or write in.
    expect(screen.container.queryAll((n) => n.type === 'TextInput')).toHaveLength(0);
  });

  it('says what the inbox holds before anything is sent or received', async () => {
    await openScreen('coach', { 'messages/index': MessagesScreen }, '/messages', { message_recipients: [] }, {
      rpcs: { my_sent_messages: [] },
    });
    expect(screen.getByText('Your inbox is empty')).toBeTruthy();
    expect(screen.getByText(/with your chat groups and what you send/)).toBeTruthy();
    // Sent is in the Inbox now, not a box of its own.
    expect(screen.queryByText('Sent')).toBeNull();
  });

  it('puts what a sender sent in the Inbox, newest first, tagged Sent, swiping to Archive alone', async () => {
    await openList('coach', [
      inboxRow({ message: { ...MESSAGE, id: 'm-old', body: 'Older news', created_at: '2026-10-15T07:00:00Z' } }),
      inboxRow({ message: { ...MESSAGE, id: 'm-new', body: 'Newer news', created_at: '2026-10-17T07:00:00Z' } }),
    ]);
    const order = screen
      .getAllByText(/^(Older news|Newer news|Bring a water bottle)$/)
      .map((n) => [n.props.children].flat().join(''));
    expect(order).toEqual(['Newer news', 'Bring a water bottle', 'Older news']);
    let node = screen.getByText('Bring a water bottle');
    while (node.parent && node.props.accessibilityRole !== 'button') node = node.parent as typeof node;
    // Read and unread don't apply to what the member sent, so there's no More.
    expect((node.props.accessibilityActions ?? []).map((a: { label: string }) => a.label)).toEqual(['Archive']);
    // Sent shows only under its chip.
    await fireEvent.press(screen.getByHintText('Shows only messages you sent'));
    expect(screen.queryByText('Newer news')).toBeNull();
    expect(screen.getByText('Bring a water bottle')).toBeTruthy();
    await fireEvent.press(screen.getByHintText('Shows only messages you got'));
    expect(screen.queryByText('Bring a water bottle')).toBeNull();
    expect(screen.getByText('Newer news')).toBeTruthy();
  });

  // Matt, 1 December 2026: a message outside a group is a broadcast, with no replies or reactions.
  it('tags every message it got Broadcast, and nothing it sent', async () => {
    await openList('coach', [
      inboxRow(),
      inboxRow({ message: { ...MESSAGE, id: 'msg-3', body: 'Second' } }),
    ]);
    expect(screen.getByText('Bring a water bottle')).toBeTruthy();
    expect(screen.getAllByTestId('broadcast-tag')).toHaveLength(2);
    expect(screen.getAllByLabelText('Broadcast, no replies')).toHaveLength(2);
    await fireEvent.press(screen.getByHintText('Shows only messages you sent'));
    expect(screen.queryByTestId('broadcast-tag')).toBeNull();
    noTextBoxes();
  });
});

// ---------------------------------------------------------------------------
// One message

async function openMessage(who: Who, shown: Message | null, copy: object[] = []) {
  await openScreen(who, { 'messages/[id]': MessageScreen }, '/messages/msg-1', {
    messages: shown ? [shown] : [],
    message_recipients: copy,
  }, {
    rpcs: { message_receipts: RECEIPTS },
  });
}

describe('one message', () => {
  it('says a notice HQ sent by itself is an HQ notification', async () => {
    await openMessage('admin', NOTICE, [{ read_at: null, for_children: null, for_child_names: null }]);
    expect(screen.getByText('HQ notification, sent automatically')).toBeTruthy();
    expect(screen.queryByText(/Broadcast/)).toBeNull();
  });

  it('says nothing of the kind on a message a person sent', async () => {
    await openMessage('coach', MESSAGE);
    expect(screen.queryByTestId('hq-notification-line')).toBeNull();
  });

  it('shows its sender the read receipts', async () => {
    await openMessage('coach', MESSAGE);
    expect(screen.getByText('Read by 1 of 2')).toBeTruthy();
    // Who has read it, and when, opens when the sender asks.
    expect(screen.queryByText('Sample athlete')).toBeNull();
    await fireEvent.press(screen.getByText('Who has read it, and when'));
    expect(screen.getByText('Sample athlete')).toBeTruthy();
    expect(screen.getByText(/^✓ Read /)).toBeTruthy();
    // Read is done: green, not the club's colour.
    expect(colourOf(screen.getByText(/^✓ Read /))).toBe(Colors.positive);
    expect(Colors.positive).not.toBe(Colors.tint);
    expect(screen.getByText('Not read yet')).toBeTruthy();
    noTextBoxes();
  });

  it('never asks for receipts for an admin who didn’t send it', async () => {
    await openMessage('admin', MESSAGE, [{ read_at: null, for_children: null, for_child_names: null }]);
    expect(screen.queryByText(/^Read by/)).toBeNull();
    expect(rpcNames()).not.toContain('message_receipts');
  });

  it.each<[string, Who]>([
    ['athlete', 'athlete'],
    ['under-18 athlete', morePersonas.under18Athlete],
    ['guardian', 'guardian'],
    ['another coach', morePersonas.assistantCoach],
    ['committee member', 'committee'],
    ['physio', 'physio'],
    ['stood-down admin', 'stoodDownAdmin'],
  ])('shows a %s who got it the message, but not who else read it', async (_l, who) => {
    await openMessage(who, MESSAGE, [{ read_at: null, for_children: null, for_child_names: null }]);
    expect(screen.getByText('Training moves to 6pm on Thursday')).toBeTruthy();
    expect(screen.getByText('Sample coach')).toBeTruthy();
    expect(screen.queryByText(/^Read by/)).toBeNull();
    expect(screen.queryByText('Sample athlete')).toBeNull();
    expect(rpcNames()).not.toContain('message_receipts');
    noTextBoxes();
  });

  it('marks it read when opened', async () => {
    await openMessage('athlete', MESSAGE);
    expect((supabase.rpc as jest.Mock).mock.calls).toContainEqual([
      'mark_message_read',
      { p_message_id: 'msg-1' },
    ]);
  });

  it('lets anyone who got it report it as a concern', async () => {
    await openMessage(morePersonas.under18Athlete, MESSAGE);
    expect(screen.getByText('Report this message')).toBeTruthy();
  });

  it('reports the message itself, so the concern keeps a copy of it', async () => {
    const push = jest.spyOn(router, 'push').mockImplementation(() => {});
    try {
      await openMessage('athlete', MESSAGE);
      await fireEvent.press(screen.getByText('Report this message'));
      expect(push).toHaveBeenCalledWith({
        pathname: '/concern/new',
        params: { message: 'msg-1', context: expect.stringMatching(/^Message from Sample coach, /) },
      });
    } finally {
      push.mockRestore();
    }
  });

  it('tells a guardian which child their copy was for', async () => {
    await openMessage('guardian', MESSAGE, [
      { read_at: null, for_children: ['child-1'], for_child_names: ['Sample Child'] },
    ]);
    expect(screen.getByText('Copied to you as Sample Child’s parent or guardian')).toBeTruthy();
  });

  it('says so when the database doesn’t return it', async () => {
    await openMessage('athlete', null);
    expect(screen.getByText('This message isn’t available.')).toBeTruthy();
    expect(rpcNames()).not.toContain('mark_message_read');
  });
});

// ---------------------------------------------------------------------------
// A message that asks a question (20261120300000_message_questions.sql)

const QUESTION_MESSAGE: Message = { ...MESSAGE, body: 'Extra session Friday?', answer_options: ['Yes', 'No', 'Not sure'] };

function question(extra: Partial<MessageQuestion> = {}): MessageQuestion {
  return {
    options: ['Yes', 'No', 'Not sure'],
    closed: false,
    totals_shared: false,
    can_close: false,
    my_answer: null,
    my_answer_by_name: null,
    my_answer_by_parent: false,
    can_answer_myself: true,
    children: [],
    totals: null,
    answers: null,
    not_answered: null,
    ...extra,
  };
}

async function openQuestion(who: Who, q: MessageQuestion, rpcErrors: Record<string, string> = {}) {
  await openScreen(who, { 'messages/[id]': MessageScreen }, '/messages/msg-1', {
    messages: [QUESTION_MESSAGE],
    message_recipients: [{ read_at: null, for_children: null, for_child_names: null, answer: null }],
  }, {
    rpcs: { message_receipts: RECEIPTS, message_question: q },
    rpcErrors,
  });
}

const SENDER_VIEW = question({
  can_answer_myself: false,
  can_close: true,
  totals: [1, 1, 1],
  answers: [
    { profile_id: 'kai', name: 'Kai Senior', answer: 1, answered_by_name: 'Kai Senior', answered_by_parent: false, answered_at: '2026-11-20T06:00:00Z' },
    { profile_id: 'jordan', name: 'Jordan Junior', answer: 0, answered_by_name: 'Logan Parent', answered_by_parent: true, answered_at: '2026-11-20T06:05:00Z' },
    { profile_id: 'morgan', name: 'Morgan Coach', answer: 2, answered_by_name: 'Morgan Coach', answered_by_parent: false, answered_at: '2026-11-20T06:10:00Z' },
  ],
  not_answered: ['Emery Manager'],
});

describe('a message that asks a question', () => {
  it('offers its answers as one tap each, and nothing to type', async () => {
    await openQuestion(morePersonas.under18Athlete, question());
    expect(screen.getByText('Your answer')).toBeTruthy();
    for (const o of ['Yes', 'No', 'Not sure']) expect(screen.getByText(o)).toBeTruthy();
    noTextBoxes();
    await fireEvent.press(screen.getByText('No'));
    await settle();
    expect((supabase.rpc as jest.Mock).mock.calls).toContainEqual([
      'answer_message_question',
      { p_message_id: 'msg-1', p_answer: 1, p_for_child: null },
    ]);
  });

  it('shows a member their answer once given, with no way to change it', async () => {
    await openQuestion('athlete', question({ my_answer: 0, my_answer_by_name: 'Sample athlete' }));
    expect(screen.getByText('Your answer: Yes')).toBeTruthy();
    expect(screen.queryByText('No')).toBeNull();
  });

  it('tells a child when their parent answered for them', async () => {
    await openQuestion(morePersonas.under18Athlete, question({ my_answer: 0, my_answer_by_name: 'Logan Parent', my_answer_by_parent: true }));
    expect(screen.getByText('Your answer: Yes, answered by Logan Parent')).toBeTruthy();
  });

  it('shows members no names, and no totals unless shared', async () => {
    await openQuestion('athlete', question({ my_answer: 0 }));
    expect(screen.queryByText(/answered$/)).toBeNull();
    expect(screen.queryByText('Kai Senior')).toBeNull();
    expect(screen.queryByText('Close question')).toBeNull();
  });

  it('shows members the totals when the sender shares them, still without names', async () => {
    await openQuestion('athlete', question({ my_answer: 0, totals_shared: true, totals: [5, 2, 1] }));
    expect(screen.getByText('Totals for everyone it went to')).toBeTruthy();
    expect(screen.getByText('5 · 63%')).toBeTruthy();
    expect(screen.queryByText(/Not answered yet/)).toBeNull();
  });

  it('lets a parent answer for their child', async () => {
    await openQuestion('guardian', question({
      can_answer_myself: false,
      children: [{ id: 'child-1', name: 'Sample Child', answer: null, answered_by_name: null, answered_by_parent: false, answered_at: null }],
    }));
    expect(screen.queryByText('Your answer')).toBeNull();
    expect(screen.getByText('Answer for Sample Child')).toBeTruthy();
    await fireEvent.press(screen.getByText('Not sure'));
    await settle();
    expect((supabase.rpc as jest.Mock).mock.calls).toContainEqual([
      'answer_message_question',
      { p_message_id: 'msg-1', p_answer: 2, p_for_child: 'child-1' },
    ]);
  });

  it('shows a parent their child’s answer, who gave it and when', async () => {
    await openQuestion('guardian', question({
      can_answer_myself: false,
      children: [{ id: 'child-1', name: 'Sample Child', answer: 1, answered_by_name: 'Sample Child', answered_by_parent: false, answered_at: '2026-11-20T06:00:00Z' }],
    }));
    expect(screen.getByText('Sample Child: No')).toBeTruthy();
    expect(screen.getByText(/^Answered /)).toBeTruthy();
    expect(screen.queryByText('Answer for Sample Child')).toBeNull();
  });

  it('shows the sender every answer by name, Not sure first to follow up, and who hasn’t answered', async () => {
    await openQuestion('coach', SENDER_VIEW);
    expect(screen.getByText('3 answered')).toBeTruthy();
    expect(screen.getByText('Not sure (1): follow up')).toBeTruthy();
    expect(screen.getByText('Morgan Coach')).toBeTruthy();
    expect(screen.getByText('Jordan Junior (answered by Logan Parent)')).toBeTruthy();
    expect(screen.getByText('Not answered yet (1)')).toBeTruthy();
    expect(screen.getByText('Emery Manager')).toBeTruthy();
    const labels = screen.getAllByText(/^(Yes|No|Not sure) \(\d\)/).map((n) => n.props.children.join(''));
    expect(labels[0]).toMatch(/^Not sure/);
  });

  it('lets whoever may close it close it', async () => {
    await openQuestion('coach', SENDER_VIEW);
    await fireEvent.press(screen.getByText('Close question'));
    await settle();
    expect((supabase.rpc as jest.Mock).mock.calls).toContainEqual(['close_message_question', { p_message_id: 'msg-1' }]);
  });

  it('says when a question is closed and takes no more answers', async () => {
    await openQuestion('athlete', question({ closed: true }));
    expect(screen.getByText('Question (closed)')).toBeTruthy();
    expect(screen.getByText('You didn’t answer before it closed.')).toBeTruthy();
    expect(screen.queryByText('Not sure')).toBeNull();
  });

  it('shows the database’s refusal', async () => {
    await openQuestion('athlete', question(), { answer_message_question: 'This has already been answered' });
    await fireEvent.press(screen.getByText('Yes'));
    await settle();
    expect(screen.getByText('This has already been answered')).toBeTruthy();
  });

  it('asks nothing on a plain message', async () => {
    await openMessage('athlete', MESSAGE);
    expect(rpcNames()).not.toContain('message_question');
    expect(screen.queryByText('Question')).toBeNull();
  });

  it('tags a question in the inbox', async () => {
    await openList('athlete', [inboxRow({ message: QUESTION_MESSAGE, answer: null })]);
    expect(screen.getByText('Question: tap to answer')).toBeTruthy();
    expect(toneOf(screen.getByText('Question: tap to answer'))).toBe('attention');
  });
});

// ---------------------------------------------------------------------------
// Read controls: Mark all read, Hide read and Mark as unread. They change the
// member's own inbox only; the sender's receipt (read_at) is never sent from
// the app, so it can't be changed by them.

const READ_ROW = (id: string, body: string) =>
  inboxRow({
    read_at: '2026-10-17T09:00:00Z',
    unread: false,
    message: { ...MESSAGE, id, body },
  });

describe('read controls in the inbox', () => {
  const ALL_WHO_GET_MESSAGES: [string, Who][] = [...SENDERS, ...NOT_SENDERS.filter(([l]) => l !== 'guest')];

  it.each(ALL_WHO_GET_MESSAGES)('gives a %s Inbox, Archived and Mark all read', async (_l, who) => {
    await openList(who, [inboxRow(), READ_ROW('msg-3', 'Old news')]);
    expect(screen.getByText('Archived')).toBeTruthy();
    expect(screen.getByText('Mark all read')).toBeTruthy();
    expect(screen.getByText('1 unread')).toBeTruthy();
    expect(screen.getByText('Swipe left for More and Archive, or further to archive at once.')).toBeTruthy();
    expect(screen.queryByText('Hide read')).toBeNull();
    // And the way back from Archived.
    await fireEvent.press(screen.getByText('Archived'));
    await settle();
    expect(screen.getByText('Inbox')).toBeTruthy();
  });

  it('follows the member’s own unread mark over the first read time', async () => {
    await openList('athlete', [
      // Opened, then put back for later.
      inboxRow({ read_at: '2026-10-17T09:00:00Z', unread: true }),
      // Never opened, cleared with Mark all read.
      inboxRow({ read_at: null, unread: false, message: { ...MESSAGE, id: 'msg-3', body: 'Cleared' } }),
    ]);
    expect(screen.getAllByLabelText('Unread')).toHaveLength(1);
    expect(screen.getByText('1 unread')).toBeTruthy();
  });

  it('Mark all read clears every dot and asks the database to do the same', async () => {
    const inbox = [
      inboxRow(),
      inboxRow({ message: { ...MESSAGE, id: 'msg-3', body: 'Second' } }),
      READ_ROW('msg-4', 'Old news'),
    ];
    await openScreen('athlete', { 'messages/index': MessagesScreen }, '/messages', { message_recipients: inbox }, {
      rpcHandlers: {
        mark_inbox_read: () => {
          inbox.forEach((row) => (row.unread = false));
          return 2;
        },
      },
    });
    expect(screen.getAllByLabelText('Unread')).toHaveLength(2);
    await fireEvent.press(screen.getByText('Mark all read'));
    await settle();
    expect(rpcNames()).toContain('mark_inbox_read');
    expect(screen.queryAllByLabelText('Unread')).toHaveLength(0);
    expect(screen.getByText('All read')).toBeTruthy();
    expect(screen.queryByText('Mark all read')).toBeNull();
    // Nothing that would set a read receipt is called.
    expect(rpcNames()).not.toContain('mark_message_read');
  });

  it('hides Mark all read when nothing is unread', async () => {
    await openList('athlete', [READ_ROW('msg-3', 'Old news')]);
    expect(screen.queryByText('Mark all read')).toBeNull();
    expect(screen.getByText('All read')).toBeTruthy();
  });

  it('shows no controls in an empty inbox', async () => {
    await openList('athlete', []);
    expect(screen.queryByText('Mark all read')).toBeNull();
    expect(screen.queryByText('Swipe left for More and Archive, or further to archive at once.')).toBeNull();
  });

  it('keeps the read controls off the Sent list', async () => {
    await openList('coach');
    await fireEvent.press(screen.getByHintText('Shows only messages you sent'));
    await settle();
    expect(screen.queryByText('Mark all read')).toBeNull();
    expect(screen.queryByText('Swipe left for More and Archive, or further to archive at once.')).toBeNull();
    expect(
      screen.getByText(
        'Swipe left to archive, or further to archive at once. Everyone who got it keeps their copy.',
      ),
    ).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------
// Finding a message: the search box, the Unread and To answer filters, the day
// headings and older messages. All of them sift the member's own messages on
// their own phone; none of them asks the database for anything new.

describe('finding a message', () => {
  const NEWS = [
    inboxRow(),
    inboxRow({
      read_at: '2026-10-17T09:00:00Z',
      unread: false,
      message: { ...MESSAGE, id: 'msg-3', sender_name: 'Sample manager', body: 'Bus leaves at 7am sharp' },
    }),
  ];
  const search = () => screen.getByLabelText('Search messages');

  it.each<[string, Who]>([
    ['athlete', 'athlete'],
    ['under-18 athlete', morePersonas.under18Athlete],
    ['guardian', 'guardian'],
    ['coach', 'coach'],
    ['admin', 'admin'],
  ])('gives a %s a search box, which is a search box and nothing to write a message in', async (_l, who) => {
    await openList(who, NEWS);
    expect(search().props.role).toBe('searchbox');
    expect(search().props.placeholder).toBe('Search messages');
  });

  it('finds messages by their words, their sender or who they went to', async () => {
    await openList('athlete', NEWS);
    await fireEvent.changeText(search(), 'bus');
    expect(screen.getByText('Bus leaves at 7am sharp')).toBeTruthy();
    expect(screen.queryByText('Training moves to 6pm on Thursday')).toBeNull();
    await fireEvent.changeText(search(), 'sample COACH');
    expect(screen.getByText('Training moves to 6pm on Thursday')).toBeTruthy();
    expect(screen.queryByText('Bus leaves at 7am sharp')).toBeNull();
    await fireEvent.changeText(search(), TEAM.name);
    expect(screen.getByText('Training moves to 6pm on Thursday')).toBeTruthy();
    expect(screen.getByText('Bus leaves at 7am sharp')).toBeTruthy();
  });

  it('says so when nothing matches, and Clear search brings everything back', async () => {
    await openList('athlete', NEWS);
    await fireEvent.changeText(search(), 'zebra');
    expect(screen.getByText('Nothing found')).toBeTruthy();
    expect(screen.getByText(/^Nothing here matches “zebra”\./)).toBeTruthy();
    expect(screen.queryByText('Bus leaves at 7am sharp')).toBeNull();
    await fireEvent.press(screen.getByText('Clear search'));
    expect(screen.getByText('Bus leaves at 7am sharp')).toBeTruthy();
    expect(screen.getByText('Training moves to 6pm on Thursday')).toBeTruthy();
  });

  it('asks the database for nothing while searching', async () => {
    await openList('athlete', NEWS);
    const asked = (supabase.from as jest.Mock).mock.calls.length;
    const rpcs = rpcNames().length;
    await fireEvent.changeText(search(), 'bus');
    await settle();
    expect((supabase.from as jest.Mock).mock.calls).toHaveLength(asked);
    expect(rpcNames()).toHaveLength(rpcs);
  });

  it('starts the search again in each box, and searches what was sent and Archived too', async () => {
    await openList('coach', [...NEWS, ARCHIVED_ROW('msg-5', 'Kit order closed')]);
    await fireEvent.changeText(search(), 'water bottle');
    // What the member sent is found in the Inbox.
    expect(screen.getByText('Bring a water bottle')).toBeTruthy();
    await fireEvent.changeText(search(), 'cones');
    expect(screen.queryByText('Bring a water bottle')).toBeNull();
    expect(screen.getByText('Nothing found')).toBeTruthy();
    await fireEvent.press(screen.getByText('Archived'));
    await settle();
    expect(screen.getByLabelText('Search archived messages').props.value).toBe('');
    await fireEvent.changeText(screen.getByLabelText('Search archived messages'), 'kit');
    expect(screen.getByText('Kit order closed')).toBeTruthy();
  });

  it('shows only unread messages when the unread count is tapped, and everything when tapped again', async () => {
    await openList('athlete', NEWS);
    await fireEvent.press(screen.getByText('1 unread'));
    expect(screen.getByText('Training moves to 6pm on Thursday')).toBeTruthy();
    expect(screen.queryByText('Bus leaves at 7am sharp')).toBeNull();
    await fireEvent.press(screen.getByText('1 unread'));
    expect(screen.getByText('Bus leaves at 7am sharp')).toBeTruthy();
  });

  it('shows only questions still to answer when that count is tapped', async () => {
    await openList('athlete', [
      ...NEWS,
      inboxRow({ answer: null, message: { ...MESSAGE, id: 'msg-q', body: 'Extra session Friday?', answer_options: ['Yes', 'No'] } }),
      inboxRow({ answer: 0, message: { ...MESSAGE, id: 'msg-a', body: 'Carnival bus?', answer_options: ['Yes', 'No'] } }),
    ]);
    await fireEvent.press(screen.getByText('1 to answer'));
    expect(screen.getByText('Extra session Friday?')).toBeTruthy();
    expect(screen.queryByText('Carnival bus?')).toBeNull();
    expect(screen.queryByText('Bus leaves at 7am sharp')).toBeNull();
  });

  it('doesn’t count a parent’s copy of their child’s question as theirs to answer', async () => {
    await openList('guardian', [
      inboxRow({
        answer: null,
        for_children: ['child-1'],
        for_child_names: ['Sample Child'],
        message: { ...MESSAGE, answer_options: ['Yes', 'No'] },
      }),
    ]);
    expect(screen.queryByText(/to answer$/)).toBeNull();
  });

  it('lets go of the unread filter once everything is read', async () => {
    const inbox = [NEWS[0], NEWS[1]].map((row) => ({ ...row }));
    await openScreen('athlete', { 'messages/index': MessagesScreen }, '/messages', { message_recipients: inbox }, {
      rpcHandlers: {
        mark_inbox_read: () => {
          inbox.forEach((row) => (row.unread = false));
          return 1;
        },
      },
    });
    await fireEvent.press(screen.getByText('1 unread'));
    expect(screen.queryByText('Bus leaves at 7am sharp')).toBeNull();
    await fireEvent.press(screen.getByText('Mark all read'));
    await settle();
    // Nothing is unread any more, so the whole inbox shows again.
    expect(screen.getByText('All read')).toBeTruthy();
    expect(toneOf(screen.getByText('All read'))).toBe('done');
    expect(screen.getByText('Bus leaves at 7am sharp')).toBeTruthy();
    expect(screen.getByText('Training moves to 6pm on Thursday')).toBeTruthy();
  });

  it('puts the unread count on the way back to the Inbox, and reads it out with it', async () => {
    await openList('athlete', NEWS);
    expect(screen.getByLabelText('Archived')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Archived'));
    await settle();
    expect(within(screen.getByLabelText('Inbox, 1 unread')).getByText('1')).toBeTruthy();
  });

  // The polished Inbox (Matt, 9 December 2026): plain rows, one line of filters.
  describe('laid out as plain rows', () => {
    /** The nearest View above a node that lays its children out in a row. */
    const lineOf = (node: ReturnType<typeof screen.getByText>) => {
      let at = node.parent;
      while (at && (StyleSheet.flatten(at.props.style) as { flexDirection?: string } | undefined)?.flexDirection !== 'row') {
        at = at.parent;
      }
      return within(at as NonNullable<typeof at>);
    };

    it('keeps the filters to one line that slides sideways, with no All chip', async () => {
      await openList('coach');
      const lines = screen.container.queryAll((n) => n.props.horizontal === true);
      expect(lines).toHaveLength(1);
      const filters = within(lines[0]);
      expect(filters.getByText('1 unread')).toBeTruthy();
      expect(filters.getByHintText('Shows only messages you got')).toBeTruthy();
      expect(filters.getByHintText('Shows only messages you sent')).toBeTruthy();
      expect(screen.queryByHintText('Shows everything')).toBeNull();
    });

    it('shows everything again when a chosen kind is tapped a second time', async () => {
      await openList('coach');
      await fireEvent.press(screen.getByHintText('Shows only messages you sent'));
      expect(screen.queryByText('Training moves to 6pm on Thursday')).toBeNull();
      expect(screen.getByHintText('Shows only messages you sent').props.accessibilityState).toMatchObject({
        selected: true,
      });
      await fireEvent.press(screen.getByHintText('Shows only messages you sent'));
      expect(screen.getByText('Training moves to 6pm on Thursday')).toBeTruthy();
      expect(screen.getByText('Bring a water bottle')).toBeTruthy();
    });

    it('puts Mark all read on the first heading’s line', async () => {
      await openList('athlete', [
        inboxRow({ message: { ...MESSAGE, id: 'm-today', body: 'This morning', created_at: '2026-10-18T01:00:00Z' } }),
        inboxRow({ message: { ...MESSAGE, id: 'm-old', body: 'Weeks ago', created_at: '2026-10-01T07:00:00Z' } }),
      ]);
      expect(lineOf(screen.getByText('Today')).getByText('Mark all read')).toBeTruthy();
      expect(lineOf(screen.getByText('Earlier')).queryByText('Mark all read')).toBeNull();
    });

    it('puts who a message went to and what it says on the lines under the sender', async () => {
      await openList('athlete', NEWS);
      const row = lineOf(screen.getByText('Training moves to 6pm on Thursday'));
      expect(row.getByText(`To ${TEAM.name}`)).toBeTruthy();
    });

    it('tags a message Broadcast and what the member sent Sent, beside the name', async () => {
      await openList('coach');
      expect(lineOf(screen.getByText('Sample coach')).getByLabelText('Broadcast, no replies')).toBeTruthy();
      const sent = lineOf(screen.getByText('Bring a water bottle'));
      expect(sent.getByLabelText('Sent')).toBeTruthy();
      expect(sent.queryByLabelText('Broadcast, no replies')).toBeNull();
    });

    // Matt, 13 December 2026: only what a person sent is a Broadcast.
    it('tags what HQ sent by itself HQ notification, never Broadcast', async () => {
      await openList('admin', [
        inboxRow(),
        inboxRow({ message: NOTICE }),
      ]);
      const notice = lineOf(screen.getByText('Club safeguarding'));
      expect(notice.getByText('HQ notification')).toBeTruthy();
      expect(notice.getByLabelText('HQ notification, sent automatically by HQ')).toBeTruthy();
      expect(notice.queryByText('Broadcast')).toBeNull();
      // The coach's message is still a broadcast.
      expect(lineOf(screen.getByText('Sample coach')).getByLabelText('Broadcast, no replies')).toBeTruthy();
      expect(screen.getAllByTestId('broadcast-tag')).toHaveLength(1);
      expect(screen.getAllByTestId('hq-notification-tag')).toHaveLength(1);
    });

    it('heads Archived with its name, and offers the way back to the Inbox', async () => {
      await openList('athlete', [...NEWS, ARCHIVED_ROW('msg-5', 'Kit order closed')]);
      await fireEvent.press(screen.getByText('Archived'));
      await settle();
      expect(screen.getAllByRole('header').map((h) => h.props.children)).toEqual(['Messages', 'Archived']);
      expect(screen.getByText('Kit order closed')).toBeTruthy();
      await fireEvent.press(screen.getByText('Inbox'));
      await settle();
      expect(screen.queryByText('Kit order closed')).toBeNull();
    });

    it('keeps the way to Archived when the Inbox is empty, with nothing to search', async () => {
      await openList('athlete', [ARCHIVED_ROW('msg-5', 'Kit order closed')]);
      expect(screen.getByText('Your inbox is empty')).toBeTruthy();
      expect(screen.queryByLabelText('Search messages')).toBeNull();
      await fireEvent.press(screen.getByText('Archived'));
      await settle();
      expect(screen.getByText('Kit order closed')).toBeTruthy();
      expect(screen.getByLabelText('Search archived messages')).toBeTruthy();
    });
  });

  it('heads a longer inbox with the days: Today, Yesterday, Earlier', async () => {
    // Today is Sunday 18 October 2026.
    await openList('athlete', [
      inboxRow({ message: { ...MESSAGE, id: 'm-today', body: 'This morning', created_at: '2026-10-18T01:00:00Z' } }),
      inboxRow({ message: { ...MESSAGE, id: 'm-yesterday', body: 'Last night', created_at: '2026-10-17T07:00:00Z' } }),
      inboxRow({ message: { ...MESSAGE, id: 'm-old', body: 'Weeks ago', created_at: '2026-10-01T07:00:00Z' } }),
    ]);
    const headings = screen.getAllByRole('header').map((h) => h.props.children);
    expect(headings).toEqual(['Messages', 'Today', 'Yesterday', 'Earlier']);
  });

  it('gives an inbox from one day no day heading', async () => {
    await openList('athlete', NEWS);
    expect(screen.getAllByRole('header').map((h) => h.props.children)).toEqual(['Messages']);
  });

  it('shows the sender’s initials beside each message: letters, not a picture, and not read out', async () => {
    await openList('athlete', [NEWS[0], inboxRow({ message: { ...MESSAGE, id: 'msg-club', sender_name: null } })]);
    const circles = screen.getAllByTestId('monogram', { includeHiddenElements: true });
    expect(circles).toHaveLength(2);
    expect(within(circles[0]).getByText('SC', { includeHiddenElements: true })).toBeTruthy();
    // The club itself has an icon, not initials.
    expect(within(circles[1]).queryByText('C', { includeHiddenElements: true })).toBeNull();
    for (const circle of circles) {
      expect(circle.props.accessible).toBe(false);
      expect(circle.props['aria-hidden']).toBe(true);
      expect(circle.props.onPress).toBeUndefined();
    }
    expect(screen.container.queryAll((n) => n.type === 'Image')).toHaveLength(0);
  });

  it('shows an unread sender in bold, and a read one stepped back', async () => {
    await openList('athlete', NEWS);
    const family = (text: string) =>
      (StyleSheet.flatten(screen.getByText(text).props.style) as { fontFamily?: string }).fontFamily;
    expect(family('Sample coach')).toBe(BrandFonts.bold);
    expect(family('Sample manager')).toBe(BrandFonts.regular);
  });

  describe('older messages', () => {
    const hundred = (from: number) =>
      Array.from({ length: 100 }, (_x, i) =>
        READ_ROW(`old-${from + i}`, `Message number ${from + i}`),
      );

    it('offers older messages when a full page came back, and asks for the next hundred', async () => {
      const limits: unknown[] = [];
      await openScreen('athlete', { 'messages/index': MessagesScreen }, '/messages', {}, {
        tableHandlers: {
          message_recipients: (q) => {
            const limit = q.calls.find((c) => c.method === 'limit')?.args[0] as number;
            // The inbox asks for copies that aren't archived; Archived for the rest.
            const archived = q.calls.some((c) => c.method === 'not');
            if (archived) return [];
            limits.push(limit);
            return limit > 100 ? [...hundred(0), ...hundred(100).slice(0, 20)] : hundred(0);
          },
        },
      });
      expect(limits).toEqual([100]);
      await fireEvent.press(screen.getByText('Show older messages'));
      await settle();
      expect(limits).toEqual([100, 200]);
      expect(screen.getByText('Message number 119')).toBeTruthy();
      // Fewer than asked for came back: that is all of them.
      expect(screen.queryByText('Show older messages')).toBeNull();
    });

    it('doesn’t offer older messages when the whole inbox fits', async () => {
      await openList('athlete', NEWS);
      expect(screen.queryByText('Show older messages')).toBeNull();
    });
  });

  it('marks a sent message everyone has read as done, and one still being read quietly', async () => {
    await openScreen('coach', { 'messages/index': MessagesScreen }, '/messages', { message_recipients: [] }, {
      rpcs: {
        my_sent_messages: [SENT[0], { ...SENT[0], id: 'msg-all', body: 'All read', read_count: 12 }],
      },
    });
    expect(toneOf(screen.getByText('Read by 12 of 12'))).toBe('done');
    expect(toneOf(screen.getByText('Read by 9 of 12'))).toBe('plain');
  });
});

// ---------------------------------------------------------------------------
// New message floats over the foot of the list (Screen's `floating`), for the
// members who can send.

describe('the New message button', () => {
  /** The view the button floats in: over the list, letting touches through around it. */
  function floating() {
    let node = screen.getByText('New message');
    while (node.parent && node.props.pointerEvents !== 'box-none') node = node.parent as typeof node;
    return node;
  }

  /** Tells the screen the keyboard came up or went away, as the phone does. */
  async function keyboard(listening: jest.SpyInstance, event: 'Show' | 'Hide') {
    const calls = listening.mock.calls as unknown as [string, (e: object) => void][];
    const listeners = calls.filter(([name]) => name.endsWith(event));
    expect(listeners.length).toBeGreaterThan(0);
    await act(async () => {
      for (const [, listener] of listeners) listener({ endCoordinates: { height: 300 } });
    });
  }

  it('floats over the list, outside what scrolls, and opens New message', async () => {
    const push = jest.spyOn(router, 'push').mockImplementation(() => {});
    try {
      await openList('coach');
      expect(floating().props.pointerEvents).toBe('box-none');
      expect(StyleSheet.flatten(floating().props.style)).toMatchObject({ position: 'absolute' });
      // Not inside the scrolling list.
      let node = floating();
      while (node.parent) {
        node = node.parent as typeof node;
        expect(node.type).not.toBe('RCTScrollView');
      }
      await fireEvent.press(screen.getByText('New message'));
      expect(push).toHaveBeenCalledWith('/messages/new');
    } finally {
      push.mockRestore();
    }
  });

  it('stays on Archived and the Inbox', async () => {
    await openList('coach');
    for (const box of ['Archived', 'Inbox']) {
      await fireEvent.press(screen.getByText(box));
      await settle();
      expect(screen.getByText('New message')).toBeTruthy();
    }
  });

  it('steps aside while the keyboard is up, so it never covers what is being searched for', async () => {
    const listening = jest.spyOn(Keyboard, 'addListener');
    try {
      await openList('coach');
      await keyboard(listening, 'Show');
      expect(screen.queryByText('New message')).toBeNull();
      await keyboard(listening, 'Hide');
      expect(screen.getByText('New message')).toBeTruthy();
    } finally {
      listening.mockRestore();
    }
  });
});

// ---------------------------------------------------------------------------
// Read receipts on an open message: whoever hasn't read it comes first.

describe('read receipts', () => {
  async function openWithReceipts(receipts: MessageReceipt[]) {
    await openScreen('coach', { 'messages/[id]': MessageScreen }, '/messages/msg-1', {
      messages: [MESSAGE],
      message_recipients: [],
    }, {
      rpcs: { message_receipts: receipts },
    });
  }
  const people = (count: number, read: number): MessageReceipt[] =>
    Array.from({ length: count }, (_x, i) => ({
      profile_id: `p-${i}`,
      full_name: `Member ${i + 1}`,
      read_at: i < read ? '2026-10-17T08:00:00Z' : null,
    }));

  it('leads with who hasn’t read it, by name, then who has when asked', async () => {
    await openWithReceipts(RECEIPTS);
    await fireEvent.press(screen.getByText('Who has read it, and when'));
    const order = screen
      .getAllByText(/^(Read by 1 of 2|Not read yet|Sample Child|Who has read it, and when|Sample athlete)$/)
      .map((n) => [n.props.children].flat().join(''));
    expect(order).toEqual([
      'Read by 1 of 2',
      'Not read yet',
      'Sample Child',
      'Who has read it, and when',
      'Sample athlete',
    ]);
  });

  it('leaves out the Not read yet line once everyone has read it', async () => {
    await openWithReceipts(people(3, 3));
    expect(screen.getByText('Read by 3 of 3')).toBeTruthy();
    expect(screen.queryByText('Not read yet')).toBeNull();
    await fireEvent.press(screen.getByText('Who has read it, and when'));
    expect(screen.getByText('Member 3')).toBeTruthy();
  });

  it('offers no list of readers while nobody has read it', async () => {
    await openWithReceipts(people(3, 0));
    expect(screen.getByText('Read by 0 of 3')).toBeTruthy();
    expect(screen.getByText('Member 1, Member 2, Member 3')).toBeTruthy();
    expect(screen.queryByText('Who has read it, and when')).toBeNull();
  });

  it('folds the readers away, however few, and keeps who hasn’t read it in view', async () => {
    await openWithReceipts(people(20, 15));
    expect(screen.getByText('Read by 15 of 20')).toBeTruthy();
    // Everyone still to read it, on one line of names.
    expect(screen.getByText('Member 16, Member 17, Member 18, Member 19, Member 20')).toBeTruthy();
    expect(screen.queryByText('Member 1')).toBeNull();
    const readers = () => screen.getByRole('button', { name: 'Who has read it, and when' });
    expect(readers().props.accessibilityState).toEqual({ expanded: false });
    await fireEvent.press(readers());
    expect(screen.getByText('Member 1')).toBeTruthy();
    expect(screen.getByText('Member 15')).toBeTruthy();
    expect(screen.getAllByText(/^✓ Read /)).toHaveLength(15);
    // And closes again.
    await fireEvent.press(readers());
    expect(screen.queryByText('Member 1')).toBeNull();
  });

  it('gives the sender Archive for their own Inbox, and no read controls, which are for copies', async () => {
    await openWithReceipts(RECEIPTS);
    expect(screen.getByLabelText('Archive')).toBeTruthy();
    expect(screen.queryByLabelText('Mark as unread')).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Archive. Swiping left (or the card's Archive action, for screen readers)
// moves the member's own copy to Archived; nothing is deleted and nobody
// else's copy changes. A sender archives what they sent in their own Inbox
// only (Matt, 1 December 2026: "Allow author to archive").

const ARCHIVED_ROW = (id: string, body: string) =>
  inboxRow({
    read_at: null,
    unread: false,
    archived_at: '2026-10-18T09:00:00Z',
    message: { ...MESSAGE, id, body },
  });

/** Runs a card's screen-reader action, such as "Archive". */
async function cardAction(text: string, action: string) {
  let node = screen.getByText(text);
  while (node && !node.props.accessibilityActions) node = node.parent as typeof node;
  await fireEvent(node, 'accessibilityAction', { nativeEvent: { actionName: action } });
  await settle();
}

describe('archiving messages', () => {
  it('keeps archived copies out of the inbox and shows them under Archived', async () => {
    await openList('athlete', [inboxRow(), ARCHIVED_ROW('msg-5', 'Kit order closed')]);
    expect(screen.getByText('Training moves to 6pm on Thursday')).toBeTruthy();
    expect(screen.queryByText('Kit order closed')).toBeNull();
    await fireEvent.press(screen.getByText('Archived'));
    await settle();
    expect(screen.getByText('Kit order closed')).toBeTruthy();
    expect(screen.queryByText('Training moves to 6pm on Thursday')).toBeNull();
    expect(screen.getByText(/Swipe left to move a message or group back to your inbox./)).toBeTruthy();
  });

  it('archives a message from its card, and asks the database to move only this copy', async () => {
    await openList(morePersonas.under18Athlete, [inboxRow(), READ_ROW('msg-3', 'Old news')]);
    await cardAction('Training moves to 6pm on Thursday', 'Archive');
    expect((supabase.rpc as jest.Mock).mock.calls).toContainEqual(['archive_message', { p_message_id: 'msg-1' }]);
    expect(screen.queryByText('Training moves to 6pm on Thursday')).toBeNull();
    expect(screen.getByText('Moved to Archived')).toBeTruthy();
    expect(screen.getByText('All read')).toBeTruthy();
    // Archiving never records the message as opened.
    expect(rpcNames()).not.toContain('mark_message_read');
    // There is no delete.
    expect(rpcNames().some((n) => /delete/.test(n))).toBe(false);
    await fireEvent.press(screen.getByText('Archived'));
    await settle();
    expect(screen.getByText('Training moves to 6pm on Thursday')).toBeTruthy();
  });

  it('Undo puts it straight back', async () => {
    await openList('athlete', [inboxRow()]);
    await cardAction('Training moves to 6pm on Thursday', 'Archive');
    await fireEvent.press(screen.getByText('Undo'));
    await settle();
    expect((supabase.rpc as jest.Mock).mock.calls).toContainEqual([
      'move_message_to_inbox',
      { p_message_id: 'msg-1' },
    ]);
    expect(screen.getByText('Training moves to 6pm on Thursday')).toBeTruthy();
    expect(screen.queryByText('Moved to Archived')).toBeNull();
  });

  it('moves an archived message back to the inbox', async () => {
    await openList('guardian', [ARCHIVED_ROW('msg-5', 'Kit order closed')]);
    await fireEvent.press(screen.getByText('Archived'));
    await settle();
    await cardAction('Kit order closed', 'Move to inbox');
    expect((supabase.rpc as jest.Mock).mock.calls).toContainEqual([
      'move_message_to_inbox',
      { p_message_id: 'msg-5' },
    ]);
    expect(screen.getByText('Nothing archived')).toBeTruthy();
    expect(
      screen.getByText(
        'Swipe a message or a group to the left in your inbox to archive it. Archiving tidies it away; nothing is deleted.',
      ),
    ).toBeTruthy();
    await fireEvent.press(screen.getByText('Inbox'));
    await settle();
    expect(screen.getByText('Kit order closed')).toBeTruthy();
  });

  it.each(SENDERS)('lets a %s archive what they sent, and asks the database to move only theirs', async (_l, who) => {
    await openList(who, []);
    await cardAction('Bring a water bottle', 'Archive');
    expect((supabase.rpc as jest.Mock).mock.calls).toContainEqual([
      'archive_sent_message',
      { p_message_id: 'msg-2' },
    ]);
    // It isn't a copy of theirs: the recipients' archive is never touched, and nothing is deleted.
    expect(rpcNames()).not.toContain('archive_message');
    expect(rpcNames().some((n) => /delete/.test(n))).toBe(false);
    expect(screen.queryByText('Bring a water bottle')).toBeNull();
    expect(screen.getByText('Moved to Archived')).toBeTruthy();
    await fireEvent.press(screen.getByText('Archived'));
    await settle();
    expect(screen.getByText('Bring a water bottle')).toBeTruthy();
    // Archived still shows how many read it.
    expect(screen.getByText('Read by 9 of 12')).toBeTruthy();
  });

  it('Undo puts what the member sent straight back', async () => {
    await openList('coach', []);
    await cardAction('Bring a water bottle', 'Archive');
    await fireEvent.press(screen.getByText('Undo'));
    await settle();
    expect((supabase.rpc as jest.Mock).mock.calls).toContainEqual([
      'move_sent_message_to_inbox',
      { p_message_id: 'msg-2' },
    ]);
    expect(screen.getByText('Bring a water bottle')).toBeTruthy();
    expect(screen.queryByText('Moved to Archived')).toBeNull();
  });

  it('lists what the member sent and archived under Archived, and moves it back', async () => {
    await openScreen('manager', { 'messages/index': MessagesScreen }, '/messages', { message_recipients: [] }, {
      rpcs: {
        my_sent_messages: [],
        my_archived_sent_messages: [{ ...SENT[0], archived_at: '2026-10-18T09:00:00Z' }],
      },
    });
    expect(screen.queryByText('Bring a water bottle')).toBeNull();
    expect((supabase.rpc as jest.Mock).mock.calls).toContainEqual([
      'my_archived_sent_messages',
      { p_limit: 100 },
    ]);
    await fireEvent.press(screen.getByText('Archived'));
    await settle();
    expect(screen.getByText('Bring a water bottle')).toBeTruthy();
    expect(screen.getByText('Read by 9 of 12')).toBeTruthy();
    expect(screen.getByText(/Messages you sent and archived still show their answers/)).toBeTruthy();
    await cardAction('Bring a water bottle', 'Move to inbox');
    expect((supabase.rpc as jest.Mock).mock.calls).toContainEqual([
      'move_sent_message_to_inbox',
      { p_message_id: 'msg-2' },
    ]);
    expect(screen.getByText('Nothing archived')).toBeTruthy();
    await fireEvent.press(screen.getByText('Inbox'));
    await settle();
    expect(screen.getByText('Bring a water bottle')).toBeTruthy();
  });

  it('finds what the member sent and archived with the Archived search', async () => {
    await openScreen('coach', { 'messages/index': MessagesScreen }, '/messages', { message_recipients: [] }, {
      rpcs: {
        my_sent_messages: [],
        my_archived_sent_messages: [{ ...SENT[0], archived_at: '2026-10-18T09:00:00Z' }],
      },
    });
    await fireEvent.press(screen.getByText('Archived'));
    await settle();
    await fireEvent.changeText(screen.getByLabelText('Search archived messages'), 'water');
    expect(screen.getByText('Bring a water bottle')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Search archived messages'), 'zebra');
    expect(screen.queryByText('Bring a water bottle')).toBeNull();
  });
});

describe('archive on an open message', () => {
  it('archives the member’s copy after the open is recorded, then goes back', async () => {
    const back = jest.spyOn(router, 'back').mockImplementation(() => {});
    const canGoBack = jest.spyOn(router, 'canGoBack').mockReturnValue(true);
    try {
      await openMessage('athlete', MESSAGE, [{ read_at: null, for_children: null, for_child_names: null }]);
      await fireEvent.press(screen.getByLabelText('Archive'));
      await settle();
      const calls = (supabase.rpc as jest.Mock).mock.calls as [string, unknown][];
      const read = calls.findIndex(([n]) => n === 'mark_message_read');
      const archived = calls.findIndex(([n]) => n === 'archive_message');
      expect(read).toBeGreaterThanOrEqual(0);
      expect(archived).toBeGreaterThan(read);
      expect(calls[archived]).toEqual(['archive_message', { p_message_id: 'msg-1' }]);
      expect(back).toHaveBeenCalled();
    } finally {
      back.mockRestore();
      canGoBack.mockRestore();
    }
  });

  it('offers Move to inbox on an archived message', async () => {
    await openMessage('athlete', MESSAGE, [
      { read_at: null, archived_at: '2026-10-18T09:00:00Z', for_children: null, for_child_names: null },
    ]);
    expect(screen.queryByLabelText('Archive')).toBeNull();
    await fireEvent.press(screen.getByLabelText('Move to inbox'));
    await settle();
    expect((supabase.rpc as jest.Mock).mock.calls).toContainEqual([
      'move_message_to_inbox',
      { p_message_id: 'msg-1' },
    ]);
  });

  it('lets the sender, who has no copy, archive it from their own Inbox', async () => {
    const back = jest.spyOn(router, 'back').mockImplementation(() => {});
    const canGoBack = jest.spyOn(router, 'canGoBack').mockReturnValue(true);
    try {
      await openMessage('coach', MESSAGE);
      expect((supabase.rpc as jest.Mock).mock.calls).toContainEqual([
        'sent_message_archived',
        { p_message_id: 'msg-1' },
      ]);
      expect(screen.queryByLabelText('Mark as unread')).toBeNull();
      await fireEvent.press(screen.getByLabelText('Archive'));
      await settle();
      expect((supabase.rpc as jest.Mock).mock.calls).toContainEqual([
        'archive_sent_message',
        { p_message_id: 'msg-1' },
      ]);
      expect(rpcNames()).not.toContain('archive_message');
      expect(back).toHaveBeenCalled();
    } finally {
      back.mockRestore();
      canGoBack.mockRestore();
    }
  });

  it('offers the sender Move to inbox on what they archived, and still shows who read it', async () => {
    await openScreen('coach', { 'messages/[id]': MessageScreen }, '/messages/msg-1', {
      messages: [MESSAGE],
      message_recipients: [],
    }, {
      rpcs: { message_receipts: RECEIPTS, sent_message_archived: true },
    });
    expect(screen.queryByLabelText('Archive')).toBeNull();
    expect(screen.getByText('Read by 1 of 2')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Move to inbox'));
    await settle();
    expect((supabase.rpc as jest.Mock).mock.calls).toContainEqual([
      'move_sent_message_to_inbox',
      { p_message_id: 'msg-1' },
    ]);
  });

  it('offers no sender archive on a chat group post, which lives in its group', async () => {
    await openMessage('coach', { ...MESSAGE, audience: 'chat' });
    expect(rpcNames()).not.toContain('sent_message_archived');
    expect(screen.queryByLabelText('Archive')).toBeNull();
  });

  it('offers no sender archive to someone who didn’t send it and has no copy', async () => {
    await openMessage('admin', MESSAGE);
    expect(rpcNames()).not.toContain('sent_message_archived');
    expect(screen.queryByLabelText('Archive')).toBeNull();
    expect(screen.queryByLabelText('Move to inbox')).toBeNull();
  });
});

describe('mark as unread on an open message', () => {
  const OWN_COPY = [{ read_at: '2026-10-17T09:00:00Z', unread: false, for_children: null, for_child_names: null }];

  it.each<[string, Who]>([
    ['athlete', 'athlete'],
    ['under-18 athlete', morePersonas.under18Athlete],
    ['guardian', 'guardian'],
    ['coach who got it', 'coach'],
    ['physio', 'physio'],
  ])('lets a %s who got it put it back as unread', async (_l, who) => {
    await openMessage(who, MESSAGE, OWN_COPY);
    expect(screen.getByLabelText('Mark as unread')).toBeTruthy();
  });

  it('isn’t offered to the sender or an admin who has no copy', async () => {
    await openMessage('coach', MESSAGE);
    expect(screen.queryByLabelText('Mark as unread')).toBeNull();
    await openMessage('admin', MESSAGE);
    expect(screen.queryByLabelText('Mark as unread')).toBeNull();
  });

  it('marks it unread after the open is recorded, then goes back to the inbox', async () => {
    const back = jest.spyOn(router, 'back').mockImplementation(() => {});
    const canGoBack = jest.spyOn(router, 'canGoBack').mockReturnValue(true);
    try {
      await openMessage('athlete', MESSAGE, OWN_COPY);
      await fireEvent.press(screen.getByLabelText('Mark as unread'));
      await settle();
      const calls = (supabase.rpc as jest.Mock).mock.calls as [string, unknown][];
      const read = calls.findIndex(([n]) => n === 'mark_message_read');
      const unread = calls.findIndex(([n]) => n === 'mark_message_unread');
      expect(unread).toBeGreaterThan(read);
      expect(read).toBeGreaterThanOrEqual(0);
      expect(calls[unread]).toEqual(['mark_message_unread', { p_message_id: 'msg-1' }]);
      expect(back).toHaveBeenCalled();
    } finally {
      back.mockRestore();
      canGoBack.mockRestore();
    }
  });

  it('opens the inbox when there is nothing to go back to', async () => {
    const replace = jest.spyOn(router, 'replace').mockImplementation(() => {});
    const canGoBack = jest.spyOn(router, 'canGoBack').mockReturnValue(false);
    try {
      await openMessage('athlete', MESSAGE, OWN_COPY);
      await fireEvent.press(screen.getByLabelText('Mark as unread'));
      await settle();
      expect(replace).toHaveBeenCalledWith('/messages');
    } finally {
      replace.mockRestore();
      canGoBack.mockRestore();
    }
  });
});

// ---------------------------------------------------------------------------
// On a tablet: a message opens beside the list

describe('the messages list on a tablet', () => {
  onATablet();

  let push: jest.SpyInstance;
  let back: jest.SpyInstance;
  beforeEach(() => {
    push = jest.spyOn(router, 'push').mockImplementation(() => {});
    back = jest.spyOn(router, 'back').mockImplementation(() => {});
  });
  afterEach(() => {
    push.mockRestore();
    back.mockRestore();
  });

  const SECOND: Message = { ...MESSAGE, id: 'msg-3', body: 'Bibs are in the blue bag' };

  /** How many times the Messages tab's unread count was asked for. */
  let counts = 0;

  /** A backend that keeps what the member does to their own copies, as the database does. */
  async function open(who: Who, Screen: ComponentType = MessagesScreen) {
    counts = 0;
    const copies: (InboxMessage & { archived_at?: string | null })[] = [
      inboxRow(),
      inboxRow({ message: SECOND }),
    ];
    const copyOf = (id: unknown) => copies.find((c) => c.message.id === id);
    const change = (id: unknown, changes: Partial<InboxMessage> & { archived_at?: string | null }) =>
      Object.assign(copyOf(id) ?? {}, changes);
    await openScreen(who, { 'messages/index': Screen }, '/messages', {}, {
      rpcs: { my_sent_messages: SENT, message_receipts: RECEIPTS },
      tableHandlers: {
        // The list asks for the member's copies, a message's screen for one message and its copy.
        messages: (q) => [MESSAGE, SECOND, { ...MESSAGE, ...SENT[0], sender_id: 'coach' }].filter((m) => m.id === q.eq('id')),
        message_recipients: (q) => {
          if (q.eq('unread') === true) {
            counts += 1;
            return copies.filter((c) => c.unread ?? !c.read_at);
          }
          return q.eq('message_id') ? copies.filter((c) => c.message.id === q.eq('message_id')) : copies;
        },
      },
      rpcHandlers: {
        mark_message_read: (args) => change(args.p_message_id, { read_at: '2026-10-18T02:00:00Z', unread: false }),
        mark_message_unread: (args) => change(args.p_message_id, { unread: true }),
        archive_message: (args) => change(args.p_message_id, { archived_at: '2026-10-18T02:00:00Z' }),
      },
    });
  }
  const beside = () => within(screen.getByTestId('detail-pane'));
  const list = () => within(screen.getByTestId('list-pane'));
  const calls = (name: string) =>
    ((supabase.rpc as jest.Mock).mock.calls as [string, unknown][]).filter(([n]) => n === name);
  const tap = async (text: string) => {
    await fireEvent.press(list().getByText(text));
    await settle();
  };

  it.each<[string, Who]>([
    ['athlete', 'athlete'],
    ['under-18 athlete', morePersonas.under18Athlete],
    ['guardian', 'guardian'],
    ['coach', 'coach'],
    ['admin', 'admin'],
  ])('opens nothing for a %s, and marks nothing read, until a message is tapped', async (_l, who) => {
    await open(who);
    expect(beside().getByText('Choose a message to read it here.')).toBeTruthy();
    expect(list().getAllByLabelText('Unread')).toHaveLength(2);
    expect(calls('mark_message_read')).toHaveLength(0);
  });

  it('opens the tapped message beside the list, and marks that one read', async () => {
    await open('athlete');
    await tap('Bibs are in the blue bag');
    expect(push).not.toHaveBeenCalled();
    expect(beside().getByText('Bibs are in the blue bag')).toBeTruthy();
    expect(beside().getByLabelText('Mark as unread')).toBeTruthy();
    expect(calls('mark_message_read')).toEqual([['mark_message_read', { p_message_id: 'msg-3' }]]);
    // The list beside it drops that message's unread dot, and keeps the other's.
    expect(list().getAllByLabelText('Unread')).toHaveLength(1);
    expect(list().getByText('1 unread')).toBeTruthy();
    expect(list().getByText('Training moves to 6pm on Thursday')).toBeTruthy();
  });

  it.each<[string, string]>([
    ['read', 'Bibs are in the blue bag'],
    ['archived', 'Archive'],
    ['marked unread', 'Mark as unread'],
  ])('counts the tab’s unread messages again when a message beside the list is %s', async (_l, press) => {
    // With what the tabs share around the screen, as in the app.
    await open('athlete', inTabs(MessagesScreen));
    if (press !== 'Bibs are in the blue bag') await tap('Bibs are in the blue bag');
    const before = counts;
    // Archive and Mark as unread are icons at the top of the open message, named for screen readers.
    await fireEvent.press(
      press === 'Bibs are in the blue bag' ? list().getByText(press) : beside().getByLabelText(press),
    );
    await settle();
    expect(counts).toBeGreaterThan(before);
  });

  it('loads an open message once, not again each time the list reloads', async () => {
    await open('athlete');
    await tap('Bibs are in the blue bag');
    await settle();
    expect(calls('mark_message_read')).toHaveLength(1);
  });

  it.each<[string, Who]>([
    ['athlete', 'athlete'],
    ['under-18 athlete', morePersonas.under18Athlete],
    ['guardian', 'guardian'],
  ])('gives a %s no way to write back beside the list, and a way to report the message', async (_l, who) => {
    await open(who);
    await tap('Training moves to 6pm on Thursday');
    expect(screen.getByTestId('detail-pane').queryAll((n) => n.type === 'TextInput')).toHaveLength(0);
    expect(beside().queryByText(/^Reply/)).toBeNull();
    expect(beside().getByText('Report this message')).toBeTruthy();
    // Read receipts are the sender's alone.
    expect(calls('message_receipts')).toHaveLength(0);
  });

  it('archives the open message: it closes, and leaves the inbox beside it', async () => {
    await open('athlete');
    await tap('Bibs are in the blue bag');
    await fireEvent.press(beside().getByLabelText('Archive'));
    await settle();
    expect(calls('archive_message')).toEqual([['archive_message', { p_message_id: 'msg-3' }]]);
    expect(beside().getByText('Choose a message to read it here.')).toBeTruthy();
    expect(list().queryByText('Bibs are in the blue bag')).toBeNull();
    expect(list().getByText('Training moves to 6pm on Thursday')).toBeTruthy();
    // The list is still the screen being looked at.
    expect(back).not.toHaveBeenCalled();
  });

  it('marks the open message unread: it closes, and its dot is back in the list', async () => {
    await open('athlete');
    await tap('Bibs are in the blue bag');
    expect(list().getAllByLabelText('Unread')).toHaveLength(1);
    await fireEvent.press(beside().getByLabelText('Mark as unread'));
    await settle();
    expect(calls('mark_message_unread')).toEqual([['mark_message_unread', { p_message_id: 'msg-3' }]]);
    expect(beside().getByText('Choose a message to read it here.')).toBeTruthy();
    expect(list().getAllByLabelText('Unread')).toHaveLength(2);
    expect(back).not.toHaveBeenCalled();
  });

  it('opens a message its sender sent beside the list, with who has read it', async () => {
    await open('coach');
    await tap('Bring a water bottle');
    expect(push).not.toHaveBeenCalled();
    expect(beside().getByText('Read by 1 of 2')).toBeTruthy();
    expect(beside().getByText('Not read yet')).toBeTruthy();
  });

  it('keeps the open message while another box is looked at, until it is closed', async () => {
    await open('coach');
    await tap('Training moves to 6pm on Thursday');
    await tap('Archived');
    expect(beside().getByText('Training moves to 6pm on Thursday')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText(/^Close /));
    await settle();
    expect(beside().getByText('Choose a message to read it here.')).toBeTruthy();
  });
});

describe('the messages list on a phone', () => {
  it('opens a message on its own screen', async () => {
    const push = jest.spyOn(router, 'push').mockImplementation(() => {});
    try {
      await openList('athlete');
      expect(screen.queryByTestId('list-detail')).toBeNull();
      await fireEvent.press(screen.getByText('Training moves to 6pm on Thursday'));
      expect(push).toHaveBeenCalledWith({ pathname: '/messages/[id]', params: { id: 'msg-1' } });
      expect(rpcNames()).not.toContain('mark_message_read');
    } finally {
      push.mockRestore();
    }
  });
});

// ---------------------------------------------------------------------------
// Emoji pictures (UI-13)

describe('senders’ emoji pictures', () => {
  beforeEach(() => forgetPictureEmojis());

  it('shows a sender’s emoji in place of their initials in the inbox, bigger and with no circle', async () => {
    await openList('athlete', [inboxRow()], { member_picture_emojis: [{ id: 'coach', emoji: '🔥' }] });
    const picture = screen.getByTestId('monogram-emoji', { includeHiddenElements: true });
    expect(StyleSheet.flatten(picture.props.style)).not.toHaveProperty('borderRadius');
    expect(StyleSheet.flatten(picture.props.style)).not.toHaveProperty('backgroundColor');
    const emoji = within(picture).getByText('🔥', { includeHiddenElements: true });
    const { width } = StyleSheet.flatten(picture.props.style) as { width: number };
    expect((StyleSheet.flatten(emoji.props.style) as { fontSize: number }).fontSize).toBeGreaterThan(width * 0.8);
    expect(screen.getByText('🔥', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByText('SC', { includeHiddenElements: true })).toBeNull();
    // Asked once for the senders on screen, by id.
    const asks = (supabase.rpc as jest.Mock).mock.calls.filter(([name]) => name === 'member_picture_emojis');
    expect(asks).toHaveLength(1);
    expect(asks[0][1]).toEqual({ p_ids: ['coach'] });
  });

  it('keeps the initials when the sender has none', async () => {
    await openList('athlete', [inboxRow()], { member_picture_emojis: [] });
    expect(screen.queryByTestId('monogram-emoji', { includeHiddenElements: true })).toBeNull();
    expect(screen.getByText('SC', { includeHiddenElements: true })).toBeTruthy();
  });

  it('shows the club’s logo for a sender who picked it', async () => {
    setClubLogo('https://example.test/logo.png');
    await openList('athlete', [inboxRow()], { member_picture_emojis: [{ id: 'coach', emoji: 'club' }] });
    const logo = screen.getByTestId('picture-club-logo', { includeHiddenElements: true });
    expect(JSON.stringify(logo.props.source)).toContain('https://example.test/logo.png');
    expect(screen.getByTestId('monogram-logo', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByText('SC', { includeHiddenElements: true })).toBeNull();
  });

  it('shows initials, never the FirstPass mark, for a club logo pick while the club has no logo', async () => {
    await openList('athlete', [inboxRow()], { member_picture_emojis: [{ id: 'coach', emoji: 'club' }] });
    expect(screen.queryByTestId('picture-club-logo', { includeHiddenElements: true })).toBeNull();
    expect(screen.getByText('SC', { includeHiddenElements: true })).toBeTruthy();
  });

  it('shows it on an open message, and the circle opens nothing', async () => {
    await openScreen('athlete', { 'messages/[id]': MessageScreen }, '/messages/msg-1', {
      messages: [MESSAGE],
      message_recipients: [{ read_at: null, for_children: null, for_child_names: null }],
    }, {
      rpcs: { member_picture_emojis: [{ id: 'coach', emoji: '🔥' }] },
    });
    const circle = screen.getByTestId('monogram-emoji', { includeHiddenElements: true });
    expect(within(circle).getByText('🔥', { includeHiddenElements: true })).toBeTruthy();
    expect(circle.props.onPress).toBeUndefined();
    expect(circle.props.accessibilityRole).toBeUndefined();
  });
});
