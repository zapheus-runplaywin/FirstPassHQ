/**
 * Reactions in chat groups, on a group's screen (messages/group/[id]) and on
 * a post opened on its own (messages/[id]).
 *
 * The database decides where reactions work and who may react
 * (20261201200000_chat_reactions.sql, tested in
 * supabase/tests/chat-reactions.sql); these check what each screen does with
 * its answers:
 * - nothing about reactions while the club has them off, not even a call;
 * - with them on, counts sit under each post, and a member who may react
 *   presses and holds a post for the reactions, or taps a count;
 * - a group with a member under 18 in it says reactions are off there, and
 *   offers none (AGENTS.md, "No social media features for children");
 * - a member who reads only sees counts and can't react;
 * - no reactions on a post a coach hid;
 * - a post's own page lists who reacted, as the database returns it.
 */
import { StyleSheet } from 'react-native';
import { fireEvent, screen } from 'expo-router/testing-library';

import { Colors } from '@/constants/theme';

import MessageScreen from '@/app/messages/[id]';
import ChatGroupScreen from '@/app/messages/group/[id]';
import type { ChatGroup, ChatPost } from '@/lib/chat-groups';
import {
  HEART,
  type ReactionCountRow,
  type ReactionPerson,
  type ReactionStatus,
} from '@/lib/chat-reactions';
import { supabase } from '@/lib/supabase';

import {
  morePersonas,
  openScreen,
  resetClub,
  setClubFeatures,
  settle,
  TEAM,
  type Persona,
  type PersonaName,
} from './helpers/harness';

jest.mock('@/lib/club', () => jest.requireActual('./helpers/harness').clubModuleMock());
jest.mock('@/lib/club-choice', () =>
  jest.requireActual('./helpers/harness').clubChoiceModuleMock(),
);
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

const rpcCalls = (name: string) =>
  ((supabase.rpc as jest.Mock).mock.calls as [string, Record<string, unknown>][])
    .filter(([n]) => n === name)
    .map(([, args]) => args);

beforeEach(() => {
  resetClub();
  setClubFeatures({ chatGroups: true, chatReactions: true });
  (supabase.rpc as jest.Mock).mockClear();
});

const GROUP: ChatGroup = {
  id: 'g-staff',
  kind: 'team_staff',
  name: `${TEAM.name} coaches and managers`,
  team_id: TEAM.id,
  is_member: true,
  can_post: true,
  read_only_reason: null,
  can_remove: false,
  member_count: 3,
  hidden: false,
  unread_count: 0,
  last_post_at: '2026-11-24T07:00:00Z',
  last_post: 'Team sheet is up',
  last_sender: 'Sample coach',
};

const post = (extra: Partial<ChatPost>): ChatPost => ({
  id: 'p1',
  sender_id: 'coach',
  sender_name: 'Sample coach',
  body: 'Team sheet is up',
  created_at: '2026-11-24T07:00:00Z',
  mine: false,
  body_removed: false,
  removed_by_name: null,
  read_count: null,
  recipient_count: null,
  ...extra,
});

const POSTS = [
  post({}),
  post({
    id: 'p2',
    sender_id: 'manager',
    sender_name: 'Sample manager',
    body: 'Hidden by the coach',
    created_at: '2026-11-24T07:05:00Z',
    removed_by_name: 'Sample coach',
  }),
];

const COUNTS: ReactionCountRow[] = [
  { message_id: 'p1', reaction: 'heart', reaction_count: 2, mine: true },
  { message_id: 'p1', reaction: 'thumbs_up', reaction_count: 1, mine: false },
  // A coach hid p2 after it was reacted to: the screen shows no counts on it.
  { message_id: 'p2', reaction: 'fire', reaction_count: 1, mine: false },
];

async function openGroup(
  who: Who,
  status: ReactionStatus,
  extra: {
    group?: Partial<ChatGroup>;
    counts?: ReactionCountRow[];
    posts?: typeof POSTS;
    errors?: Record<string, string>;
    club?: string | null;
  } = {},
) {
  await openScreen(
    who,
    { 'messages/group/[id]': ChatGroupScreen },
    `/messages/group/${GROUP.id}`,
    {},
    {
      rpcs: {
        my_chat_groups: [{ ...GROUP, ...extra.group }],
        chat_group_posts: extra.posts ?? POSTS,
        chat_group_members: [],
        chat_group_reaction_status: status,
        chat_group_reactions: extra.counts ?? COUNTS,
        chat_club_reaction: extra.club ?? null,
        set_chat_reaction: null,
      },
      rpcErrors: extra.errors,
    },
  );
}

