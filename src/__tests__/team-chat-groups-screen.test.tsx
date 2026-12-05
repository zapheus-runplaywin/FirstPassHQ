/**
 * Club setup > Chat groups > Squad and team groups
 * (src/app/admin/chat-groups/teams.tsx): a chat group for everyone in one
 * squad or team, turned on and off by admins one at a time (Matt, 5 December
 * 2026). The database decides who is in each group and who can post
 * (20261205100000_whole_squad_team_chat_groups.sql, tested in
 * supabase/tests/whole-squad-team-chat-groups.sql); these check the screen:
 * - each current squad and team is listed with a switch, squads first;
 * - turning on a group with members under 18 warns first and turns on only
 *   when the admin confirms; one without under 18s turns on at once;
 * - turning off a group with unread posts warns first; one without turns off
 *   at once;
 * - parents and guardians can be left out of a group with under 18s;
 * - a parent reading the group is told why they can't post;
 * - the Chat groups page links to it while chat groups are on.
 */
import { router } from 'expo-router';
import { fireEvent, screen } from 'expo-router/testing-library';

import AdminChatGroups from '@/app/admin/chat-groups/index';
import TeamChatGroups from '@/app/admin/chat-groups/teams';
import ChatGroupScreen from '@/app/messages/group/[id]';
import {
  type AdminTeamChatGroup,
  type ChatGroup,
  GUARDIAN_READ_ONLY_NOTE,
  NO_COACH_NOTE,
} from '@/lib/chat-groups';
import { supabase } from '@/lib/supabase';

import { openScreen, resetClub, setClubFeatures, settle, TEAM } from './helpers/harness';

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

const rpcCalls = (name: string) =>
  ((supabase.rpc as jest.Mock).mock.calls as [string, Record<string, unknown>][])
    .filter(([n]) => n === name)
    .map(([, args]) => args);

beforeEach(() => {
  resetClub();
  setClubFeatures({ chatGroups: true });
  (supabase.rpc as jest.Mock).mockClear();
});

function row(extra: Partial<AdminTeamChatGroup> = {}): AdminTeamChatGroup {
  return {
    team_id: 'squad-1',
    team_name: '20 & Under',
    team_kind: 'squad',
    squad_id: null,
    group_id: null,
    is_on: false,
    include_guardians: true,
    turned_on_at: null,
    turned_on_by_name: null,
    member_count: 14,
    under_18_count: 0,
    guardian_count: 0,
    coach_count: 2,
    post_count: 0,
    unread_posts: 0,
    unread_people: 0,
    ...extra,
  };
}

async function openTeams(rows: AdminTeamChatGroup[]) {
  await openScreen(
    'admin',
    { 'admin/chat-groups/teams': TeamChatGroups },
    '/admin/chat-groups/teams',
    {},
    { rpcs: { admin_team_chat_groups: rows } },
  );
}

async function flip(label: string, on: boolean) {
  await fireEvent(screen.getByLabelText(label), 'valueChange', on);
  await settle();
}

