/**
 * Today's sums (src/lib/today.ts): which event is next and which come after
 * it, the word for when it is, and the list of what needs the member. Times
 * are local, so every date here is built from local parts and the tests read
 * the same in any time zone.
 */
import * as fc from 'fast-check';

import type { CalendarEvent } from '@/lib/calendar';
import { setClubTimeZone } from '@/lib/club-time';
import type { DailyAction } from '@/lib/daily-actions';
import type { PersonalTask } from '@/lib/personal-tasks';
import {
  AWAY_AHEAD_DAYS,
  AWAY_COUNT,
  awayEvents,
  awayLabel,
  isAway,
  COMING_UP_COUNT,
  GROUP_FROM,
  isSafeguardingTodo,
  LATER_COUNT,
  LATER_DAYS,
  alongsideNote,
  laterLabel,
  needsYouGroups,
  nextForAthlete,
  nextLabel,
  weekForAthlete,
  splitSafeguarding,
  startTime,
  todayLabel,
  upcoming,
  UP_NEXT_COUNT,
  whenLabel,
  type NeedsYouEntry,
} from '@/lib/today';
import { buildTodos, URGENT, type Todo } from '@/lib/todos';

jest.mock('@/lib/auth', () => ({ useAuth: jest.fn() }));
jest.mock('@/lib/club', () => ({ useClub: jest.fn(), useFeature: jest.fn() }));
jest.mock('@/lib/messages', () => ({ useCaptainedGroupIds: jest.fn() }));

fc.configureGlobal({ seed: 20261125, numRuns: 1000 });

/** Sunday 18 October 2026, 10:00 in the morning, local time. */
const NOW = new Date(2026, 9, 18, 10, 0);

/** A local time `days` after today. */
const at = (days: number, hour = 0, minute = 0) => new Date(2026, 9, 18 + days, hour, minute);

let n = 0;
function event(start: Date, minutes = 90, extra: Partial<CalendarEvent> = {}): CalendarEvent {
  n += 1;
  return {
    id: `e${n}`,
    title: `Event ${n}`,
    start,
    end: new Date(start.getTime() + minutes * 60 * 1000),
    allDay: false,
    location: null,
    description: null,
    calendarId: 'c1',
    calendarName: 'Club',
    clubWide: true,
    color: '#000000',
    ...extra,
  };
}

/** An all-day event covering `days` whole days from the start of a day. */
const allDay = (start: Date, days = 1) =>
  event(start, days * 24 * 60, { allDay: true });

