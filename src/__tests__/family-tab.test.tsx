/**
 * How each child is going, on their card in the Family tab ("Your children in
 * the Family tab" in section 5 of docs/user-guide.md; UI-18). The words are
 * tested in src/lib/__tests__/children.test.ts; this checks what is asked for,
 * and that one child's answers never show on another's card.
 */
import { router } from 'expo-router';
import { act, fireEvent, screen, within } from 'expo-router/testing-library';

import FamilyHubScreen from '@/app/(tabs)/family';
import type { CalendarEvent } from '@/lib/calendar';
import { toDateString } from '@/lib/injuries';

import { argsOf, clearCalls, rpcNames } from './helpers/forms';
import {
  CHILD_CONSENTS,
  inTabs,
  membership,
  openScreen,
  personas,
  refreshControl,
  resetClub,
  setClubFeatures,
  settle,
  TEAM,
  TEAM_B,
  TODAY,
  type BackendOptions,
  type Persona,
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

let mockEvents: CalendarEvent[] | null = [];
jest.mock('@/lib/use-events', () => ({
  ...jest.requireActual('@/lib/use-events'),
  useEvents: () => ({ events: mockEvents, eventsOn: mockEvents, reload: jest.fn(async () => {}) }),
}));

const CHILD = { ...CHILD_CONSENTS[0], data: true, health: true };
const SIBLING = { ...CHILD, athlete_id: 'child-2', full_name: 'Second Child' };
const PRESENT = { present: true };
const ABSENT = { present: false };

function soon(title: string, teamId: string, inDays: number): CalendarEvent {
  const start = new Date(TODAY);
  start.setDate(start.getDate() + inDays);
  return {
    id: title,
    title,
    start,
    end: new Date(start.getTime() + 60 * 60 * 1000),
    allDay: false,
    location: null,
    description: null,
    calendarId: 'c',
    calendarName: 'c',
    clubWide: false,
    color: '#000000',
    teamIds: [teamId],
  };
}

const day = (ago: number) => {
  const date = new Date(TODAY);
  date.setDate(date.getDate() - ago);
  return toDateString(date);
};

let push: jest.SpyInstance;
beforeEach(() => {
  resetClub();
  clearCalls();
  mockEvents = [];
  push = jest.spyOn(router, 'push').mockImplementation(() => {});
});
afterEach(() => push.mockRestore());

async function open(
  who: Persona,
  { tables = {}, ...options }: BackendOptions & { tables?: Record<string, unknown[]> } = {},
) {
  await openScreen(who, { family: inTabs(FamilyHubScreen) }, '/family', tables, options);
}

const parent = (...memberships: Persona['memberships']): Persona => ({
  ...personas.guardian,
  memberships,
});
const card = (name: string) => within(screen.getByRole('button', { name: new RegExp(`^${name}`) }));

describe('a child’s card in Family', () => {
  it('says how the only child is going, asking nobody who is in the groups the parent follows them into', async () => {
    mockEvents = [soon('Training', TEAM.id, 1)];
    await open(parent(membership('guardian')), {
      rpcs: { my_child_consents: [CHILD], athlete_attendance: [PRESENT, PRESENT, ABSENT], visible_injuries: [] },
      tables: { check_ins: [0, 1, 9].map((ago) => ({ athlete_id: 'child-1', day: day(ago) })) },
    });
    const riley = card('Sample Child');
    expect(riley.getByText(/^Training, tomorrow/)).toBeTruthy();
    expect(riley.getByText('2 of 3 sessions')).toBeTruthy();
    expect(riley.getByText('2 of the last 7 days')).toBeTruthy();
    expect(riley.getByText('None current')).toBeTruthy();
    expect(rpcNames()).not.toContain('team_roster');
    await fireEvent.press(screen.getByText('Sample Child'));
    expect(push).toHaveBeenCalledWith({
      pathname: '/child/[id]',
      params: { id: 'child-1', name: 'Sample Child' },
    });
  });

  it('gives each of two children their own next session, sessions and check-ins', async () => {
    mockEvents = [soon('Open training', TEAM.id, 1), soon('Junior training', TEAM_B.id, 2)];
    await open(parent(membership('guardian'), membership('guardian', TEAM_B)), {
      rpcs: { my_child_consents: [CHILD, SIBLING], visible_injuries: [{ id: 'i1', athlete_id: 'child-2', waiting_for_me: false }] },
      rpcHandlers: {
        team_roster: (args) => [
          { profile_id: args?.p_team_id === TEAM.id ? 'child-1' : 'child-2', team_role: 'athlete' },
        ],
        athlete_attendance: (args) => (args?.p_profile_id === 'child-1' ? [PRESENT] : [PRESENT, ABSENT]),
      },
      tables: { check_ins: [{ athlete_id: 'child-2', day: day(0) }] },
    });
    const first = card('Sample Child');
    expect(first.getByText(/^Open training/)).toBeTruthy();
    expect(first.getByText('1 of 1 session')).toBeTruthy();
    expect(first.queryByText('Checked in')).toBeNull();
    expect(first.getByText('None current')).toBeTruthy();
    const second = card('Second Child');
    expect(second.getByText(/^Junior training/)).toBeTruthy();
    expect(second.getByText('1 of 2 sessions')).toBeTruthy();
    expect(second.getByText('1 of the last 7 days')).toBeTruthy();
    expect(second.queryByText('None current')).toBeNull();
    expect(second.getByText('1 current injury')).toBeTruthy();
  });

  it('a parent who coaches another team isn’t told that team’s training is their child’s', async () => {
    mockEvents = [soon('Coached training', TEAM_B.id, 1), soon('Training', TEAM.id, 2)];
    const coachParent: Persona = {
      ...parent(membership('guardian'), membership('coach', TEAM_B)),
      profile: { ...personas.guardian.profile!, extra_roles: ['coach'] },
    };
    await open(coachParent, {
      rpcs: { my_child_consents: [CHILD] },
      rpcHandlers: {
        team_roster: (args) =>
          args?.p_team_id === TEAM.id ? [{ profile_id: 'child-1', team_role: 'athlete' }] : [],
      },
    });
    expect(card('Sample Child').getByText(/^Training/)).toBeTruthy();
    expect(card('Sample Child').queryByText(/^Coached training/)).toBeNull();
  });

  it('asks only about the parent’s own children, and nothing of what’s switched off', async () => {
    await open(parent(), { rpcs: { my_child_consents: [CHILD] } });
    expect(argsOf('athlete_attendance').map((a) => a?.p_profile_id)).toEqual(['child-1']);
    clearCalls();
    setClubFeatures({ attendance: false, checkIns: false, injuries: false });
    await open(parent(), { rpcs: { my_child_consents: [CHILD] } });
    expect(rpcNames()).not.toContain('athlete_attendance');
    for (const label of [/^Attendance, /, 'Checked in', 'None current'])
      expect(screen.queryByText(label)).toBeNull();
  });

  it('never says a check-in was low, only how many days there were', async () => {
    await open(parent(), {
      rpcs: { my_child_consents: [CHILD] },
      tables: { check_ins: [{ athlete_id: 'child-1', day: day(0), sleep: 1, stress: 1, mood: 1, soreness: 1 }] },
    });
    expect(card('Sample Child').getByText('1 of the last 7 days')).toBeTruthy();
    expect(card('Sample Child').queryByText(/low|stress|flag|score/i)).toBeNull();
  });

  it('reloads on pull to refresh', async () => {
    let sessions = [PRESENT];
    await open(parent(), {
      rpcs: { my_child_consents: [CHILD] },
      rpcHandlers: { athlete_attendance: () => sessions },
    });
    expect(screen.getByText('1 of 1 session')).toBeTruthy();
    sessions = [PRESENT, ABSENT];
    await act(async () => {
      refreshControl().props.onRefresh();
    });
    await settle();
    expect(screen.getByText('1 of 2 sessions')).toBeTruthy();
  });

  it('a parent in no squad or team isn’t told they are not in one', async () => {
    await open(parent(), { rpcs: { my_child_consents: [CHILD] } });
    expect(screen.queryByText('My squads and teams')).toBeNull();
    expect(screen.queryByText(/You are not in a/)).toBeNull();
  });
});
