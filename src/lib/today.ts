/**
 * Today (src/app/(tabs)/index.tsx): what's next on the calendar and what
 * comes after it this week, from the events the calendar already loads.
 */
import type { CalendarEvent } from '@/lib/calendar';
import { clubDay, clubToday } from '@/lib/club-time';
import type { DailyAction } from '@/lib/daily-actions';
import type { PersonalTask } from '@/lib/personal-tasks';
import { dueAlert, sortByAlert, type Todo } from '@/lib/todos';

/** How many events Today lists under the next one. */
export const LATER_COUNT = 4;
/** "Later this week" looks this many days ahead. */
export const LATER_DAYS = 7;
/** With nothing in the week, Today still shows this many under "Coming up". */
export const COMING_UP_COUNT = 2;

const DAY_MS = 24 * 60 * 60 * 1000;

export type Upcoming = {
  /** The next event that hasn't finished, or null with nothing ahead. */
  next: CalendarEvent | null;
  /**
   * Events shown in Up next beside the next one: any that overlap it or start
   * the moment it ends (and so on down the chain), and any all-day event on
   * that day. At most UP_NEXT_COUNT - 1 of them.
   */
  alongside: CalendarEvent[];
  /** The few after them. */
  later: CalendarEvent[];
  /**
   * "Later today" when they are all on today (the club's day), "Later this
   * week" when they are all within the week, otherwise "Coming up".
   */
  laterTitle: 'Later today' | 'Later this week' | 'Coming up';
};

/** Up next shows at most this many events: the next one and two beside it. */
export const UP_NEXT_COUNT = 3;

/**
 * Splits events (sorted by start) into what's up next and the few after it.
 * An event that has started but not finished is still up next; an all-day
 * event lasts until its day is over.
 *
 * Up next is the first event ahead, with every event that overlaps it or
 * starts the moment it ends (back to back), so two sessions at once, or a
 * game straight after warm-up, show together rather than one of them
 * dropping to "Later this week". An all-day event on that day joins them, and
 * a timed session leads ahead of an all-day one, so a carnival day never
 * hides the training that's on it. The rest go under it.
 */
export function upcoming(events: CalendarEvent[], now: Date): Upcoming {
  // Holidays and tours have their own card above Next up (CAL-12).
  const ahead = events.filter((event) => !isAway(event) && !isOver(event, now));
  const group = upNext(ahead, now);
  const [next = null, ...alongside] = group;
  const rest = ahead.filter((event) => !group.includes(event));
  const weekEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() + LATER_DAYS + 1);
  const thisWeek = rest.filter((event) => event.start < weekEnd).slice(0, LATER_COUNT);
  if (thisWeek.length === 0) {
    return { next, alongside, later: rest.slice(0, COMING_UP_COUNT), laterTitle: 'Coming up' };
  }
  const today = clubToday(now);
  const allToday = thisWeek.every((event) => eventDay(event) <= today);
  return {
    next,
    alongside,
    later: thisWeek,
    laterTitle: allToday ? 'Later today' : 'Later this week',
  };
}

/** The events ahead that an athlete in these squads and teams would be at, soonest first. */
function aheadForAthlete(events: CalendarEvent[], teamIds: string[], now: Date): CalendarEvent[] {
  return events.filter(
    (event) =>
      !isAway(event) &&
      !isOver(event, now) &&
      !event.cancelled &&
      !event.pending &&
      !event.teamEvent?.staffOnly &&
      (event.clubWide ||
        event.forAthletes === true ||
        (event.teamIds ?? []).some((id) => teamIds.includes(id))),
  );
}

/**
 * The next thing on the calendar for an athlete in these squads and teams,
 * for their parent's card in Family: one of their own groups' events, or one
 * for the whole club or every athlete. Holidays, tours, cancelled events,
 * suggestions and events only coaches and managers see don't count.
 */
export function nextForAthlete(
  events: CalendarEvent[],
  teamIds: string[],
  now: Date,
): CalendarEvent | null {
  return aheadForAthlete(events, teamIds, now)[0] ?? null;
}

/** What an athlete has on in the next seven days, soonest first. */
export function weekForAthlete(events: CalendarEvent[], teamIds: string[], now: Date): CalendarEvent[] {
  const end = startOfDay(now);
  end.setDate(end.getDate() + 7);
  return aheadForAthlete(events, teamIds, now).filter((event) => event.start < end);
}

/**
 * An event and when it is, on one line: "Training, today 6:00 pm",
 * "Training, on now" or "Carnival, Sat 26 Dec".
 */
export function nextLabel(event: CalendarEvent, now: Date): string {
  if (!event.allDay && event.start <= now) return `${event.title}, on now`;
  const days = Math.round((startOfDay(event.start).getTime() - startOfDay(now).getTime()) / DAY_MS);
  const day = days <= 0 ? 'today' : days === 1 ? 'tomorrow' : shortDate(event.start);
  return event.allDay ? `${event.title}, ${day}` : `${event.title}, ${day} ${startTime(event)}`;
}