describe('upcoming', () => {
  it('takes the first event that hasn’t finished as the next one', () => {
    const over = event(at(0, 7));
    const tonight = event(at(0, 18));
    const tomorrow = event(at(1, 9));
    const { next, later, laterTitle } = upcoming([over, tonight, tomorrow], NOW);
    expect(next).toBe(tonight);
    expect(later).toEqual([tomorrow]);
    expect(laterTitle).toBe('Later this week');
  });

  it('keeps an event that has started but not finished as the next one', () => {
    const underway = event(at(0, 9, 30));
    const { next } = upcoming([underway, event(at(0, 18))], NOW);
    expect(next).toBe(underway);
  });

  it('moves on the moment an event ends', () => {
    const session = event(at(0, 8), 120);
    expect(upcoming([session], NOW).next).toBeNull();
    expect(upcoming([session], at(0, 9, 59)).next).toBe(session);
  });

  it('an event with no length is over once it has started', () => {
    const instant = event(at(0, 10), 0);
    expect(upcoming([instant], at(0, 10)).next).toBe(instant);
    expect(upcoming([instant], at(0, 10, 1)).next).toBeNull();
  });

  it('an all-day event lasts until its day is over', () => {
    const carnival = allDay(at(0));
    expect(upcoming([carnival], at(0, 23, 59)).next).toBe(carnival);
    expect(upcoming([carnival], at(1)).next).toBeNull();
  });

  it('an all-day event over several days lasts until the last one is over', () => {
    const camp = allDay(at(-1), 3);
    expect(upcoming([camp], at(1, 20)).next).toBe(camp);
    expect(upcoming([camp], at(2)).next).toBeNull();
  });

  it('an all-day event with no length still lasts its day', () => {
    const day = event(at(0), 0, { allDay: true });
    expect(upcoming([day], at(0, 15)).next).toBe(day);
    expect(upcoming([day], at(1)).next).toBeNull();
  });

  it(`lists at most ${LATER_COUNT} more within the week under "Later this week"`, () => {
    const events = [0, 1, 2, 3, 4, 5, 6].map((d) => event(at(d, 18)));
    const { next, later, laterTitle } = upcoming(events, NOW);
    expect(next).toBe(events[0]);
    expect(later).toEqual(events.slice(1, 1 + LATER_COUNT));
    expect(laterTitle).toBe('Later this week');
  });

  it(`counts the week as today and the ${LATER_DAYS} days after it`, () => {
    const lastDay = event(at(LATER_DAYS, 23));
    const dayAfter = event(at(LATER_DAYS + 1, 0, 1));
    const first = event(at(0, 18));
    expect(upcoming([first, lastDay, dayAfter], NOW).later).toEqual([lastDay]);
  });

  it(`with nothing else this week, shows the next ${COMING_UP_COUNT} under "Coming up"`, () => {
    const first = event(at(0, 18));
    const far = [20, 30, 40].map((d) => event(at(d, 18)));
    const { later, laterTitle } = upcoming([first, ...far], NOW);
    expect(later).toEqual(far.slice(0, COMING_UP_COUNT));
    expect(laterTitle).toBe('Coming up');
  });

  it('with nothing ahead, has nothing next and nothing later', () => {
    const nothing = { next: null, alongside: [], later: [], laterTitle: 'Coming up' };
    expect(upcoming([], NOW)).toEqual(nothing);
    expect(upcoming([event(at(-1, 9))], NOW)).toEqual(nothing);
  });

  it('never lists an event that is over, and never lists the next one twice', async () => {
    const anyEvents = fc
      .array(
        fc.record({
          startsIn: fc.integer({ min: -3 * 24 * 60, max: 30 * 24 * 60 }),
          minutes: fc.integer({ min: 0, max: 300 }),
        }),
        { maxLength: 30 },
      )
      .map((rows) =>
        rows
          .map(({ startsIn, minutes }) => event(new Date(NOW.getTime() + startsIn * 60 * 1000), minutes))
          .sort((a, b) => a.start.getTime() - b.start.getTime()),
      );
    await fc.assert(
      fc.property(anyEvents, (events) => {
        const { next, alongside, later, laterTitle } = upcoming(events, NOW);
        const stillOn = (e: CalendarEvent) => (e.end > e.start ? e.end > NOW : e.start >= NOW);
        expect(next === null).toBe(!events.some(stillOn));
        expect(alongside.length).toBeLessThan(UP_NEXT_COUNT);
        if (next === null) expect(alongside).toEqual([]);
        for (const e of [...alongside, ...later]) expect(stillOn(e)).toBe(true);
        // No event shows twice.
        const shown = [next, ...alongside, ...later].filter(Boolean);
        expect(new Set(shown).size).toBe(shown.length);
        // Nothing that overlaps or touches Up next waits in the list below,
        // unless Up next is full.
        if (next && alongside.length < UP_NEXT_COUNT - 1) {
          const group = [next, ...alongside];
          const groupEnd = Math.max(
            ...group.map((e) => Math.max(e.start.getTime(), e.end.getTime())),
          );
          for (const e of later) expect(e.start.getTime()).toBeGreaterThan(groupEnd);
        }
        // Everything still on before the first one listed later is in Up next.
        if (later.length > 0) {
          const before = events.filter((e) => stillOn(e) && e.start < later[0].start);
          for (const e of before) expect([next, ...alongside]).toContain(e);
        }
        expect(later.length).toBeLessThanOrEqual(
          laterTitle === 'Coming up' ? COMING_UP_COUNT : LATER_COUNT,
        );
        // In the order the calendar has them.
        expect([...later].sort((a, b) => a.start.getTime() - b.start.getTime())).toEqual(later);
      }),
    );
  });
});

