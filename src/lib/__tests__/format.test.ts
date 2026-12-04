import type { CalendarEvent } from '@/lib/calendar';
import {
  addDays,
  coversDay,
  dayFromKey,
  dayOfEvent,
  eventDates,
  eventsByDay,
  dayKey,
  formatDateTime,
  formatDay,
  formatEventTime,
  formatMonth,
  formatSentAt,
  formatShortDay,
  formatWeekday,
  groupByDay,
  isToday,
  monthKey,
  monthViewDay,
  startOfDay,
  startOfWeek,
} from '@/lib/format';

// Sunday 18 October 2026, local time.
beforeEach(() => {
  jest.useFakeTimers().setSystemTime(new Date(2026, 9, 18, 12));
});

afterEach(() => {
  jest.useRealTimers();
});

// The app formats with the phone's locale, so expected text is built the same way.
const long = new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
const short = new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
const time = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });

function event(start: Date, end: Date, allDay = false): CalendarEvent {
  return {
    id: `e:${start.toISOString()}`,
    title: 'Training',
    start,
    end,
    allDay,
    location: null,
    description: null,
    calendarId: 'c1',
    calendarName: 'Club',
    clubWide: true,
    color: '#123456',
  };
}

describe('dayKey and monthKey', () => {
  it('are the same within a day or month and differ across them', () => {
    expect(dayKey(new Date(2026, 9, 18, 0, 1))).toBe(dayKey(new Date(2026, 9, 18, 23, 59)));
    expect(dayKey(new Date(2026, 9, 18))).not.toBe(dayKey(new Date(2026, 9, 19)));
    expect(monthKey(new Date(2026, 9, 1))).toBe(monthKey(new Date(2026, 9, 31)));
    expect(monthKey(new Date(2026, 9, 31))).not.toBe(monthKey(new Date(2026, 10, 1)));
  });
});

describe('formatDay', () => {
  it('says Today and Tomorrow', () => {
    expect(formatDay(new Date(2026, 9, 18, 7))).toBe('Today');
    expect(formatDay(new Date(2026, 9, 19, 23))).toBe('Tomorrow');
  });

  it('gives a long date otherwise', () => {
    const date = new Date(2026, 9, 17);
    expect(formatDay(date)).toBe(long.format(date));
    expect(formatDay(new Date(2026, 9, 20))).toBe(long.format(new Date(2026, 9, 20)));
  });

  it('knows tomorrow across the end of a month', () => {
    jest.setSystemTime(new Date(2026, 9, 31, 12));
    expect(formatDay(new Date(2026, 10, 1))).toBe('Tomorrow');
  });
});

describe('formatShortDay', () => {
  it('says Today and Tomorrow, or a short date', () => {
    expect(formatShortDay(new Date(2026, 9, 18))).toBe('Today');
    expect(formatShortDay(new Date(2026, 9, 19))).toBe('Tomorrow');
    expect(formatShortDay(new Date(2026, 9, 24))).toBe(short.format(new Date(2026, 9, 24)));
  });
});

describe('formatEventTime', () => {
  it('says All day for all-day events', () => {
    expect(formatEventTime(event(new Date(2026, 9, 18), new Date(2026, 9, 19), true))).toBe('All day');
  });

  it('gives one time when the event has no length', () => {
    const start = new Date(2026, 9, 18, 18);
    expect(formatEventTime(event(start, start))).toBe(time.format(start));
  });

  it('gives a range otherwise', () => {
    const start = new Date(2026, 9, 18, 18);
    const end = new Date(2026, 9, 18, 19, 30);
    expect(formatEventTime(event(start, end))).toBe(`${time.format(start)} – ${time.format(end)}`);
  });
});

describe('groupByDay', () => {
  it('groups consecutive events on the same day', () => {
    const a = event(new Date(2026, 9, 18, 9), new Date(2026, 9, 18, 10));
    const b = event(new Date(2026, 9, 18, 17), new Date(2026, 9, 18, 18));
    const c = event(new Date(2026, 9, 20, 9), new Date(2026, 9, 20, 10));
    const groups = groupByDay([a, b, c]);
    expect(groups).toHaveLength(2);
    expect(groups[0].events).toEqual([a, b]);
    expect(groups[0].date).toBe(a.start);
    expect(groups[1].events).toEqual([c]);
    expect(groups[1].key).toBe(dayKey(c.start));
  });

  it('is empty with no events', () => {
    expect(groupByDay([])).toEqual([]);
  });
});