describe('squad and team groups', () => {
  it('lists squads, then teams, each with its switch and who would be in it', async () => {
    await openTeams([
      row(),
      row({
        team_id: 'team-1',
        team_name: 'Open A',
        team_kind: 'team',
        is_on: true,
        member_count: 9,
        under_18_count: 2,
        guardian_count: 3,
        post_count: 12,
        unread_posts: 4,
        unread_people: 2,
      }),
    ]);
    expect(screen.getByText('Squads')).toBeTruthy();
    expect(screen.getByText('Teams')).toBeTruthy();
    expect(screen.getByLabelText('20 & Under whole squad').props.value).toBe(false);
    expect(screen.getByLabelText('Open A whole team').props.value).toBe(true);
    expect(screen.getByText('14 people')).toBeTruthy();
    expect(screen.getByText('9 people, 2 under 18, 3 parents · 12 posts')).toBeTruthy();
    expect(screen.getByText('4 unread posts')).toBeTruthy();
  });

  it('says so when the club has no squads or teams', async () => {
    await openTeams([]);
    expect(screen.getByText('No current squads or teams yet. Add them in Squads and teams.')).toBeTruthy();
  });

  it('turns on a group with no under 18s at once', async () => {
    await openTeams([row()]);
    await flip('20 & Under whole squad', true);
    expect(rpcCalls('admin_set_team_chat_group')).toEqual([
      { p_team_id: 'squad-1', p_on: true, p_include_guardians: null },
    ]);
  });

  it('warns before turning on a group with under 18s, and turns it on only when confirmed', async () => {
    await openTeams([row({ under_18_count: 3 })]);
    await flip('20 & Under whole squad', true);
    expect(rpcCalls('admin_set_team_chat_group')).toEqual([]);
    expect(screen.getByText('This group has members under 18')).toBeTruthy();
    expect(screen.getByText(/3 members are under 18\. Athletes will talk to each other here\./)).toBeTruthy();
    expect(screen.getByText(/Their verified parents and guardians will be in it too/)).toBeTruthy();
    await fireEvent.press(screen.getByText('Turn on with under 18s in it'));
    await settle();
    expect(rpcCalls('admin_set_team_chat_group')).toEqual([
      { p_team_id: 'squad-1', p_on: true, p_include_guardians: null },
    ]);
  });

  it('says under 18s will only read while no coach is in it', async () => {
    await openTeams([row({ under_18_count: 1, coach_count: 0 })]);
    await flip('20 & Under whole squad', true);
    expect(screen.getByText(/1 member is under 18\..*No coach is in it yet, so under 18s will only read it until one is\./)).toBeTruthy();
  });

  it('cancelling the warning changes nothing', async () => {
    await openTeams([row({ under_18_count: 3 })]);
    await flip('20 & Under whole squad', true);
    await fireEvent.press(screen.getByText('Cancel'));
    await settle();
    expect(rpcCalls('admin_set_team_chat_group')).toEqual([]);
    expect(screen.queryByText('This group has members under 18')).toBeNull();
    expect(screen.getByLabelText('20 & Under whole squad').props.value).toBe(false);
  });

  it('warns before turning off a group whose members have unread posts', async () => {
    await openTeams([row({ is_on: true, post_count: 6, unread_posts: 5, unread_people: 3 })]);
    await flip('20 & Under whole squad', false);
    expect(rpcCalls('admin_set_team_chat_group')).toEqual([]);
    expect(screen.getByText('Members have unread posts')).toBeTruthy();
    expect(screen.getByText(/5 unread posts for 3 people\. Turning the group off hides it from everyone/)).toBeTruthy();
    expect(screen.getByText(/Every post is kept, and comes back if you turn the group on again\./)).toBeTruthy();
    await fireEvent.press(screen.getByText('Turn off'));
    await settle();
    expect(rpcCalls('admin_set_team_chat_group')).toEqual([
      { p_team_id: 'squad-1', p_on: false, p_include_guardians: null },
    ]);
  });

  it('turns off a group with nothing unread at once', async () => {
    await openTeams([row({ is_on: true, post_count: 6 })]);
    await flip('20 & Under whole squad', false);
    expect(rpcCalls('admin_set_team_chat_group')).toEqual([
      { p_team_id: 'squad-1', p_on: false, p_include_guardians: null },
    ]);
  });

  it('leaves parents and guardians out of a group with under 18s', async () => {
    await openTeams([row({ is_on: true, under_18_count: 2 })]);
    await flip('Parents and guardians in 20 & Under whole squad', false);
    expect(rpcCalls('admin_set_team_chat_group')).toEqual([
      { p_team_id: 'squad-1', p_on: true, p_include_guardians: false },
    ]);
  });

  it('offers no parents switch where nobody is under 18', async () => {
    await openTeams([row({ is_on: true })]);
    expect(screen.queryByLabelText('Parents and guardians in 20 & Under whole squad')).toBeNull();
  });

  it('shows why a change was refused', async () => {
    await openScreen(
      'admin',
      { 'admin/chat-groups/teams': TeamChatGroups },
      '/admin/chat-groups/teams',
      {},
      {
        rpcs: { admin_team_chat_groups: [row()] },
        rpcErrors: { admin_set_team_chat_group: 'That squad or team isn’t current' },
      },
    );
    await flip('20 & Under whole squad', true);
    expect(screen.getByText('That squad or team isn’t current')).toBeTruthy();
  });
});

describe('the Chat groups page', () => {
  it('links to squad and team groups, saying how many are on', async () => {
    const push = jest.spyOn(router, 'push').mockImplementation(() => {});
    await openScreen(
      'admin',
      { 'admin/chat-groups/index': AdminChatGroups },
      '/admin/chat-groups',
      { teams: [TEAM] },
      {
        rpcs: {
          admin_chat_groups: [],
          admin_team_chat_groups: [row({ is_on: true }), row({ team_id: 'x', team_name: 'Open' })],
        },
      },
    );
    expect(screen.getByText(/1 of 2 on\./)).toBeTruthy();
    await fireEvent.press(screen.getByText('Squad and team groups'));
    expect(push).toHaveBeenCalledWith('/admin/chat-groups/teams');
    push.mockRestore();
  });
});

describe('a parent in a whole squad group', () => {
  it('reads it, with no box to post in, and is told why', async () => {
    const g: ChatGroup = {
      id: 'g-all',
      kind: 'team_all',
      name: `${TEAM.name} whole team`,
      team_id: TEAM.id,
      is_member: true,
      can_post: false,
      read_only_reason: 'guardian',
      can_remove: false,
      member_count: 12,
      hidden: false,
      unread_count: 0,
      last_post_at: null,
      last_post: null,
      last_sender: null,
    };
    await openScreen(
      'guardian',
      { 'messages/group/[id]': ChatGroupScreen },
      '/messages/group/g-all',
      {},
      { rpcs: { my_chat_groups: [g], chat_group_posts: [], chat_group_members: [] } },
    );
    expect(screen.getByText(GUARDIAN_READ_ONLY_NOTE)).toBeTruthy();
    expect(screen.queryByPlaceholderText('Write a message')).toBeNull();
  });
});

describe('an admin group with under 18s and no coach or admin', () => {
  it('gives an adult no box to post in, and says why', async () => {
    const g: ChatGroup = {
      id: 'g-admin',
      kind: 'custom',
      name: 'Car pool',
      team_id: null,
      is_member: true,
      can_post: false,
      read_only_reason: 'no_coach',
      can_remove: false,
      member_count: 6,
      hidden: false,
      unread_count: 0,
      last_post_at: null,
      last_post: null,
      last_sender: null,
    };
    await openScreen(
      'guardian',
      { 'messages/group/[id]': ChatGroupScreen },
      '/messages/group/g-admin',
      {},
      { rpcs: { my_chat_groups: [g], chat_group_posts: [], chat_group_members: [] } },
    );
    expect(screen.getByText(NO_COACH_NOTE)).toBeTruthy();
    expect(screen.queryByPlaceholderText('Write a message')).toBeNull();
  });
});