describe('upcoming: events beside the next one', () => {
  it('shows an event that overlaps the next one in Up next, not later', () => {
    const training = event(at(0, 18), 90);
    const meeting = event(at(0, 18, 30), 60);
    const tomorrow = event(at(1, 9));
    const { next, alongside, later } = upcoming([training, meeting, tomorrow], NOW);
    expect(next).toBe(training);
    expect(alongside).toEqual([meeting]);
    expect(later).toEqual([tomorrow]);
  });

  it('shows two events at the same time together', () => {
    const a = event(at(0, 18));
    const b = event(at(0, 18));
    const { next, alongside, later } = upcoming([a, b], NOW);
    expect([next, ...alongside]).toEqual([a, b]);
    expect(later).toEqual([]);
  });

  it('shows an event that starts the moment the next one ends', () => {
    const warmUp = event(at(0, 18), 30);
    const game = event(at(0, 18, 30), 60);
    expect(upcoming([warmUp, game], NOW).alongside).toEqual([game]);
  });

  it('follows the chain: each back to back or overlapping with one before it', () => {
    const a = event(at(0, 18), 60); // 6:00 to 7:00
    const b = event(at(0, 18, 30), 90); // 6:30 to 8:00, overlaps a
    const c = event(at(0, 20), 30); // 8:00, straight after b (a ended at 7)
    expect(upcoming([a, b, c], NOW).alongside).toEqual([b, c]);
  });

  it('leaves an event with a gap after the next one for later', () => {
    const training = event(at(0, 18), 60);
    const afterGap = event(at(0, 19, 1), 60);
    const { alongside, later, laterTitle } = upcoming([training, afterGap], NOW);
    expect(alongside).toEqual([]);
    expect(later).toEqual([afterGap]);
    expect(laterTitle).toBe('Later today');
  });

  it('counts an event under way as up next, with whatever overlaps it', () => {
    const underway = event(at(0, 9, 30), 60); // until 10:30
    const overlapping = event(at(0, 10, 15), 30);
    const { next, alongside } = upcoming([underway, overlapping], NOW);
    expect(next).toBe(underway);
    expect(alongside).toEqual([overlapping]);
  });

  it('never counts an event that is over as part of the chain', () => {
    const over = event(at(0, 8), 60);
    const next = event(at(0, 9, 30), 60);
    expect(upcoming([over, next], NOW)).toMatchObject({ next, alongside: [] });
  });

  it('treats an event with no length as ending when it starts', () => {
    const reminder = event(at(0, 18), 0);
    const straightAfter = event(at(0, 18), 60);
    const later = event(at(0, 18, 1), 60);
    const result = upcoming([reminder, straightAfter, later], NOW);
    // The reminder touches the session; the session overlaps the one at 6:01.
    expect(result.alongside).toEqual([straightAfter, later]);
  });

  it(`shows at most ${UP_NEXT_COUNT} in Up next and the rest later, in order`, () => {
    const games = [0, 1, 2, 3, 4].map((i) => event(at(0, 12 + i), 60)); // back to back all afternoon
    const { next, alongside, later, laterTitle } = upcoming(games, NOW);
    expect([next, ...alongside]).toEqual(games.slice(0, UP_NEXT_COUNT));
    expect(later).toEqual(games.slice(UP_NEXT_COUNT));
    expect(laterTitle).toBe('Later today');
  });

  it('leads with the session, not the all-day event on the same day', () => {
    const carnival = allDay(at(0));
    const training = event(at(0, 18));
    const { next, alongside } = upcoming([carnival, training], NOW);
    expect(next).toBe(training);
    expect(alongside).toEqual([carnival]);
  });

  it('shows an all-day event alone when no session is on that day', () => {
    const carnival = allDay(at(1));
    const nextWeek = event(at(5, 18));
    const { next, alongside, later } = upcoming([carnival, nextWeek], NOW);
    expect(next).toBe(carnival);
    expect(alongside).toEqual([]);
    expect(later).toEqual([nextWeek]);
  });

  it('brings in an all-day event that runs over several days, including today', () => {
    const camp = allDay(at(-1), 3);
    const training = event(at(0, 18));
    expect(upcoming([camp, training], NOW)).toMatchObject({ next: training, alongside: [camp] });
  });

  it('leaves an all-day event on another day for later', () => {
    const training = event(at(0, 18));
    const tomorrow = allDay(at(1));
    const { alongside, later, laterTitle } = upcoming([training, tomorrow], NOW);
    expect(alongside).toEqual([]);
    expect(later).toEqual([tomorrow]);
    expect(laterTitle).toBe('Later this week');
  });

  it('gathers a later day’s events when nothing is left today', () => {
    const morning = event(at(2, 9), 60);
    const overlapping = event(at(2, 9, 30), 60);
    const carnival = allDay(at(2));
    const { next, alongside } = upcoming([carnival, morning, overlapping], NOW);
    expect(next).toBe(morning);
    expect(alongside).toEqual([overlapping, carnival]);
  });

  it('says "Later today" only when everything below is on today', () => {
    const now = event(at(0, 11), 30);
    const tonight = event(at(0, 19));
    const tomorrow = event(at(1, 9));
    expect(upcoming([now, tonight], NOW).laterTitle).toBe('Later today');
    expect(upcoming([now, tonight, tomorrow], NOW).laterTitle).toBe('Later this week');
  });
});

