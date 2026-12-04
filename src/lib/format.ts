import type { CalendarEvent } from '@/lib/calendar';

const dayFormat = new Intl.DateTimeFormat(undefined, {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});
const shortDayFormat = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});
const monthFormat = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' });
const weekdayFormat = new Intl.DateTimeFormat(undefined, { weekday: 'short' });
const timeFormat = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });

export function dayKey(date: Date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

export function formatDay(date: Date) {
  const today = new Date();
  const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
  if (dayKey(date) === dayKey(today)) return 'Today';
  if (dayKey(date) === dayKey(tomorrow)) return 'Tomorrow';
  return dayFormat.format(date);
}

/** "Today", "Tomorrow", or a short date such as "Sat 11 Oct". */
export function formatShortDay(date: Date) {
  const label = formatDay(date);
  return label === 'Today' || label === 'Tomorrow' ? label : shortDayFormat.format(date);
}

export function formatEventTime(event: CalendarEvent) {
  if (event.allDay) return 'All day';
  const start = timeFormat.format(event.start);
  if (event.end.getTime() === event.start.getTime()) return start;
  return `${start} – ${timeFormat.format(event.end)}`;
}

/** The longest run of days one event is shown on, so a bad end date can't flood the calendar. */
const MAX_EVENT_DAYS = 366;

/**
 * Every day an event covers, from its first day to its last (Matt, 4 December
 * 2026: "Events that span multiple days only show on the start day"). An
 * all-day event's end is the start of the day after it; a timed one that ends
 * at midnight doesn't reach the next day.
 */
export function eventDates(event: Pick<CalendarEvent, 'start' | 'end'>) {
  const first = startOfDay(event.start);
  const lastMoment = event.end > event.start ? new Date(event.end.getTime() - 1) : event.start;
  const last = startOfDay(lastMoment);
  const days: Date[] = [];
  for (let day = first; day <= last && days.length < MAX_EVENT_DAYS; day = addDays(day, 1)) {
    days.push(day);
  }
  return days;
}

/** Whether an event covers a day, by dayKey. */
export function coversDay(event: Pick<CalendarEvent, 'start' | 'end'>, key: string) {
  return eventDates(event).some((day) => dayKey(day) === key);
}

/** "Day 2 of 3" for an event over several days, or null for a one-day event. */
export function dayOfEvent(event: Pick<CalendarEvent, 'start' | 'end'>, day: Date) {
  const days = eventDates(event);
  if (days.length < 2) return null;
  const index = days.findIndex((d) => dayKey(d) === dayKey(day));
  return index < 0 ? null : `Day ${index + 1} of ${days.length}`;
}

/**
 * Events (sorted by start) laid out by day: one entry for each day each event
 * covers, on or after `from` when given, in day order and, within a day, in
 * the order given.
 */
export function eventsByDay<E extends Pick<CalendarEvent, 'start' | 'end'>>(events: E[], from?: Date) {
  const firstDay = from ? startOfDay(from) : null;
  const entries: { event: E; day: Date; key: string; order: number }[] = [];
  events.forEach((event, order) => {
    for (const day of eventDates(event)) {
      if (firstDay && day < firstDay) continue;
      entries.push({ event, day, key: dayKey(day), order });
    }
  });
  entries.sort((a, b) => a.day.getTime() - b.day.getTime() || a.order - b.order);
  return entries.map(({ event, day, key }) => ({ event, day, key }));
}

/** Groups events (already sorted) into consecutive days. */
export function groupByDay(events: CalendarEvent[]) {
  const groups: { key: string; date: Date; events: CalendarEvent[] }[] = [];
  for (const event of events) {
    const key = dayKey(event.start);
    const last = groups[groups.length - 1];
    if (last?.key === key) {
      last.events.push(event);
    } else {
      groups.push({ key, date: event.start, events: [event] });
    }
  }
  return groups;
}

export function monthKey(date: Date) {
  return `${date.getFullYear()}-${date.getMonth()}`;
}

/** The day a dayKey names, at midnight. */
export function dayFromKey(key: string) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m, d);
}

/**
 * The day chosen in month view (Matt, 4 December 2026: only the chosen day's
 * events show under the grid). A day already chosen stays when it's in the
 * month; otherwise today in this month, or the 1st of any other month.
 */
export function monthViewDay(month: Date, keep?: string | null, today = new Date()) {
  if (keep && keep.startsWith(`${monthKey(month)}-`)) return keep;
  if (monthKey(month) === monthKey(today)) return dayKey(today);
  return dayKey(new Date(month.getFullYear(), month.getMonth(), 1));
}

/** "October 2026". */
export function formatMonth(date: Date) {
  return monthFormat.format(date);
}

/** "Sat". */
export function formatWeekday(date: Date) {
  return weekdayFormat.format(date);
}

export function isToday(date: Date) {
  return dayKey(date) === dayKey(new Date());
}

export function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addDays(date: Date, days: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/** The Monday on or before a date. Weeks start on Monday in Australia. */
export function startOfWeek(date: Date) {
  return addDays(date, -((date.getDay() + 6) % 7));
}

/** When a message was sent: a time today, otherwise a short date such as "Sat 11 Oct". */
export function formatSentAt(date: Date) {
  return isToday(date) ? timeFormat.format(date) : shortDayFormat.format(date);
}

/** The day something was sent: "Today", "Yesterday", or a short date such as "Sat 11 Oct". */
export function formatPastDay(date: Date, now = new Date()) {
  if (dayKey(date) === dayKey(now)) return 'Today';
  if (dayKey(date) === dayKey(addDays(now, -1))) return 'Yesterday';
  return shortDayFormat.format(date);
}

/** A full date and time, such as "Saturday 11 October, 3:05 pm". */
export function formatDateTime(date: Date) {
  return `${dayFormat.format(date)}, ${timeFormat.format(date)}`;
}
