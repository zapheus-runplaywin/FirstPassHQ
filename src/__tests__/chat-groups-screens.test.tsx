/**
 * Chat groups (src/app/(tabs)/messages.tsx's Groups tab, messages/group/[id]
 * and the admin screens in admin/chat-groups).
 *
 * The database decides who is in each group and who can post
 * (20261124600000_chat_groups.sql, tested in supabase/tests/chat-groups.sql);
 * these check what each screen shows from its answers:
 * - the Groups tab shows only while the club has Chat groups on;
 * - adults get a box to post in; a member under 18 gets one only where the
 *   database allows it (their own squad's or team's groups while a coach is
 *   in them), told that their parents get a copy, and otherwise a note and no
 *   box (AGENTS.md, "No social media features for children", reassessed
 *   24 November 2026);
 * - the group's coaches swipe a post to hide it (or show it again); nobody
 *   else is offered it;
 * - a member's groups sit in their Inbox beside their messages, newest
 *   first, with All / Messages / Groups chips; each row swipes to show More
 *   (read or unread, mute) and Archive (Matt, 1 December 2026);
 * - members can mute a group, or archive it to Archived;
 * - admins set up groups by roles, squads and teams, and people.
 */
import { router } from 'expo-router';
import { StyleSheet } from 'react-native';
import { act, fireEvent, screen, within } from 'expo-router/testing-library';

import AdminChatGroupEdit from '@/app/admin/chat-groups/edit';
import AdminChatGroups from '@/app/admin/chat-groups/index';
import MessageScreen from '@/app/messages/[id]';
import ChatGroupScreen from '@/app/messages/group/[id]';
import MessagesScreen from '@/app/(tabs)/messages';
import { BrandFonts, Colors } from '@/constants/theme';
import {
  type AdminChatGroup,
  type ChatGroup,
  type ChatGroupMember,
  type ChatPost,
  POSTS_PAGE,
} from '@/lib/chat-groups';
import { supabase } from '@/lib/supabase';
import type { InboxMessage } from '@/lib/types';