describe('upcoming: the club’s day', () => {
  afterEach(() => setClubTimeZone(null));

  // 00:30 UTC: mid-afternoon on the 18th at Kiritimati (UTC+14), mid-afternoon
  // on the 17th at Pago Pago (UTC-11). Whatever zone the phone is in.
  const now = new Date(Date.UTC(2026, 9, 18, 0, 30));
  const soon = event(new Date(Date.UTC(2026, 9, 18, 1, 0)), 60);
  // 10:30 UTC: just after midnight at Kiritimati, just before it at Pago Pago.
  const late = event(new Date(Date.UTC(2026, 9, 18, 10, 30)), 60);

  it.each([
    ['Pacific/Kiritimati', 'Later this week'],
    ['Pacific/Pago_Pago', 'Later today'],
  ])('works out "Later today" on the club’s day in %s', (zone, title) => {
    setClubTimeZone(zone);
    expect(upcoming([soon, late], now)).toMatchObject({
      next: soon,
      later: [late],
      laterTitle: title,
    });
  });
});

describe('holidays and tours (CAL-12)', () => {
  /** An all-day event from `days` after today, `length` days long. */
  const days = (from: number, length: number, extra: Partial<CalendarEvent> = {}) =>
    event(at(from), 0, { allDay: true, end: at(from + length), ...extra });
  const holiday = (from: number, length: number, title = 'School holidays') =>
    days(from, length, { holiday: true, title, calendarName: 'School holidays' });
  const tour = (from: number, length: number, title = 'Nationals') =>
    days(from, length, { tour: { id: 't1', teamIds: ['team-1'] }, title });

  it('knows a holiday and a tour from any other event', () => {
    expect(isAway(holiday(0, 3))).toBe(true);
    expect(isAway(tour(0, 3))).toBe(true);
    expect(isAway(days(0, 3))).toBe(false);
    expect(isAway(event(at(0, 18)))).toBe(false);
  });

  it('leaves holidays and tours out of Up next and the list under it', () => {
    const training = event(at(1, 18));
    const game = event(at(2, 9));
    const result = upcoming([holiday(-2, 10), tour(0, 5), training, game, holiday(3, 1)], NOW);
    expect(result.next).toBe(training);
    expect(result.alongside).toEqual([]);
    expect(result.later).toEqual([game]);
  });

  it('an all-day ordinary event still joins Up next as before', () => {
    const carnival = days(1, 1);
    const training = event(at(1, 18));
    expect(upcoming([carnival, training], NOW).alongside).toEqual([carnival]);
  });

  it('with only a holiday ahead, Up next has nothing', () => {
    expect(upcoming([holiday(0, 14)], NOW)).toMatchObject({ next: null, alongside: [], later: [] });
  });

  it('shows the one on now, then those starting within the week, soonest first', () => {
    const now = holiday(-3, 10, 'Term break');
    const soon = tour(2, 4, 'Nationals');
    const later = holiday(5, 1, 'Public holiday');
    expect(awayEvents([soon, later, now, event(at(0, 18))], NOW)).toEqual([now, soon, later]);
  });

  it(`shows one from ${AWAY_AHEAD_DAYS} days before it starts, not sooner`, () => {
    expect(awayEvents([holiday(AWAY_AHEAD_DAYS, 2)], NOW)).toHaveLength(1);
    expect(awayEvents([holiday(AWAY_AHEAD_DAYS + 1, 2)], NOW)).toEqual([]);
  });

  it('drops one once its last day is over', () => {
    expect(awayEvents([holiday(-5, 5)], NOW)).toEqual([]);
    expect(awayEvents([holiday(-5, 6)], NOW)).toHaveLength(1);
  });

  it(`lists at most ${AWAY_COUNT}`, () => {
    const many = [0, 1, 2, 3, 4].map((d) => holiday(d, 1));
    expect(awayEvents(many, NOW)).toEqual(many.slice(0, AWAY_COUNT));
  });

  it('never lists an ordinary event', () => {
    expect(awayEvents([days(0, 3), event(at(0, 18))], NOW)).toEqual([]);
  });

  it('says which day it is while one is on, and when it ends', () => {
    expect(awayLabel(holiday(-1, 10), NOW)).toBe(`Day 2 of 10 · until ${dayName(8)}`);
    expect(awayLabel(holiday(0, 3), NOW)).toBe(`Day 1 of 3 · until ${dayName(2)}`);
    expect(awayLabel(holiday(-2, 3), NOW)).toBe('Last day, day 3 of 3');
    expect(awayLabel(holiday(0, 1), NOW)).toBe('Today');
  });

  it('says when one starts and ends before it is on', () => {
    expect(awayLabel(tour(1, 5), NOW)).toBe(`Starts tomorrow · to ${dayName(5)}`);
    expect(awayLabel(tour(3, 2), NOW)).toBe(`Starts ${dayName(3)} · to ${dayName(4)}`);
    expect(awayLabel(holiday(4, 1), NOW)).toBe(`Starts ${dayName(4)}`);
  });

  it('a holiday or tour never shows in Up next, and everything else shows as it would without them', async () => {
    const anEvent = fc
      .record({
        day: fc.integer({ min: -3, max: 12 }),
        hour: fc.integer({ min: 0, max: 23 }),
        allDay: fc.boolean(),
        length: fc.integer({ min: 1, max: 5 }),
        kind: fc.constantFrom('plain', 'holiday', 'tour'),
      })
      .map(({ day, hour, allDay, length, kind }) =>
        allDay
          ? days(day, length, kind === 'holiday' ? { holiday: true } : kind === 'tour' ? { tour: { id: 't', teamIds: [] } } : {})
          : event(at(day, hour), 60 * length, kind === 'holiday' ? { holiday: true } : {}),
      );
    await fc.assert(
      fc.property(fc.array(anEvent, { maxLength: 12 }), (list) => {
        const sorted = [...list].sort((a, b) => a.start.getTime() - b.start.getTime());
        const result = upcoming(sorted, NOW);
        const shown = [result.next, ...result.alongside, ...result.later].filter(Boolean) as CalendarEvent[];
        expect(shown.some(isAway)).toBe(false);
        expect(result).toEqual(upcoming(sorted.filter((e) => !isAway(e)), NOW));
        expect(awayEvents(sorted, NOW).every(isAway)).toBe(true);
      }),
      { numRuns: 300 },
    );
  });
});

