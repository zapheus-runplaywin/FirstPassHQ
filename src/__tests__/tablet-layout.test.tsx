/**
 * HQ on a tablet ("Using HQ on a tablet" in section 3 of docs/user-guide.md).
 * Today puts what is next beside what needs you on an iPad on its side, a
 * hub's cards, a parent's children and the busiest coach lists (attendance sessions, a team's
 * people) sit two or three a row, and the Team tab puts its tiles and cards
 * beside each squad or team's people. A phone sees one column.
 */
import { router } from 'expo-router';
import { fireEvent, screen, within } from 'expo-router/testing-library';
import { Dimensions } from 'react-native';

import AttendanceScreen from '@/app/attendance/index';
import TakeAttendanceScreen from '@/app/attendance/new';
import ChildScreen from '@/app/child/[id]';
import MeScreen from '@/app/(tabs)/me';
import TodayScreen from '@/app/(tabs)/index';
import FamilyHubScreen from '@/app/(tabs)/family';
import TeamHubScreen from '@/app/(tabs)/team';
import TeamScreen from '@/app/team/[id]';
import type { AttendanceSession, RosterEntry } from '@/lib/types';

import { clearCalls } from './helpers/forms';
import { inTabs, membership, openScreen, personas, resetClub, TEAM, TEAM_B, DONE_SQUAD } from './helpers/harness';

/** Today, with what the tabs share loaded around it. */
const HomeScreen = inTabs(TodayScreen);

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

const PHONE = 430;
const IPAD_UPRIGHT = 820;
const IPAD_SIDEWAYS = 1180;

function setWindowWidth(width: number) {
  const size = { width, height: width > 1000 ? 820 : 1180, scale: 2, fontScale: 1 };
  Dimensions.set({ window: size, screen: size });
}

let push: jest.SpyInstance;
beforeEach(() => {
  resetClub();
  clearCalls();
  push = jest.spyOn(router, 'push').mockImplementation(() => {});
});
afterEach(() => {
  push.mockRestore();
  setWindowWidth(PHONE);
});

type Node = ReturnType<typeof screen.getByTestId>;

/** Lays a card grid out at `width`, as the device would once it has measured it. */
async function layOut(grid: Node, width: number) {
  await fireEvent(grid, 'layout', { nativeEvent: { layout: { width, height: 600, x: 0, y: 0 } } });
}

const hasText = (node: Node, text: string) => within(node).queryAllByText(text).length > 0;

// ---------------------------------------------------------------------------
// Today and the hubs

/** Matches in the calendar: one later today, one in two days. */
const FIXTURES = [
  { id: 'f1', opponent: 'Sharks', starts_at: '2026-10-18T09:00:00Z' },
  { id: 'f2', opponent: 'Rays', starts_at: '2026-10-20T09:00:00Z' },
].map((f) => ({
  ...f,
  team_id: TEAM.id,
  team_name: TEAM.name,
  round_name: 'Round 6',
  grade_name: null,
  time_tbc: false,
  venue: 'Court 1',
  court: null,
  is_home: true,
  team: { kind: 'team' },
}));

describe('Today on a tablet', () => {
  const open = () =>
    openScreen('athlete', { index: HomeScreen }, '/', { fixtures: FIXTURES, check_ins: [] });

  it('on an iPad on its side, puts what is next on the left and what needs you on the right', async () => {
    setWindowWidth(IPAD_SIDEWAYS);
    await open();
    const [left, right] = screen.getByTestId('columns').children as Node[];
    expect(within(left).getByTestId('next-up')).toBeTruthy();
    expect(hasText(left, 'Later this week')).toBe(true);
    expect(within(left).queryByTestId('needs-you')).toBeNull();
    expect(within(right).getByTestId('needs-you')).toBeTruthy();
    expect(hasText(right, 'Do your daily check-in')).toBe(true);
    expect(within(right).queryByTestId('next-up')).toBeNull();
    // Raise a concern stays at the top, above both columns, on every screen size.
    expect(hasText(screen.getByTestId('columns'), 'Raise a concern')).toBe(false);
    expect(screen.getByText('Raise a concern')).toBeTruthy();
  });

  it.each([
    ['upright', IPAD_UPRIGHT],
    ['on a phone', PHONE],
  ])('%s, keeps one column: what is next, what needs you, then later this week', async (_l, width) => {
    setWindowWidth(width);
    await open();
    expect(screen.queryByTestId('columns')).toBeNull();
    const order = screen
      .getAllByText(/^(Raise a concern|Open A v Sharks|Do your daily check-in|Later this week)$/)
      .map((t) => t.props.children);
    expect(order).toEqual(['Raise a concern', 'Open A v Sharks', 'Do your daily check-in', 'Later this week']);
  });
});