import {
  morePersonas,
  onATablet,
  openScreen,
  refreshControl,
  resetClub,
  setClubFeatures,
  settle,
  TEAM,
  toneOf,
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
  useTodoNotifications: jest.fn(() => ({
    on: true,
    permission: 'granted',
    save: jest.fn(),
  })),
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

// The icon font's glyphs for the default group icon, a star and a flag.
const GLYPH_USERS = 61962;
const GLYPH_STAR = 61925;
const GLYPH_FLAG = 61807;

beforeEach(() => {
  resetClub();
  setClubFeatures({ chatGroups: true });
  (supabase.rpc as jest.Mock).mockClear();
});

function group(extra: Partial<ChatGroup> = {}): ChatGroup {
  return {
    id: 'g-captains',
    kind: 'team_captains',
    name: `${TEAM.name} coaches and captains`,
    team_id: TEAM.id,
    is_member: true,
    can_post: true,
    read_only_reason: null,
    can_remove: false,
    member_count: 4,
    hidden: false,
    unread_count: 0,
    last_post_at: '2026-11-24T07:00:00Z',
    last_post: 'Warm-up at 5:30',
    last_sender: 'Sample coach',
    ...extra,
  };
}

const POSTS: ChatPost[] = [
  {
    id: 'p1',
    sender_id: 'coach',
    sender_name: 'Sample coach',
    body: 'Warm-up at 5:30',
    created_at: '2026-11-24T07:00:00Z',
    mine: false,
    body_removed: false,
    removed_by_name: null,
    read_count: null,
    recipient_count: null,
  },
  {
    id: 'p2',
    sender_id: 'someone',
    sender_name: 'Sample captain',
    body: 'Bring the cones',
    created_at: '2026-11-24T07:05:00Z',
    mine: false,
    body_removed: false,
    removed_by_name: 'Sample coach',
    read_count: null,
    recipient_count: null,
  },
];

const MEMBERS: ChatGroupMember[] = [
  {
    profile_id: 'coach',
    full_name: 'Sample coach',
    detail: 'Coach',
    under_18: false,
  },
  {
    profile_id: 'child',
    full_name: 'Sample captain',
    detail: 'Captain',
    under_18: true,
  },
];

// ---------------------------------------------------------------------------
// Groups in the Inbox

async function openList(
  who: Who,
  groups: ChatGroup[],
  {
    messages = [],
    muted = [],
    pinned = [],
    looks = [],
    errors,
  }: {
    messages?: InboxMessage[];
    muted?: string[];
    pinned?: string[];
    looks?: { group_id: string; icon: string | null; colour: string | null; inverted?: boolean }[];
    errors?: Record<string, string>;
  } = {},
) {
  await openScreen(
    who,
    { 'messages/index': MessagesScreen },
    '/messages',
    { message_recipients: messages },
    {
      rpcs: {
        my_sent_messages: [],
        my_chat_groups: groups,
        my_muted_chat_groups: muted.map((group_id) => ({ group_id })),
        my_pinned_chat_groups: pinned.map((group_id) => ({ group_id })),
        my_chat_group_icons: looks,
      },
      rpcErrors: errors,
    },
  );
}

/** Uses a row's swipe button the way a screen reader does, from its actions menu. */
async function rowAction(text: string, action: string) {
  let node = screen.getByText(text);
  while (node.parent && !node.props.accessibilityActions?.length) node = node.parent as typeof node;
  await fireEvent(node, 'accessibilityAction', { nativeEvent: { actionName: action } });
  await settle();
}

const STAFF = `${TEAM.name} coaches and captains`;

function message(id: string, at: string, body: string, unread = false): InboxMessage {
  return {
    read_at: unread ? null : at,
    unread,
    archived_at: null,
    for_children: null,
    for_child_names: null,
    message: {
      id,
      sender_id: 'admin',
      sender_name: 'Sample admin',
      body,
      audience: 'club',
      audience_role: null,
      audience_label: null,
      created_at: at,
    },
  } as InboxMessage;
}

describe('groups in the Inbox', () => {
  it('aren’t there while the club has chat groups off', async () => {
    setClubFeatures({});
    await openList('coach', [group()]);
    expect(screen.queryByText(STAFF)).toBeNull();
    expect(screen.queryByText('Groups')).toBeNull();
    expect(rpcCalls('my_chat_groups')).toHaveLength(0);
    expect(rpcCalls('my_muted_chat_groups')).toHaveLength(0);
  });

  it('has no Groups or Sent box: Inbox and Archived only, each a button beside the search box', async () => {
    await openList('coach', [group({ unread_count: 12 })]);
    // In the Inbox the button goes to Archived; nothing else changes box.
    expect(screen.getByText('Archived').props.numberOfLines).toBe(1);
    expect(screen.queryByText('Inbox')).toBeNull();
    expect(screen.queryByLabelText('Groups')).toBeNull();
    await fireEvent.press(screen.getByText('Archived'));
    await settle();
    // In Archived it goes back, and the group's unread posts count on the Inbox.
    expect(screen.getByText('Inbox').props.numberOfLines).toBe(1);
    expect(within(screen.getByLabelText('Inbox, 12 unread')).getByText('12')).toBeTruthy();
    expect(screen.queryByLabelText('Archived')).toBeNull();
  });

  it('lists groups beside messages, newest first, with their latest post and unread count', async () => {
    await openList(
      'coach',
      [group({ unread_count: 2, last_post_at: '2026-11-24T07:00:00Z' })],
      {
        messages: [
          message('m-new', '2026-11-25T07:00:00Z', 'Newer club news'),
          message('m-old', '2026-11-23T07:00:00Z', 'Older club news'),
        ],
      },
    );
    const order = screen
      .getAllByText(/^(Newer club news|Older club news|.* coaches and captains)$/)
      .map((n) => [n.props.children].flat().join(""));
    expect(order).toEqual(['Newer club news', STAFF, 'Older club news']);
    expect(screen.getByText('Sample coach: Warm-up at 5:30')).toBeTruthy();
    expect(within(screen.getByLabelText('2 unread')).getByText('2')).toBeTruthy();
    // The circle's icon says it is a group; a screen reader is told.
    expect(screen.getByHintText('Chat group')).toBeTruthy();
  });

  it('filters to messages or groups with the chips, and back to all', async () => {
    await openList('coach', [group()], {
      messages: [message('m1', '2026-11-25T07:00:00Z', 'Club news')],
    });
    await fireEvent.press(screen.getByHintText('Shows only chat groups'));
    expect(screen.getByText(STAFF)).toBeTruthy();
    expect(screen.queryByText('Club news')).toBeNull();
    await fireEvent.press(screen.getByHintText('Shows only messages you got'));
    expect(screen.queryByText(STAFF)).toBeNull();
    expect(screen.getByText('Club news')).toBeTruthy();
    // Tapping the chosen chip again shows everything.
    await fireEvent.press(screen.getByHintText('Shows only messages you got'));
    expect(screen.getByText(STAFF)).toBeTruthy();
    expect(screen.getByText('Club news')).toBeTruthy();
  });

  it('offers no chips to a member in no groups', async () => {
    await openList('coach', [], { messages: [message('m1', '2026-11-25T07:00:00Z', 'Club news')] });
    expect(screen.queryByText('Groups')).toBeNull();
    expect(screen.queryByHintText('Shows only messages you got')).toBeNull();
  });

  it('counts a group’s unread posts in the unread filter', async () => {
    await openList('coach', [group({ unread_count: 3 }), group({ id: 'g-m', name: 'All managers' })], {
      messages: [message('m1', '2026-11-25T07:00:00Z', 'Club news')],
    });
    await fireEvent.press(screen.getByText('1 unread'));
    expect(screen.getByText(STAFF)).toBeTruthy();
    expect(screen.queryByText('All managers')).toBeNull();
    expect(screen.queryByText('Club news')).toBeNull();
  });

  it('keeps archived groups in Archived, and moves one back to the inbox', async () => {
    await openList('coach', [group(), group({ id: 'g-hidden', name: 'All managers', hidden: true })]);
    expect(screen.getByText(STAFF)).toBeTruthy();
    expect(screen.queryByText('All managers')).toBeNull();
    await fireEvent.press(screen.getByText('Archived'));
    await settle();
    expect(screen.getByText('All managers')).toBeTruthy();
    expect(screen.queryByText(STAFF)).toBeNull();
    await rowAction('All managers', 'Move to inbox');
    expect(rpcCalls('set_chat_group_hidden')).toEqual([{ p_group_id: 'g-hidden', p_hidden: false }]);
    expect(screen.getByText('Nothing archived')).toBeTruthy();
  });

  it('archives a group from its row, with Undo', async () => {
    await openList('coach', [group({ unread_count: 2 })]);
    await rowAction(STAFF, 'Archive');
    expect(rpcCalls('set_chat_group_hidden')).toEqual([{ p_group_id: 'g-captains', p_hidden: true }]);
    expect(screen.queryByText(STAFF)).toBeNull();
    expect(screen.getByText('Moved to Archived')).toBeTruthy();
    await fireEvent.press(screen.getByText('Undo'));
    await settle();
    expect(rpcCalls('set_chat_group_hidden')).toEqual([
      { p_group_id: 'g-captains', p_hidden: true },
      { p_group_id: 'g-captains', p_hidden: false },
    ]);
    expect(screen.getByText(STAFF)).toBeTruthy();
  });

  it('offers More and Archive on every row, messages and groups alike', async () => {
    await openList('athlete', [group()], {
      messages: [message('m1', '2026-11-25T07:00:00Z', 'Club news')],
    });
    for (const text of [STAFF, 'Club news']) {
      let node = screen.getByText(text);
      while (node.parent && !node.props.accessibilityActions?.length) node = node.parent as typeof node;
      expect(node.props.accessibilityActions.map((a: { label: string }) => a.label)).toEqual([
        'More',
        'Archive',
      ]);
    }
    // And the buttons behind the row, for a finger.
    expect(screen.getAllByText('More').length).toBeGreaterThanOrEqual(2);
  });

  it('mutes a group from More, and shows it muted, still in the Inbox with its count', async () => {
    await openList('coach', [group({ unread_count: 2 })]);
    expect(screen.queryByLabelText('Muted')).toBeNull();
    await rowAction(STAFF, 'More');
    expect(screen.getByTestId('row-menu')).toBeTruthy();
    await fireEvent.press(screen.getByText('Mute notifications'));
    await settle();
    expect(rpcCalls('set_chat_group_muted')).toEqual([{ p_group_id: 'g-captains', p_muted: true }]);
    expect(screen.getByLabelText('Muted')).toBeTruthy();
    expect(screen.getByText(STAFF)).toBeTruthy();
    expect(screen.getByTestId('quiet-badge')).toBeTruthy();
  });

  it('puts pinned groups at the top under Pinned, whatever their age', async () => {
    await openList(
      'coach',
      [group({ last_post_at: '2026-11-20T07:00:00Z' }), group({ id: 'g-m', name: 'All managers', last_post_at: '2026-11-24T07:00:00Z' })],
      { messages: [message('m1', '2026-11-25T07:00:00Z', 'Club news')], pinned: ['g-captains'] },
    );
    const order = screen
      .getAllByText(/^(Pinned|Everything else|Club news|All managers|.* coaches and captains)$/)
      .map((n) => [n.props.children].flat().join(''));
    expect(order).toEqual(['Pinned', STAFF, 'Everything else', 'Club news', 'All managers']);
    expect(screen.getByLabelText('Pinned')).toBeTruthy();
  });

  it('draws a group’s row with the icon and colour an admin gave it, and the default for the rest', async () => {
    await openList('coach', [group(), group({ id: 'g-staff', name: 'Sample Squad staff' })], {
      looks: [{ group_id: 'g-staff', icon: 'flag', colour: 'orange' }],
    });
    const circles = screen.getAllByTestId('monogram', { includeHiddenElements: true });
    expect(circles).toHaveLength(2);
    // Each drawn with heavier lines: the glyph again around a small ring.
    const flags = screen.getAllByText(String.fromCharCode(GLYPH_FLAG), { includeHiddenElements: true });
    expect(flags).toHaveLength(9);
    for (const f of flags) expect(f).toHaveStyle({ color: '#FF7A00' });
    expect(screen.getAllByText(String.fromCharCode(GLYPH_USERS), { includeHiddenElements: true })).toHaveLength(9);
    expect(screen.getAllByTestId('icon-heavy', { includeHiddenElements: true })).toHaveLength(2);
  });

  it('draws an inverted group’s row filled with its colour, the icon cut out to the page behind', async () => {
    await openList('coach', [group({ id: 'g-staff', name: 'Sample Squad staff' })], {
      looks: [{ group_id: 'g-staff', icon: 'flag', colour: 'orange', inverted: true }],
    });
    const circle = screen.getByTestId('monogram', { includeHiddenElements: true });
    expect(circle).toHaveStyle({ backgroundColor: '#FF7A00' });
    const flag = within(circle).getAllByText(String.fromCharCode(GLYPH_FLAG), { includeHiddenElements: true })[0];
    expect(flag).toHaveStyle({ color: Colors.background });
  });

  it('says the Inbox didn’t load, never that it’s empty, when the first load fails, and loads on Try again', async () => {
    const errors: Record<string, string> = { my_chat_groups: 'canceling statement due to statement timeout' };
    await openList('coach', [group()], { errors });
    expect(screen.queryByText('Your inbox is empty')).toBeNull();
    expect(screen.getByText('Your messages didn’t load. Check your connection.')).toBeTruthy();
    delete errors.my_chat_groups;
    await fireEvent.press(screen.getByText('Try again'));
    await settle();
    expect(screen.getByText(`${TEAM.name} coaches and captains`)).toBeTruthy();
    expect(screen.queryByText(/didn’t load/)).toBeNull();
  });

  it('tries once more by itself a few seconds after a load fails', async () => {
    const errors: Record<string, string> = { my_chat_groups: 'Network request failed' };
    await openList('coach', [group()], { errors });
    expect(screen.getByText('Your messages didn’t load. Check your connection.')).toBeTruthy();
    const calls = rpcCalls('my_chat_groups').length;
    delete errors.my_chat_groups;
    await act(async () => {
      jest.advanceTimersByTime(4000);
    });
    await settle();
    expect(rpcCalls('my_chat_groups')).toHaveLength(calls + 1);
    expect(screen.getByText(`${TEAM.name} coaches and captains`)).toBeTruthy();
    expect(screen.queryByText(/didn’t load/)).toBeNull();
  });

  it('keeps the groups on screen when a later load fails, as on coming back from a group', async () => {
    const errors: Record<string, string> = {};
    await openList('coach', [group()], { errors, pinned: ['g-captains'] });
    expect(screen.getByText(`${TEAM.name} coaches and captains`)).toBeTruthy();
    errors.my_chat_groups = 'JWT expired';
    errors.my_pinned_chat_groups = 'JWT expired';
    await act(async () => {
      refreshControl().props.onRefresh();
    });
    await settle();
    expect(screen.queryByText('Your inbox is empty')).toBeNull();
    expect(screen.getByText(`${TEAM.name} coaches and captains`)).toBeTruthy();
    expect(screen.getByText('Pinned')).toBeTruthy();
    expect(screen.getByText('Couldn’t check for new messages. Showing what loaded before.')).toBeTruthy();
  });

  it('pins and unpins a group from More', async () => {
    await openList('coach', [group()]);
    await rowAction(STAFF, 'More');
    await fireEvent.press(screen.getByText('Pin to the top'));
    await settle();
    expect(rpcCalls('set_chat_group_pinned')).toEqual([{ p_group_id: 'g-captains', p_pinned: true }]);
    expect(screen.getByLabelText('Pinned')).toBeTruthy();
    await rowAction(STAFF, 'More');
    await fireEvent.press(screen.getByText('Unpin'));
    await settle();
    expect(rpcCalls('set_chat_group_pinned')).toEqual([
      { p_group_id: 'g-captains', p_pinned: true },
      { p_group_id: 'g-captains', p_pinned: false },
    ]);
    expect(screen.queryByLabelText('Pinned')).toBeNull();
  });

  it('says why a fourth pin is refused, and leaves the group where it was', async () => {
    await openList('coach', [group()], {
      errors: { set_chat_group_pinned: 'You can pin up to 5 groups. Unpin one first.' },
    });
    await rowAction(STAFF, 'More');
    await fireEvent.press(screen.getByText('Pin to the top'));
    await settle();
    expect(screen.getByText('You can pin up to 5 groups. Unpin one first.')).toBeTruthy();
    expect(screen.queryByLabelText('Pinned')).toBeNull();
  });

  it('offers no pin or mute on a message', async () => {
    await openList('athlete', [group()], { messages: [message('m1', '2026-11-25T07:00:00Z', 'Club news')] });
    await rowAction('Club news', 'More');
    expect(screen.queryByText('Pin to the top')).toBeNull();
    expect(screen.queryByText('Mute notifications')).toBeNull();
  });

  it('unmutes a muted group from More', async () => {
    await openList('coach', [group()], { muted: ['g-captains'] });
    expect(screen.getByLabelText('Muted')).toBeTruthy();
    await rowAction(STAFF, 'More');
    await fireEvent.press(screen.getByText('Unmute notifications'));
    await settle();
    expect(rpcCalls('set_chat_group_muted')).toEqual([{ p_group_id: 'g-captains', p_muted: false }]);
    expect(screen.queryByLabelText('Muted')).toBeNull();
  });

  it('marks a group read or unread from More, without a read receipt', async () => {
    await openList('coach', [group({ unread_count: 2 })]);
    await rowAction(STAFF, 'More');
    await fireEvent.press(screen.getByText('Mark as read'));
    await settle();
    expect(rpcCalls('set_chat_group_inbox_read')).toEqual([{ p_group_id: 'g-captains', p_read: true }]);
    expect(rpcCalls('mark_chat_group_read')).toEqual([]);
  });

  it('marks a message unread from More, without touching the receipt', async () => {
    await openList('athlete', [group()], {
      messages: [message('m1', '2026-11-25T07:00:00Z', 'Club news')],
    });
    await rowAction('Club news', 'More');
    // A message has no mute.
    expect(screen.queryByText('Mute notifications')).toBeNull();
    await fireEvent.press(screen.getByText('Mark as unread'));
    await settle();
    expect(rpcCalls('set_message_inbox_read')).toEqual([{ p_message_id: 'm1', p_read: false }]);
    expect(rpcCalls('mark_message_unread')).toEqual([]);
  });

  it('closes More with Cancel, doing nothing', async () => {
    await openList('coach', [group()]);
    await rowAction(STAFF, 'More');
    await fireEvent.press(screen.getByText('Cancel'));
    await settle();
    expect(screen.queryByTestId('row-menu')).toBeNull();
    expect(rpcCalls('set_chat_group_muted')).toEqual([]);
  });

  it('marks messages and groups read together with Mark all read', async () => {
    await openList('coach', [group({ unread_count: 2 })], {
      messages: [message('m1', '2026-11-25T07:00:00Z', 'Club news', true)],
    });
    expect(screen.getByText('2 unread')).toBeTruthy();
    await fireEvent.press(screen.getByText('Mark all read'));
    await settle();
    expect(rpcCalls('mark_inbox_read')).toHaveLength(1);
    expect(rpcCalls('mark_chat_group_read')).toEqual([]);
  });

  it('gives admins one New button for a message or a group', async () => {
    const push = jest.spyOn(router, 'push').mockImplementation(() => {});
    await openList('admin', []);
    await fireEvent.press(screen.getByText('New'));
    expect(screen.getByText('New message')).toBeTruthy();
    await fireEvent.press(screen.getByText('New group'));
    expect(push).toHaveBeenCalledWith('/admin/chat-groups/edit');
    push.mockClear();
    await fireEvent.press(screen.getByText('New'));
    await fireEvent.press(screen.getByText('New message'));
    expect(push).toHaveBeenCalledWith('/messages/new');
    push.mockRestore();
  });

  it.each(['coach', 'manager'] as const)(
    'gives a %s New message, with no New group',
    async (who) => {
      await openList(who, [group()]);
      expect(screen.getByText('New message')).toBeTruthy();
      expect(screen.queryByText('New group')).toBeNull();
      expect(screen.queryByText('New')).toBeNull();
    },
  );

  it.each(['guardian', 'athlete'] as const)('gives a %s no New button', async (who) => {
    await openList(who, [group()]);
    expect(screen.queryByText('New message')).toBeNull();
    expect(screen.queryByText('New group')).toBeNull();
    expect(screen.queryByText('New')).toBeNull();
  });

  it('marks a group the member can’t post in as read only', async () => {
    await openList(morePersonas.under18Athlete, [
      group({ can_post: false, read_only_reason: 'under_18', name: 'Selectors' }),
    ]);
    expect(screen.getByText('Read only')).toBeTruthy();
  });

  it('finds a group by its name or its latest post', async () => {
    await openList('coach', [
      group(),
      group({ id: 'g-managers', name: 'All managers', last_post: 'Scorer roster is up', last_sender: 'Sample manager' }),
    ]);
    const search = screen.getByLabelText('Search messages');
    expect(search.props.role).toBe('searchbox');
    await fireEvent.changeText(search, 'roster');
    expect(screen.getByText('All managers')).toBeTruthy();
    expect(screen.queryByText(STAFF)).toBeNull();
    await fireEvent.changeText(search, 'captains');
    expect(screen.getByText(STAFF)).toBeTruthy();
    expect(screen.queryByText('All managers')).toBeNull();
    await fireEvent.changeText(search, 'zebra');
    expect(screen.getByText('Nothing found')).toBeTruthy();
  });

  it('shows a group with unread posts in bold, with its count beside it', async () => {
    await openList('coach', [group({ unread_count: 3 }), group({ id: 'g-managers', name: 'All managers' })]);
    const family = (text: string) =>
      (StyleSheet.flatten(screen.getByText(text).props.style) as { fontFamily?: string }).fontFamily;
    expect(family(STAFF)).toBe(BrandFonts.bold);
    expect(family('All managers')).toBe(BrandFonts.regular);
    expect(within(screen.getByLabelText('3 unread')).getByText('3')).toBeTruthy();
  });

  it('says the inbox is empty, groups included, when there is nothing', async () => {
    await openList('athlete', []);
    expect(screen.getByText('Your inbox is empty')).toBeTruthy();
    expect(screen.getByText(/with your chat groups/)).toBeTruthy();
  });

  it('opens a group', async () => {
    const push = jest.spyOn(router, 'push').mockImplementation(() => {});
    await openList('coach', [group()]);
    await fireEvent.press(screen.getByText(STAFF));
    expect(push).toHaveBeenCalledWith({
      pathname: '/messages/group/[id]',
      params: { id: 'g-captains' },
    });
    push.mockRestore();
  });

  describe('on a tablet', () => {
    onATablet();

    let push: jest.SpyInstance;
    beforeEach(() => {
      push = jest.spyOn(router, 'push').mockImplementation(() => {});
    });
    afterEach(() => push.mockRestore());

    const beside = () => within(screen.getByTestId('detail-pane'));
    const list = () => within(screen.getByTestId('list-pane'));
    const PLAIN = message('m-1', '2026-11-20T01:00:00Z', 'Training moves to 6pm');

    /** The Inbox with a group and a message in it, and what the group's own screen asks for. */
    async function openSplit(who: Who, groups: ChatGroup[] = [group({ unread_count: 2 })]) {
      await openScreen(
        who,
        { 'messages/index': MessagesScreen },
        '/messages',
        { message_recipients: [PLAIN] },
        {
          tableHandlers: {
            // The list asks for the member's copies, a message's screen for one message.
            messages: (q) => (q.eq('id') === PLAIN.message.id ? [PLAIN.message] : []),
          },
          rpcs: {
            my_sent_messages: [],
            my_chat_groups: groups,
            my_muted_chat_groups: [],
            my_pinned_chat_groups: [],
            chat_group_posts: POSTS,
            chat_group_members: MEMBERS,
          },
        },
      );
    }

    it.each<[string, Who]>([
      ['coach', 'coach'],
      ['athlete', 'athlete'],
      ['under-18 athlete', morePersonas.under18Athlete],
      ['guardian', 'guardian'],
      ['admin', 'admin'],
    ])('opens nothing for a %s, and marks no group read, until one is tapped', async (_l, who) => {
      await openSplit(who);
      expect(beside().getByText('Choose a message or group to read it here.')).toBeTruthy();
      expect(rpcCalls('mark_chat_group_read')).toHaveLength(0);
      expect(rpcCalls('chat_group_posts')).toHaveLength(0);
    });

    it('opens a tapped group beside the list, not on a screen of its own, and marks it read', async () => {
      await openSplit('coach');
      expect(list().getByLabelText('2 unread')).toBeTruthy();
      await fireEvent.press(list().getByText(STAFF));
      await settle();
      expect(push).not.toHaveBeenCalled();
      expect(beside().getByText('Warm-up at 5:30')).toBeTruthy();
      expect(beside().getByPlaceholderText('Write a message')).toBeTruthy();
      // Its name heads the pane, with a way to close it.
      expect(beside().getByRole('header', { name: STAFF })).toBeTruthy();
      expect(rpcCalls('mark_chat_group_read')).toEqual([{ p_group_id: 'g-captains' }]);
    });

    it('reloads the list once a group beside it is read, so its unread count goes', async () => {
      await openSplit('coach');
      const before = rpcCalls('my_chat_groups').length;
      await fireEvent.press(list().getByText(STAFF));
      await settle();
      // The list asks again for its groups after the group marks itself read.
      // (The open group asks only for itself, with my_chat_group, since
      // 20261211200000, so the list's own call is the one more.)
      expect(rpcCalls('my_chat_groups').length).toBeGreaterThan(before);
      expect(rpcCalls('my_chat_group')).toContainEqual({ p_group_id: 'g-captains' });
    });

    it('reloads the list once an admin stops tapping icons and colours, not at every tap', async () => {
      await openSplit('admin');
      await fireEvent.press(list().getByText(STAFF));
      await settle();
      await fireEvent.press(beside().getByLabelText(/About this group$/));
      await fireEvent.press(beside().getByText('Icon and colour'));
      const before = rpcCalls('my_chat_groups').length;
      for (const label of ['Icon: Star', 'Icon: Flag', 'Colour: Teal', 'Colour: Red']) {
        await fireEvent.press(beside().getByLabelText(label));
        await settle();
      }
      expect(rpcCalls('admin_set_chat_group_icon')).toHaveLength(4);
      expect(rpcCalls('my_chat_groups')).toHaveLength(before);
      await act(async () => {
        jest.advanceTimersByTime(1500);
      });
      await settle();
      expect(rpcCalls('my_chat_groups')).toHaveLength(before + 1);
    });

    it('reloads the list straight away when the group closes before the taps settle', async () => {
      await openSplit('admin');
      await fireEvent.press(list().getByText(STAFF));
      await settle();
      await fireEvent.press(beside().getByLabelText(/About this group$/));
      await fireEvent.press(beside().getByText('Icon and colour'));
      await fireEvent.press(beside().getByLabelText('Icon: Star'));
      await settle();
      const before = rpcCalls('my_chat_groups').length;
      // Another row replaces the group beside the list.
      await fireEvent.press(list().getByText('Training moves to 6pm'));
      await settle();
      expect(rpcCalls('my_chat_groups').length).toBeGreaterThan(before);
    });

    it('swaps between a group and a message in the one pane', async () => {
      await openSplit('coach');
      await fireEvent.press(list().getByText(STAFF));
      await settle();
      expect(beside().getByText('Warm-up at 5:30')).toBeTruthy();
      await fireEvent.press(list().getByText('Training moves to 6pm'));
      await settle();
      expect(beside().queryByText('Warm-up at 5:30')).toBeNull();
      expect(beside().getByText('Training moves to 6pm')).toBeTruthy();
      expect(push).not.toHaveBeenCalled();
    });

    it('lets an under-18 athlete read a group beside the list with the same rules as its own screen', async () => {
      await openSplit(morePersonas.under18Athlete, [
        group({ can_post: false, read_only_reason: 'under_18' }),
      ]);
      await fireEvent.press(list().getByText(STAFF));
      await settle();
      expect(beside().getByText('Warm-up at 5:30')).toBeTruthy();
      // Read only here, as on the group's own screen.
      expect(beside().queryByPlaceholderText('Write a message')).toBeNull();
    });

    it('archives the open group: it closes, and the list stays on screen', async () => {
      const back = jest.spyOn(router, 'back').mockImplementation(() => {});
      try {
        await openSplit('coach');
        await fireEvent.press(list().getByText(STAFF));
        await settle();
        await fireEvent.press(beside().getByLabelText(/About this group$/));
        await fireEvent.press(beside().getByText('Archive this group'));
        await settle();
        expect(rpcCalls('set_chat_group_hidden')).toEqual([
          { p_group_id: 'g-captains', p_hidden: true },
        ]);
        expect(beside().getByText('Choose a message or group to read it here.')).toBeTruthy();
        expect(back).not.toHaveBeenCalled();
      } finally {
        back.mockRestore();
      }
    });

    it('closes the open group with its close button', async () => {
      await openSplit('coach');
      await fireEvent.press(list().getByText(STAFF));
      await settle();
      await fireEvent.press(screen.getByLabelText(`Close ${STAFF}`));
      await settle();
      expect(beside().getByText('Choose a message or group to read it here.')).toBeTruthy();
    });

    it('gives the open group the pill for its bar: one name, one close button, and no Back', async () => {
      await openSplit('coach');
      await fireEvent.press(list().getByText(STAFF));
      await settle();
      expect(beside().getByLabelText(/About this group$/)).toBeTruthy();
      // The pane leaves its own bar out, so the group's name and Close show once.
      expect(beside().getAllByRole('header', { name: STAFF })).toHaveLength(1);
      expect(beside().getAllByLabelText(/^Close /)).toHaveLength(1);
      expect(beside().queryByLabelText('Back')).toBeNull();
    });

    it('keeps the pane’s own bar for a message, which has no pill', async () => {
      await openSplit('coach');
      await fireEvent.press(list().getByText('Training moves to 6pm'));
      await settle();
      expect(beside().queryByLabelText(/About this group$/)).toBeNull();
      expect(beside().getAllByLabelText(/^Close /)).toHaveLength(1);
    });

    it('keeps the plain hint while the club has chat groups off', async () => {
      setClubFeatures({});
      await openSplit('coach');
      expect(beside().getByText('Choose a message to read it here.')).toBeTruthy();
    });
  });
});

// ---------------------------------------------------------------------------
// One group

async function openGroup(
  who: Who,
  g: ChatGroup,
  extra: {
    members?: ChatGroupMember[];
    posts?: ChatPost[];
    look?: { icon: string | null; colour: string | null; inverted?: boolean };
    errors?: Record<string, string>;
    rpcs?: Record<string, unknown>;
  } = {},
) {
  await openScreen(
    who,
    { 'messages/group/[id]': ChatGroupScreen },
    `/messages/group/${g.id}`,
    {},
    {
      rpcs: {
        my_chat_groups: [g],
        chat_group_posts: extra.posts ?? POSTS,
        chat_group_members: extra.members ?? MEMBERS,
        my_chat_group_icons: extra.look ? [{ group_id: g.id, ...extra.look }] : [],
        ...extra.rpcs,
      },
      rpcErrors: extra.errors,
    },
  );
}

/** Scrolls the upside-down list of posts up to the oldest one shown. */
async function scrollToOldest() {
  await fireEvent(screen.getByTestId('chat-posts'), 'endReached', { distanceFromEnd: 0 });
  await settle();
}

/** The group's coach's swipe action on each post, newest first. */
function swipeRows() {
  return screen.container.queryAll(
    (n) => n.props.accessibilityActions?.[0]?.name === 'swipeAction',
  );
}

async function swipeAction(row: ReturnType<typeof swipeRows>[number]) {
  await fireEvent(row, 'accessibilityAction', { nativeEvent: { actionName: 'swipeAction' } });
  await settle();
}

describe('a chat group', () => {
  it('shows its posts, marks them read and lets an adult post', async () => {
    await openGroup('coach', group());
    expect(screen.getByText('Warm-up at 5:30')).toBeTruthy();
    expect(screen.getByText('Bring the cones')).toBeTruthy();
    expect(screen.getByText(/^Hidden by Sample coach\./)).toBeTruthy();
    expect(rpcCalls('mark_chat_group_read')).toEqual([{ p_group_id: 'g-captains' }]);
    expect(
      screen.getByText(/Members under 18 are in it, so their parents or guardians see every post/),
    ).toBeTruthy();
    await fireEvent.changeText(screen.getByPlaceholderText('Write a message'), 'See you there');
    await fireEvent.press(screen.getByLabelText('Post'));
    await settle();
    expect(rpcCalls('post_to_chat_group')).toEqual([
      { p_group_id: 'g-captains', p_body: 'See you there' },
    ]);
  });

  it('won’t post nothing', async () => {
    await openGroup('coach', group());
    await fireEvent.press(screen.getByLabelText('Post'));
    expect(screen.getByText('Write a message first.')).toBeTruthy();
    expect(rpcCalls('post_to_chat_group')).toHaveLength(0);
  });

  it('shows the database’s refusal', async () => {
    await openGroup('coach', group(), {
      errors: { post_to_chat_group: 'You’re not in this group' },
    });
    await fireEvent.changeText(screen.getByPlaceholderText('Write a message'), 'Hi');
    await fireEvent.press(screen.getByLabelText('Post'));
    await settle();
    expect(screen.getByText('You’re not in this group')).toBeTruthy();
  });

  it('lists who is in it for adults, and notes under-18s', async () => {
    await openGroup('coach', group());
    expect(screen.getByText('2 people')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText(/About this group$/));
    expect(screen.getByText('Sample captain (under 18)')).toBeTruthy();
    expect(screen.getByText('Captain')).toBeTruthy();
  });

  it('lets an under-18 captain post in their team’s group, telling them their parents see everything posted', async () => {
    await openGroup(morePersonas.under18Athlete, group(), { members: [] });
    expect(screen.getByPlaceholderText('Write a message')).toBeTruthy();
    expect(
      screen.getByText(/Your parents or guardians see everything posted here/),
    ).toBeTruthy();
    // No list of who else is in it, only a way to mute or archive it, or report a post.
    expect(screen.getByText('Mute it, archive it, or report a post')).toBeTruthy();
    expect(screen.queryByText('Hide')).toBeNull();
  });

  it('gives an under-18 no box where they read only', async () => {
    await openGroup(
      morePersonas.under18Athlete,
      group({ can_post: false, read_only_reason: 'under_18' }),
      {
        members: [],
      },
    );
    expect(screen.container.queryAll((n) => n.type === 'TextInput')).toHaveLength(0);
    expect(
      screen.getByText(/Members under 18 post only in their own squad’s or team’s groups/),
    ).toBeTruthy();
  });

  it.each([
    ['left', /no longer in this group/],
    ['closed', /An admin closed this group/],
  ] as const)('explains a group that is read only because the member %s', async (reason, note) => {
    await openGroup('coach', group({ can_post: false, read_only_reason: reason }));
    expect(screen.container.queryAll((n) => n.type === 'TextInput')).toHaveLength(0);
    expect(screen.getByText(note)).toBeTruthy();
  });

  it('lets the group’s coach swipe a post to hide it, or a hidden one to show it again', async () => {
    await openGroup('coach', group({ can_remove: true }));
    // Behind each post, shown only once it's swiped left: Hide, or Show on a hidden one.
    expect(swipeRows().map((r) => r.props.accessibilityActions[0].label)).toEqual(['Show', 'Hide']);
    await fireEvent.press(screen.getByText('Hide'));
    expect(rpcCalls('remove_chat_post')).toHaveLength(0);
    await swipeAction(swipeRows()[1]);
    expect(rpcCalls('remove_chat_post')).toEqual([{ p_message_id: 'p1' }]);
    await swipeAction(swipeRows()[0]);
    expect(rpcCalls('show_chat_post')).toEqual([{ p_message_id: 'p2' }]);
  });

  it('shows the database’s refusal to hide a post', async () => {
    await openGroup('coach', group({ can_remove: true }), {
      errors: { remove_chat_post: 'Only the group’s coaches can hide posts' },
    });
    await swipeAction(swipeRows()[1]);
    expect(screen.getByText('Only the group’s coaches can hide posts')).toBeTruthy();
  });

  it('offers nobody else a way to hide posts', async () => {
    await openGroup('manager', group({ can_remove: false }));
    expect(screen.queryByText('Hide')).toBeNull();
    expect(screen.queryByText('Show')).toBeNull();
  });

  it('archives the group and goes back, or moves an archived one back to the inbox', async () => {
    const back = jest.spyOn(router, 'back').mockImplementation(() => {});
    await openGroup('coach', group());
    await fireEvent.press(screen.getByLabelText(/About this group$/));
    await fireEvent.press(screen.getByText('Archive this group'));
    await settle();
    expect(rpcCalls('set_chat_group_hidden')).toEqual([
      { p_group_id: 'g-captains', p_hidden: true },
    ]);
    back.mockRestore();

    (supabase.rpc as jest.Mock).mockClear();
    await openGroup('coach', group({ hidden: true }));
    await fireEvent.press(screen.getByLabelText(/About this group$/));
    await fireEvent.press(screen.getByText('Move to inbox'));
    await settle();
    expect(rpcCalls('set_chat_group_hidden')).toEqual([
      { p_group_id: 'g-captains', p_hidden: false },
    ]);
  });

  it('shows the icon and colour an admin gave the group on its pill, with heavier lines', async () => {
    await openGroup('coach', group(), { look: { icon: 'star', colour: 'teal' } });
    const circle = within(screen.getByLabelText(/About this group$/)).getByTestId('monogram', { includeHiddenElements: true });
    expect(within(circle).getByTestId('icon-heavy', { includeHiddenElements: true })).toBeTruthy();
    expect(within(circle).getAllByText(String.fromCharCode(GLYPH_STAR), { includeHiddenElements: true })[0]).toHaveStyle({ color: '#00C9A7' });
  });

  it('draws an inverted circle filled with the group’s colour, the icon cut out to the pill behind', async () => {
    await openGroup('coach', group(), { look: { icon: 'star', colour: 'pink', inverted: true } });
    const circle = within(screen.getByLabelText(/About this group$/)).getByTestId('monogram', { includeHiddenElements: true });
    expect(circle).toHaveStyle({ backgroundColor: '#FF3EA5' });
    expect(within(circle).getAllByText(String.fromCharCode(GLYPH_STAR), { includeHiddenElements: true })[0]).toHaveStyle({ color: Colors.backgroundElement });
  });

  it('draws an old solid circle as the group icon, inverted', async () => {
    await openGroup('coach', group(), { look: { icon: 'solid', colour: 'pink' } });
    const circle = within(screen.getByLabelText(/About this group$/)).getByTestId('monogram', { includeHiddenElements: true });
    expect(circle).toHaveStyle({ backgroundColor: '#FF3EA5' });
    expect(within(circle).getAllByText(String.fromCharCode(GLYPH_USERS), { includeHiddenElements: true })[0]).toHaveStyle({ color: Colors.backgroundElement });
  });

  it('keeps the default group icon when the club’s database has no icons yet', async () => {
    await openGroup('coach', group(), { errors: { my_chat_group_icons: 'function does not exist' } });
    const circle = within(screen.getByLabelText(/About this group$/)).getByTestId('monogram', { includeHiddenElements: true });
    expect(within(circle).getAllByText(String.fromCharCode(GLYPH_USERS), { includeHiddenElements: true }).length).toBeGreaterThan(0);
  });

  it('offers the icon and colour to admins only', async () => {
    await openGroup('coach', group());
    await fireEvent.press(screen.getByLabelText(/About this group$/));
    expect(screen.queryByText('Icon and colour')).toBeNull();
  });

  it('lets an admin choose the icon and colour, saving each choice at once', async () => {
    await openGroup('admin', group());
    await fireEvent.press(screen.getByLabelText(/About this group$/));
    expect(screen.queryByLabelText('Icon: Star')).toBeNull();
    await fireEvent.press(screen.getByText('Icon and colour'));
    await fireEvent.press(screen.getByLabelText('Icon: Star'));
    await settle();
    await fireEvent.press(screen.getByLabelText('Colour: Teal'));
    await settle();
    expect(rpcCalls('admin_set_chat_group_icon')).toEqual([
      { p_group_id: 'g-captains', p_icon: 'star', p_colour: null },
      { p_group_id: 'g-captains', p_icon: 'star', p_colour: 'teal' },
    ]);
    expect(screen.getByLabelText('Icon: Star')).toBeSelected();
    // The solid circle is gone: Invert colours fills the circle instead.
    expect(screen.queryByLabelText('Icon: Solid circle')).toBeNull();
    expect(screen.getByLabelText('Invert colours')).not.toBeChecked();
    await fireEvent(screen.getByLabelText('Invert colours'), 'valueChange', true);
    await settle();
    expect(rpcCalls('admin_set_chat_group_inverted')).toEqual([
      { p_group_id: 'g-captains', p_inverted: true },
    ]);
    expect(rpcCalls('admin_set_chat_group_icon')).toHaveLength(2);
    expect(screen.getByLabelText('Invert colours')).toBeChecked();
    // The pill's circle shows it at once.
    const circle = within(screen.getByLabelText(/About this group$/)).getByTestId('monogram', { includeHiddenElements: true });
    expect(circle).toHaveStyle({ backgroundColor: '#00C9A7' });
    // Picking another icon keeps it inverted, and saves only the icon.
    await fireEvent.press(screen.getByLabelText('Colour: None'));
    await settle();
    expect(rpcCalls('admin_set_chat_group_icon').slice(2)).toEqual([
      { p_group_id: 'g-captains', p_icon: 'star', p_colour: null },
    ]);
    expect(rpcCalls('admin_set_chat_group_inverted')).toHaveLength(1);
    await fireEvent(screen.getByLabelText('Invert colours'), 'valueChange', false);
    await settle();
    expect(rpcCalls('admin_set_chat_group_inverted')).toEqual([
      { p_group_id: 'g-captains', p_inverted: true },
      { p_group_id: 'g-captains', p_inverted: false },
    ]);
  });

  it('switches Invert colours back if it doesn’t save', async () => {
    await openGroup('admin', group(), {
      errors: { admin_set_chat_group_inverted: 'Only admins can choose a chat group’s icon' },
    });
    await fireEvent.press(screen.getByLabelText(/About this group$/));
    await fireEvent.press(screen.getByText('Icon and colour'));
    await fireEvent(screen.getByLabelText('Invert colours'), 'valueChange', true);
    await settle();
    expect(screen.getByText('Only admins can choose a chat group’s icon')).toBeTruthy();
    expect(screen.getByLabelText('Invert colours')).not.toBeChecked();
  });

  it('puts the circle back and says why when an admin’s choice doesn’t save', async () => {
    await openGroup('admin', group(), {
      errors: { admin_set_chat_group_icon: 'Only admins can choose a chat group’s icon' },
    });
    await fireEvent.press(screen.getByLabelText(/About this group$/));
    await fireEvent.press(screen.getByText('Icon and colour'));
    await fireEvent.press(screen.getByLabelText('Icon: Flag'));
    await settle();
    expect(screen.getByText('Only admins can choose a chat group’s icon')).toBeTruthy();
    expect(screen.getByLabelText('Icon: Group')).toBeSelected();
  });

  it('mutes and unmutes the group’s notifications for the member alone', async () => {
    await openGroup('coach', group());
    await fireEvent.press(screen.getByLabelText(/About this group$/));
    expect(screen.getByText(/Muting stops this group’s notifications for you alone/)).toBeTruthy();
    await fireEvent.press(screen.getByText('Mute notifications'));
    await settle();
    expect(rpcCalls('set_chat_group_muted')).toEqual([{ p_group_id: 'g-captains', p_muted: true }]);
    expect(screen.getByText(/Muted: no notifications for this group/)).toBeTruthy();
    await fireEvent.press(screen.getByText('Unmute notifications'));
    await settle();
    expect(rpcCalls('set_chat_group_muted')).toEqual([
      { p_group_id: 'g-captains', p_muted: true },
      { p_group_id: 'g-captains', p_muted: false },
    ]);
  });

  it('shows a group the member muted as muted', async () => {
    await openScreen(
      'coach',
      { 'messages/group/[id]': ChatGroupScreen },
      '/messages/group/g-captains',
      {},
      {
        rpcs: {
          my_chat_groups: [group()],
          chat_group_posts: POSTS,
          chat_group_members: MEMBERS,
          my_muted_chat_groups: [{ group_id: 'g-captains' }],
        },
      },
    );
    await fireEvent.press(screen.getByLabelText(/About this group$/));
    expect(screen.getByText('Unmute notifications')).toBeTruthy();
  });

  it('shows the database’s refusal to mute', async () => {
    await openGroup('coach', group(), { errors: { set_chat_group_muted: 'Chat groups are turned off for the club' } });
    await fireEvent.press(screen.getByLabelText(/About this group$/));
    await fireEvent.press(screen.getByText('Mute notifications'));
    await settle();
    expect(screen.getByText('Chat groups are turned off for the club')).toBeTruthy();
    expect(screen.getByText('Mute notifications')).toBeTruthy();
  });

  it('shows a group an admin set up with nobody else in it yet, without a box to post in', async () => {
    await openGroup('admin', group({ kind: 'custom', name: 'Just me', member_count: 1 }), {
      posts: [],
      members: [MEMBERS[0]],
    });
    expect(screen.container.queryAll((n) => n.type === 'TextInput')).toHaveLength(0);
    expect(screen.getByText(/^Nobody else is in this group yet\./)).toBeTruthy();
    expect(screen.getByText('No posts yet')).toBeTruthy();
    expect(screen.queryByText('Start the conversation below.')).toBeNull();
  });

  it('says so when the group isn’t available', async () => {
    await openScreen(
      'coach',
      { 'messages/group/[id]': ChatGroupScreen },
      '/messages/group/nope',
      {},
      {
        rpcs: { my_chat_groups: [] },
      },
    );
    expect(screen.getByText('This group isn’t available.')).toBeTruthy();
  });

  it('says the group didn’t load, not that it’s gone, when the first load fails, and tries again', async () => {
    const errors: Record<string, string> = { my_chat_groups: 'Network request failed' };
    await openGroup('coach', group(), { errors });
    expect(screen.getByText('This group didn’t load. Check your connection.')).toBeTruthy();
    expect(screen.queryByText('This group isn’t available.')).toBeNull();
    delete errors.my_chat_groups;
    await fireEvent.press(screen.getByText('Try again'));
    await settle();
    expect(screen.getByText(POSTS[0].body)).toBeTruthy();
    expect(screen.queryByText('This group didn’t load. Check your connection.')).toBeNull();
  });

  describe('reads only what it needs (Matt, 10 December 2026: "The performance of the app seems to have dropped")', () => {
    /** The open group's refresh, every 15 seconds. */
    const tick = async () => {
      await act(async () => {
        jest.advanceTimersByTime(15000);
      });
      await settle();
    };
    const count = (name: string) => rpcCalls(name).length;

    it('asks for the one group with its look, never the whole list or every icon', async () => {
      await openGroup('coach', group(), { look: { icon: 'flag', colour: 'teal' } });
      expect(screen.getByText(POSTS[0].body)).toBeTruthy();
      expect(rpcCalls('my_chat_group')).toEqual([{ p_group_id: 'g-captains' }]);
      expect(count('my_chat_groups')).toBe(0);
      expect(count('my_chat_group_icons')).toBe(0);
    });

    it('refreshes only the group and its posts, and marks nothing read when nothing came', async () => {
      await openGroup('coach', group());
      const before = Object.fromEntries(
        ['my_chat_group', 'chat_group_posts', 'chat_group_members', 'chat_group_file_status',
          'chat_group_reaction_status', 'chat_club_reaction', 'mark_chat_group_read', 'my_chat_groups']
          .map((n) => [n, count(n)]),
      );
      expect(before.mark_chat_group_read).toBe(1);
      await tick();
      expect(count('my_chat_group')).toBe(before.my_chat_group + 1);
      expect(count('chat_group_posts')).toBe(before.chat_group_posts + 1);
      // Who is in it, and whether files and reactions work here, are asked as it opens.
      expect(count('chat_group_members')).toBe(before.chat_group_members);
      expect(count('chat_group_file_status')).toBe(before.chat_group_file_status);
      expect(count('chat_group_reaction_status')).toBe(before.chat_group_reaction_status);
      expect(count('chat_club_reaction')).toBe(before.chat_club_reaction);
      expect(count('mark_chat_group_read')).toBe(before.mark_chat_group_read);
      expect(count('my_chat_groups')).toBe(0);
      expect(screen.getByText(POSTS[0].body)).toBeTruthy();
    });

    it('marks the group read when a refresh brings a new post, and shows it', async () => {
      const posts = [...POSTS];
      await openGroup('coach', group(), { posts });
      const marked = count('mark_chat_group_read');
      // Someone else's post (MSG-23: the member's own needs no marking).
      posts.push({ ...POSTS[1], id: 'new-post', body: 'Bus leaves at 4', removed_by_name: null, created_at: '2026-11-24T09:00:00Z' });
      await tick();
      expect(screen.getByText('Bus leaves at 4')).toBeTruthy();
      expect(count('mark_chat_group_read')).toBe(marked + 1);
    });

    it('marks nothing read when the only new post is the member’s own', async () => {
      const posts = [...POSTS];
      await openGroup('coach', group(), { posts });
      const marked = count('mark_chat_group_read');
      posts.push({ ...POSTS[0], id: 'my-post', body: 'From my iPad', mine: true, created_at: '2026-11-24T09:00:00Z' });
      await tick();
      expect(screen.getByText('From my iPad')).toBeTruthy();
      expect(count('mark_chat_group_read')).toBe(marked);
    });

    describe('trips to the database (MSG-23; Matt, 20 December 2026: "After posting a group chat things really slowed down")', () => {
      /**
       * Holds every call to the database until the test lets them all go, one
       * trip at a time, and counts the trips until nothing more is asked:
       * questions asked together are one trip, a question that waits for
       * another's answer is one more.
       */
      async function tripsFor(action: () => unknown) {
        const rpc = supabase.rpc as jest.Mock;
        const real = rpc.getMockImplementation()!;
        let held: (() => void)[] = [];
        const names: string[] = [];
        let trips = 0;
        rpc.mockImplementation((name: string, args?: Record<string, unknown>) =>
          new Promise((resolve) => {
            held.push(() => resolve(real(name, args)));
            names.push(`${trips}:${name}`);
          }),
        );
        try {
          // Not awaited: what it starts waits on the held calls.
          const done = act(async () => {
            await action();
          });
          await settle();
          while (held.length > 0) {
            trips += 1;
            if (trips > 8) throw new Error(`Still asking after 8 trips: ${names.join(', ')}`);
            const now = held;
            held = [];
            await act(async () => {
              for (const release of now) release();
            });
            await settle();
          }
          await done;
          return trips;
        } finally {
          rpc.mockImplementation(real);
        }
      }
      const everything = {
        chat_group_reaction_status: 'on',
        chat_group_file_status: 'on',
        chat_group_reactions: [],
        chat_post_files: [],
      };

      beforeEach(() => {
        setClubFeatures({ chatGroups: true, chatReactions: true, chatFiles: true });
      });

      it('shows a post in three trips, asking nothing that posting can’t change', async () => {
        await openGroup('coach', group(), { rpcs: everything });
        expect(count('chat_group_reactions')).toBeGreaterThan(0);
        (supabase.rpc as jest.Mock).mockClear();
        await fireEvent.changeText(screen.getByPlaceholderText('Write a message'), 'See you there');
        const trips = await tripsFor(() => fireEvent.press(screen.getByLabelText('Post')));
        // The post itself, then the group and its posts, then the posts'
        // reactions and files together. It used to be five, one after another.
        expect(trips).toBe(3);
        expect(count('post_to_chat_group')).toBe(1);
        expect(count('chat_group_posts')).toBe(1);
        for (const unchanged of ['chat_group_members', 'chat_group_reaction_status', 'chat_club_reaction',
          'chat_group_file_status', 'mark_chat_group_read', 'my_chat_groups'])
          expect([unchanged, count(unchanged)]).toEqual([unchanged, 0]);
      });

      it('opens in two trips: the group with what works in it, then its reactions, files and read mark', async () => {
        const errors: Record<string, string> = { my_chat_group: 'Network request failed' };
        await openGroup('coach', group(), { rpcs: everything, errors });
        expect(screen.getByText('Try again')).toBeTruthy();
        delete errors.my_chat_group;
        (supabase.rpc as jest.Mock).mockClear();
        const trips = await tripsFor(() => fireEvent.press(screen.getByText('Try again')));
        expect(trips).toBe(2);
        expect(screen.getByText(POSTS[0].body)).toBeTruthy();
        expect(count('chat_group_members')).toBe(1);
        expect(count('chat_group_reaction_status')).toBe(1);
        expect(count('chat_group_file_status')).toBe(1);
        expect(count('chat_group_reactions')).toBe(1);
        expect(count('chat_post_files')).toBe(1);
        expect(count('mark_chat_group_read')).toBe(1);
      });
    });

    describe('opens at the tap (MSG-24; Matt, 21 December 2026: "Opening a group chat can take 0.5-2 seconds … 2 seconds is too much. Even on empty group chats with very few people in them")', () => {
      /**
       * Holds the answers to the calls named (every call when none are), as a
       * slow connection would, until `release`; the rest answer at once.
       */
      function hold(names?: string[]) {
        const rpc = supabase.rpc as jest.Mock;
        const real = rpc.getMockImplementation()!;
        let held: (() => void)[] = [];
        rpc.mockImplementation((name: string, args?: Record<string, unknown>) =>
          !names || names.includes(name)
            ? new Promise((resolve) => held.push(() => resolve(real(name, args))))
            : real(name, args),
        );
        return {
          held: () => held.length,
          async release() {
            rpc.mockImplementation(real);
            const now = held;
            held = [];
            await act(async () => {
              for (const go of now) go();
            });
            await settle();
          },
        };
      }

      const everything = {
        chat_group_reaction_status: 'on',
        chat_group_file_status: 'on',
        chat_group_reactions: [],
        chat_post_files: [],
      };

      beforeEach(() => {
        setClubFeatures({ chatGroups: true, chatReactions: true, chatFiles: true });
      });

      const both = {
        'messages/index': MessagesScreen,
        'messages/group/[id]': ChatGroupScreen,
      };

      async function openInboxAndGroup(g: ChatGroup) {
        await openScreen('coach', both, '/messages', { message_recipients: [] }, {
          rpcs: {
            my_sent_messages: [],
            my_chat_groups: [g],
            my_muted_chat_groups: [],
            my_pinned_chat_groups: [],
            my_chat_group_icons: [],
            chat_group_posts: POSTS,
            chat_group_members: MEMBERS,
            ...everything,
          },
        });
      }

      it('shows a group the Inbox listed, with its name and box to write in, before the database answers', async () => {
        const g = group({ last_post: 'Nothing yet' });
        await openInboxAndGroup(g);
        const slow = hold();
        await act(async () => {
          router.push(`/messages/group/${g.id}`);
        });
        await tick();
        expect(slow.held()).toBeGreaterThan(0);
        expect(screen.getAllByText(g.name).length).toBeGreaterThan(0);
        expect(screen.getByPlaceholderText('Write a message')).toBeTruthy();
        await slow.release();
        expect(screen.getByText(POSTS[0].body)).toBeTruthy();
        // The database is still asked, and has the last word.
        expect(rpcCalls('my_chat_group')).toContainEqual({ p_group_id: g.id });
        expect(rpcCalls('chat_group_posts')).toContainEqual({ p_group_id: g.id });
      });

      it('shows the posts from the last visit straight away when the group opens again', async () => {
        const g = group();
        await openInboxAndGroup(g);
        await act(async () => {
          router.push(`/messages/group/${g.id}`);
        });
        await settle();
        expect(screen.getByText(POSTS[0].body)).toBeTruthy();
        await act(async () => {
          router.back();
        });
        await settle();
        const slow = hold();
        await act(async () => {
          router.push(`/messages/group/${g.id}`);
        });
        await tick();
        expect(slow.held()).toBeGreaterThan(0);
        expect(screen.getByText(POSTS[0].body)).toBeTruthy();
        await slow.release();
        expect(screen.getByText(POSTS[0].body)).toBeTruthy();
      });

      it('puts the database’s answer in place of what it remembered', async () => {
        const g = group();
        await openInboxAndGroup(g);
        await act(async () => {
          router.push(`/messages/group/${g.id}`);
        });
        await settle();
        await act(async () => {
          router.back();
        });
        await settle();
        // Since the last visit a coach took the member out of the group.
        const rpc = supabase.rpc as jest.Mock;
        const real = rpc.getMockImplementation()!;
        rpc.mockImplementation((name: string, args?: Record<string, unknown>) =>
          name === 'my_chat_group' || name === 'chat_group_posts'
            ? Promise.resolve({ data: [], error: null })
            : real(name, args),
        );
        await act(async () => {
          router.push(`/messages/group/${g.id}`);
        });
        await settle();
        expect(screen.getByText('This group isn’t available.')).toBeTruthy();
        expect(screen.queryByText(POSTS[0].body)).toBeNull();
      });

      it('shows the group and its posts without waiting for who is in it or what works there', async () => {
        const slowNames = ['rpc/chat_group_members', 'rpc/chat_group_reaction_status', 'rpc/chat_club_reaction', 'rpc/chat_group_file_status'];
        let held: (() => void)[] = [];
        await openScreen('coach', { 'messages/group/[id]': ChatGroupScreen }, '/messages/group/g-captains', {}, {
          rpcs: { my_chat_groups: [group()], chat_group_posts: POSTS, chat_group_members: MEMBERS, ...everything },
          wrapQuery: (name, built) =>
            slowNames.includes(name) && held !== null
              ? new Promise((resolve) => held.push(() => resolve(built)))
              : built,
        });
        expect(held.length).toBe(4);
        expect(screen.getByText(POSTS[0].body)).toBeTruthy();
        expect(screen.getByPlaceholderText('Write a message')).toBeTruthy();
        // Reactions and files wait for whether they work here.
        expect(count('chat_group_reactions')).toBe(0);
        const now = held;
        held = [];
        await act(async () => {
          for (const go of now) go();
        });
        await settle();
        expect(count('chat_group_reactions')).toBe(1);
        expect(count('chat_post_files')).toBe(1);
      });
    });

    it('asks again who is in it and what works here each time the group opens', async () => {
      await openGroup('coach', group());
      expect(count('chat_group_members')).toBe(1);
      expect(count('chat_group_file_status')).toBe(1);
    });

    it('still opens on a club whose database isn’t updated yet', async () => {
      await openGroup('coach', group(), {
        look: { icon: 'flag', colour: 'teal' },
        errors: { my_chat_group: 'Could not find the function public.my_chat_group(p_group_id) in the schema cache' },
      });
      expect(screen.getByText(POSTS[0].body)).toBeTruthy();
      expect(count('my_chat_groups')).toBe(1);
      expect(count('my_chat_group_icons')).toBe(1);
    });

    it('keeps the words being written while a refresh lands', async () => {
      await openGroup('coach', group());
      await fireEvent.changeText(screen.getByPlaceholderText('Write a message'), 'Half a thought');
      await tick();
      expect(screen.getByDisplayValue('Half a thought')).toBeTruthy();
      await fireEvent.press(screen.getByLabelText('Post'));
      await settle();
      expect(rpcCalls('post_to_chat_group')).toEqual([{ p_group_id: 'g-captains', p_body: 'Half a thought' }]);
      expect(screen.queryByDisplayValue('Half a thought')).toBeNull();
    });
  });

  it('keeps an open group on screen when a later refresh fails', async () => {
    // On Matt's iPad (10 December 2026) an open group turned into "This group isn't available".
    const errors: Record<string, string> = {};
    await openGroup('coach', group(), { errors });
    expect(screen.getByText(POSTS[0].body)).toBeTruthy();
    errors.my_chat_groups = 'JWT expired';
    // Posting reloads the group.
    await fireEvent.changeText(screen.getByPlaceholderText('Write a message'), 'On my way');
    await fireEvent.press(screen.getByLabelText('Post'));
    await settle();
    expect(screen.queryByText('This group isn’t available.')).toBeNull();
    expect(screen.getByText(POSTS[0].body)).toBeTruthy();
  });

  it('keeps the box to write in to one row: the words between the plus and the arrow', async () => {
    // Matt, 10 December 2026: the empty box started two rows tall.
    await openGroup('coach', group());
    const row = within(screen.getByTestId('write-row'));
    expect(row.getByLabelText('Post to the group')).toBeTruthy();
    expect(row.getByLabelText('Post')).toBeTruthy();
    expect(row.getByPlaceholderText('Write a message')).toBeTruthy();
  });

  it('invites the first post in an empty group', async () => {
    await openGroup('coach', group(), { posts: [] });
    expect(screen.getByText('No posts yet')).toBeTruthy();
    expect(screen.getByText('Start the conversation below.')).toBeTruthy();
  });

  it('keeps the time and the read count off the member’s own posts: opening one shows both', async () => {
    await openGroup('coach', group(), {
      posts: [{ ...POSTS[0], mine: true, read_count: 2, recipient_count: 3 }],
    });
    // The member's own posts don't carry their name, as in a messaging app.
    expect(screen.queryByText(POSTS[0].sender_name)).toBeNull();
    expect(screen.getByText(POSTS[0].body)).toBeTruthy();
    // Matt, 10 December 2026: the line under each bubble took too much room.
    expect(screen.queryByText(/Read by/)).toBeNull();
    expect(screen.queryByText(/\d{1,2}:\d{2}\s?(am|pm)/i)).toBeNull();
    // Tapping the post opens it, where who has read it is listed.
    const push = jest.spyOn(router, 'push').mockImplementation(() => {});
    await fireEvent.press(screen.getByText(POSTS[0].body));
    expect(push).toHaveBeenCalledWith({ pathname: '/messages/[id]', params: { id: POSTS[0].id } });
    push.mockRestore();
  });

  describe('laid out like a conversation', () => {
    // Today is Sunday 18 October 2026. Newest first, as the database returns them.
    const post = (id: string, senderId: string, name: string, body: string, at: string): ChatPost => ({
      ...POSTS[0],
      id,
      sender_id: senderId,
      sender_name: name,
      body,
      created_at: at,
    });
    const TALK = [
      post('t5', 'someone', 'Sample captain', 'See you at 5', '2026-10-18T01:10:00Z'),
      post('t4', 'someone', 'Sample captain', 'Got the cones', '2026-10-18T01:05:00Z'),
      post('t3', 'coach-2', 'Other coach', 'Bibs are packed', '2026-10-18T01:00:00Z'),
      post('t2', 'someone', 'Sample captain', 'Who has the bibs?', '2026-10-17T07:00:00Z'),
      post('t1', 'someone', 'Sample captain', 'Good game all', '2026-10-10T07:00:00Z'),
    ];

    it('heads each day’s posts with the day, oldest at the top', async () => {
      await openGroup('coach', group(), { posts: TALK });
      // The headings among the posts; the group's name in the pill above them is one too.
      const days = within(screen.getByTestId('chat-posts'))
        .getAllByRole('header')
        .map((h) => h.props.children);
      // The list is drawn newest first, so the days read Today, Yesterday, then the date.
      expect(days.slice(0, 2)).toEqual(['Today', 'Yesterday']);
      expect(days).toHaveLength(3);
      expect(days[2]).toMatch(/10/);
    });

    it('names someone once for a run of their posts, and again after someone else or a new day', async () => {
      await openGroup('coach', group(), { posts: TALK });
      // t1 (its own day), t2 (a new day), t4 (after Other coach); not t5, which follows t4.
      expect(screen.getAllByText('Sample captain')).toHaveLength(3);
      expect(screen.getAllByText('Other coach')).toHaveLength(1);
      for (const body of ['See you at 5', 'Got the cones', 'Bibs are packed', 'Who has the bibs?', 'Good game all']) {
        expect(screen.getByText(body)).toBeTruthy();
      }
    });

    it('still names every post from a sender the database gives no id for', async () => {
      await openGroup('coach', group(), {
        posts: [
          { ...post('n2', '', 'Former member', 'Second', '2026-10-18T01:05:00Z'), sender_id: null },
          { ...post('n1', '', 'Former member', 'First', '2026-10-18T01:00:00Z'), sender_id: null },
        ],
      });
      expect(screen.getAllByText('Former member')).toHaveLength(2);
    });
  });

  // The look Matt asked for on 9 December 2026: "It should feel more like this Claude chat."
  describe('polished like a chat app', () => {
    const post = (id: string, senderId: string, name: string, body: string, at: string): ChatPost => ({
      ...POSTS[0],
      id,
      sender_id: senderId,
      sender_name: name,
      body,
      created_at: at,
    });
    const styleOf = (node: { props: { style?: unknown } }) =>
      StyleSheet.flatten(
        (typeof node.props.style === 'function'
          ? (node.props.style as (state: { pressed: boolean }) => unknown)({ pressed: false })
          : node.props.style) as object,
      ) as Record<string, unknown>;

    it('names someone again when they post more than ten minutes after their last post', async () => {
      await openGroup('coach', group(), {
        posts: [
          post('r3', 'someone', 'Sample captain', 'Much later', '2026-10-18T01:30:00Z'),
          post('r2', 'someone', 'Sample captain', 'Straight after', '2026-10-18T01:09:00Z'),
          post('r1', 'someone', 'Sample captain', 'First', '2026-10-18T01:00:00Z'),
        ],
      });
      // r1 and r3 carry the name; r2, nine minutes after r1, shares r1's.
      expect(screen.getAllByText('Sample captain')).toHaveLength(2);
    });

    it('shows someone else’s name in the text colour, never the club’s, with their initials beside it', async () => {
      await openGroup('coach', group(), { posts: [POSTS[0]] });
      expect(styleOf(screen.getByText('Sample coach')).color).toBe(Colors.text);
      // Initials only, hidden from screen readers: no picture, and nothing to open.
      const circles = within(screen.getByTestId('chat-posts')).getAllByTestId('monogram', {
        includeHiddenElements: true,
      });
      expect(circles).toHaveLength(1);
      expect(within(circles[0]).getByText('SC', { includeHiddenElements: true })).toBeTruthy();
      expect(circles[0].props.onPress).toBeUndefined();
    });

    it('draws a New line where the posts the member hadn’t read start', async () => {
      const talk = [
        post('n3', 'someone', 'Sample captain', 'Newest', '2026-10-18T01:10:00Z'),
        post('n2', 'coach-2', 'Other coach', 'First unread', '2026-10-18T01:05:00Z'),
        post('n1', 'someone', 'Sample captain', 'Already read', '2026-10-18T01:00:00Z'),
      ];
      await openGroup('coach', group({ unread_count: 2 }), { posts: talk });
      // Drawn newest first: the line comes after Newest and First unread, before Already read.
      const order = within(screen.getByTestId('chat-posts'))
        .getAllByText(/^(Newest|First unread|New|Already read)$/)
        .map((n) => n.props.children);
      expect(order).toEqual(['Newest', 'New', 'First unread', 'Already read']);
    });

    it.each([
      ['nothing is unread', 0],
      ['every post shown is unread', 3],
    ])('draws no New line when %s', async (_l, unread) => {
      await openGroup('coach', group({ unread_count: unread }), {
        posts: [
          post('n3', 'someone', 'Sample captain', 'Newest', '2026-10-18T01:10:00Z'),
          post('n2', 'coach-2', 'Other coach', 'Middle', '2026-10-18T01:05:00Z'),
          post('n1', 'someone', 'Sample captain', 'Oldest', '2026-10-18T01:00:00Z'),
        ],
      });
      expect(screen.queryByText('New')).toBeNull();
    });

    it('lights the arrow that posts only once there is something to send', async () => {
      await openGroup('coach', group());
      expect(styleOf(screen.getByLabelText('Post')).backgroundColor).toBe(Colors.backgroundSelected);
      await fireEvent.changeText(screen.getByPlaceholderText('Write a message'), '   ');
      expect(styleOf(screen.getByLabelText('Post')).backgroundColor).toBe(Colors.backgroundSelected);
      await fireEvent.changeText(screen.getByPlaceholderText('Write a message'), 'On my way');
      expect(styleOf(screen.getByLabelText('Post')).backgroundColor).toBe(Colors.accent);
    });

    it('shows the words at once while they send, and empties the box for the next ones', async () => {
      let posting = false;
      const whileSending: boolean[] = [];
      await openScreen('coach', { 'messages/group/[id]': ChatGroupScreen }, '/messages/group/g-captains', {}, {
        rpcs: { my_chat_groups: [group()], chat_group_members: MEMBERS },
        rpcHandlers: {
          // Asked again once the post is saved: by then the words are on screen, greyed.
          chat_group_posts: () => {
            if (posting) whileSending.push(screen.queryByText('Sending…') !== null);
            return POSTS;
          },
        },
      });
      expect(screen.queryByText('Sending…')).toBeNull();
      await fireEvent.changeText(screen.getByPlaceholderText('Write a message'), 'On my way');
      posting = true;
      await fireEvent.press(screen.getByLabelText('Post'));
      await settle();
      expect(whileSending).toEqual([true]);
      expect(rpcCalls('post_to_chat_group')).toEqual([{ p_group_id: 'g-captains', p_body: 'On my way' }]);
      // Saved: the greyed copy gives way to the post the database returns.
      expect(screen.queryByText('Sending…')).toBeNull();
      expect(screen.getByPlaceholderText('Write a message').props.value).toBe('');
    });

    it('puts the words back in the box when the database refuses them', async () => {
      await openGroup('coach', group(), { errors: { post_to_chat_group: 'You’re not in this group' } });
      await fireEvent.changeText(screen.getByPlaceholderText('Write a message'), 'On my way');
      await fireEvent.press(screen.getByLabelText('Post'));
      await settle();
      expect(screen.getByText('You’re not in this group')).toBeTruthy();
      expect(screen.queryByText('Sending…')).toBeNull();
      expect(screen.getByPlaceholderText('Write a message').props.value).toBe('On my way');
    });

    it('offers a way back to the newest post once the member has scrolled well away from it', async () => {
      await openGroup('coach', group());
      expect(screen.queryByLabelText('Go to the newest post')).toBeNull();
      const scrollTo = (y: number) =>
        fireEvent.scroll(screen.getByTestId('chat-posts'), {
          nativeEvent: {
            contentOffset: { x: 0, y },
            contentSize: { width: 390, height: 3000 },
            layoutMeasurement: { width: 390, height: 700 },
          },
        });
      await scrollTo(120);
      expect(screen.queryByLabelText('Go to the newest post')).toBeNull();
      await scrollTo(900);
      expect(screen.getByLabelText('Go to the newest post')).toBeTruthy();
      await scrollTo(0);
      expect(screen.queryByLabelText('Go to the newest post')).toBeNull();
    });

    it('says who sees a post in small print under the box, in the same words as before', async () => {
      await openGroup('coach', group());
      expect(
        screen.getByText(
          'Everyone in the group sees your post. Members under 18 are in it, so their parents or guardians see every post.',
        ),
      ).toBeTruthy();
    });
  });

  // Matt, 9 December 2026: "The Dynamic Island type thing at the top is awesome too."
  describe('the pill at the top', () => {
    const pill = () => screen.getByLabelText(/About this group$/);

    it('names the group and how many are in it, and opens out to everything About this group held', async () => {
      await openGroup('coach', group());
      expect(pill().props.accessibilityLabel).toBe(`${STAFF}, 2 people. About this group`);
      expect(pill().props.accessibilityState).toEqual({ expanded: false });
      // Closed, it holds none of the details.
      for (const text of ['Mute notifications', 'Archive this group', 'Blocked people']) {
        expect(screen.queryByText(text)).toBeNull();
      }
      await fireEvent.press(pill());
      expect(pill().props.accessibilityState).toEqual({ expanded: true });
      for (const text of [
        'Sample coach',
        'Coach',
        'Sample captain (under 18)',
        'Captain',
        'Mute notifications',
        'Muting stops this group’s notifications for you alone. It stays in your Inbox.',
        'Archive this group',
        'Archiving moves it to Archived. New posts still reach you, already marked read.',
        'Blocked people',
        'To block someone, open one of their posts. You stop seeing their posts in your groups.',
        'Worried about a post? Open it and report it, or raise a concern',
      ]) {
        expect(screen.getAllByText(text).length).toBeGreaterThan(0);
      }
    });

    it('closes again from the pill, or from anywhere on the conversation behind it', async () => {
      await openGroup('coach', group());
      await fireEvent.press(pill());
      expect(screen.getByText('Archive this group')).toBeTruthy();
      await fireEvent.press(pill());
      expect(screen.queryByText('Archive this group')).toBeNull();
      await fireEvent.press(pill());
      await fireEvent.press(screen.getByLabelText('Close the group’s details'));
      expect(screen.queryByText('Archive this group')).toBeNull();
      expect(screen.queryByLabelText('Close the group’s details')).toBeNull();
    });

    it('opens Blocked people from it', async () => {
      const push = jest.spyOn(router, 'push').mockImplementation(() => {});
      try {
        await openGroup('coach', group());
        await fireEvent.press(pill());
        await fireEvent.press(screen.getByText('Blocked people'));
        expect(push).toHaveBeenCalledWith('/messages/blocked');
      } finally {
        push.mockRestore();
      }
    });

    it('has Back beside it on a phone, which goes back to Messages', async () => {
      const back = jest.spyOn(router, 'back').mockImplementation(() => {});
      const canGoBack = jest.spyOn(router, 'canGoBack').mockReturnValue(true);
      try {
        await openGroup('coach', group());
        // No close button on a phone: that is for a group open beside the Inbox.
        expect(screen.queryByLabelText(`Close ${STAFF}`)).toBeNull();
        await fireEvent.press(screen.getByLabelText('Back'));
        expect(back).toHaveBeenCalled();
      } finally {
        back.mockRestore();
        canGoBack.mockRestore();
      }
    });

    it('gives a member under 18 the pill without the list of who is in the group', async () => {
      await openGroup(morePersonas.under18Athlete, group({ can_post: false, read_only_reason: 'under_18' }), {
        members: [],
      });
      expect(pill().props.accessibilityLabel).toBe(
        `${STAFF}, Mute it, archive it, or report a post. About this group`,
      );
      await fireEvent.press(pill());
      expect(screen.queryByText('Coach')).toBeNull();
      expect(screen.queryByText(/\(under 18\)$/)).toBeNull();
      expect(screen.getByText('Archive this group')).toBeTruthy();
      expect(screen.getByText('Worried about a post? Open it and report it, or raise a concern')).toBeTruthy();
    });
  });

  it('opens at the newest post and loads older ones as the member scrolls up', async () => {
    const page = Array.from({ length: POSTS_PAGE }, (_, i) => ({
      ...POSTS[0],
      id: `p${i}`,
      body: `Post ${i}`,
      created_at: new Date(Date.UTC(2026, 10, 24, 0, i)).toISOString(),
    }));
    await openGroup('coach', group(), { posts: page });
    // Drawn upside down, newest first, so it starts at the newest post.
    const list = screen.getByTestId('chat-posts');
    expect(list.props.inverted).toBe(true);
    expect(screen.getByText(`Post ${POSTS_PAGE - 1}`)).toBeTruthy();
    expect(screen.queryByText('Start of the group')).toBeNull();
    await scrollToOldest();
    expect(rpcCalls('chat_group_posts').at(-1)).toEqual({
      p_group_id: 'g-captains',
      p_before: page[0].created_at,
    });
  });

  it('says where the group starts and asks for nothing older', async () => {
    await openGroup('coach', group());
    expect(screen.getByText('Start of the group')).toBeTruthy();
    const before = rpcCalls('chat_group_posts').length;
    await scrollToOldest();
    expect(rpcCalls('chat_group_posts')).toHaveLength(before);
  });
});

// ---------------------------------------------------------------------------
// Admins' groups

const ADMIN_GROUP: AdminChatGroup = {
  id: 'g-selectors',
  name: 'Selectors',
  roles: ['coach'],
  team_ids: [TEAM.id],
  people: ['admin'],
  member_count: 5,
  under_18_count: 1,
  post_count: 3,
  created_by_name: 'Sample admin',
  created_at: '2026-11-24T07:00:00Z',
  closed_at: null,
};

describe('admins’ chat groups', () => {
  it('lists the groups admins set up, with who is in them but no posts', async () => {
    await openScreen(
      'admin',
      { 'admin/chat-groups/index': AdminChatGroups },
      '/admin/chat-groups',
      {
        teams: [TEAM],
      },
      {
        rpcs: {
          admin_chat_groups: [
            ADMIN_GROUP,
            {
              ...ADMIN_GROUP,
              id: 'g2',
              name: 'Old',
              closed_at: '2026-11-01T00:00:00Z',
              under_18_count: 0,
              post_count: 1,
            },
          ],
        },
      },
    );
    expect(screen.getByText('Selectors')).toBeTruthy();
    expect(screen.getAllByText(`Coaches in ${TEAM.name}, plus 1 person`)).toHaveLength(2);
    expect(screen.getByText(/5 people, 1 under 18 · 3 posts/)).toBeTruthy();
    expect(screen.getByText('Old (closed)')).toBeTruthy();
    expect(screen.getByText(/1 post$/)).toBeTruthy();
  });

  it('says so when there are none', async () => {
    await openScreen(
      'admin',
      { 'admin/chat-groups/index': AdminChatGroups },
      '/admin/chat-groups',
      {},
      {
        rpcs: { admin_chat_groups: [] },
      },
    );
    expect(screen.getByText('No groups set up yet.')).toBeTruthy();
  });

  it('sets up a new group with the admin in it, by squad or team and role', async () => {
    const back = jest.spyOn(router, 'back').mockImplementation(() => {});
    await openScreen(
      'admin',
      { 'admin/chat-groups/edit': AdminChatGroupEdit },
      '/admin/chat-groups/edit',
      {
        teams: [TEAM],
        profiles: [
          {
            id: 'admin',
            full_name: 'Sample admin',
            email: 'admin@example.test',
          },
        ],
      },
      {
        rpcs: {
          admin_chat_group_preview: [{ member_count: 3, under_18_count: 1 }],
        },
      },
    );
    expect(screen.getByText('3 people now. It follows squad, team and post changes.')).toBeTruthy();
    expect(toneOf(screen.getByText('This group includes members under 18'))).toBe('attention');
    expect(screen.getByText(/1 member is under 18/)).toBeTruthy();
    await fireEvent.changeText(screen.getByPlaceholderText('Such as Selectors'), 'Selectors');
    // Club roles and posts sit beside squads and teams (Matt, 24 November 2026).
    expect(screen.queryByText(/Only those in this squad or team/)).toBeNull();
    await fireEvent.press(screen.getByText('Admins'));
    await fireEvent.press(screen.getByText('Coaches'));
    await fireEvent.press(screen.getByText('Child Safety Officer'));
    expect(
      screen.getByText('All admins and coaches and the Child Safety Officer, plus 1 person'),
    ).toBeTruthy();
    await fireEvent.press(screen.getByText(TEAM.name));
    // Once a squad or team is chosen, Coaches means only its coaches; admins
    // stay the whole club's (Matt, 8 December 2026). One list of roles.
    expect(screen.queryByText('Only these roles in them (optional)')).toBeNull();
    expect(screen.getAllByText('Coaches')).toHaveLength(1);
    expect(screen.getByText(/Only those in this squad or team/)).toBeTruthy();
    expect(
      screen.getByText(
        `Coaches in ${TEAM.name}, all admins and the Child Safety Officer, plus 1 person`,
      ),
    ).toBeTruthy();
    // With an under 18 in it, the first Save only asks again.
    await fireEvent.press(screen.getByText('Save'));
    await settle();
    expect(rpcCalls('admin_save_chat_group')).toHaveLength(0);
    expect(screen.getByText('Tap Save again to set it up with them in it.')).toBeTruthy();
    await fireEvent.press(screen.getByText('Save with under 18s in it'));
    await settle();
    expect(rpcCalls('admin_save_chat_group')).toEqual([
      {
        p_id: null,
        p_name: 'Selectors',
        p_roles: [],
        p_team_ids: [TEAM.id],
        p_people: ['admin'],
        p_club_roles: ['admin', 'coach'],
        p_posts: ['child_safety_officer'],
        p_coach_titles: [],
      },
    ]);
    expect(rpcCalls('admin_chat_group_preview').at(-1)).toEqual({
      p_roles: [],
      p_team_ids: [TEAM.id],
      p_people: ['admin'],
      p_club_roles: ['admin', 'coach'],
      p_posts: ['child_safety_officer'],
      p_coach_titles: [],
    });
    expect(back).toHaveBeenCalled();
    back.mockRestore();
  });

  it('shows the database’s refusal when saving', async () => {
    await openScreen(
      'admin',
      { 'admin/chat-groups/edit': AdminChatGroupEdit },
      '/admin/chat-groups/edit',
      {
        profiles: [],
      },
      { rpcErrors: { admin_save_chat_group: 'Give the group a name' } },
    );
    await fireEvent.press(screen.getByText('Save'));
    await settle();
    expect(screen.getByText('Give the group a name')).toBeTruthy();
  });

  it('changes and closes an existing group', async () => {
    const back = jest.spyOn(router, 'back').mockImplementation(() => {});
    await openScreen(
      'admin',
      { 'admin/chat-groups/edit': AdminChatGroupEdit },
      '/admin/chat-groups/edit?id=g-selectors',
      {
        teams: [TEAM],
        profiles: [{ id: 'admin', full_name: 'Sample admin', email: null }],
      },
      {
        rpcs: {
          admin_chat_groups: [ADMIN_GROUP],
          admin_chat_group_preview: [{ member_count: 5, under_18_count: 0 }],
        },
      },
    );
    expect(screen.getByDisplayValue('Selectors')).toBeTruthy();
    expect(screen.queryByText('This group includes members under 18')).toBeNull();
    await fireEvent.press(screen.getByText('Close the group'));
    await settle();
    expect(rpcCalls('admin_set_chat_group_closed')).toEqual([
      { p_id: 'g-selectors', p_closed: true },
    ]);
    back.mockRestore();
  });

  it('deletes a group only after warning it is for good', async () => {
    const back = jest.spyOn(router, 'back').mockImplementation(() => {});
    await openScreen(
      'admin',
      { 'admin/chat-groups/edit': AdminChatGroupEdit },
      '/admin/chat-groups/edit?id=g-selectors',
      {
        teams: [TEAM],
        profiles: [{ id: 'admin', full_name: 'Sample admin', email: null }],
      },
      {
        rpcs: {
          admin_chat_groups: [ADMIN_GROUP],
          admin_chat_group_preview: [{ member_count: 5, under_18_count: 0 }],
        },
      },
    );
    expect(screen.queryByText('Deleting is permanent')).toBeNull();
    await fireEvent.press(screen.getByText('Delete the group'));
    await settle();
    // The first press only warns (Matt, 8 December 2026).
    expect(rpcCalls('admin_delete_chat_group')).toHaveLength(0);
    expect(toneOf(screen.getByText('Deleting is permanent'))).toBe('attention');
    expect(screen.getByText(/There’s no undo/)).toBeTruthy();
    await fireEvent.press(screen.getByText('Keep the group'));
    expect(screen.queryByText('Deleting is permanent')).toBeNull();
    await fireEvent.press(screen.getByText('Delete the group'));
    await fireEvent.press(screen.getByText('Delete for good'));
    await settle();
    expect(rpcCalls('admin_delete_chat_group')).toEqual([{ p_id: 'g-selectors' }]);
    expect(back).toHaveBeenCalled();
    back.mockRestore();
  });

  it('lets an admin give a group they set up an icon and colour from its page, saved at once', async () => {
    await openScreen(
      'admin',
      { 'admin/chat-groups/edit': AdminChatGroupEdit },
      '/admin/chat-groups/edit?id=g-selectors',
      {
        teams: [TEAM],
        profiles: [{ id: 'admin', full_name: 'Sample admin', email: null }],
      },
      {
        rpcs: {
          admin_chat_groups: [ADMIN_GROUP],
          admin_chat_group_preview: [{ member_count: 5, under_18_count: 0 }],
          my_chat_group_icons: [{ group_id: 'g-selectors', icon: 'flag', colour: 'red' }],
        },
      },
    );
    expect(screen.getByText('Icon and colour')).toBeTruthy();
    expect(screen.getByLabelText('Icon: Flag')).toBeSelected();
    expect(screen.getByLabelText('Colour: Red')).toBeSelected();
    await fireEvent(screen.getByLabelText('Invert colours'), 'valueChange', true);
    await settle();
    expect(rpcCalls('admin_set_chat_group_inverted')).toEqual([
      { p_group_id: 'g-selectors', p_inverted: true },
    ]);
    expect(rpcCalls('admin_set_chat_group_icon')).toHaveLength(0);
    expect(rpcCalls('admin_save_chat_group')).toHaveLength(0);
  });

  it('reads only the group it shows, with its look, never every group or every look', async () => {
    await openScreen(
      'admin',
      { 'admin/chat-groups/edit': AdminChatGroupEdit },
      '/admin/chat-groups/edit?id=g-selectors',
      { teams: [TEAM], profiles: [{ id: 'admin', full_name: 'Sample admin', email: null }] },
      {
        rpcs: {
          admin_chat_group: [{ ...ADMIN_GROUP, icon: 'flag', colour: 'red' }],
          admin_chat_group_preview: [{ member_count: 5, under_18_count: 0 }],
        },
      },
    );
    expect(screen.getByDisplayValue(ADMIN_GROUP.name)).toBeTruthy();
    expect(screen.getByLabelText('Icon: Flag')).toBeSelected();
    expect(rpcCalls('admin_chat_group')).toEqual([{ p_id: 'g-selectors' }]);
    expect(rpcCalls('admin_chat_groups')).toHaveLength(0);
    expect(rpcCalls('my_chat_group_icons')).toHaveLength(0);
  });

  it('still opens a group’s page on a club whose database isn’t updated yet', async () => {
    await openScreen(
      'admin',
      { 'admin/chat-groups/edit': AdminChatGroupEdit },
      '/admin/chat-groups/edit?id=g-selectors',
      { teams: [TEAM], profiles: [{ id: 'admin', full_name: 'Sample admin', email: null }] },
      {
        rpcs: {
          admin_chat_groups: [ADMIN_GROUP],
          admin_chat_group_preview: [{ member_count: 5, under_18_count: 0 }],
          my_chat_group_icons: [{ group_id: 'g-selectors', icon: 'flag', colour: 'red' }],
        },
        rpcErrors: {
          admin_chat_group: 'Could not find the function public.admin_chat_group(p_id) in the schema cache',
        },
      },
    );
    expect(screen.getByDisplayValue(ADMIN_GROUP.name)).toBeTruthy();
    expect(screen.getByLabelText('Icon: Flag')).toBeSelected();
    expect(rpcCalls('admin_chat_groups')).toHaveLength(1);
  });

  it('offers no icon or colour while setting up a new group: it has no circle yet', async () => {
    await openScreen(
      'admin',
      { 'admin/chat-groups/edit': AdminChatGroupEdit },
      '/admin/chat-groups/edit',
      { teams: [TEAM], profiles: [] },
      { rpcs: { admin_chat_group_preview: [{ member_count: 0, under_18_count: 0 }] } },
    );
    expect(screen.queryByText('Icon and colour')).toBeNull();
  });

  it('offers no Delete while setting up a new group', async () => {
    await openScreen(
      'admin',
      { 'admin/chat-groups/edit': AdminChatGroupEdit },
      '/admin/chat-groups/edit',
      { teams: [TEAM], profiles: [] },
      { rpcs: { admin_chat_group_preview: [{ member_count: 0, under_18_count: 0 }] } },
    );
    expect(screen.queryByText('Delete the group')).toBeNull();
  });

  it('opens a group saved before club roles sat beside squads with its roles as club roles', async () => {
    const back = jest.spyOn(router, 'back').mockImplementation(() => {});
    await openScreen(
      'admin',
      { 'admin/chat-groups/edit': AdminChatGroupEdit },
      '/admin/chat-groups/edit?id=g-committee',
      {
        teams: [TEAM],
        profiles: [{ id: 'admin', full_name: 'Sample admin', email: null }],
      },
      {
        rpcs: {
          admin_chat_groups: [
            {
              ...ADMIN_GROUP,
              id: 'g-committee',
              name: 'Committee chat',
              roles: ['committee'],
              team_ids: [],
              people: [],
              club_roles: [],
              posts: ['complaints_manager'],
            },
          ],
          admin_chat_group_preview: [{ member_count: 4, under_18_count: 0 }],
        },
      },
    );
    expect(screen.getByText('The committee and the Complaints Manager')).toBeTruthy();
    expect(screen.queryByText('Only these roles in them (optional)')).toBeNull();
    await fireEvent.press(screen.getByText('Save'));
    await settle();
    expect(rpcCalls('admin_save_chat_group')).toEqual([
      {
        p_id: 'g-committee',
        p_name: 'Committee chat',
        p_roles: [],
        p_team_ids: [],
        p_people: [],
        p_club_roles: ['committee'],
        p_posts: ['complaints_manager'],
        p_coach_titles: [],
      },
    ]);
    back.mockRestore();
  });

  it('sets up a group of head coaches with the admins', async () => {
    const back = jest.spyOn(router, 'back').mockImplementation(() => {});
    await openScreen(
      'admin',
      { 'admin/chat-groups/edit': AdminChatGroupEdit },
      '/admin/chat-groups/edit',
      {
        teams: [TEAM],
        profiles: [{ id: 'admin', full_name: 'Sample admin', email: null }],
      },
      { rpcs: { admin_chat_group_preview: [{ member_count: 4, under_18_count: 0 }] } },
    );
    await fireEvent.changeText(screen.getByPlaceholderText('Such as Selectors'), 'Head coaches');
    // Which coaches shows only once Coaches is chosen (Matt, 8 December 2026).
    expect(screen.queryByText('Which coaches (optional)')).toBeNull();
    await fireEvent.press(screen.getByText('Admins'));
    await fireEvent.press(screen.getByText('Coaches'));
    expect(screen.getByText('Which coaches (optional)')).toBeTruthy();
    await fireEvent.press(screen.getByText('Head coaches'));
    expect(screen.getByText('All admins and head coaches, plus 1 person')).toBeTruthy();
    await fireEvent.press(screen.getByText(TEAM.name));
    expect(
      screen.getByText(`Head coaches in ${TEAM.name} and all admins, plus 1 person`),
    ).toBeTruthy();
    await fireEvent.press(screen.getByText('Save'));
    await settle();
    expect(rpcCalls('admin_save_chat_group')).toEqual([
      {
        p_id: null,
        p_name: 'Head coaches',
        p_roles: [],
        p_team_ids: [TEAM.id],
        p_people: ['admin'],
        p_club_roles: ['admin', 'coach'],
        p_posts: [],
        p_coach_titles: ['head_coach'],
      },
    ]);
    back.mockRestore();
  });

  it('drops coach titles once Coaches is taken off', async () => {
    await openScreen(
      'admin',
      { 'admin/chat-groups/edit': AdminChatGroupEdit },
      '/admin/chat-groups/edit?id=g-selectors',
      {
        teams: [TEAM],
        profiles: [{ id: 'admin', full_name: 'Sample admin', email: null }],
      },
      {
        rpcs: {
          admin_chat_groups: [{ ...ADMIN_GROUP, coach_titles: ['assistant_coach'] }],
          admin_chat_group_preview: [{ member_count: 2, under_18_count: 0 }],
        },
      },
    );
    expect(screen.getByText(`Assistant coaches in ${TEAM.name}, plus 1 person`)).toBeTruthy();
    await fireEvent.press(screen.getByText('Coaches'));
    expect(screen.queryByText('Which coaches (optional)')).toBeNull();
    await settle();
    expect(rpcCalls('admin_chat_group_preview').at(-1)).toMatchObject({
      p_club_roles: [],
      p_coach_titles: [],
    });
  });

  it('keeps squad roles as club-wide roles when the last squad or team is taken off', async () => {
    await openScreen(
      'admin',
      { 'admin/chat-groups/edit': AdminChatGroupEdit },
      '/admin/chat-groups/edit?id=g-selectors',
      {
        teams: [TEAM],
        profiles: [{ id: 'admin', full_name: 'Sample admin', email: null }],
      },
      {
        rpcs: {
          admin_chat_groups: [ADMIN_GROUP],
          admin_chat_group_preview: [{ member_count: 5, under_18_count: 0 }],
        },
      },
    );
    expect(screen.getByText(`Coaches in ${TEAM.name}, plus 1 person`)).toBeTruthy();
    // A group saved with Coaches under "Only these roles in them" shows it
    // under Roles, with the line saying it means the team's coaches.
    expect(screen.getByText(/Only those in this squad or team/)).toBeTruthy();
    await fireEvent.press(screen.getByText(TEAM.name));
    expect(screen.queryByText(/Only those in this squad or team/)).toBeNull();
    expect(screen.getByText('All coaches, plus 1 person')).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------
// A post opened on its own

describe('a group post opened on its own', () => {
  const POST = {
    id: 'msg-1',
    sender_id: 'someone',
    sender_name: 'Sample captain',
    body: 'Something a coach removed',
    audience: 'chat' as const,
    audience_role: null,
    audience_label: `${TEAM.name} coaches and captains`,
    created_at: '2026-11-24T07:00:00Z',
    removed_at: '2026-11-24T08:00:00Z',
    removed_by_name: 'Sample coach',
  };
  const COPY = {
    read_at: null,
    for_children: null,
    for_child_names: null,
    chat_group_id: 'g-captains',
  };

  it('shows a hidden post greyed out with who hid it, and no inbox buttons for a member’s own copy', async () => {
    await openScreen('coach', { 'messages/[id]': MessageScreen }, '/messages/msg-1', {
      messages: [POST],
      message_recipients: [COPY],
    });
    // Only its author, the group's coaches and the author's parents still get it.
    expect(screen.getByText('Something a coach removed')).toBeTruthy();
    expect(screen.getByText(/^Hidden from the group by Sample coach\./)).toBeTruthy();
    expect(screen.getByText(`To ${TEAM.name} coaches and captains`)).toBeTruthy();
    expect(screen.queryByLabelText('Archive')).toBeNull();
    expect(screen.getByText('Report this message')).toBeTruthy();
  });

  it('keeps the inbox buttons on a parent’s copy, which lives in their inbox', async () => {
    await openScreen('guardian', { 'messages/[id]': MessageScreen }, '/messages/msg-1', {
      messages: [{ ...POST, removed_at: null, removed_by_name: null }],
      message_recipients: [
        {
          ...COPY,
          chat_group_id: null,
          for_children: ['child'],
          for_child_names: ['Sample Child'],
        },
      ],
    });
    expect(screen.getByText('Something a coach removed')).toBeTruthy();
    expect(screen.getByLabelText('Archive')).toBeTruthy();
  });
});
