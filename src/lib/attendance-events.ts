/**
 * Calendar events for attendance (docs/specs/attendance.md, ATT-10): which of
 * a squad's or team's events a register can be taken for, which recent ones
 * still have none, and the day a session's name mentions, so a register can
 * be matched to that day's event.
 */
import type { CalendarEvent } from '@/lib/calendar';
import { clubDay } from '@/lib/club-time';

/** How far back events still without a register are offered. */
export const RECENT_DAYS = 14;
/** How many of them are offered at once. */
export const RECENT_LIMIT = 6;

type Group = { club: boolean; teamId: string | null; teamName: string | null };

/** Timed events a register for this group can be taken for: club events, or the squad's or team's own. */
export function eventsForGroup<E extends Pick<CalendarEvent, 'allDay' | 'clubWide' | 'teamIds' | 'calendarName'>>(
  events: E[],
  group: Group,
): E[] {
  return events.filter(
    (e) =>
      !e.allDay &&
      (e.clubWide ||
        (!group.club &&
          ((!!group.teamId && (e.teamIds ?? []).includes(group.teamId)) ||
            (!!group.teamName && e.calendarName === group.teamName)))),
  );
}

/**
 * The group's events that have started in the last `RECENT_DAYS` days (or
 * start today) and have no register yet, newest first.
 */
export function recentWithoutRegister<E extends Pick<CalendarEvent, 'id' | 'start'>>(
  events: E[],
  taken: Set<string>,
  now: Date,
): E[] {
  const from = now.getTime() - RECENT_DAYS * 86_400_000;
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();
  return events
    .filter((e) => !taken.has(e.id) && e.start.getTime() >= from && e.start.getTime() < endOfToday)
    .sort((a, b) => b.start.getTime() - a.start.getTime())
    .slice(0, RECENT_LIMIT);
}

/** The group's events on a club day ("2026-12-14"), earliest first. */
export function eventsOnDay<E extends Pick<CalendarEvent, 'start'>>(events: E[], day: string): E[] {
  return events
    .filter((e) => clubDay(e.start) === day)
    .sort((a, b) => a.start.getTime() - b.start.getTime());
}

const MONTHS: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12,
};
const MONTH = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';

const pad = (n: number) => String(n).padStart(2, '0');

function validDay(year: number, month: number, date: number): string | null {
  if (month < 1 || month > 12 || date < 1 || date > 31) return null;
  const d = new Date(Date.UTC(year, month - 1, date));
  if (d.getUTCMonth() !== month - 1) return null;
  return `${year}-${pad(month)}-${pad(date)}`;
}

/** A day with no year: the latest one on or before today (registers are for sessions that happened). */
function latest(month: number, date: number, today: string): string | null {
  const year = Number(today.slice(0, 4));
  const thisYear = validDay(year, month, date);
  if (thisYear && thisYear <= today) return thisYear;
  return validDay(year - 1, month, date);
}

function fullYear(y: string) {
  const n = Number(y);
  return y.length === 2 ? 2000 + n : n;
}

/**
 * The day a session's name mentions, as a club day ("2026-12-14"), or null.
 * Understands "14/12", "14/12/26", "14-12-2026", "2026-12-14", "14 Dec",
 * "14th December 2026" and "Dec 14". Days and months are read the Australian
 * way round; a day with no year is the latest one on or before today.
 */
export function dayInName(name: string, today: string): string | null {
  const text = name.toLowerCase();
  let m = text.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/);
  if (m) return validDay(Number(m[1]), Number(m[2]), Number(m[3]));
  m = text.match(/\b(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2}|\d{4}))?\b/);
  if (m) {
    return m[3]
      ? validDay(fullYear(m[3]), Number(m[2]), Number(m[1]))
      : latest(Number(m[2]), Number(m[1]), today);
  }
  m = text.match(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?(?:\\s+of)?\\s+${MONTH}\\b(?:,?\\s+(\\d{4}))?`));
  if (m) {
    const month = MONTHS[m[2].slice(0, m[2].startsWith('sept') ? 4 : 3)];
    return m[3] ? validDay(Number(m[3]), month, Number(m[1])) : latest(month, Number(m[1]), today);
  }
  m = text.match(new RegExp(`\\b${MONTH}\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?:,?\\s+(\\d{4}))?`));
  if (m) {
    const month = MONTHS[m[1].slice(0, m[1].startsWith('sept') ? 4 : 3)];
    return m[3] ? validDay(Number(m[3]), month, Number(m[2])) : latest(month, Number(m[2]), today);
  }
  return null;
}

/**
 * The event a register might be for, going by the day in its name: the
 * group's events on that day, when the register isn't already on one of them.
 */
export function matchesForName<E extends Pick<CalendarEvent, 'id' | 'start'>>(
  events: E[],
  name: string,
  today: string,
  taken: Set<string>,
): { day: string; events: E[] } | null {
  const day = dayInName(name, today);
  if (!day) return null;
  const found = eventsOnDay(events, day).filter((e) => !taken.has(e.id));
  return found.length ? { day, events: found } : null;
}