describe('A hub on a tablet', () => {
  // A coach with session plans too, so there is more than one card beside the readiness tiles.
  const open = () =>
    openScreen('coach', { team: inTabs(TeamHubScreen) }, '/team', {}, {
      rpcs: { session_plan_summary: [{ can_add: true, shared: 0, new_shared: 0 }] },
    });

  const tileTitles = () =>
    within(screen.getByTestId('readiness-tiles'))
      .getAllByText(/^(Check-ins|Attendance|Injuries)$/)
      .map((t) => t.props.children);

  it('upright, puts the readiness tiles in a row and the cards two a row, with the squads below', async () => {
    setWindowWidth(IPAD_UPRIGHT);
    await open();
    expect(tileTitles()).toEqual(['Check-ins', 'Attendance', 'Injuries']);
    // Screen width (820) less the screen's padding.
    await layOut(screen.getByTestId('card-grid-1'), IPAD_UPRIGHT - 48);
    const grid = screen.getByTestId('card-grid-2');
    expect(hasText(grid, 'Session plans')).toBe(true);
    expect(hasText(grid, 'Surveys')).toBe(true);
    // The member's squads and their people end the hub, below the grid, in one column.
    expect(hasText(grid, 'My squads and teams')).toBe(false);
    expect(screen.queryByTestId('columns')).toBeNull();
    const order = screen
      .getAllByText(/^(Check-ins|Surveys|My squads and teams)$/)
      .map((t) => t.props.children);
    expect(order).toEqual(['Check-ins', 'Surveys', 'My squads and teams']);
  });

  it('on its side, puts the tiles and cards beside the squads and their people', async () => {
    setWindowWidth(IPAD_SIDEWAYS);
    await open();
    const [left, right] = screen.getByTestId('columns').children as Node[];
    expect(within(left).getByTestId('readiness-tiles')).toBeTruthy();
    expect(tileTitles()).toEqual(['Check-ins', 'Attendance', 'Injuries']);
    expect(hasText(left, 'Session plans')).toBe(true);
    expect(hasText(left, 'Surveys')).toBe(true);
    expect(hasText(left, 'My squads and teams')).toBe(false);
    expect(hasText(right, 'My squads and teams')).toBe(true);
    expect(within(right).getByTestId('team-people')).toBeTruthy();
    expect(hasText(right, 'Check-ins')).toBe(false);
  });

  it('on a phone, one column: the tiles in a row, the cards, then the squads', async () => {
    setWindowWidth(PHONE);
    await open();
    await layOut(screen.getByTestId('card-grid-1'), PHONE - 48);
    expect(screen.getByTestId('card-grid-1')).toBeTruthy();
    expect(screen.queryByTestId('columns')).toBeNull();
    const order = screen
      .getAllByText(/^(My squads and teams|Check-ins|Attendance|Injuries|Session plans|Surveys)$/)
      .map((t) => t.props.children);
    expect(order).toEqual([
      'Check-ins',
      'Attendance',
      'Injuries',
      'Session plans',
      'Surveys',
      'My squads and teams',
    ]);
  });

  it('opens a tile', async () => {
    setWindowWidth(IPAD_SIDEWAYS);
    await open();
    await fireEvent.press(screen.getByText('Take attendance and see past sessions'));
    expect(push).toHaveBeenCalledWith('/attendance');
  });
});

describe('Family on a tablet', () => {
  const twoChildren = [
    { athlete_id: 'c1', full_name: 'First Child', data: true, health: true, publish: false, can_consent: true },
    { athlete_id: 'c2', full_name: 'Second Child', data: true, health: true, publish: false, can_consent: true },
  ];
  const open = () =>
    openScreen('guardian', { family: inTabs(FamilyHubScreen) }, '/family', {}, {
      rpcs: { my_child_consents: twoChildren },
    });

  it('upright, puts the children’s cards two a row', async () => {
    setWindowWidth(IPAD_UPRIGHT);
    await open();
    // The children's grid leads the hub; the other cards have a grid of their own below.
    await layOut(screen.getAllByTestId('card-grid-1')[0], IPAD_UPRIGHT - 48);
    const [row] = screen.getByTestId('card-grid-2').children as Node[];
    expect(within(row).getAllByText(/^(First|Second) Child$/).map((t) => t.props.children)).toEqual([
      'First Child',
      'Second Child',
    ]);
  });

  it('on a phone, one under the other, and each opens the child’s page', async () => {
    setWindowWidth(PHONE);
    await open();
    expect(screen.queryByTestId('card-grid-2')).toBeNull();
    const order = screen
      .getAllByText(/^(First Child|Second Child|Injuries|Add another child)$/)
      .map((t) => t.props.children);
    expect(order).toEqual(['First Child', 'Second Child', 'Injuries', 'Add another child']);
    await fireEvent.press(screen.getByText('Second Child'));
    expect(push).toHaveBeenCalledWith({ pathname: '/child/[id]', params: { id: 'c2', name: 'Second Child' } });
  });
});