/** The events Up next shows, the one to lead with first. */
function upNext(ahead: CalendarEvent[], now: Date): CalendarEvent[] {
  const first = ahead[0];
  if (!first) return [];
  // The day Up next is about: today, or the day of the first event ahead.
  const today = clubToday(now);
  const day = eventDay(first) > today ? eventDay(first) : today;

  // Timed events: the first ahead, if it is on that day (or already under
  // way), and every one chained to it by overlapping or touching.
  const timed = ahead.filter((event) => !event.allDay);
  const chain: CalendarEvent[] = [];
  const lead = timed[0];
  if (lead && (lead.start <= now || eventDay(lead) <= day)) {
    let end = endOf(lead);
    chain.push(lead);
    for (const event of timed.slice(1)) {
      if (event.start > end) break;
      chain.push(event);
      if (endOf(event) > end) end = endOf(event);
    }
  }
  // All-day events covering that day.
  const allDay = ahead.filter((event) => event.allDay && covers(event, day));
  return [...chain, ...allDay].slice(0, UP_NEXT_COUNT);
}

/**
 * How an event beside the next one sits with it, in a word or two: "All day",
 * "Same time" when it overlaps one before it in Up next, or "Straight after"
 * when it starts as they finish.
 */
export function alongsideNote(event: CalendarEvent, before: CalendarEvent[]): string {
  if (event.allDay) return 'All day';
  const timedBefore = before.filter((other) => !other.allDay);
  return timedBefore.some((other) => event.start < endOf(other)) ? 'Same time' : 'Straight after';
}

/** When a timed event ends; one with no length ends as it starts. */
function endOf(event: CalendarEvent) {
  return event.end > event.start ? event.end : event.start;
}

/**
 * The day an event is on, such as "2026-11-23": a timed one on the club's
 * day (src/lib/club-time.ts), an all-day one on its own date.
 */
function eventDay(event: CalendarEvent) {
  return event.allDay ? localDay(event.start) : clubDay(event.start);
}

/** Whether an all-day event covers a day, such as "2026-11-23". */
function covers(event: CalendarEvent, day: string) {
  const last = event.end > event.start ? new Date(event.end.getTime() - 1) : event.start;
  return localDay(event.start) <= day && day <= localDay(last);
}

function localDay(date: Date) {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function isOver(event: CalendarEvent, now: Date) {
  if (event.allDay) {
    // Whole days: over once the last day it covers has ended.
    const lastDay = event.end > event.start ? new Date(event.end.getTime() - 1) : event.start;
    const endOfDay = new Date(lastDay.getFullYear(), lastDay.getMonth(), lastDay.getDate() + 1);
    return endOfDay <= now;
  }
  return event.end > event.start ? event.end <= now : event.start < now;
}

// ---------------------------------------------------------------------------
// Holidays and tours

/**
 * Whether an event is a holiday (on a holiday calendar) or a tour: Today
 * shows these in their own small card above Next up, never in Next up or
 * the list under it (CAL-12). They stay on the calendar as they are.
 */
export function isAway(event: CalendarEvent) {
  return !!event.holiday || !!event.tour;
}

/** The away card shows a holiday or tour from this many days before it starts. */
export const AWAY_AHEAD_DAYS = 7;
/** The away card lists at most this many. */
export const AWAY_COUNT = 3;

/**
 * The holidays and tours the away card shows: any on now, then any starting
 * in the next AWAY_AHEAD_DAYS days, soonest first, at most AWAY_COUNT.
 */
export function awayEvents(events: CalendarEvent[], now: Date): CalendarEvent[] {
  const today = clubToday(now);
  const until = localDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() + AWAY_AHEAD_DAYS));
  return events
    .filter((event) => isAway(event) && !isOver(event, now) && eventDay(event) <= until)
    .sort((a, b) => {
      const onA = eventDay(a) <= today ? 0 : 1;
      const onB = eventDay(b) <= today ? 0 : 1;
      return onA - onB || a.start.getTime() - b.start.getTime();
    })
    .slice(0, AWAY_COUNT);
}

/**
 * When a holiday or tour is, on one short line: "Day 2 of 10 · until Sun 24
 * Jan" while it's on, "Starts tomorrow · to Fri 8 Jan" or "Starts Mon 21 Dec
 * · to Sun 24 Jan" before, and "Today" or "Tomorrow" for one day.
 */
export function awayLabel(event: CalendarEvent, now: Date): string {
  const first = startOfDay(event.start);
  const last = startOfDay(lastMoment(event));
  const days = Math.round((last.getTime() - first.getTime()) / DAY_MS) + 1;
  const fromToday = Math.round((first.getTime() - startOfDay(now).getTime()) / DAY_MS);
  if (fromToday <= 0) {
    if (days <= 1) return 'Today';
    const day = Math.round((startOfDay(now).getTime() - first.getTime()) / DAY_MS) + 1;
    return day >= days ? `Last day, day ${days} of ${days}` : `Day ${day} of ${days} · until ${shortDate(last)}`;
  }
  const starts = fromToday === 1 ? 'Starts tomorrow' : `Starts ${shortDate(first)}`;
  return days <= 1 ? starts : `${starts} · to ${shortDate(last)}`;
}

