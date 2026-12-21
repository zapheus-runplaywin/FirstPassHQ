/**
 * The calendar events a register can be linked to (docs/specs/attendance.md,
 * ATT-10), and which of them already have a register, for the take-attendance
 * screen and a session's page.
 */
import { useEffect, useMemo, useState } from 'react';

import { eventsForGroup, eventsOnDay, RECENT_DAYS } from '@/lib/attendance-events';
import type { CalendarEvent } from '@/lib/calendar';
import { supabase } from '@/lib/supabase';
import { useEvents } from '@/lib/use-events';

export type AttendanceGroup = { club: boolean; teamId: string | null; teamName: string | null };

type TakenRow = { event_key: string; team_id: string | null; club_wide: boolean; session_id: string };

/**
 * The group's timed events (club events and its own calendar's), with the
 * past year loaded, and the register already taken for each one: event id to
 * session id. `alsoCheck` adds events beyond the last fortnight to look up,
 * such as the one picked, and `day` adds that club day's events, such as the
 * day in a session's name.
 */
export function useAttendanceEvents(
  group: AttendanceGroup | null,
  alsoCheck: string[] = [],
  day: string | null = null,
) {
  const { eventsOn, showPast } = useEvents();
  // A register can be taken late, so events from the past year are offered too.
  useEffect(() => {
    showPast();
  }, [showPast]);

  const on = !!group;
  const club = group?.club ?? false;
  const teamId = group?.teamId ?? null;
  const teamName = group?.teamName ?? null;
  const events = useMemo(
    () => (on && eventsOn ? eventsForGroup(eventsOn, { club, teamId, teamName }) : []),
    [eventsOn, on, club, teamId, teamName],
  );

  // Only the last fortnight's events, and any asked for, are looked up.
  const [since] = useState(() => Date.now() - RECENT_DAYS * 86_400_000);
  const extra = alsoCheck.join('|');
  const keyList = useMemo(() => {
    const ids = new Set(events.filter((e) => e.start.getTime() >= since).map((e) => e.id));
    for (const id of extra ? extra.split('|') : []) ids.add(id);
    if (day) for (const e of eventsOnDay(events, day)) ids.add(e.id);
    return [...ids].sort().join('|');
  }, [events, extra, day, since]);
  const groupKey = club ? 'club' : String(teamId);
  const lookup = on && keyList ? `${groupKey}#${keyList}` : null;

  // What the database said, for the lookup it answered.
  const [answer, setAnswer] = useState<{ lookup: string; taken: Map<string, string> } | null>(null);
  useEffect(() => {
    if (!lookup) return;
    let current = true;
    const keys = lookup.slice(lookup.indexOf('#') + 1).split('|');
    supabase.rpc('attendance_events_taken', { p_event_keys: keys }).then(({ data }) => {
      if (!current) return;
      const mine = ((data as TakenRow[] | null) ?? []).filter((r) =>
        club ? r.team_id === null : r.team_id === teamId,
      );
      setAnswer({ lookup, taken: new Map(mine.map((r) => [r.event_key, r.session_id])) });
    });
    return () => {
      current = false;
    };
  }, [lookup, club, teamId]);

  const fresh = !!answer && answer.lookup === lookup;
  return {
    events,
    // Kept from the group's last answer while a new one loads, so nothing jumps.
    taken: answer && answer.lookup.startsWith(`${groupKey}#`) ? answer.taken : NONE,
    checked: !lookup || fresh,
    loaded: eventsOn !== null,
  };
}

const NONE = new Map<string, string>();

/** The event with this id among the group's events, or null. */
export function findEvent(events: CalendarEvent[], id: string | null | undefined) {
  return id ? (events.find((e) => e.id === id) ?? null) : null;
}