/** Such as "Mon 26 Oct", `days` after today. */
function dayName(days: number) {
  return new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short' })
    .format(at(days))
    .replace(',', '');
}

describe('alongsideNote', () => {
  const lead = event(at(0, 18), 60);
  it.each<[string, CalendarEvent, string]>([
    ['overlapping', event(at(0, 18, 30)), 'Same time'],
    ['starting together', event(at(0, 18)), 'Same time'],
    ['starting as it ends', event(at(0, 19)), 'Straight after'],
    ['all day', allDay(at(0)), 'All day'],
  ])('%s', (_, other, note) => {
    expect(alongsideNote(other, [lead])).toBe(note);
  });

  it('compares with every timed event before it, not only the first', () => {
    const second = event(at(0, 18, 30), 60); // to 7:30
    expect(alongsideNote(event(at(0, 19, 15)), [lead, second])).toBe('Same time');
    expect(alongsideNote(event(at(0, 19, 30)), [lead, second])).toBe('Straight after');
  });
});

describe('whenLabel', () => {
  it.each<[string, CalendarEvent, string]>([
    ['under way', event(at(0, 9, 30)), 'Now'],
    ['starting this minute', event(at(0, 10)), 'Now'],
    ['later this morning', event(at(0, 11)), 'Today'],
    ['this afternoon', event(at(0, 16, 59)), 'Today'],
    ['from five in the evening', event(at(0, 17)), 'Tonight'],
    ['late tonight', event(at(0, 21, 30)), 'Tonight'],
    ['all day today', allDay(at(0)), 'Today'],
    ['tomorrow morning', event(at(1, 6)), 'Tomorrow'],
    ['tomorrow night', event(at(1, 19)), 'Tomorrow'],
    ['all day tomorrow', allDay(at(1)), 'Tomorrow'],
  ])('%s is "%s"', (_when, e, label) => {
    expect(whenLabel(e, NOW)).toBe(label);
  });

  it('after tomorrow, gives the day and date', () => {
    const label = whenLabel(event(at(2, 18)), NOW);
    expect(label).toMatch(/Tue/);
    expect(label).toMatch(/20/);
    expect(label).toMatch(/Oct/);
    expect(label).not.toContain(',');
  });

  it('an all-day event that began yesterday and is still on is "Today", not "Now"', () => {
    expect(whenLabel(allDay(at(-1), 3), NOW)).toBe('Today');
  });

  it('just before midnight, something a few minutes away is "Tomorrow"', () => {
    expect(whenLabel(event(at(1, 0, 5)), at(0, 23, 55))).toBe('Tomorrow');
  });
});

