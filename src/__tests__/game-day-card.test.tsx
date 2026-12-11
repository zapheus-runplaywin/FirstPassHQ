/**
 * The game day card on Today (src/components/home/game-day-card.tsx) and the
 * screen where it is changed (src/app/game-day/[id].tsx): GAME-9 to GAME-11,
 * and "The game day card" in section 3 of docs/user-guide.md.
 */
import { router } from 'expo-router';
import { fireEvent, screen, within } from 'expo-router/testing-library';

import TodayScreen from '@/app/(tabs)/index';
import GameDayScreen from '@/app/game-day/[id]';
import type { GameDayCard } from '@/lib/game-day';

import { argsOf, clearCalls } from './helpers/forms';
import {
  colourOf,
  inTabs,
  openScreen,
  resetClub,
  setClubFeatures,
  TEAM,
  TODAY,
  type BackendOptions,
  type PersonaName,
} from './helpers/harness';
import { Colors } from '@/constants/theme';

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
const MINUTE = 60 * 1000;

/** A PlayHQ game for the team, `minutes` from the test's clock (TODAY is 10 am in Perth). */
function match(minutes: number, extra: Record<string, unknown> = {}) {
  return {
    id: 'f1',
    opponent: 'Comets',
    starts_at: new Date(TODAY.getTime() + minutes * MINUTE).toISOString(),
    team_id: TEAM.id,
    team_name: TEAM.name,
    round_name: 'Round 9',
    grade_name: null,
    time_tbc: false,
    venue: 'Lakeside Netball Centre',
    court: 'Court 4',
    is_home: true,
    team: { kind: 'team' },
    ...extra,
  };
}

function card(over: Partial<GameDayCard> = {}): GameDayCard {
  return {
    fixture_id: 'f1',
    team_name: TEAM.name,
    opponent: 'Comets',
    starts_at: TODAY.toISOString(),
    on_team: true,
    coach_line: 'Tight defence, quick hands.',
    line_by_name: 'Casey Coach',
    line_by_title: 'Head coach',
    kit: 'Home dress, black and gold',
    usual_kit: 'Home dress, black and gold',
    game_kit: null,
    our_score: null,
    their_score: null,
    score_by_name: null,
    team_goals: [
      { body: 'Win our centre passes', outcome: 'achieved' },
      { body: 'Under 10 turnovers a half', outcome: 'partly' },
      { body: 'Everyone talks on defence', outcome: null },
    ],
    team_review: 'Huge last quarter',
    can_edit_line: false,
    can_edit_kit: false,
    can_add_score: false,
    ...over,
  };
}

let push: jest.SpyInstance;

beforeEach(() => {
  resetClub();
  setClubFeatures({ gameDayCard: true });
  clearCalls();
  push = jest.spyOn(router, 'push').mockImplementation(() => {});
});

afterEach(() => push.mockRestore());

async function openToday(who: PersonaName, fixtures: unknown[], options: BackendOptions = {}) {
  await openScreen(who, { index: Today }, '/', { fixtures }, options);
}

const theCard = () => screen.getByTestId('game-day-card');

describe('before the game', () => {
  it('leads Today in place of Next up: countdown, start, where, what to wear and the coach’s line', async () => {
    await openToday('athlete', [match(135)], { rpcs: { game_day_card: card() } });
    expect(screen.queryByTestId('next-up')).toBeNull();
    const c = theCard();
    expect(within(c).getByText(/^Game day · Open A · Round 9/)).toBeTruthy();
    expect(within(c).getByText('vs Comets')).toBeTruthy();
    expect(within(c).getByText('2h 15m')).toBeTruthy();
    expect(within(c).getByText(/^to the .* start$/)).toBeTruthy();
    expect(within(c).getByText('Lakeside Netball Centre, Court 4')).toBeTruthy();
    expect(within(c).getByText('Home dress, black and gold')).toBeTruthy();
    expect(within(c).getByText('“Tight defence, quick hands.”')).toBeTruthy();
    expect(within(c).getByText('Casey Coach, Head coach')).toBeTruthy();
    expect(argsOf('game_day_card')).toContainEqual({ p_fixture_id: 'f1' });
  });

  it('keeps Can’t make it under it, and nothing to edit for an athlete', async () => {
    await openToday('athlete', [match(135)], { rpcs: { game_day_card: card() } });
    const actions = screen.getByTestId('game-day-actions');
    expect(within(actions).getByText('Can’t make it')).toBeTruthy();
    expect(within(actions).queryByText('Edit game day')).toBeNull();
  });

  it('gives the team’s coach Edit game day, opening the game’s card', async () => {
    await openToday('coach', [match(135)], { rpcs: { game_day_card: card({ can_edit_line: true, can_edit_kit: true, can_add_score: true }) } });
    await fireEvent.press(screen.getByText('Edit game day'));
    expect(push).toHaveBeenCalledWith({ pathname: '/game-day/[id]', params: { id: 'f1' } });
  });

  it('opens the game from the opponent', async () => {
    await openToday('athlete', [match(135)], { rpcs: { game_day_card: card() } });
    await fireEvent.press(screen.getByText('vs Comets'));
    expect(push).toHaveBeenCalledWith({ pathname: '/event/[id]', params: { id: 'fixture:f1' } });
  });

  it('leaves out the line and kit when there are none', async () => {
    await openToday('athlete', [match(135)], { rpcs: { game_day_card: card({ coach_line: null, kit: null }) } });
    expect(screen.queryByTestId('game-day-line')).toBeNull();
    expect(screen.queryByTestId('game-day-kit')).toBeNull();
  });

  it('says the start is to be confirmed when PlayHQ has no time yet', async () => {
    await openToday('athlete', [match(-60, { time_tbc: true })], { rpcs: { game_day_card: card() } });
    expect(within(theCard()).getByText('Start time to be confirmed')).toBeTruthy();
  });
});