describe('formatMonth and formatWeekday', () => {
  it('use the phone locale', () => {
    const date = new Date(2026, 9, 18);
    expect(formatMonth(date)).toBe(
      new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(date),
    );
    expect(formatWeekday(date)).toBe(new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(date));
  });
});

describe('isToday', () => {
  it('is true at any time today', () => {
    expect(isToday(new Date(2026, 9, 18, 0, 0))).toBe(true);
    expect(isToday(new Date(2026, 9, 18, 23, 59))).toBe(true);
    expect(isToday(new Date(2026, 9, 17, 23, 59))).toBe(false);
  });
});

describe('startOfDay and addDays', () => {
  it('start at local midnight', () => {
    expect(startOfDay(new Date(2026, 9, 18, 15, 30))).toEqual(new Date(2026, 9, 18));
  });

  it('add days across months and years, at midnight', () => {
    expect(addDays(new Date(2026, 9, 30, 15), 3)).toEqual(new Date(2026, 10, 2));
    expect(addDays(new Date(2026, 11, 31), 1)).toEqual(new Date(2027, 0, 1));
    expect(addDays(new Date(2026, 2, 1), -1)).toEqual(new Date(2026, 1, 28));
  });
});

describe('startOfWeek', () => {
  it('goes back to Monday', () => {
    // Sunday 18 October 2026 is in the week of Monday 12 October.
    expect(startOfWeek(new Date(2026, 9, 18, 15))).toEqual(new Date(2026, 9, 12));
    expect(startOfWeek(new Date(2026, 9, 14))).toEqual(new Date(2026, 9, 12));
  });

  it('keeps a Monday', () => {
    expect(startOfWeek(new Date(2026, 9, 12, 9))).toEqual(new Date(2026, 9, 12));
  });
});

describe('formatSentAt', () => {
  it('gives the time today and a short date otherwise', () => {
    const today = new Date(2026, 9, 18, 9, 5);
    expect(formatSentAt(today)).toBe(time.format(today));
    const earlier = new Date(2026, 9, 11, 9, 5);
    expect(formatSentAt(earlier)).toBe(short.format(earlier));
  });
});

describe('formatDateTime', () => {
  it('gives the long date and the time', () => {
    const date = new Date(2026, 9, 11, 15, 5);
    expect(formatDateTime(date)).toBe(`${long.format(date)}, ${time.format(date)}`);
  });
});

describe('monthViewDay', () => {
  const today = new Date(2026, 9, 18, 12);

  it('chooses today in this month', () => {
    expect(monthViewDay(new Date(2026, 9, 3), null, today)).toBe(dayKey(today));
  });

  it('chooses the 1st of any other month, before or after', () => {
    expect(monthViewDay(new Date(2026, 8, 20), null, today)).toBe(dayKey(new Date(2026, 8, 1)));
    expect(monthViewDay(new Date(2027, 0, 9), undefined, today)).toBe(dayKey(new Date(2027, 0, 1)));
  });

  it('keeps a day already chosen when it is in the month, and only then', () => {
    const tuesday = dayKey(new Date(2026, 9, 20));
    expect(monthViewDay(new Date(2026, 9, 1), tuesday, today)).toBe(tuesday);
    // 1 November is not in October, though its key starts the same way.
    expect(monthViewDay(new Date(2026, 9, 1), dayKey(new Date(2026, 10, 1)), today)).toBe(dayKey(today));
    // January's key "2026-0-…" never matches November's "2026-10-…".
    expect(monthViewDay(new Date(2026, 0, 1), dayKey(new Date(2026, 10, 5)), today)).toBe(
      dayKey(new Date(2026, 0, 1)),
    );
  });

  it('uses the real today when none is given', () => {
    expect(monthViewDay(new Date())).toBe(dayKey(new Date()));
  });
});

