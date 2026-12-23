/**
 * The celebration cards on Today (UI-21): Christmas, New Year and birthdays
 * (src/components/home/celebration-card.tsx), and swiping through them with
 * the game day card (src/components/swipe-cards.tsx). "Celebration cards" in
 * section 3 of docs/user-guide.md. The days are in
 * src/lib/__tests__/celebrations.test.ts.
 */
import { act, fireEvent, screen, within } from 'expo-router/testing-library';

import { Dimensions } from 'react-native';

import TodayScreen from '@/app/(tabs)/index';

import { clearCalls, rpcNames } from './helpers/forms';
import {
  inTabs,
  openScreen,
  personas,
  resetClub,
  setClubFeatures,
  TEAM,
  type BackendOptions,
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

const Today = inTabs(TodayScreen);

/** 10 am at the club on Christmas Day. */
const CHRISTMAS = new Date('2026-12-25T02:00:00Z');
/** An ordinary day with nothing to celebrate. */
const ORDINARY = new Date('2026-08-12T02:00:00Z');

const game = (now: Date) => ({
  id: 'f1',
  opponent: 'Comets',
  starts_at: new Date(now.getTime() + 2 * 60 * 60 * 1000).toISOString(),
  team_id: TEAM.id,
  team_name: TEAM.name,
  round_name: 'Round 9',
  grade_name: null,
  time_tbc: false,
  venue: 'Court 1',
  court: null,
  is_home: true,
  team: { kind: 'team' },
});
const gameCard = {
  fixture_id: 'f1',
  team_name: TEAM.name,
  opponent: 'Comets',
  on_team: true,
  coach_line: null,
  kit: null,
  our_score: null,
  their_score: null,
  team_goals: null,
  team_review: null,
  can_edit_line: false,
  can_edit_kit: false,
  can_add_score: false,
};

beforeEach(() => {
  resetClub();
  setClubFeatures({ celebrations: true, gameDayCard: true });
  clearCalls();
});

async function openToday(
  who: PersonaName | Persona,
  now: Date,
  fixtures: unknown[] = [],
  options: BackendOptions = {},
) {
  await openScreen(who, { index: Today }, '/', { fixtures }, { ...options, now });
}

/** A member with this date of birth. */
const bornOn = (who: PersonaName, date_of_birth: string): Persona => ({
  ...personas[who],
  profile: { ...personas[who].profile!, date_of_birth },
});

const cards = () => screen.queryAllByTestId(/^(celebration-|game-day-card$)/).map((c) => c.props.testID);
const dots = () => screen.queryAllByLabelText(/, card \d of \d$/);
const chosen = () => dots().findIndex((d) => d.props.accessibilityState.selected);

describe('the cards', () => {
  it('shows one card on its own on Christmas Day, with no dots, and Next up under it', async () => {
    await openToday('athlete', CHRISTMAS);
    const card = screen.getByTestId('celebration-christmas');
    expect(within(card).getByText(/^Have a great day, /)).toBeTruthy();
    expect(within(card).getByText('From everyone at Sample Club')).toBeTruthy();
    expect(within(card).getByTestId('picture-wide')).toBeTruthy();
    expect(screen.queryByTestId('swipe-cards')).toBeNull();
    expect(dots()).toEqual([]);
    expect(screen.getByTestId('next-up')).toBeTruthy();
  });

  it('is read out as one thing, with what the picture says', async () => {
    await openToday('athlete', CHRISTMAS);
    expect(
      screen.getByLabelText(/^Merry Christmas\. Have a great day, .+\. From everyone at Sample Club$/),
    ).toBeTruthy();
  });

  it('is nothing on New Year’s Eve', async () => {
    await openToday('athlete', new Date(2026, 11, 31, 20, 45));
    expect(cards()).toEqual([]);
  });

  it('is nothing on an ordinary day', async () => {
    await openToday('athlete', ORDINARY);
    expect(cards()).toEqual([]);
    expect(screen.getByTestId('next-up')).toBeTruthy();
  });

  it('is off until an admin turns it on, and then asks nothing', async () => {
    setClubFeatures({});
    await openToday('guardian', CHRISTMAS, [], {
      rpcs: { my_childrens_birthdays: [{ athlete_id: 'a', first_name: 'Sam' }] },
    });
    expect(cards()).toEqual([]);
    expect(rpcNames()).not.toContain('my_childrens_birthdays');
  });

  it('shows with the calendar switched off', async () => {
    setClubFeatures({ celebrations: true, calendar: false });
    await openToday('athlete', CHRISTMAS);
    expect(cards()).toEqual(['celebration-christmas']);
  });
});

describe('whose birthday', () => {
  it.each(['athlete', 'minorAthlete', 'coach', 'committee', 'admin'] as PersonaName[])(
    'a %s sees their own on the day, and asks about nobody else’s',
    async (who) => {
      await openToday(bornOn(who, who === 'minorAthlete' ? '2011-08-12' : '1990-08-12'), ORDINARY);
      expect(cards()).toEqual(['celebration-birthday']);
      expect(rpcNames()).not.toContain('my_childrens_birthdays');
    },
  );

  it('goes by the date a member gave when no admin has checked one', async () => {
    const coach = bornOn('coach', '1990-01-02');
    const profile = { ...coach.profile!, date_of_birth: null, declared_date_of_birth: '1990-08-12' };
    await openToday({ ...coach, profile }, ORDINARY);
    expect(cards()).toEqual(['celebration-birthday']);
  });

  it('a parent sees their own child’s, by first name', async () => {
    await openToday('guardian', ORDINARY, [], {
      rpcs: { my_childrens_birthdays: [{ athlete_id: 'a', first_name: 'Sam' }] },
    });
    expect(within(screen.getByTestId('celebration-birthday-a')).getByText('It’s Sam’s birthday')).toBeTruthy();
  });

  it('a parent on a club database from before these cards still gets the rest', async () => {
    await openToday('guardian', CHRISTMAS, [], {
      rpcErrors: { my_childrens_birthdays: 'Could not find the function' },
    });
    expect(cards()).toEqual(['celebration-christmas']);
  });
});

describe('more than one', () => {
  const both = () =>
    openToday(bornOn('athlete', '1990-12-25'), CHRISTMAS, [game(CHRISTMAS)], {
      rpcs: { game_day_card: gameCard },
    });

  it('swipes through the game day card, then the birthday, then Christmas, with a dot for each', async () => {
    await both();
    expect(cards()).toEqual(['game-day-card', 'celebration-birthday', 'celebration-christmas']);
    expect(dots()).toHaveLength(3);
    expect(chosen()).toBe(0);
    // The game is the next thing on, so the game day card still stands in for Next up.
    expect(screen.queryByTestId('next-up')).toBeNull();
  });

  it.each([
    ['a phone', 390, 'picture-square'],
    ['a tablet', 820, 'picture-wide'],
  ])('beside the game day card on %s, the pictures are the right shape', async (_, width, picture) => {
    const before = Dimensions.get('window');
    const resize = (window: typeof before) => Dimensions.set({ window, screen: window });
    resize({ ...before, width, height: 1100 });
    try {
      await both();
      expect(screen.getAllByTestId(/^picture-/).map((p) => p.props.testID)).toEqual([picture, picture]);
    } finally {
      await act(async () => resize(before));
    }
  });

  it('follows the person’s swipe, all the way to the last card', async () => {
    await both();
    await fireEvent(screen.getByTestId('big-days'), 'layout', {
      nativeEvent: { layout: { width: 358, height: 200, x: 0, y: 0 } },
    });
    const swipes = screen.getByTestId('swipe-cards');
    // Each card is 326 wide with 8 between: the last rests at the end of the row, not at its own edge.
    expect(swipes.props.snapToOffsets).toEqual([0, 334, 636]);
    const to = (x: number) => fireEvent.scroll(swipes, { nativeEvent: { contentOffset: { x, y: 0 } } });
    await to(334);
    expect(chosen()).toBe(1);
    await to(636);
    expect(chosen()).toBe(2);
    await to(0);
    expect(chosen()).toBe(0);
  });

  it('never moves on its own (UI-12)', async () => {
    await both();
    await act(async () => {
      jest.advanceTimersByTime(60_000);
    });
    expect(chosen()).toBe(0);
  });

  it('waits for the game day card, so no card slides in before the one being read', async () => {
    await openToday(bornOn('athlete', '1990-12-25'), CHRISTMAS, [game(CHRISTMAS)], {
      rpcs: { game_day_card: gameCard },
      wrapQuery: (name, built) =>
        name === 'rpc/game_day_card' ? new Promise(() => {}) : built,
    });
    expect(cards()).toEqual([]);
  });
});
