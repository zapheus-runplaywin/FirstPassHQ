import ICAL from 'ical.js';

export type CalendarEvent = {
  /** Unique per occurrence: the event UID plus its start time. */
  id: string;
  title: string;
  start: Date;
  end: Date;
  allDay: boolean;
  location: string | null;
  description: string | null;
  calendarId: string;
  calendarName: string;
  /** True for the club-wide calendar, false for a squad or team calendar. */
  clubWide: boolean;
  /** The calendar's colour, as a hex string. */
  color: string;
  /**
   * The squads and teams the calendar is for, when it is for any: a squad's
   * or team's own calendar, or a match. Empty for the club calendar and for
   * calendars shown by role. Only used to offer the right shortcuts on a
   * session (src/lib/session.ts); it gives nobody access to anything.
   */
  teamIds?: string[];
  /** Whether the calendar is shown to every athlete, by their role. Used as `teamIds` is. */
  forAthletes?: boolean;
  /** Called off: still listed, struck through, so families see it isn't on. */
  cancelled?: boolean;
  /**
   * Not on the calendar: suggested and waiting for an admin, or declined. Only
   * the person who suggested it and admins are ever given one.
   */
  pending?: 'suggested' | 'declined';
  /** Set on an event added in the app, for a squad or team or on a calendar kept in the app (src/lib/team-events.ts). */
  teamEvent?: TeamEventDetails;
  /**
   * From a calendar file: shared by the occurrences of one weekly repeat on
   * the same day of the week, so moving the calendar into the app keeps them
   * together as a series (src/lib/calendar-import.ts). Other repeats have none.
   */
  seriesKey?: string;
  /**
   * Set on a tour shown on the calendar (TOUR-8): the tour and the touring
   * teams the member can see. Kept apart from `teamIds` so a tour offers no
   * session shortcuts such as absences or attendance.
   */
  tour?: { id: string; teamIds: string[] };
  /**
   * On a holiday calendar (CAL-12): Today shows it in the small card above
   * Next up, not in Next up or the list under it.
   */
  holiday?: boolean;
};

/** What the app keeps about an event added in it, beyond what every event has. */
export type TeamEventDetails = {
  /** The row's id in `calendar_events`, or in `hq_calendar_events` for a calendar kept in the app. */
  id: string;
  /** The squad or team it's for, or null on a calendar kept in the app. */
  teamId: string | null;
  /** The calendar kept in the app that it's on, when it isn't a squad's or team's. */
  hqCalendarId?: string;
  /** A suggestion: whether the signed-in member made it, and the admin's answer. */
  mine?: boolean;
  decidedByName?: string | null;
  declineReason?: string | null;
  kind: string;
  /** The club's own day and clock times, as the form shows them: "2026-12-01", "18:00". */
  day: string;
  endDay: string;
  startTime: string;
  endTime: string;
  /** Seen by the squad's or team's coaches and managers only. */
  staffOnly: boolean;
  /** Shared by the events of one weekly repeat. */
  seriesId: string | null;
  cancelledByName: string | null;
  createdByName: string | null;
  /** Whether the signed-in member may change, cancel or remove it. */
  canManage: boolean;
};

/** Stops a runaway rule (e.g. an endless daily event) from freezing the app. */
const MAX_OCCURRENCES_PER_EVENT = 500;
/**
 * Occurrences before the range don't count towards that limit, so a weekly
 * training that started years ago still shows; this caps the stepping instead.
 */
const MAX_STEPS_PER_EVENT = 20000;

/**
 * Parses an ICS file and returns the events that overlap [rangeStart, rangeEnd),
 * with recurring events expanded into individual occurrences.
 */
export function parseIcs(
  icsText: string,
  calendar: {
    id: string;
    name: string;
    clubWide: boolean;
    color: string;
    teamIds?: string[];
    forAthletes?: boolean;
  },
  rangeStart: Date,
  rangeEnd: Date,
): CalendarEvent[] {
  const root = new ICAL.Component(ICAL.parse(icsText));

  // Outlook uses Windows zone names (e.g. "AUS Eastern Standard Time") and
  // defines them in the file, so register them before reading any times.
  for (const vtimezone of root.getAllSubcomponents('vtimezone')) {
    ICAL.TimezoneService.register(vtimezone);
  }

  const masters = new Map<string, ICAL.Event>();
  const exceptions: ICAL.Event[] = [];
  for (const vevent of root.getAllSubcomponents('vevent')) {
    const event = new ICAL.Event(vevent);
    if (event.isRecurrenceException()) {
      exceptions.push(event);
    } else {
      masters.set(event.uid, event);
    }
  }
  const orphanExceptions: ICAL.Event[] = [];
  for (const exception of exceptions) {
    const master = masters.get(exception.uid);
    if (master) {
      master.relateException(exception);
    } else {
      orphanExceptions.push(exception);
    }
  }

  const results: CalendarEvent[] = [];
  /** Adds the event when it falls in the range, and says whether it did. */
  const add = (item: ICAL.Event, start: ICAL.Time, end: ICAL.Time, seriesKey?: string) => {
    if (isCancelled(item)) return false;
    const startDate = start.toJSDate();
    // Events without an end last a day (all-day) or no time at all.
    const endDate = end ? end.toJSDate() : startDate;
    if (endDate <= rangeStart && startDate < rangeStart) return false;
    if (startDate >= rangeEnd) return false;
    results.push({
      id: `${item.uid}:${startDate.toISOString()}`,
      title: item.summary || 'Untitled event',
      start: startDate,
      end: endDate,
      allDay: start.isDate,
      location: item.location || null,
      description: item.description || null,
      calendarId: calendar.id,
      calendarName: calendar.name,
      clubWide: calendar.clubWide,
      color: calendar.color,
      teamIds: calendar.teamIds ?? [],
      forAthletes: calendar.forAthletes ?? false,
      ...(seriesKey ? { seriesKey } : {}),
    });
    return true;
  };

  for (const event of [...masters.values(), ...orphanExceptions]) {
    if (!event.isRecurring()) {
      add(event, event.startDate, event.endDate);
      continue;
    }
    // A weekly repeat (every week, not every second one) is kept together by
    // the day of the week each occurrence was meant for, so a Tuesday and
    // Thursday training is two weekly series and a moved week stays in its own.
    const rule = event.component.getFirstPropertyValue('rrule') as ICAL.Recur | null;
    const weekly = rule?.freq === 'WEEKLY' && (rule.interval ?? 1) === 1;
    const iterator = event.iterator();
    let count = 0;
    let steps = 0;
    for (let next = iterator.next(); next; next = iterator.next()) {
      if (next.toJSDate() >= rangeEnd || ++steps > MAX_STEPS_PER_EVENT) break;
      const details = event.getOccurrenceDetails(next);
      const seriesKey = weekly ? `${event.uid}:${details.recurrenceId.dayOfWeek()}` : undefined;
      if (add(details.item, details.startDate, details.endDate, seriesKey) && ++count >= MAX_OCCURRENCES_PER_EVENT) {
        break;
      }
    }
  }

  return results.sort((a, b) => a.start.getTime() - b.start.getTime());
}

function isCancelled(event: ICAL.Event) {
  return event.component.getFirstPropertyValue('status')?.toString().toUpperCase() === 'CANCELLED';
}