describe('dayFromKey', () => {
  it('reads a dayKey back as that day, at midnight', () => {
    const day = new Date(2026, 0, 31);
    expect(dayFromKey(dayKey(day))).toEqual(day);
    expect(dayFromKey(dayKey(new Date(2026, 11, 4, 15)))).toEqual(new Date(2026, 11, 4));
  });
});

describe('events over several days', () => {
  // An all-day event's end is the start of the day after it, as calendar files have it.
  const trip = { start: new Date(2027, 1, 5), end: new Date(2027, 1, 8) };
  const keys = (dates: Date[]) => dates.map(dayKey);

  it('covers every day from the first to the last', () => {
    expect(keys(eventDates(trip))).toEqual(keys([new Date(2027, 1, 5), new Date(2027, 1, 6), new Date(2027, 1, 7)]));
    expect(coversDay(trip, dayKey(new Date(2027, 1, 6)))).toBe(true);
    expect(coversDay(trip, dayKey(new Date(2027, 1, 8)))).toBe(false);
    expect(coversDay(trip, dayKey(new Date(2027, 1, 4)))).toBe(false);
  });

  it('a one-day all-day event covers its day only', () => {
    const day = { start: new Date(2026, 9, 20), end: new Date(2026, 9, 21) };
    expect(keys(eventDates(day))).toEqual([dayKey(new Date(2026, 9, 20))]);
    expect(dayOfEvent(day, new Date(2026, 9, 20))).toBeNull();
  });

  it('a timed event past midnight reaches the next day, one ending at midnight does not', () => {
    const late = { start: new Date(2026, 9, 20, 22), end: new Date(2026, 9, 21, 1) };
    expect(eventDates(late)).toHaveLength(2);
    const toMidnight = { start: new Date(2026, 9, 20, 22), end: new Date(2026, 9, 21) };
    expect(eventDates(toMidnight)).toHaveLength(1);
    const noLength = { start: new Date(2026, 9, 20, 18), end: new Date(2026, 9, 20, 18) };
    expect(eventDates(noLength)).toHaveLength(1);
  });

  it('crosses a month end', () => {
    const camp = { start: new Date(2026, 9, 30), end: new Date(2026, 10, 3) };
    expect(keys(eventDates(camp))).toEqual(
      keys([new Date(2026, 9, 30), new Date(2026, 9, 31), new Date(2026, 10, 1), new Date(2026, 10, 2)]),
    );
  });

  it('never runs past a year, whatever the end date says', () => {
    expect(eventDates({ start: new Date(2026, 0, 1), end: new Date(2036, 0, 1) })).toHaveLength(366);
  });

  it('says which day it is', () => {
    expect(dayOfEvent(trip, new Date(2027, 1, 5))).toBe('Day 1 of 3');
    expect(dayOfEvent(trip, new Date(2027, 1, 7, 15))).toBe('Day 3 of 3');
    expect(dayOfEvent(trip, new Date(2027, 1, 9))).toBeNull();
  });

  it('lays events out by day, each under every day it covers, from a day when given', () => {
    const quiz = { start: new Date(2027, 1, 6, 19), end: new Date(2027, 1, 6, 21) };
    const early = { start: new Date(2027, 1, 6, 7), end: new Date(2027, 1, 6, 8) };
    const laid = eventsByDay([trip, early, quiz]);
    expect(laid.map((e) => [e.key, e.event])).toEqual([
      [dayKey(new Date(2027, 1, 5)), trip],
      [dayKey(new Date(2027, 1, 6)), trip],
      [dayKey(new Date(2027, 1, 6)), early],
      [dayKey(new Date(2027, 1, 6)), quiz],
      [dayKey(new Date(2027, 1, 7)), trip],
    ]);
    const fromSixth = eventsByDay([trip, quiz], new Date(2027, 1, 6, 12));
    expect(fromSixth.map((e) => e.key)).toEqual([
      dayKey(new Date(2027, 1, 6)),
      dayKey(new Date(2027, 1, 6)),
      dayKey(new Date(2027, 1, 7)),
    ]);
  });
});