describe('who gets it', () => {
  it('is off until an admin turns it on: Next up as before, and nothing asked', async () => {
    setClubFeatures({});
    await openToday('athlete', [match(135)], { rpcs: { game_day_card: card() } });
    expect(screen.queryByTestId('game-day-card')).toBeNull();
    expect(screen.getByTestId('next-up')).toBeTruthy();
    expect(argsOf('game_day_card')).toEqual([]);
  });

  it('keeps Next up when the database says it isn’t theirs', async () => {
    await openToday('athlete', [match(135)], { rpcErrors: { game_day_card: 'Only the team’s own people see its game day card' } });
    expect(screen.queryByTestId('game-day-card')).toBeNull();
    expect(screen.getByTestId('next-up')).toBeTruthy();
  });

  it('keeps Next up for an admin who isn’t one of the team', async () => {
    await openToday('admin', [match(135)], { rpcs: { game_day_card: card({ on_team: false, can_add_score: true }) } });
    expect(screen.queryByTestId('game-day-card')).toBeNull();
    expect(screen.getByTestId('next-up')).toBeTruthy();
  });

  it('is nothing on a day without a game', async () => {
    await openToday('athlete', [match(24 * 60)], { rpcs: { game_day_card: card() } });
    expect(screen.queryByTestId('game-day-card')).toBeNull();
  });
});

describe('after the game', () => {
  const over = () => [match(-120)];

  it('shows PlayHQ’s score, and how the team went on each team goal', async () => {
    await openToday('athlete', over(), {
      rpcs: { game_day_card: card({ our_score: 47, their_score: 41, score_by_name: 'Casey Coach' }) },
      functions: { playhq: { data: { score: { us: 48, them: 41 } } } },
    });
    const c = theCard();
    expect(within(c).getByText(/^Full time/)).toBeTruthy();
    expect(within(c).getByText('Won 48–41')).toBeTruthy();
    expect(within(c).getByText('Score from PlayHQ')).toBeTruthy();
    expect(within(c).getByText(/Achieved ·/)).toBeTruthy();
    expect(within(c).getByText(/Partly ·/)).toBeTruthy();
    expect(within(c).getByText('Everyone talks on defence')).toBeTruthy();
    expect(within(c).getByText('Coaches: “Huge last quarter”')).toBeTruthy();
    // Where and what to wear have done their job.
    expect(within(c).queryByText('Home dress, black and gold')).toBeNull();
    expect(screen.queryByText('Can’t make it')).toBeNull();
  });

  it('shows the score the club added when PlayHQ has none, saying who added it', async () => {
    await openToday('athlete', over(), {
      rpcs: { game_day_card: card({ our_score: 30, their_score: 35, score_by_name: 'Emery Manager' }) },
      functions: { playhq: { data: { score: null } } },
    });
    expect(within(theCard()).getByText('Lost 30–35')).toBeTruthy();
    expect(within(theCard()).getByText('Score added by Emery Manager')).toBeTruthy();
  });

  it('says there is no score yet, and offers the coach Add the score', async () => {
    await openToday('coach', over(), { rpcs: { game_day_card: card({ can_edit_line: true, can_edit_kit: true, can_add_score: true }) } });
    expect(within(theCard()).getByText('No score yet')).toBeTruthy();
    expect(screen.getByText('Add the score')).toBeTruthy();
  });

  it('never says won or lost in the club’s colour', async () => {
    await openToday('athlete', over(), {
      rpcs: { game_day_card: card() },
      functions: { playhq: { data: { score: { us: 48, them: 41 } } } },
    });
    expect(colourOf(screen.getByText('Won 48–41'))).not.toBe(Colors.tint);
  });

  it('shows no team goals to someone who doesn’t read them', async () => {
    await openToday('manager', over(), { rpcs: { game_day_card: card({ team_goals: null, team_review: null }) } });
    expect(screen.queryByTestId('game-day-goals')).toBeNull();
  });
});