describe('startTime, todayLabel and laterLabel', () => {
  it('gives the time an event starts, or "All day"', () => {
    expect(startTime(event(at(0, 18, 5)))).toMatch(/6:05/);
    expect(startTime(allDay(at(0)))).toBe('All day');
  });

  it('gives today’s day and date', () => {
    const label = todayLabel(NOW);
    expect(label).toMatch(/Sun/);
    expect(label).toMatch(/18/);
    expect(label).toMatch(/Oct/);
    expect(label).not.toContain(',');
  });

  it('puts when and the time on one line', () => {
    expect(laterLabel(event(at(1, 17)), NOW)).toMatch(/^Tomorrow · 5:00/);
    expect(laterLabel(allDay(at(1)), NOW)).toBe('Tomorrow · All day');
  });
});

const todo = (key: string, extra: Partial<Todo> = {}): Todo => ({
  key,
  title: key,
  detail: '',
  href: '/check-in',
  ...extra,
});

const task = (id: string, due_on: string | null): PersonalTask => ({
  id,
  title: id,
  due_on,
  done_at: null,
  created_at: '2026-10-01T00:00:00Z',
});

const entryKey = (e: NeedsYouEntry) =>
  e.kind === 'todo' ? e.todo.key : e.kind === 'task' ? e.task.id : e.action.id;
const names = (groups: ReturnType<typeof needsYouGroups>) =>
  groups.map((g) => [g.title, g.entries.map((e) => entryKey(e))]);

describe('needsYouGroups', () => {
  const RED = { level: 'red' as const, label: 'Overdue' };
  const AMBER = { level: 'amber' as const, label: 'Due soon' };

  it('puts the club’s jobs and the member’s own tasks in one list: urgent, overdue, due soon, the rest', () => {
    const groups = needsYouGroups(
      [todo('check-in'), todo('renew', { alert: AMBER, dueOn: '2026-10-20' }), todo('concern', { alert: URGENT })],
      [task('bib', '2026-10-15'), task('kit', null)],
      NOW,
    );
    expect(names(groups)).toEqual([[null, ['concern', 'bib', 'renew', 'check-in', 'kit']]]);
  });

  it('a task due within three days counts as due soon, one further off does not', () => {
    const groups = needsYouGroups([todo('check-in')], [task('later', '2026-11-30'), task('soon', '2026-10-20')], NOW);
    expect(names(groups)).toEqual([[null, ['soon', 'check-in', 'later']]]);
  });

  it('puts daily actions last, with no warning', () => {
    const stretch: DailyAction = {
      id: 'stretch', title: 'Stretch', days: [1], due_today: true, done_today: false, paused: false, streak: 6, best: 9,
    };
    expect(names(needsYouGroups([todo('check-in')], [task('bib', '2026-10-15'), task('kit', null)], NOW, [stretch]))).toEqual([
      [null, ['bib', 'check-in', 'kit', 'stretch']],
    ]);
    const long = [todo('a', { alert: RED }), todo('b'), todo('c'), todo('d'), todo('e')];
    expect(names(needsYouGroups(long, [], NOW, [stretch]))[1]).toEqual(['When you can', ['b', 'c', 'd', 'e', 'stretch']]);
  });

  it('with nothing, gives one empty list', () => {
    expect(names(needsYouGroups([], [], NOW))).toEqual([[null, []]]);
  });

  it(`a list of ${GROUP_FROM} or more with some pressing and some not is split in two`, () => {
    const todos = [
      todo('a', { alert: RED, dueOn: '2026-10-10' }),
      todo('b', { alert: AMBER, dueOn: '2026-10-19' }),
      todo('c'),
      todo('d'),
      todo('e'),
    ];
    expect(names(needsYouGroups(todos, [task('f', null)], NOW))).toEqual([
      ['Now', ['a', 'b']],
      ['When you can', ['c', 'd', 'e', 'f']],
    ]);
  });

  it(`a list shorter than ${GROUP_FROM} stays whole`, () => {
    const todos = [todo('a', { alert: RED }), todo('b'), todo('c'), todo('d'), todo('e')];
    expect(needsYouGroups(todos, [], NOW)).toHaveLength(1);
  });

  it('a long list that is all pressing, or all not, stays whole', () => {
    const pressing = 'abcdefg'.split('').map((k) => todo(k, { alert: RED, dueOn: '2026-10-10' }));
    const calm = 'abcdefg'.split('').map((k) => todo(k));
    expect(needsYouGroups(pressing, [], NOW)).toHaveLength(1);
    expect(needsYouGroups(calm, [], NOW)).toHaveLength(1);
  });

  it('never drops or repeats anything, and never puts a warning below something without one', async () => {
    const anyTodo = fc.record({
      alert: fc.constantFrom(undefined, RED, AMBER, URGENT),
      dueOn: fc.constantFrom(undefined, '2026-10-01', '2026-10-19', '2026-12-01'),
    });
    const anyTask = fc.constantFrom(null, '2026-10-01', '2026-10-18', '2026-10-21', '2026-10-22', '2027-01-01');
    await fc.assert(
      fc.property(fc.array(anyTodo, { maxLength: 12 }), fc.array(anyTask, { maxLength: 8 }), (todos, due) => {
        const groups = needsYouGroups(
          todos.map((t, i) => todo(`todo-${i}`, t)),
          due.map((d, i) => task(`task-${i}`, d)),
          NOW,
        );
        const all = groups.flatMap((g) => g.entries);
        const keys = all.map(entryKey);
        expect(keys).toHaveLength(todos.length + due.length);
        expect(new Set(keys).size).toBe(keys.length);
        const pressing = all.map((e) =>
          e.kind === 'todo' ? !!e.todo.alert : e.kind === 'task' && e.task.due_on !== null && e.task.due_on <= '2026-10-21',
        );
        // Once something without a warning appears, nothing with one comes after it.
        expect(pressing.lastIndexOf(true)).toBeLessThan(pressing.includes(false) ? pressing.indexOf(false) : Infinity);
        if (groups.length === 2) {
          expect(groups.map((g) => g.title)).toEqual(['Now', 'When you can']);
          expect(all.length).toBeGreaterThanOrEqual(GROUP_FROM);
          for (const g of groups) expect(g.entries.length).toBeGreaterThan(0);
        } else {
          expect(groups).toHaveLength(1);
          expect(groups[0].title).toBeNull();
        }
      }),
    );
  });
});

