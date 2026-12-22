/**
 * Set up your club (src/app/admin/setup.tsx): the list a new club's first
 * admin lands on. What it reads to tick each step, which step is marked as
 * next, what a half-done step says, that each row opens its own screen, and
 * that the ticks are read again when the admin comes back. The rules are in
 * src/lib/__tests__/club-setup.test.ts. Only admins are given the member
 * list and the club's settings screens (supabase/tests/record-access.sql).
 */
import { router } from 'expo-router';
import { act, screen, within } from 'expo-router/testing-library';

import ClubSetupScreen from '@/app/admin/setup';
import { supabase } from '@/lib/supabase';

import { press, untilQuiet } from './helpers/admin-screens';
import { openScreen, personas, refreshControl, resetClub, toneOf, type BackendOptions } from './helpers/harness';

// What the club's saved settings say, on top of the harness's sample club.
let mockClubExtra: Record<string, unknown> = {};
jest.mock('@/lib/club', () => {
  const base = jest.requireActual('./helpers/harness').clubModuleMock();
  return { ...base, useClub: () => ({ ...base.useClub(), ...mockClubExtra }) };
});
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

jest.setTimeout(20_000);

let push: jest.SpyInstance;

beforeEach(() => {
  resetClub();
  mockClubExtra = {};
  (supabase.rpc as jest.Mock).mockClear();
  push = jest.spyOn(router, 'push').mockImplementation(() => {});
});

afterEach(() => push.mockRestore());

const admin = personas.admin.profile!;
const member = (id: string, role: string, status = 'approved', extra_roles: string[] = []) => ({
  id,
  role,
  status,
  extra_roles,
});

const SAVED = {
  profile: {
    club_name: 'West Coast Thunder',
    short_name: 'Thunder',
    background_colour: null,
    text_colour: null,
    hero_colour: null,
    logo_path: 'logo.png',
    features: {},
    updated_at: '2026-10-01T00:00:00Z',
    timezone: 'Australia/Perth',
  },
  hasLogo: true,
};

type Club = {
  password?: boolean;
  seasonStart?: boolean;
  teams?: { id: string }[];
  contacts?: Record<string, unknown> | null;
  members?: ReturnType<typeof member>[];
};

/** Opens the list as an admin of a club holding this much. */
async function openList({ password = false, seasonStart = false, teams = [], contacts = null, members = [member(admin.id, 'admin')] }: Club = {}) {
  const held = { password, seasonStart, teams, contacts, members };
  await openScreen('admin', { 'admin/setup': ClubSetupScreen }, '/admin/setup', {}, {
    tableHandlers: {
      teams: () => held.teams,
      profiles: (q) => (q.eq('id') ? undefined : held.members),
    },
    rpcHandlers: {
      join_password_required: () => held.password,
      club_season_start_chosen: () => held.seasonStart,
      safeguarding_contacts: () => held.contacts,
    },
  } satisfies BackendOptions);
  return held;
}

const TITLES = [
  '1. Name, logo and colours',
  '2. Time zone and season start',
  '3. Features to start with',
  '4. Club password',
  '5. Squads and teams',
  '6. Safeguarding contacts',
  '7. A second admin',
  '8. Invite members',
];

const KEYS = ['brand', 'options', 'features', 'password', 'groups', 'safeguarding', 'second-admin', 'invite'];

/** What a step's row says about where it's up to. */
function statusOf(title: string) {
  const key = KEYS[TITLES.indexOf(title)];
  return within(screen.getByTestId(`setup-${key}`)).getByText(/./).props.children as string;
}

describe('a brand-new club', () => {
  it('lists the eight steps in order, none done, with the first marked as next', async () => {
    await openList();
    for (const title of TITLES) expect(screen.getByText(title)).toBeTruthy();
    expect(screen.getByText('0 of 8 done')).toBeTruthy();
    expect(TITLES.map(statusOf)).toEqual(['Next', 'To do', 'To do', 'To do', 'To do', 'To do', 'To do', 'To do']);
    expect(toneOf(screen.getByText('Next'))).toBe('attention');
    expect(screen.queryByText('Done')).toBeNull();
    expect(screen.getByText(/in the order it’s best done/)).toBeTruthy();
    // Only the step to do next says why it matters, so the whole list fits on a screen.
    expect(screen.getByText(/so they know they’re in the right club/)).toBeTruthy();
    expect(screen.queryByText(/only people you’ve told can ask/)).toBeNull();
  });

  it.each([
    ['1. Name, logo and colours', '/admin/club/brand'],
    ['2. Time zone and season start', '/admin/club/options'],
    ['3. Features to start with', '/admin/club/features'],
    ['4. Club password', '/admin/club-password'],
    ['5. Squads and teams', '/admin/squads'],
    ['6. Safeguarding contacts', '/admin/safeguarding'],
    ['7. A second admin', '/admin'],
    ['8. Invite members', '/admin/invite'],
  ])('%s opens %s', async (title, href) => {
    await openList();
    await press(title);
    expect(push).toHaveBeenCalledWith(href);
  });

  it('changes nothing by itself: it only reads', async () => {
    await openList();
    const names = (supabase.rpc as jest.Mock).mock.calls.map(([name]) => name);
    expect(names.filter((n) => n.startsWith('admin_'))).toEqual([]);
  });
});

