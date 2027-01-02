/**
 * Daily streaks on the screens: on Today, in Your tasks, adding one and its
 * own page (docs/specs/to-dos-and-session-plans.md, TODO-8 to TODO-11). Who
 * may do what, and how a streak is counted, is the database's:
 * supabase/tests/daily-streaks.sql.
 */
import { router } from 'expo-router';
import { act, fireEvent, screen } from 'expo-router/testing-library';

import TodayScreen from '@/app/(tabs)/index';
import DailyActionScreen from '@/app/tasks/daily/[id]';
import TasksScreen from '@/app/tasks/index';
import NewTaskScreen from '@/app/tasks/new';
import type { DailyAction } from '@/lib/daily-actions';

import { argsOf, clearCalls, isSelected, recordTable, rpcNames, type } from './helpers/forms';
import { inTabs, openScreen, resetClub, setClubFeatures, settle, type BackendOptions, type PersonaName } from './helpers/harness';

jest.mock('@/lib/club', () => jest.requireActual('./helpers/harness').clubModuleMock());
jest.mock('@/lib/club-choice', () => jest.requireActual('./helpers/harness').clubChoiceModuleMock());
jest.mock('@/constants/club', () => jest.requireActual('./helpers/harness').constantsClubMock());
jest.mock('@/lib/push', () => ({
  usePushNotifications: jest.fn(),
  useTodoNotifications: jest.fn(() => ({ on: true, permission: 'granted', save: jest.fn() })),
}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@/global.css', () => ({}));

const HomeScreen = inTabs(TodayScreen);

const action = (id: string, title: string, extra: Partial<DailyAction> = {}): DailyAction => ({
  id, title, days: [1, 2, 3, 4, 5, 6, 7], due_today: true, done_today: false, paused: false, streak: 6, best: 9, ...extra,
});
const STRETCH = action('a1', 'Stretch');
const ALL = [
  STRETCH,
  action('a2', 'Shooting', { days: [1, 3], due_today: false, streak: 2 }),
  action('a3', 'Run', { due_today: false, paused: true, streak: 4 }),
  action('a4', 'Water', { done_today: true, streak: 1, best: 1 }),
];

/** Answers with these actions, and each change with no error unless given one. */
const backend = (actions: DailyAction[], change: (name: string) => unknown = () => null): BackendOptions => ({
  rpcHandlers: {
    my_daily_actions: () => actions,
    ...Object.fromEntries(
      ['save_daily_action', 'tick_daily_action', 'skip_daily_action', 'pause_daily_action', 'delete_daily_action'].map((n) => [n, () => change(n)]),
    ),
  },
});

const openToday = (who: PersonaName, options: BackendOptions) => openScreen(who, { index: HomeScreen }, '/', {}, options);
const openTasks = (who: PersonaName, options: BackendOptions) =>
  openScreen(who, { 'tasks/index': TasksScreen }, '/tasks', {}, options);
const openOne = (id: string, options: BackendOptions) =>
  openScreen('athlete', { 'tasks/daily/[id]': DailyActionScreen }, `/tasks/daily/${id}`, {}, options);

let back: jest.SpyInstance;
let push: jest.SpyInstance;
beforeEach(() => {
  resetClub();
  setClubFeatures({ dailyStreaks: true });
  clearCalls();
  back = jest.spyOn(router, 'back').mockImplementation(() => {});
  push = jest.spyOn(router, 'push').mockImplementation(() => {});
});
afterEach(() => {
  back.mockRestore();
  push.mockRestore();
});

describe('on Today', () => {
  it('lists only those still to do today, with the streak', async () => {
    await openToday('committee', backend(ALL));
    expect(screen.getByText('Stretch')).toBeTruthy();
    expect(screen.getByText('Personal · 6-day streak')).toBeTruthy();
    for (const title of ['Shooting', 'Run', 'Water']) expect(screen.queryByText(title)).toBeNull();
  });

  it('ticks one off on Today, with its new streak and Undo', async () => {
    await openToday('committee', backend([STRETCH]));
    await fireEvent.press(screen.getByLabelText('Tick off Stretch'));
    await settle();
    expect(argsOf('tick_daily_action')).toEqual([{ p_id: 'a1', p_done: true }]);
    expect(screen.queryByLabelText('Tick off Stretch')).toBeNull();
    expect(screen.getByText('Ticked off Stretch')).toBeTruthy();
    expect(screen.getByText('7-day streak')).toBeTruthy();
    await fireEvent.press(screen.getByText('Undo'));
    await settle();
    expect(argsOf('tick_daily_action')[1]).toEqual({ p_id: 'a1', p_done: false });
    expect(screen.getByLabelText('Tick off Stretch')).toBeTruthy();
    expect(screen.getByText('Personal · 6-day streak')).toBeTruthy();
  });

  it('Won’t do takes it off the list, keeps the streak and offers Undo', async () => {
    await openToday('minorAthlete', backend([STRETCH]));
    await fireEvent.press(screen.getByLabelText('Won’t do Stretch today'));
    await settle();
    expect(argsOf('skip_daily_action')).toEqual([{ p_id: 'a1', p_skipped: true }]);
    expect(rpcNames()).not.toContain('tick_daily_action');
    expect(screen.queryByLabelText('Tick off Stretch')).toBeNull();
    expect(screen.getByText('Won’t do Stretch')).toBeTruthy();
    await fireEvent.press(screen.getByText('Undo'));
    await settle();
    expect(argsOf('skip_daily_action')[1]).toEqual({ p_id: 'a1', p_skipped: false });
    expect(screen.getByLabelText('Tick off Stretch')).toBeTruthy();
    expect(screen.getByText('Personal · 6-day streak')).toBeTruthy();
  });

  it('puts it back when Won’t do couldn’t be saved', async () => {
    await openToday('committee', { ...backend([STRETCH]), rpcErrors: { skip_daily_action: 'No connection' } });
    await fireEvent.press(screen.getByLabelText('Won’t do Stretch today'));
    await settle();
    expect(screen.getByLabelText('Tick off Stretch')).toBeTruthy();
    expect(screen.queryByText('Undo')).toBeNull();
  });

  it.each(['Tick off Stretch', 'Won’t do Stretch today'])(
    '%s: Undo goes after 30 seconds, and its space stays',
    async (label) => {
      await openToday('committee', backend([STRETCH]));
      jest.useFakeTimers();
      try {
        await fireEvent.press(screen.getByLabelText(label));
        await fireEvent(screen.getByTestId('undo-bar'), 'layout', { nativeEvent: { layout: { height: 52 } } });
        await act(async () => jest.advanceTimersByTime(29_000));
        expect(screen.getByText('Undo')).toBeTruthy();
        await act(async () => jest.advanceTimersByTime(1_000));
        expect(screen.queryByText('Undo')).toBeNull();
        expect(screen.getByTestId('undo-space')).toHaveStyle({ height: 52 });
      } finally {
        jest.useRealTimers();
      }
    },
  );

  it('opens its own page', async () => {
    await openToday('committee', backend([STRETCH]));
    await fireEvent.press(screen.getByText('Stretch'));
    expect(push).toHaveBeenCalledWith({ pathname: '/tasks/daily/[id]', params: { id: 'a1' } });
  });
});

describe('in Your tasks', () => {
  it('lists them all under Daily, with nothing to tick on a rest day or while paused', async () => {
    await openTasks('athlete', backend(ALL));
    expect(screen.getByText('Daily')).toBeTruthy();
    expect(screen.getByText('Personal · Rest day · 2-day streak')).toBeTruthy();
    expect(screen.getByText('Personal · Paused · 4-day streak')).toBeTruthy();
    expect(screen.getByLabelText('Put back Water')).toBeTruthy();
    expect(screen.queryByLabelText(/Shooting|Run/)).toBeNull();
  });

  it('says which one won’t be done today, with Undo to put it back', async () => {
    await openTasks('athlete', backend([{ ...STRETCH, due_today: false, skipped_today: true }]));
    expect(screen.getByText('Personal · Won’t do today · 6-day streak')).toBeTruthy();
    expect(screen.queryByLabelText('Tick off Stretch')).toBeNull();
    await fireEvent.press(screen.getByLabelText('Put back Stretch'));
    await settle();
    expect(argsOf('skip_daily_action')).toEqual([{ p_id: 'a1', p_skipped: false }]);
    expect(screen.getByLabelText('Tick off Stretch')).toBeTruthy();
  });

  it('has no Daily part with none', async () => {
    await openTasks('athlete', backend([]));
    expect(screen.queryByText('Daily')).toBeNull();
  });
});

describe('adding one', () => {
  const openNew = (who: PersonaName, options: BackendOptions = backend([])) =>
    openScreen(who, { 'tasks/new': NewTaskScreen }, '/tasks/new', {}, options);

  it('starts as a task done once, with a due date', async () => {
    const t = recordTable();
    await openNew('athlete', { ...backend([]), tableHandlers: { personal_tasks: t.handler } });
    expect(isSelected('Once')).toBe(true);
    await type('Task', 'Pay fees');
    await fireEvent.press(screen.getByText('Add task'));
    await settle();
    expect(t.writes('insert')).toEqual([{ title: 'Pay fees', due_on: null }]);
    expect(rpcNames()).not.toContain('save_daily_action');
  });

  it('every day, with no due date to give', async () => {
    await openNew('athlete');
    await type('Task', '  Stretch ');
    await fireEvent.press(screen.getByText('Every day'));
    expect(screen.queryByText('No due date')).toBeNull();
    await fireEvent.press(screen.getByText('Add task'));
    await settle();
    expect(argsOf('save_daily_action')).toEqual([{ p_id: null, p_title: 'Stretch', p_days: [1, 2, 3, 4, 5, 6, 7] }]);
    expect(back).toHaveBeenCalled();
  });

  it('on some days, in order, and needs at least one', async () => {
    await openNew('athlete');
    await type('Task', 'Gym');
    await fireEvent.press(screen.getByText('Some days'));
    await fireEvent.press(screen.getByText('Add task'));
    expect(screen.getByText('Pick at least one day.')).toBeTruthy();
    for (const day of ['Fri', 'Mon', 'Tue', 'Tue']) await fireEvent.press(screen.getByText(day));
    await fireEvent.press(screen.getByText('Add task'));
    await settle();
    expect(argsOf('save_daily_action')).toEqual([{ p_id: null, p_title: 'Gym', p_days: [1, 5] }]);
  });

  it('works the same for an athlete under 18, and says only they can see it', async () => {
    await openNew('minorAthlete');
    expect(screen.getByText('Every day')).toBeTruthy();
    expect(screen.getByText(/Only you can see your tasks/)).toBeTruthy();
  });

  it('offers no Repeat and asks for nothing while the club has it off', async () => {
    setClubFeatures({});
    await openNew('athlete');
    expect(screen.queryByText('Repeat')).toBeNull();
    await openToday('committee', backend([STRETCH]));
    expect(screen.queryByText('Stretch')).toBeNull();
    expect(rpcNames()).not.toContain('my_daily_actions');
  });
});

describe('its own page', () => {
  it('shows the streak and the best, and saves new days', async () => {
    await openOne('a1', backend(ALL));
    expect(screen.getByText('6-day streak')).toBeTruthy();
    expect(screen.getByText('9-day streak')).toBeTruthy();
    await fireEvent.press(screen.getByText('Some days'));
    await fireEvent.press(screen.getByText('Sat'));
    await fireEvent.press(screen.getByText('Save'));
    await settle();
    expect(argsOf('save_daily_action')).toEqual([{ p_id: 'a1', p_title: 'Stretch', p_days: [6] }]);
    expect(back).toHaveBeenCalled();
  });

  it.each([['a1', 'Pause', true], ['a3', 'Carry on', false]] as const)('%s: %s', async (id, button, paused) => {
    await openOne(id, backend(ALL));
    await fireEvent.press(screen.getByText(button));
    await settle();
    expect(argsOf('pause_daily_action')).toEqual([{ p_id: id, p_paused: paused }]);
    expect(back).toHaveBeenCalled();
  });

  it('deletes it only after asking', async () => {
    await openOne('a1', backend(ALL));
    await fireEvent.press(screen.getByText('Delete'));
    expect(rpcNames()).not.toContain('delete_daily_action');
    await fireEvent.press(screen.getByText('Delete it'));
    await settle();
    expect(argsOf('delete_daily_action')).toEqual([{ p_id: 'a1' }]);
  });

  it('says so when it has been deleted', async () => {
    await openOne('gone', backend(ALL));
    expect(screen.getByText('This daily action has been deleted.')).toBeTruthy();
  });
});