describe('safeguarding to-dos', () => {
  it.each([
    '/concerns',
    '/concerns/c1',
    '/concerns/message-access',
    '/concerns/blocks',
    '/concerns/wellbeing',
    '/concerns/load',
    '/concerns?filter=new',
  ])('%s is safeguarding work', (href) => {
    expect(isSafeguardingTodo({ href: href as Todo['href'] })).toBe(true);
  });

  it('a link given as a pathname with params counts by its pathname', () => {
    expect(isSafeguardingTodo({ href: { pathname: '/concerns/[id]', params: { id: 'c1' } } as Todo['href'] })).toBe(true);
    expect(isSafeguardingTodo({ href: { pathname: '/conduct/[id]', params: { id: 'me' } } as Todo['href'] })).toBe(false);
  });

  it.each([
    '/concern/new',
    '/concernsx',
    '/admin',
    '/admin/safeguarding',
    '/check-in',
    '/check-ins',
    '/registers/policies',
    '/',
  ])('%s is not', (href) => {
    expect(isSafeguardingTodo({ href: href as Todo['href'] })).toBe(false);
  });

  /** Everything a safeguarding officer who is also an admin can be asked at once. */
  const everything = () =>
    buildTodos({
      userId: 'me',
      injuries: [],
      pendingCount: 2,
      needsCheckIn: true,
      flaggedAthletes: 1,
      today: NOW,
      newConcerns: 2,
      concernClocks: [
        { concern_id: 'c1', reference: 'C-0007', stage: 'important', clock_from: '2026-10-01T00:00:00Z', escalated: false },
        { concern_id: 'c2', reference: 'C-0009', stage: 'refer', clock_from: '2026-10-01T00:00:00Z', escalated: true },
      ],
      messageAccess: { to_decide: 1, open_access: 1, only_one_admin: true, late: null },
      chatBlocksWaiting: 1,
      wellbeingFlagAlerts: 3,
      loadPatternAlerts: 1,
    });

  it('takes every to-do about concerns into the panel, and leaves the rest under Needs you', () => {
    const { safeguarding, rest } = splitSafeguarding(everything());
    expect(safeguarding.map((t) => t.key).sort()).toEqual(
      [
        'chat-blocks',
        'concern-clock-c1',
        'concern-clock-c2',
        'concerns',
        'load-patterns',
        'message-access-decide',
        'message-access-open',
        'wellbeing-flags',
      ].sort(),
    );
    // Adding a second admin, approving members, the member's own check-in and
    // the coach's flagged athletes aren't the register's work.
    expect(rest.map((t) => t.key)).toEqual(expect.arrayContaining(['second-admin', 'join-requests', 'check-in', 'check-in-flags']));
    expect(rest.some(isSafeguardingTodo)).toBe(false);
  });

  it('loses nothing and repeats nothing', () => {
    const all = everything();
    const { safeguarding, rest } = splitSafeguarding(all);
    expect([...safeguarding, ...rest].map((t) => t.key).sort()).toEqual(all.map((t) => t.key).sort());
    expect(new Set([...safeguarding, ...rest].map((t) => t.key)).size).toBe(all.length);
  });

  it('puts the most pressing first in the panel: urgent, then red, then amber, then the rest', () => {
    const { safeguarding } = splitSafeguarding(everything());
    const levels = safeguarding.map((t) => (t.alert?.label === URGENT.label ? 'urgent' : (t.alert?.level ?? 'none')));
    const rank = { urgent: 0, red: 1, amber: 2, none: 3 } as const;
    expect([...levels].sort((a, b) => rank[a] - rank[b])).toEqual(levels);
    expect(levels[0]).toBe('urgent');
    expect(levels[levels.length - 1]).toBe('none');
  });

  it('keeps the rest in the order it came', () => {
    const list = [todo('a'), todo('new', { href: '/concerns', alert: URGENT }), todo('b'), todo('c')];
    expect(splitSafeguarding(list).rest.map((t) => t.key)).toEqual(['a', 'b', 'c']);
  });

  it('with no safeguarding work, the panel has nothing and Needs you has everything', () => {
    const list = [todo('a'), todo('b')];
    expect(splitSafeguarding(list)).toEqual({ safeguarding: [], rest: list });
    expect(splitSafeguarding([])).toEqual({ safeguarding: [], rest: [] });
  });
});