describe('what ticks each step', () => {
  it('waits for the season’s start to be chosen, however much is saved', async () => {
    mockClubExtra = SAVED;
    await openList();
    expect(TITLES.map(statusOf).slice(0, 3)).toEqual(['Done', 'Next', 'Done']);
    expect(screen.getByText(/the month it starts/)).toBeTruthy();
  });

  it('ticks the look, season start and features from the club’s saved settings', async () => {
    mockClubExtra = SAVED;
    await openList({ seasonStart: true });
    expect(TITLES.map(statusOf)).toEqual(['Done', 'Done', 'Done', 'Next', 'To do', 'To do', 'To do', 'To do']);
    expect(screen.getByText('3 of 8 done')).toBeTruthy();
    expect(screen.queryByText(/so they know they’re in the right club/)).toBeNull();
    expect(screen.getByText(/only people you’ve told can ask/)).toBeTruthy();
    expect(toneOf(screen.getAllByText('Done')[0])).toBe('done');
  });

  it('says a logo is still to add when only the name is saved', async () => {
    mockClubExtra = { ...SAVED, hasLogo: false };
    await openList();
    expect(statusOf(TITLES[0])).toBe('Still to add: its logo');
    expect(toneOf(screen.getByText('Still to add: its logo'))).toBe('attention');
  });

  it('ticks the password, the groups and the safeguarding contacts from what the club holds', async () => {
    await openList({
      password: true,
      teams: [{ id: 't1' }],
      contacts: { child_safety_officer_id: 'a', complaints_manager_id: 'b', governing_body_name: 'Netball WA' },
    });
    expect(TITLES.map(statusOf)).toEqual(['Next', 'To do', 'To do', 'Done', 'Done', 'Done', 'To do', 'To do']);
  });

  it('names the safeguarding posts still empty, and ignores a governing body of only spaces', async () => {
    await openList({
      contacts: { child_safety_officer_id: 'a', complaints_manager_id: null, governing_body_name: '  ' },
    });
    expect(statusOf(TITLES[5])).toBe('Still to name: a Complaints Manager and the governing body');
  });

  it('counts approved admins, whether Admin is their main role or an extra one', async () => {
    await openList({ members: [member(admin.id, 'admin'), member('c', 'coach', 'approved', ['admin'])] });
    expect(statusOf(TITLES[6])).toBe('Done');
    // Two admins and nobody else: there is still nobody to invite's credit.
    expect(statusOf(TITLES[7])).toBe('To do');
  });

  it('doesn’t count an admin still waiting to be approved as the second admin', async () => {
    await openList({ members: [member(admin.id, 'admin'), member('p', 'admin', 'pending')] });
    expect(statusOf(TITLES[6])).toBe('To do');
    // But someone has asked to join, so inviting has started.
    expect(statusOf(TITLES[7])).toBe('Done');
  });

  it('ticks inviting once anyone else is a member', async () => {
    await openList({ members: [member(admin.id, 'admin'), member('a', 'athlete')] });
    expect(statusOf(TITLES[7])).toBe('Done');
  });

  it('says so when everything is done', async () => {
    mockClubExtra = SAVED;
    await openList({
      seasonStart: true,
      password: true,
      teams: [{ id: 't1' }],
      contacts: { child_safety_officer_id: 'a', complaints_manager_id: 'b', governing_body_name: 'Netball WA' },
      members: [member(admin.id, 'admin'), member('c', 'coach', 'approved', ['admin']), member('a', 'athlete')],
    });
    expect(screen.getByText('All 8 done: the club is set up')).toBeTruthy();
    expect(TITLES.map(statusOf)).toEqual(Array(8).fill('Done'));
    expect(screen.queryByText('Next')).toBeNull();
  });
});

describe('coming back from a step', () => {
  it('reads the club again when the list is pulled down, and ticks what was done', async () => {
    const held = await openList();
    expect(statusOf(TITLES[3])).toBe('To do');
    held.password = true;
    await act(async () => {
      refreshControl().props.onRefresh();
    });
    await untilQuiet();
    expect(statusOf(TITLES[3])).toBe('Done');
    expect(screen.getByText('1 of 8 done')).toBeTruthy();
  });
});