describe('a group’s screen', () => {
  it('says and asks nothing about reactions while the club has them off', async () => {
    setClubFeatures({ chatGroups: true });
    await openGroup('coach', 'off');
    expect(rpcCalls('chat_group_reaction_status')).toHaveLength(0);
    expect(rpcCalls('chat_group_reactions')).toHaveLength(0);
    expect(screen.queryByLabelText(/^Heart/)).toBeNull();
    await fireEvent(screen.getByText('Team sheet is up'), 'longPress');
    expect(screen.queryByLabelText('React with Heart')).toBeNull();
  });

  it('shows the counts under each post, the member’s own marked, for the posts on screen', async () => {
    await openGroup('coach', 'on');
    expect(rpcCalls('chat_group_reactions')[0]).toEqual({
      p_group_id: GROUP.id,
      p_message_ids: expect.arrayContaining(['p1', 'p2']),
    });
    expect(screen.getByLabelText('Heart, 2, including yours')).toBeTruthy();
    expect(screen.getByLabelText('Thumbs up, 1')).toBeTruthy();
    // The red heart while the club has no brand colour.
    expect(screen.getAllByText(HEART).length).toBeGreaterThan(0);
    // No counts on a post a coach hid.
    expect(screen.queryByLabelText('Fire, 1')).toBeNull();
    await fireEvent.press(screen.getByLabelText(/About this group$/));
    expect(screen.getByText('To react to a post, press and hold it.')).toBeTruthy();
  });

  it('opens the seven reactions on a press and hold, and saves the one picked', async () => {
    await openGroup('coach', 'on');
    await fireEvent(screen.getByText('Team sheet is up'), 'longPress');
    for (const name of ['Thumbs up', 'Thumbs down', 'Heart', 'Laugh', 'Wow', 'Clap', 'Fire']) {
      expect(screen.getByLabelText(`React with ${name}`)).toBeTruthy();
    }
    expect(screen.getByLabelText('React with Heart').props.accessibilityState).toMatchObject({
      selected: true,
    });
    await fireEvent.press(screen.getByLabelText('React with Clap'));
    await settle();
    expect(rpcCalls('set_chat_reaction')).toEqual([{ p_message_id: 'p1', p_reaction: 'clap' }]);
    // The bar closes once a reaction is picked.
    expect(screen.queryByLabelText('React with Clap')).toBeNull();
  });

  it('floats the bar over the posts below, so the conversation doesn’t jump', async () => {
    await openGroup('coach', 'on');
    // p1 has a newer post under it, so its bar floats over that one.
    await fireEvent(screen.getByText('Team sheet is up'), 'longPress');
    const bar = StyleSheet.flatten(screen.getByLabelText('Reactions').props.style) as Record<string, unknown>;
    expect(bar.position).toBe('absolute');
    expect(bar.top).toBe('100%');
  });

  it('picks out the member’s own reaction by its edge, in the text colour and never the club’s', async () => {
    await openGroup('coach', 'on');
    const edge = (label: string) =>
      (StyleSheet.flatten(screen.getByLabelText(label).props.style) as { borderColor?: string }).borderColor;
    expect(edge('Heart, 2, including yours')).toBe(Colors.text);
    expect(edge('Thumbs up, 1')).toBe(Colors.backgroundSelected);
    expect(Colors.text).not.toBe(Colors.accent);
  });

  it('sits the reactions over the edge of the member’s own bubble, so they add almost no height', async () => {
    // Matt, 10 December 2026: "Ensure the reactions overlap the chat bubble to keep a compact feel".
    await openGroup('coach', 'on', { posts: [post({ mine: true })] });
    const row = StyleSheet.flatten(screen.getByTestId('reactions-p1').props.style) as { marginTop?: number };
    expect(row.marginTop).toBeLessThan(-8);
    // A chip is filled, so it reads where it lies over the bubble.
    const fill = (StyleSheet.flatten(screen.getByLabelText('Thumbs up, 1').props.style) as { backgroundColor?: string })
      .backgroundColor;
    expect(fill).toBe(Colors.background);
  });

  it('leaves the reactions under someone else’s words, which have no bubble to sit on', async () => {
    await openGroup('coach', 'on');
    const row = StyleSheet.flatten(screen.getByTestId('reactions-p1').props.style) as { marginTop?: number };
    expect(row.marginTop ?? 0).toBe(0);
  });

  it('puts the club’s own reaction first on the bar, and shows it on posts', async () => {
    await openGroup('coach', 'on', {
      club: '⚡',
      counts: [{ message_id: 'p1', reaction: 'club', reaction_count: 3, mine: false }],
    });
    expect(screen.getByLabelText('Club reaction, 3')).toBeTruthy();
    expect(screen.getAllByText('⚡').length).toBeGreaterThan(0);
    await fireEvent(screen.getByText('Team sheet is up'), 'longPress');
    const bar = screen.getAllByLabelText(/^React with /).map((b) => b.props.accessibilityLabel);
    expect(bar[0]).toBe('React with Club reaction');
    expect(bar).toHaveLength(8);
    await fireEvent.press(screen.getByLabelText('React with Club reaction'));
    await settle();
    expect(rpcCalls('set_chat_reaction')).toEqual([{ p_message_id: 'p1', p_reaction: 'club' }]);
  });

  it('has no club reaction while the club hasn’t chosen one', async () => {
    await openGroup('coach', 'on', {
      counts: [{ message_id: 'p1', reaction: 'club', reaction_count: 3, mine: false }],
    });
    expect(screen.queryByLabelText(/Club reaction/)).toBeNull();
    await fireEvent(screen.getByText('Team sheet is up'), 'longPress');
    expect(screen.getAllByLabelText(/^React with /)).toHaveLength(7);
    expect(screen.getByLabelText('React with Thumbs down')).toBeTruthy();
  });

  it('takes the member’s reaction away when they pick it again', async () => {
    await openGroup('coach', 'on');
    await fireEvent.press(screen.getByLabelText('Heart, 2, including yours'));
    await settle();
    expect(rpcCalls('set_chat_reaction')).toEqual([{ p_message_id: 'p1', p_reaction: null }]);
  });

  it('adds a reaction by tapping someone else’s count', async () => {
    await openGroup('coach', 'on');
    await fireEvent.press(screen.getByLabelText('Thumbs up, 1'));
    await settle();
    expect(rpcCalls('set_chat_reaction')).toEqual([{ p_message_id: 'p1', p_reaction: 'thumbs_up' }]);
  });

  it('offers no reactions on a post a coach hid', async () => {
    await openGroup('coach', 'on');
    await fireEvent(screen.getByText('Hidden by the coach'), 'longPress');
    expect(screen.queryByLabelText('React with Heart')).toBeNull();
  });

  it('shows the database’s refusal', async () => {
    await openGroup('coach', 'on', {
      errors: { set_chat_reaction: 'Reactions are off in groups with members under 18' },
    });
    await fireEvent.press(screen.getByLabelText('Thumbs up, 1'));
    await settle();
    expect(screen.getByText('Reactions are off in groups with members under 18')).toBeTruthy();
  });

  it.each(['coach', 'manager', 'athlete'] as const)(
    'tells a %s reactions are off in a group with a member under 18, and offers none',
    async (who) => {
      await openGroup(who, 'under_18', { counts: [] });
      expect(rpcCalls('chat_group_reactions')).toHaveLength(0);
      await fireEvent.press(screen.getByLabelText(/About this group$/));
      expect(
        screen.getByText('Reactions are off in this group because a member under 18 is in it.'),
      ).toBeTruthy();
      await fireEvent(screen.getByText('Team sheet is up'), 'longPress');
      expect(screen.queryByLabelText('React with Heart')).toBeNull();
    },
  );

  it('lets a member under 18 who reads only see the counts but not react', async () => {
    await openGroup(morePersonas.under18Athlete, 'read_only', {
      group: { can_post: false, read_only_reason: 'under_18' },
      counts: [{ message_id: 'p1', reaction: 'thumbs_up', reaction_count: 3, mine: false }],
    });
    await fireEvent.press(screen.getByLabelText(/About this group$/));
    expect(screen.getByText('You can see reactions here but not add your own.')).toBeTruthy();
    const chip = screen.getByLabelText('Thumbs up, 3');
    await fireEvent.press(chip);
    await fireEvent(screen.getByText('Team sheet is up'), 'longPress');
    await settle();
    expect(screen.queryByLabelText('React with Heart')).toBeNull();
    expect(rpcCalls('set_chat_reaction')).toHaveLength(0);
  });

  it('lets a member under 18 react where the database allows it', async () => {
    await openGroup(morePersonas.under18Athlete, 'on', { counts: [] });
    await fireEvent(screen.getByText('Team sheet is up'), 'longPress');
    await fireEvent.press(screen.getByLabelText('React with Thumbs up'));
    await settle();
    expect(rpcCalls('set_chat_reaction')).toEqual([{ p_message_id: 'p1', p_reaction: 'thumbs_up' }]);
  });
});

