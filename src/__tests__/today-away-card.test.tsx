/**
 * Holidays and tours on Today (CAL-12): an admin marks a calendar as a
 * holiday calendar, and its events, with tours, show in a small card above
 * Next up instead of in Next up or the list under it. From "Today" in section
 * 3 and "Calendars" in section 10 of docs/user-guide.md.
 */
import { router } from 'expo-router';
import { fireEvent, screen, within } from 'expo-router/testing-library';

import TodayScreen from '@/app/(tabs)/index';
import type { HqEventRow } from '@/lib/team-events';
import type { Tour } from '@/lib/tours';
import { refreshEvents } from '@/lib/use-events';

import { clearCalls } from './helpers/forms';
import { inTabs, openScreen, resetClub, setClubFeatures, settle, TEAM, TODAY } from './helpers/harness';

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

jest.setTimeout(30000);

const Today = inTabs(TodayScreen);

/** A day `offset` days from TODAY (Sunday 18 October 2026), such as "2026-10-20". */
const day = (offset: number) => {
  const d = new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const everyone = [{ kind: 'everyone', role: null, post: null, team_id: null, team: null }];
/** Two calendars kept in the app: the club's, and the school holidays. */
const CLUB_CAL = { id: 'cal-club', name: 'Club calendar', url: null, in_hq: true, color: 'green', holiday: false, team: null, calendar_audiences: everyone };
const HOLIDAY_CAL = { ...CLUB_CAL, id: 'cal-hols', name: 'School holidays', color: 'teal', holiday: true };

let n = 0;
/** An all-day event on a calendar kept in the app, from `from` days after today, `length` days long. */
function allDay(calendarId: string, title: string, from: number, length: number): HqEventRow {
  n += 1;
  return {
    id: `h${n}`,
    calendar_id: calendarId,
    calendar_name: calendarId === HOLIDAY_CAL.id ? HOLIDAY_CAL.name : CLUB_CAL.name,
    kind: 'social',
    title,
    starts_at: `${day(from)}T00:00:00Z`,
    ends_at: `${day(from + length)}T00:00:00Z`,
    all_day: true,
    day: day(from),
    end_day: day(from + length - 1),
    start_time: '',
    end_time: '',
    location: null,
    note: null,
    series_id: null,
    status: 'on',
    cancelled_at: null,
    cancelled_by_name: null,
    created_by_name: 'Alex Admin',
    decided_by_name: null,
    decline_reason: null,
    mine: false,
    can_manage: false,
  };
}

/** A match for Open A, `days` after today at `hour`. */
const match = (id: string, opponent: string, days: number, hour: number) => ({
  id,
  opponent,
  starts_at: new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate() + days, hour).toISOString(),
  team_id: TEAM.id,
  team_name: TEAM.name,
  round_name: 'Round 6',
  grade_name: null,
  time_tbc: false,
  venue: 'Court 1',
  court: null,
  is_home: true,
  team: { kind: 'team' },
});

const nationals = (from: number, to: number): Tour => ({
  id: 'tour1',
  name: 'Nationals',
  season: 2026,
  starts_on: day(from),
  ends_on: day(to),
  teams: [{ id: TEAM.id, name: TEAM.name, can_run: false }],
});

let push: jest.SpyInstance;

beforeEach(() => {
  resetClub();
  clearCalls();
  refreshEvents('');
  push = jest.spyOn(router, 'push').mockImplementation(() => {});
});
afterEach(() => push.mockRestore());

async function openToday({
  rows = [] as HqEventRow[],
  fixtures = [] as unknown[],
  tours = [] as Tour[],
  calendars = [CLUB_CAL, HOLIDAY_CAL] as unknown[],
} = {}) {
  await openScreen(
    'athlete',
    { index: Today },
    '/',
    { calendars, fixtures, teams: [TEAM] },
    { rpcs: { hq_events_between: rows, team_events_between: [], tour_list: tours } },
  );
  await settle(6);
}