/** The last moment an event covers: an all-day one ends the day before its end date. */
function lastMoment(event: CalendarEvent) {
  return event.end > event.start ? new Date(event.end.getTime() - 1) : event.start;
}

/** From this hour, something on today is "tonight". */
const EVENING_HOUR = 17;

/**
 * When the next event is, in a word or two: "Now", "Today", "Tonight",
 * "Tomorrow", or its day and date after that.
 */
export function whenLabel(event: CalendarEvent, now: Date): string {
  if (!event.allDay && event.start <= now) return 'Now';
  const days = Math.round((startOfDay(event.start).getTime() - startOfDay(now).getTime()) / DAY_MS);
  if (days <= 0) {
    return !event.allDay && event.start.getHours() >= EVENING_HOUR ? 'Tonight' : 'Today';
  }
  return days === 1 ? 'Tomorrow' : shortDate(event.start);
}

const dateFormat = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});
const timeFormat = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** The time an event starts, large on the Next up card: "6:00 pm" or "All day". */
export function startTime(event: CalendarEvent) {
  return event.allDay ? 'All day' : timeFormat.format(event.start);
}

/** Such as "Wed 25 Nov". */
function shortDate(date: Date) {
  return dateFormat.format(date).replace(',', '');
}

/** Today's date at the top of Today, such as "Wed 25 Nov". */
export function todayLabel(now: Date) {
  return shortDate(now);
}

/** When a later event is, on one short line: "Tomorrow · 5:00 pm" or "Sat 28 Nov · All day". */
export function laterLabel(event: CalendarEvent, now: Date) {
  return `${whenLabel(event, now)} · ${startTime(event)}`;
}

// ---------------------------------------------------------------------------
// Needs you

export type NeedsYouEntry =
  | { kind: 'todo'; todo: Todo }
  | { kind: 'task'; task: PersonalTask }
  | { kind: 'daily'; action: DailyAction };

/** A list longer than this is split into what's pressing and the rest. */
export const GROUP_FROM = 6;

export type NeedsYouGroup = { title: string | null; entries: NeedsYouEntry[] };

/**
 * The member's jobs and their own tasks in one list: urgent first, then
 * overdue, then due soon, then the rest. A long list is split into "Now"
 * (anything with a warning) and "When you can". Daily actions come last and
 * never have a warning (TODO-8).
 */
export function needsYouGroups(
  todos: Todo[],
  personalTasks: PersonalTask[],
  today = new Date(),
  dailyActions: DailyAction[] = [],
): NeedsYouGroup[] {
  const alertOf = (entry: NeedsYouEntry) => {
    if (entry.kind === 'daily') return null;
    return entry.kind === 'todo' ? entry.todo.alert : dueAlert(entry.task.due_on, today);
  };
  const entries = sortByAlert<NeedsYouEntry>(
    [
      ...todos.map((todo) => ({ kind: 'todo' as const, todo })),
      ...personalTasks.map((task) => ({ kind: 'task' as const, task })),
      ...dailyActions.map((action) => ({ kind: 'daily' as const, action })),
    ],
    alertOf,
    (entry) => {
      if (entry.kind === 'daily') return null;
      return entry.kind === 'todo' ? entry.todo.dueOn : entry.task.due_on;
    },
  );
  const now = entries.filter((entry) => !!alertOf(entry));
  const rest = entries.filter((entry) => !alertOf(entry));
  if (entries.length < GROUP_FROM || now.length === 0 || rest.length === 0) {
    return [{ title: null, entries }];
  }
  return [
    { title: 'Now', entries: now },
    { title: 'When you can', entries: rest },
  ];
}

// ---------------------------------------------------------------------------
// Safeguarding

/** The concerns register and the screens under it (src/app/concerns). */
const CONCERNS = '/concerns';

/**
 * A to-do about safeguarding: a new concern, one past the club's times or
 * escalated, a request to read messages, a block in a chat group, athletes
 * flagged again and again, a child's training load. They are the to-dos that
 * open the concerns register or a screen under it.
 */
export function isSafeguardingTodo(todo: Pick<Todo, 'href'>) {
  const path = typeof todo.href === 'string' ? todo.href : todo.href.pathname;
  return path === CONCERNS || path.startsWith(`${CONCERNS}/`) || path.startsWith(`${CONCERNS}?`);
}

/**
 * Today's to-dos in two: safeguarding work, which leads the day in its own
 * panel (most pressing first), and everything else, which stays under "Needs
 * you" in the order it came. Every to-do is in exactly one of the two.
 */
export function splitSafeguarding(todos: Todo[]): { safeguarding: Todo[]; rest: Todo[] } {
  return {
    safeguarding: sortByAlert(
      todos.filter(isSafeguardingTodo),
      (todo) => todo.alert,
      (todo) => todo.dueOn,
    ),
    rest: todos.filter((todo) => !isSafeguardingTodo(todo)),
  };
}