// ---------------------------------------------------------------------------
// A post opened on its own

describe('a group post opened on its own', () => {
  const POST = {
    id: 'msg-1',
    sender_id: 'someone',
    sender_name: 'Sample captain',
    body: 'Warm-up at 5:30',
    audience: 'chat' as const,
    audience_role: null,
    audience_label: `${TEAM.name} coaches and captains`,
    created_at: '2026-11-24T07:00:00Z',
    removed_at: null,
    removed_by_name: null,
  };

  async function openPost(who: Who, people: ReactionPerson[], copy: Record<string, unknown>) {
    await openScreen(
      who,
      { 'messages/[id]': MessageScreen },
      '/messages/msg-1',
      {
        messages: [POST],
        message_recipients: [
          { read_at: null, for_children: null, for_child_names: null, chat_group_id: 'g-captains', ...copy },
        ],
      },
      { rpcs: { chat_post_reactions: people, chat_member_blocked: false, chat_club_reaction: '⚡' } },
    );
  }

  it('lists who reacted, the member first as You', async () => {
    await openPost(
      'coach',
      [
        { reaction: 'heart', full_name: 'Sample coach', mine: true, child: false },
        { reaction: 'thumbs_up', full_name: 'Sample manager', mine: false, child: false },
        { reaction: 'club', full_name: 'Sample physio', mine: false, child: false },
      ],
      {},
    );
    expect(rpcCalls('chat_post_reactions')).toEqual([{ p_message_id: 'msg-1' }]);
    expect(screen.getByText('Reactions')).toBeTruthy();
    await fireEvent.press(screen.getByText('Reactions'));
    expect(screen.getByText('You')).toBeTruthy();
    expect(screen.getByText(HEART)).toBeTruthy();
    expect(screen.getByText('Sample manager')).toBeTruthy();
    expect(screen.getByText('👍')).toBeTruthy();
    // The club's own reaction, as the club has it now.
    expect(screen.getByText('Sample physio')).toBeTruthy();
    expect(screen.getByText('⚡')).toBeTruthy();
  });

  it('shows a parent their own child’s reaction on their copy', async () => {
    await openPost(
      'guardian',
      [{ reaction: 'clap', full_name: 'Sample Child', mine: false, child: true }],
      { chat_group_id: null, for_children: ['child'], for_child_names: ['Sample Child'] },
    );
    await fireEvent.press(screen.getByText('Reactions'));
    expect(screen.getByText('Sample Child (your child)')).toBeTruthy();
    expect(screen.getByText('👏')).toBeTruthy();
  });

  it('shows no Reactions section when nobody the member may see reacted', async () => {
    await openPost(morePersonas.under18Athlete, [], {});
    expect(screen.queryByText('Reactions')).toBeNull();
  });

  it('doesn’t ask while the club has reactions off', async () => {
    setClubFeatures({ chatGroups: true });
    await openPost('coach', [], {});
    expect(rpcCalls('chat_post_reactions')).toHaveLength(0);
  });
});