describe('holidays on Today', () => {
  it('shows a holiday that is on in a small card above Next up, not in Next up', async () => {
    await openToday({
      rows: [allDay(HOLIDAY_CAL.id, 'Term 4 break', -2, 10)],
      fixtures: [match('f1', 'Sharks', 1, 18)],
    });
    const card = screen.getByTestId('away-card');
    expect(within(card).getByText('Term 4 break')).toBeTruthy();
    expect(within(card).getByLabelText(/^Holiday, Term 4 break, Day 3 of 10/)).toBeTruthy();
    expect(within(card).getByText(/^Day 3 of 10 · until /)).toBeTruthy();
    expect(within(screen.getByTestId('next-up')).getByText('Open A v Sharks')).toBeTruthy();
    expect(screen.getAllByText('Term 4 break')).toHaveLength(1);
    await fireEvent.press(within(card).getByText('Term 4 break'));
    expect(push).toHaveBeenCalledWith({ pathname: '/event/[id]', params: { id: expect.stringMatching(/^hq-event:/) } });
  });

  it('sits above Next up', async () => {
    await openToday({
      rows: [allDay(HOLIDAY_CAL.id, 'Term 4 break', 0, 3)],
      fixtures: [match('f1', 'Sharks', 1, 18)],
    });
    const order = screen
      .getAllByText(/^(Term 4 break|Next up · Tomorrow)$/)
      .map((node) => [node.props.children].flat().join(''));
    expect(order).toEqual(['Term 4 break', 'Next up · Tomorrow']);
  });

  it('shows one starting within the week, with when it starts', async () => {
    await openToday({ rows: [allDay(HOLIDAY_CAL.id, 'Summer holidays', 1, 30)] });
    expect(within(screen.getByTestId('away-card')).getByText(/^Starts tomorrow · to /)).toBeTruthy();
    // Nothing else on: Next up says so, rather than showing the holiday.
    expect(within(screen.getByTestId('next-up')).getByText('Nothing on the calendar yet.')).toBeTruthy();
  });

  it('leaves out a holiday more than a week away, from the card and from Next up', async () => {
    await openToday({ rows: [allDay(HOLIDAY_CAL.id, 'Summer holidays', 20, 30)], fixtures: [match('f1', 'Sharks', 1, 18)] });
    expect(screen.queryByTestId('away-card')).toBeNull();
    expect(screen.queryByText('Summer holidays')).toBeNull();
  });

  it('keeps an ordinary calendar’s all-day event in Next up, with no card', async () => {
    await openToday({ rows: [allDay(CLUB_CAL.id, 'Carnival', 1, 1)] });
    expect(screen.queryByTestId('away-card')).toBeNull();
    expect(within(screen.getByTestId('next-up')).getByText('Carnival')).toBeTruthy();
  });

  it('treats a calendar as ordinary when the database has no holiday answer (an older club)', async () => {
    const { holiday: _left, ...older } = HOLIDAY_CAL;
    await openToday({ calendars: [CLUB_CAL, older], rows: [allDay(HOLIDAY_CAL.id, 'Term 4 break', 1, 3)] });
    expect(screen.queryByTestId('away-card')).toBeNull();
    expect(within(screen.getByTestId('next-up')).getByText('Term 4 break')).toBeTruthy();
  });

  it('isn’t there with the calendar switched off', async () => {
    setClubFeatures({ calendar: false });
    await openToday({ rows: [allDay(HOLIDAY_CAL.id, 'Term 4 break', 0, 3)] });
    expect(screen.queryByTestId('away-card')).toBeNull();
  });
});

describe('tours on Today', () => {
  beforeEach(() => setClubFeatures({ tours: true }));

  it('shows a tour in the card, not in Next up, and opens it', async () => {
    await openToday({ tours: [nationals(2, 6)], fixtures: [match('f1', 'Sharks', 1, 18)] });
    const card = screen.getByTestId('away-card');
    expect(within(card).getByText('Nationals')).toBeTruthy();
    expect(within(card).getByLabelText(/^Tour, Nationals, Starts /)).toBeTruthy();
    expect(within(card).getByText(/^Starts .* · to /)).toBeTruthy();
    expect(within(screen.getByTestId('next-up')).getByText('Open A v Sharks')).toBeTruthy();
    expect(screen.getAllByText('Nationals')).toHaveLength(1);
    await fireEvent.press(within(card).getByText('Nationals'));
    expect(push).toHaveBeenCalledWith({ pathname: '/event/[id]', params: { id: 'tour:tour1' } });
  });

  it('lists a tour on now before a holiday still to come', async () => {
    await openToday({ tours: [nationals(-1, 4)], rows: [allDay(HOLIDAY_CAL.id, 'Term 4 break', 3, 10)] });
    const card = screen.getByTestId('away-card');
    const titles = within(card)
      .getAllByText(/^(Nationals|Term 4 break)$/)
      .map((node) => node.props.children);
    expect(titles).toEqual(['Nationals', 'Term 4 break']);
    expect(within(card).getByText(/^Day 2 of 6 · until /)).toBeTruthy();
  });

  it('shows no tour while Tours is off', async () => {
    setClubFeatures({ tours: false });
    await openToday({ tours: [nationals(0, 4)] });
    expect(screen.queryByTestId('away-card')).toBeNull();
  });
});