describe('changing the card', () => {
  async function openEditor(who: PersonaName, c: GameDayCard, options: BackendOptions = {}) {
    await openScreen(who, { 'game-day/[id]': GameDayScreen }, '/game-day/f1', {}, {
      ...options,
      rpcs: { game_day_card: c, ...options.rpcs },
    });
  }
  const coachCard = (over: Partial<GameDayCard> = {}) =>
    card({ can_edit_line: true, can_edit_kit: true, can_add_score: true, ...over });

  it('a coach saves the line to the team, trimmed', async () => {
    await openEditor('coach', coachCard({ starts_at: new Date(TODAY.getTime() + 120 * MINUTE).toISOString() }));
    const field = screen.getByDisplayValue('Tight defence, quick hands.');
    await fireEvent.changeText(field, '  Back yourselves.  ');
    await fireEvent.press(screen.getByText('Save the line'));
    expect(argsOf('save_game_day_line')).toEqual([{ p_fixture_id: 'f1', p_line: 'Back yourselves.' }]);
    expect(screen.getByText('Saved')).toBeTruthy();
  });

  it('a manager chooses what to wear for this game only, and sees no line to write', async () => {
    await openEditor('manager', card({ can_edit_kit: true, can_add_score: true }));
    expect(screen.queryByText('Your line to the team')).toBeNull();
    await fireEvent(screen.getByLabelText('The team’s usual kit, for every game'), 'valueChange', false);
    await fireEvent.changeText(screen.getByDisplayValue('Home dress, black and gold'), 'Clash bibs');
    await fireEvent.press(screen.getByText('Save what to wear'));
    expect(argsOf('save_game_day_kit')).toEqual([{ p_fixture_id: 'f1', p_kit: 'Clash bibs', p_usual: false }]);
  });

  it('adds the score once the game has started, when PlayHQ has none', async () => {
    await openEditor('coach', coachCard(), { functions: { playhq: { data: { score: null } } } });
    await fireEvent.changeText(screen.getByLabelText(TEAM.name), '48');
    await fireEvent.changeText(screen.getByLabelText('Comets'), '41');
    await fireEvent.press(screen.getByText('Save the score'));
    expect(argsOf('save_game_day_score')).toEqual([{ p_fixture_id: 'f1', p_ours: 48, p_theirs: 41 }]);
  });

  it('asks for both scores as numbers before saving', async () => {
    await openEditor('coach', coachCard(), { functions: { playhq: { data: { score: null } } } });
    await fireEvent.changeText(screen.getByLabelText(TEAM.name), '48');
    await fireEvent.press(screen.getByText('Save the score'));
    expect(screen.getByText('Add both scores, as numbers from 0 to 300')).toBeTruthy();
    expect(argsOf('save_game_day_score')).toEqual([]);
  });

  it('has nothing to add when PlayHQ has the score', async () => {
    await openEditor('admin', card({ on_team: false, can_add_score: true }), {
      functions: { playhq: { data: { score: { us: 48, them: 41 } } } },
    });
    expect(screen.getByText(/^Won 48–41, from PlayHQ/)).toBeTruthy();
    expect(screen.queryByText('Save the score')).toBeNull();
  });

  it('waits for the game to start before taking a score', async () => {
    await openEditor('coach', coachCard({ starts_at: new Date(TODAY.getTime() + 120 * MINUTE).toISOString() }));
    expect(screen.getByText(/once the game has started/)).toBeTruthy();
    expect(screen.queryByText('Save the score')).toBeNull();
  });

  it('says who changes it to anyone the database lets change nothing', async () => {
    await openEditor('coach', card());
    expect(screen.getByText(/^Only the team’s coaches and managers, and admins/)).toBeTruthy();
  });
});