describe('what’s next for a parent’s child', () => {
  const theirs = event(at(0, 18), 60, { id: 'theirs', clubWide: false, teamIds: ['squad-1'] });
  const next = (events: CalendarEvent[], teams = ['squad-1']) => nextForAthlete(events, teams, NOW)?.id;

  it('is the first event of a squad or team the child is in', () => {
    const over = event(at(0, 7), 60, { id: 'over', clubWide: false, teamIds: ['squad-1'] });
    const other = event(at(0, 17), 60, { id: 'other', clubWide: false, teamIds: ['squad-2'] });
    expect(next([over, other, theirs])).toBe('theirs');
    expect(next([theirs], ['squad-2'])).toBeUndefined();
  });

  it('counts an event for the whole club or for every athlete, but not another role’s', () => {
    expect(next([event(at(0, 17), 60, { id: 'club' }), theirs])).toBe('club');
    const athletes = event(at(0, 17), 60, { id: 'athletes', clubWide: false, forAthletes: true });
    expect(next([athletes, theirs])).toBe('athletes');
    expect(next([event(at(0, 17), 60, { id: 'committee', clubWide: false }), theirs])).toBe('theirs');
  });

  it.each<[string, Partial<CalendarEvent>]>([
    ['cancelled', { cancelled: true }],
    ['only suggested', { pending: 'suggested' }],
    ['a holiday', { holiday: true }],
    ['for coaches and managers only', { teamEvent: { staffOnly: true } as CalendarEvent['teamEvent'] }],
  ])('passes over one that is %s', (_label, extra) => {
    const before = event(at(0, 17), 60, { id: 'before', clubWide: false, teamIds: ['squad-1'], ...extra });
    expect(next([before, theirs])).toBe('theirs');
  });

  it('has everything they have on in the next seven days, today included, and nothing later', () => {
    const on = (day: number, id: string, extra: Partial<CalendarEvent> = {}) =>
      event(at(day, 18), 60, { id, clubWide: false, teamIds: ['squad-1'], ...extra });
    const events = [
      theirs,
      on(2, 'another squad', { teamIds: ['squad-2'] }),
      on(3, 'cancelled', { cancelled: true }),
      on(6, 'last day'),
      on(7, 'a week today'),
    ];
    expect(weekForAthlete(events, ['squad-1'], NOW).map((e) => e.id)).toEqual(['theirs', 'last day']);
  });

  it('says the event and when it is on one line', () => {
    const training = (start: Date) => event(start, 60, { title: 'Training' });
    expect(nextLabel(training(at(0, 18)), NOW)).toBe(`Training, today ${startTime(training(at(0, 18)))}`);
    expect(nextLabel(training(at(1, 18)), NOW)).toMatch(/^Training, tomorrow 6:00/);
    expect(nextLabel(training(at(3, 18)), NOW)).toMatch(/^Training, \w{3},? .*6:00/);
    expect(nextLabel(training(at(0, 9, 30)), NOW)).toBe('Training, on now');
    expect(nextLabel(allDay(at(1)), NOW)).toMatch(/, tomorrow$/);
  });
});