// ---------------------------------------------------------------------------
// A child's page, Me and taking attendance: two columns on an iPad on its side

describe('A child’s page on a tablet', () => {
  const child = { athlete_id: 'c1', full_name: 'First Child', data: true, health: true, publish: false, can_consent: true };
  const sibling = { ...child, athlete_id: 'c2', full_name: 'Second Child' };
  // A parent follows each child into their squads and teams.
  const parent = { ...personas.guardian, memberships: [membership('guardian'), membership('guardian', TEAM_B)] };
  const theirs = [
    { ...FIXTURES[0], id: 'mine', opponent: 'Sharks' },
    { ...FIXTURES[1], id: 'siblings', opponent: 'Rays', team_id: TEAM_B.id, team_name: TEAM_B.name },
  ];
  const open = (rows = theirs) =>
    openScreen(parent, { 'child/[id]': ChildScreen }, '/child/c1?name=First%20Child', { fixtures: rows }, {
      rpcs: {
        my_child_consents: [child, sibling],
        athlete_attendance: [{ present: true }, { present: true }, { present: false }],
      },
      rpcHandlers: {
        team_roster: (args) => [
          { profile_id: args?.p_team_id === TEAM.id ? 'c1' : 'c2', team_role: 'athlete' },
        ],
      },
    });

  it('on its side, puts their week on the left and everything the parent opens on the right', async () => {
    setWindowWidth(IPAD_SIDEWAYS);
    await open();
    const [left, right] = screen.getByTestId('columns').children as Node[];
    for (const text of ['This week', 'How it’s going', 'Attendance, 4 weeks', '2 of 3 sessions']) {
      expect(hasText(left, text)).toBe(true);
    }
    expect(hasText(left, 'Open A v Sharks')).toBe(true);
    // Another child's match isn't on this child's week.
    expect(within(left).queryByText(/Rays/)).toBeNull();
    expect(hasText(left, 'Consent')).toBe(false);
    expect(
      within(right)
        .getAllByText(/^(First’s records|Attendance|Injuries|What’s changed|What you decide|Consent|Medical and emergency)$/)
        .map((t) => t.props.children),
    ).toEqual(expect.arrayContaining(['Attendance', 'Injuries', 'What’s changed', 'What you decide', 'Consent']));
  });

  it('Can’t make it opens the absence form for that child on the session’s day', async () => {
    setWindowWidth(IPAD_SIDEWAYS);
    await open();
    await fireEvent.press(screen.getAllByText('Can’t make it')[0]);
    expect(push).toHaveBeenCalledWith({
      pathname: '/attendance/absence',
      params: { id: 'c1', name: 'First Child', day: '2026-10-18' },
    });
  });

  it('says when there is nothing on in the week', async () => {
    setWindowWidth(IPAD_SIDEWAYS);
    await open([]);
    expect(screen.getByText('Nothing on the calendar in the next seven days.')).toBeTruthy();
    expect(screen.queryByText('Can’t make it')).toBeNull();
  });

  it.each([
    ['on a phone', PHONE],
    ['upright', IPAD_UPRIGHT],
  ])('%s, has only the rows, because the child’s card in Family has their week', async (_l, width) => {
    setWindowWidth(width);
    await open();
    expect(screen.queryByTestId('columns')).toBeNull();
    expect(screen.queryByText('This week')).toBeNull();
    expect(screen.getByText('Consent')).toBeTruthy();
  });
});

describe('Me on a tablet', () => {
  it('on its side, puts what is yours on the left and who to call and your account on the right', async () => {
    setWindowWidth(IPAD_SIDEWAYS);
    await openScreen('athlete', { me: inTabs(MeScreen) }, '/me');
    const [left, right] = screen.getByTestId('columns').children as Node[];
    expect(hasText(left, 'Your details')).toBe(true);
    expect(hasText(right, 'Your details')).toBe(false);
    for (const text of ['Raise a concern with the club', 'My account', 'Sign out']) {
      expect(hasText(right, text)).toBe(true);
    }
  });
});

