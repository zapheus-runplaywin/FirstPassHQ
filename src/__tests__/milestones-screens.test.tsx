/**
 * The club milestones wall (docs/specs/milestones.md): the wall
 * (src/app/milestones/index.tsx), an admin approving, adding and taking down
 * milestones (src/app/milestones/approve.tsx), and an admin entering what HQ
 * counts from (src/app/milestones/details/[id].tsx).
 *
 * Who sees which milestone is the database's call (supabase/tests/
 * milestones.sql): a child's only with a parent's yes, by first name and
 * last initial, on the whole wall; a member under 18 sees the same wall as
 * everyone. The screens keep to that, and only admins see approving. The
 * route guards are in route-access.test.tsx.
 */
import { fireEvent, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';

import ApproveMilestonesScreen from '@/app/milestones/approve';
import MilestoneDetailsScreen from '@/app/milestones/details/[id]';
import MilestonesScreen from '@/app/milestones/index';
import { MilestoneDetailsLink } from '@/components/milestones';
import { formatDateString } from '@/lib/injuries';
import type { AdminMilestone, Milestone, MilestoneSuggestion } from '@/lib/milestones';
import type { Profile } from '@/lib/types';

import { clearCalls, fieldLabelled, onlyRpcCall, rpcCalls, rpcNames } from './helpers/calls';
import {
  openScreen,
  personas,
  resetClub,
  setClubFeatures,
  settle,
  type BackendOptions,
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

jest.setTimeout(20000);

beforeEach(() => {
  resetClub();
  setClubFeatures({ milestones: true });
  clearCalls();
});

const placeholder = (route: string) =>
  function Shown() {
    return <Text>{`screen:${route}`}</Text>;
  };

const press = async (text: string | RegExp, index = 0) => {
  await fireEvent.press(screen.getAllByText(text)[index]);
  await settle(6);
};

const fill = async (label: string, value: string) => {
  await fireEvent.changeText(fieldLabelled(label), value);
  await settle(2);
};

function milestone(extra: Partial<Milestone> = {}): Milestone {
  return {
    id: 'm1',
    member_name: 'Kai Sample',
    is_child: false,
    is_me: false,
    kind: 'games',
    value: 50,
    team_name: null,
    title: '50 games for the club',
    achieved_on: '2026-10-10',
    ...extra,
  };
}

function suggestion(extra: Partial<MilestoneSuggestion> = {}): MilestoneSuggestion {
  return {
    profile_id: 'kai',
    member_name: 'Kai Sample',
    is_child: false,
    kind: 'games',
    value: 50,
    team_id: null,
    team_name: null,
    title: '50 games for the club',
    achieved_on: '2026-10-12',
    how: '45 before HQ + 5 PlayHQ games since 1 Jul 2026, 1 away day left out',
    consent: true,
    ...extra,
  };
}

function onWall(extra: Partial<AdminMilestone> = {}): AdminMilestone {
  return {
    id: 'w1',
    profile_id: 'kai',
    member_name: 'Kai Sample',
    is_child: false,
    kind: 'years',
    value: 10,
    team_name: null,
    title: '10 years with the club',
    achieved_on: '2026-09-01',
    showing: true,
    decided_by_name: 'Sample admin',
    ...extra,
  };
}

const WALL = [
  milestone(),
  milestone({ id: 'm2', member_name: 'Jordan S.', is_child: true, kind: 'custom', value: null, team_name: 'Open A', title: 'State squad', achieved_on: '2026-09-20' }),
  milestone({ id: 'm3', member_name: 'Quinn Sample', kind: 'years', value: 10, title: '10 years with the club', achieved_on: '2025-03-01' }),
];

// ---------------------------------------------------------------------------
// The wall

async function openWall(who: PersonaName, rpcs: BackendOptions['rpcs'] = {}) {
  await openScreen(
    who,
    { 'milestones/index': MilestonesScreen, 'milestones/approve': placeholder('milestones/approve') },
    '/milestones',
    {},
    { rpcs: { milestone_wall: WALL, admin_milestone_suggestions: [suggestion()], ...rpcs } },
  );
}

describe('the milestones wall', () => {
  it('shows the last 12 months first, with badge, name, words, team and day', async () => {
    await openWall('athlete');
    expect(screen.getByText('Kai Sample')).toBeTruthy();
    expect(screen.getByText('50 games for the club')).toBeTruthy();
    expect(screen.getByText('Jordan S.')).toBeTruthy();
    expect(screen.getByText(`Open A · ${formatDateString('2026-09-20')}`)).toBeTruthy();
    // The badge is a picture to a screen reader, which reads the words instead.
    expect(screen.getByText('★', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByText('Quinn Sample')).toBeNull();
  });

  it('keeps older ones on the Earlier tab', async () => {
    await openWall('athlete');
    await press('Earlier');
    expect(screen.getByText('Quinn Sample')).toBeTruthy();
    expect(screen.getByText('10 yrs', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByText('Kai Sample')).toBeNull();
  });

  it('has nothing to like, share or answer', async () => {
    await openWall('athlete');
    for (const word of [/like/i, /share/i, /reply/i, /comment/i]) expect(screen.queryByText(word)).toBeNull();
  });

  it('gives a member under 18 the same wall as everyone, tabs and all', async () => {
    await openWall('minorAthlete', { milestone_wall: WALL });
    expect(screen.getByText(/Milestones the club celebrates/)).toBeTruthy();
    expect(screen.getByText('Jordan S.')).toBeTruthy();
    await press('Earlier');
    expect(screen.getByText('Quinn Sample')).toBeTruthy();
  });

  it('says a child’s shows with a parent’s yes, by first name and last initial', async () => {
    await openWall('athlete');
    expect(screen.getByText(/A child’s shows\s+only with a parent’s yes, with their first name and last initial/)).toBeTruthy();
    expect(screen.queryByText(/own squads and teams/)).toBeNull();
  });

  it('says when there is nothing yet', async () => {
    await openWall('athlete', { milestone_wall: [] });
    expect(screen.getByText('Nothing to celebrate yet. Milestones show here once an admin approves them.')).toBeTruthy();
  });

  it('shows an admin how many wait, and opens approving', async () => {
    await openWall('admin');
    expect(screen.getByText('1 to approve')).toBeTruthy();
    await press('1 to approve');
    expect(screen.getByText('screen:milestones/approve')).toBeTruthy();
  });

  it('doesn’t offer approving to anyone else, or ask for suggestions', async () => {
    await openWall('coach');
    expect(screen.queryByText(/to approve|Approve and add/)).toBeNull();
    expect(rpcNames()).not.toContain('admin_milestone_suggestions');
  });

  it('asks the database for nothing while Milestones is off', async () => {
    setClubFeatures({ milestones: false });
    await openWall('athlete');
    expect(rpcNames()).not.toContain('milestone_wall');
  });
});

// ---------------------------------------------------------------------------
// Approving

const PEOPLE = [
  { ...personas.athlete.profile, id: 'kai', full_name: 'Kai Sample', preferred_name: null } as Profile,
  { ...personas.athlete.profile, id: 'quinn', full_name: 'Quinn Sample', preferred_name: null } as Profile,
];

async function openApprove(options: BackendOptions = {}) {
  await openScreen(
    'admin',
    { 'milestones/approve': ApproveMilestonesScreen },
    '/milestones/approve',
    {},
    {
      ...options,
      // The members an admin can choose from: everyone approved but temporary helpers.
      tableHandlers: { profiles: (q) => (q.eq('status') === 'approved' ? PEOPLE : undefined) },
      rpcs: {
        admin_milestone_suggestions: [
          suggestion(),
          suggestion({
            profile_id: 'jordan',
            member_name: 'Jordan Sample',
            is_child: true,
            kind: 'years',
            value: 5,
            team_id: null,
            team_name: null,
            title: '5 years with the club',
            how: 'With the club since 2021 (entered by an admin).',
            consent: false,
          }),
        ],
        admin_milestones: [onWall(), onWall({ id: 'w2', member_name: 'Riley', is_child: true, showing: false, kind: 'custom', value: null, title: 'State selection' })],
        admin_save_milestone: null,
        admin_remove_milestone: null,
        ...options.rpcs,
      },
    },
  );
}

describe('approving milestones', () => {
  it('lists each suggestion with how HQ counted it', async () => {
    await openApprove();
    expect(screen.getByText('To approve (2)')).toBeTruthy();
    expect(screen.getByText('45 before HQ + 5 PlayHQ games since 1 Jul 2026, 1 away day left out')).toBeTruthy();
    expect(screen.getByText(/check each count before you approve it/)).toBeTruthy();
  });

  it('says a child’s waits for a parent’s yes', async () => {
    await openApprove();
    expect(screen.getByText(/Under 18: no parent has said yes yet/)).toBeTruthy();
  });

  it('says how a child’s shows once a parent has said yes', async () => {
    await openApprove({
      rpcs: { admin_milestone_suggestions: [suggestion({ member_name: 'Jordan', is_child: true, consent: true })] },
    });
    expect(screen.getByText('Under 18: shows on the wall as “Jordan”.')).toBeTruthy();
  });

  it('shows a child’s first name and last initial, as the wall will', async () => {
    await openApprove({
      rpcs: { admin_milestone_suggestions: [suggestion({ member_name: 'Jordan Sample', is_child: true, consent: true })] },
    });
    expect(screen.getByText('Under 18: shows on the wall as “Jordan S.”.')).toBeTruthy();
  });

  it('approves a suggestion as it is', async () => {
    await openApprove();
    await press('Approve');
    expect(onlyRpcCall('admin_save_milestone')).toEqual({
      p_profile_id: 'kai',
      p_kind: 'games',
      p_value: 50,
      p_team_id: null,
      p_team_name: null,
      p_title: '50 games for the club',
      p_achieved_on: '2026-10-12',
      p_show: true,
    });
  });

  it('approves in the admin’s own words', async () => {
    await openApprove();
    await press('Edit');
    await fill('What the wall says', '  Kai’s 50th game  ');
    await press('Approve');
    expect(onlyRpcCall('admin_save_milestone')).toMatchObject({ p_title: 'Kai’s 50th game', p_show: true });
  });

  it('won’t approve empty words', async () => {
    await openApprove();
    await press('Edit');
    await fill('What the wall says', '   ');
    await press('Approve');
    expect(screen.getByText('Say what the milestone is.')).toBeTruthy();
    expect(rpcCalls('admin_save_milestone')).toEqual([]);
  });

  it('leaves one with Not now, so it isn’t suggested again', async () => {
    await openApprove();
    await press('Not now', 1);
    expect(onlyRpcCall('admin_save_milestone')).toMatchObject({
      p_profile_id: 'jordan',
      p_kind: 'years',
      p_value: 5,
      p_show: false,
    });
  });

  it('shows the database refusing', async () => {
    await openApprove({ rpcErrors: { admin_save_milestone: 'Already decided.' } });
    await press('Approve');
    expect(screen.getByText('Already decided.')).toBeTruthy();
  });

  it('says when there is nothing to approve', async () => {
    await openApprove({ rpcs: { admin_milestone_suggestions: [] } });
    expect(screen.getByText(/Nothing to approve\. HQ suggests 50 games/)).toBeTruthy();
  });

  it('adds one by hand for the person chosen', async () => {
    await openApprove();
    await press('Add one');
    await fill('Search', 'quinn');
    await press('Quinn Sample');
    await fill('What the wall says', 'Named club captain for 2027');
    await press('Add to the wall');
    expect(onlyRpcCall('admin_save_milestone')).toEqual({
      p_profile_id: 'quinn',
      p_kind: 'custom',
      p_value: null,
      p_team_id: null,
      p_team_name: null,
      p_title: 'Named club captain for 2027',
      p_achieved_on: '2026-10-18',
      p_show: true,
    });
  });

  it('asks who an added one is for, and what it says', async () => {
    await openApprove();
    await press('Add one');
    await press('Add to the wall');
    expect(screen.getByText('Choose who it’s for.')).toBeTruthy();
    await fill('Search', 'kai');
    await press('Kai Sample');
    await press('Add to the wall');
    expect(screen.getByText('Say what the milestone is.')).toBeTruthy();
    expect(rpcCalls('admin_save_milestone')).toEqual([]);
  });

  it('lists what is on the wall and says why one isn’t showing', async () => {
    await openApprove();
    await press('On the wall');
    expect(screen.getByText('10 years with the club')).toBeTruthy();
    expect(screen.getByText('Not showing: no parent has said yes')).toBeTruthy();
  });

  it('says when an adult has left the wall', async () => {
    await openApprove({ rpcs: { admin_milestones: [onWall({ showing: false })] } });
    await press('On the wall');
    expect(screen.getByText('Not showing: they left the milestones wall')).toBeTruthy();
  });

  it('takes one down after a warning', async () => {
    await openApprove();
    await press('On the wall');
    await press('Take down');
    expect(screen.getByText('It goes from the wall for everyone and isn’t suggested again.')).toBeTruthy();
    expect(rpcCalls('admin_remove_milestone')).toEqual([]);
    await press('Take it down');
    expect(onlyRpcCall('admin_remove_milestone')).toEqual({ p_id: 'w1' });
  });
});

// ---------------------------------------------------------------------------
// What HQ counts from

async function openDetails(options: BackendOptions = {}) {
  await openScreen(
    'admin',
    { 'milestones/details/[id]': MilestoneDetailsScreen },
    '/milestones/details/kai',
    {},
    {
      ...options,
      rpcs: {
        admin_milestone_details: [{ club_since_year: 2016, games_before_hq: 45, milestones_off: false }],
        admin_set_milestone_details: null,
        ...options.rpcs,
      },
    },
  );
}

describe('what HQ counts a member’s milestones from', () => {
  it('shows what the admin entered before', async () => {
    await openDetails();
    expect(onlyRpcCall('admin_milestone_details')).toEqual({ p_profile_id: 'kai' });
    expect(fieldLabelled('With the club since').props.value).toBe('2016');
    expect(fieldLabelled('Games for the club before HQ').props.value).toBe('45');
  });

  it('saves the year and games', async () => {
    await openDetails();
    await fill('With the club since', '2012');
    await fill('Games for the club before HQ', '120');
    await press('Save');
    expect(onlyRpcCall('admin_set_milestone_details')).toEqual({
      p_profile_id: 'kai',
      p_club_since_year: 2012,
      p_games_before_hq: 120,
    });
  });

  it('saves a blank year as not known and blank games as none', async () => {
    await openDetails();
    await fill('With the club since', '');
    await fill('Games for the club before HQ', '');
    await press('Save');
    expect(onlyRpcCall('admin_set_milestone_details')).toEqual({
      p_profile_id: 'kai',
      p_club_since_year: null,
      p_games_before_hq: 0,
    });
  });

  it('refuses a year in the future and games out of range', async () => {
    await openDetails();
    await fill('With the club since', '2030');
    await press('Save');
    expect(screen.getByText('Enter a year from 1900 to 2026.')).toBeTruthy();
    await fill('With the club since', '2016');
    await fill('Games for the club before HQ', '5000');
    await press('Save');
    expect(screen.getByText('Enter a number from 0 to 2000.')).toBeTruthy();
    expect(rpcCalls('admin_set_milestone_details')).toEqual([]);
  });

  it('says when the member left the wall', async () => {
    await openDetails({
      rpcs: { admin_milestone_details: [{ club_since_year: null, games_before_hq: 0, milestones_off: true }] },
    });
    expect(screen.getByText(/They chose to leave the milestones wall/)).toBeTruthy();
    expect(fieldLabelled('With the club since').props.value).toBe('');
  });
});

// ---------------------------------------------------------------------------
// The link on an admin's view of a member

function MemberPage() {
  return <MilestoneDetailsLink memberId="kai" />;
}

async function openMemberPage(details: unknown) {
  await openScreen(
    'admin',
    { 'admin/[id]': MemberPage, 'milestones/details/[id]': placeholder('milestones/details') },
    '/admin/kai',
    {},
    { rpcs: { admin_milestone_details: details } },
  );
}

describe('the milestones link on a member’s page', () => {
  it('sums up what the admin entered and opens the form', async () => {
    await openMemberPage([{ club_since_year: 2016, games_before_hq: 45, milestones_off: false }]);
    expect(screen.getByText('With the club since 2016 · 45 games before HQ')).toBeTruthy();
    await press('Milestones');
    expect(screen.getByText('screen:milestones/details')).toBeTruthy();
  });

  it('says when nothing is entered yet, and when they left the wall', async () => {
    await openMemberPage([{ club_since_year: null, games_before_hq: 0, milestones_off: true }]);
    expect(screen.getByText('Year they started not entered · 0 games before HQ · they left the wall')).toBeTruthy();
  });

  it('isn’t there while Milestones is off', async () => {
    setClubFeatures({ milestones: false });
    await openMemberPage([{ club_since_year: 2016, games_before_hq: 45, milestones_off: false }]);
    expect(screen.queryByText('Milestones')).toBeNull();
    expect(rpcNames()).not.toContain('admin_milestone_details');
  });
});