describe('Me on the narrowest phone', () => {
  it('puts a short status under its name, so the name keeps its room, and beside it on a wider one', async () => {
    setWindowWidth(320);
    await openScreen('athlete', { me: inTabs(MeScreen) }, '/me');
    expect(screen.getByText('Videos and guides')).toBeTruthy();
    expect(screen.queryByTestId('detail-beside')).toBeNull();

    setWindowWidth(PHONE);
    await openScreen('athlete', { me: inTabs(MeScreen) }, '/me');
    expect(screen.getAllByTestId('detail-beside').length).toBeGreaterThan(0);
  });
});

describe('Taking attendance on a tablet', () => {
  const open = () =>
    openScreen('coach', { 'attendance/new': TakeAttendanceScreen }, `/attendance/new?team=${TEAM.id}`, { teams: [TEAM], fixtures: [] }, {
      rpcs: { attendance_roster: [{ profile_id: 'a1', full_name: 'Alex Athlete' }], nearby_attendance_sessions: [] },
    });

  it('on its side, puts the session on the left and the athletes on the right, with Save below both', async () => {
    setWindowWidth(IPAD_SIDEWAYS);
    await open();
    const columns = screen.getByTestId('columns');
    const [left, right] = columns.children as Node[];
    expect(hasText(left, 'Session')).toBe(true);
    expect(hasText(right, 'Alex Athlete')).toBe(true);
    expect(hasText(left, 'Alex Athlete')).toBe(false);
    expect(hasText(columns, 'Save')).toBe(false);
    expect(within(screen.getByTestId('screen-footer')).getByText('Save')).toBeTruthy();
  });

  it('on a phone, one column', async () => {
    setWindowWidth(PHONE);
    await open();
    expect(screen.queryByTestId('columns')).toBeNull();
    expect(screen.getByText('Alex Athlete')).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------
// Attendance sessions

function session(n: number): AttendanceSession {
  return {
    id: `sess-${n}`,
    team_id: TEAM.id,
    team_name: TEAM.name,
    name: `Training ${n}`,
    held_at: `2026-10-1${n}T08:00:00Z`,
    taken_by_name: 'Sample coach',
    present_count: 1,
    marked_count: 2,
    can_edit: false,
  } as AttendanceSession;
}

describe('Attendance on a tablet', () => {
  it('puts past sessions two a row, newest first, and each still opens', async () => {
    setWindowWidth(IPAD_UPRIGHT);
    await openScreen('coach', { 'attendance/index': AttendanceScreen }, '/attendance', {}, {
      rpcs: {
        attendance_sessions_list: [session(3), session(2), session(1)],
        upcoming_absences: [],
        athlete_attendance_summary: [],
      },
    });
    await layOut(screen.getByTestId('card-grid-1'), IPAD_UPRIGHT - 48);
    const rows = screen.getByTestId('card-grid-2').children as Node[];
    expect(rows.map((r) => within(r).queryAllByText(/^Training \d$/).map((t) => t.props.children))).toEqual([
      ['Training 3', 'Training 2'],
      ['Training 1'],
    ]);
    await fireEvent.press(screen.getByText('Training 1'));
    expect(push).toHaveBeenCalledWith({ pathname: '/attendance/[id]', params: { id: 'sess-1' } });
  });
});

// ---------------------------------------------------------------------------
// A team's people

const ROSTER: RosterEntry[] = [
  { profile_id: 'coach', full_name: 'Sample coach', team_role: 'coach', coach_title: 'head_coach', selection: null },
  { profile_id: 'a1', full_name: 'Alice Athlete', team_role: 'athlete', coach_title: null, selection: 'touring' },
  { profile_id: 'a2', full_name: 'Bea Athlete', team_role: 'athlete', coach_title: null, selection: null },
  { profile_id: 'a3', full_name: 'Cal Athlete', team_role: 'athlete', coach_title: null, selection: null },
];

describe('A team’s people on a tablet', () => {
  // The page is the Team tab's one list now (27 November 2026): athletes,
  // then staff, at reading width, not cards two a row.
  it('lists people once on an iPad on its side: athletes, then staff', async () => {
    setWindowWidth(IPAD_SIDEWAYS);
    await openScreen('athlete', { 'team/[id]': TeamScreen }, `/team/${TEAM.id}`, {
      teams: [TEAM, TEAM_B, DONE_SQUAD],
      club_captains: [],
    }, {
      tableHandlers: { team_captains: () => [] },
      rpcs: { team_roster: ROSTER, goal_board: [], coach_team_games: [], goal_next_game: [], goal_past_games: [] },
    });
    await fireEvent.press(screen.getByLabelText('Staff, 1'));
    const names = within(screen.getByTestId('people-list'))
      .getAllByText(/^(Sample coach|\w+ Athlete)$/)
      .map((t) => t.props.children);
    expect(names).toEqual(['Alice Athlete', 'Bea Athlete', 'Cal Athlete', 'Sample coach']);
  });
});
