import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { supabase } from '@/lib/supabase';

/**
 * One flagged check-in, as the Child Safety Officer (or a physio the club
 * sends flags to) sees it: the day and the lowest of the four scores, never
 * the answers or the note.
 */
export type WellbeingFlag = {
  athlete_id: string;
  athlete_name: string;
  day: string;
  lowest_score: number;
  /** Days this athlete was flagged in the last 7. */
  flags_in_7_days: number;
};

/** Flagged on this many days in 7 puts the athlete on the officer's to-do list. */
export const REPEAT_FLAGS = 3;

/** How many days of flags the officer's screen shows. */
export const WELLBEING_FLAG_DAYS = 14;

export type FlaggedAthlete = {
  id: string;
  name: string;
  /** Newest first. */
  days: { day: string; lowestScore: number }[];
  inLast7Days: number;
  /** Flagged on REPEAT_FLAGS or more days in the last 7. */
  repeated: boolean;
};

/**
 * The flags grouped by athlete: anyone flagged on 3 days in 7 first, then the
 * most recently flagged, then by name.
 */
export function groupWellbeingFlags(rows: WellbeingFlag[]): FlaggedAthlete[] {
  const byAthlete = new Map<string, FlaggedAthlete>();
  for (const row of rows) {
    let athlete = byAthlete.get(row.athlete_id);
    if (!athlete) {
      athlete = {
        id: row.athlete_id,
        name: row.athlete_name,
        days: [],
        inLast7Days: row.flags_in_7_days,
        repeated: row.flags_in_7_days >= REPEAT_FLAGS,
      };
      byAthlete.set(row.athlete_id, athlete);
    }
    athlete.days.push({ day: row.day, lowestScore: row.lowest_score });
  }
  const athletes = [...byAthlete.values()];
  for (const a of athletes) a.days.sort((x, y) => y.day.localeCompare(x.day));
  return athletes.sort(
    (a, b) =>
      Number(b.repeated) - Number(a.repeated) ||
      b.days[0].day.localeCompare(a.days[0].day) ||
      a.name.localeCompare(b.name),
  );
}

/**
 * Whether the club sends wellbeing flags to the member (the Child Safety
 * Officer, or a physio when the club sends flags to physios), and how many of
 * their athletes were flagged on 3 or more days in the last 7. Only asked
 * when `enabled`.
 */
export function useWellbeingFlagAlerts(enabled: boolean) {
  const [alerts, setAlerts] = useState<number | null>(null);
  useFocusEffect(
    useCallback(() => {
      if (!enabled) return;
      supabase
        .rpc('wellbeing_flag_alerts')
        .then(({ data }) => setAlerts(typeof data === 'number' ? data : null));
    }, [enabled]),
  );
  return {
    getsFlags: enabled && alerts !== null,
    repeated: enabled ? (alerts ?? 0) : 0,
  };
}

/** Who gets adults' wellbeing flags (Administration > Club options). */
export type AdultFlagRoute = 'physios' | 'cso' | 'cso_and_physios';

/**
 * Where the club sends wellbeing flags. Under 18s' flags always go to the
 * Child Safety Officer; `includeUnder18` also sends them to whoever gets
 * adults' flags (Matt, 2 December 2026).
 */
export type WellbeingFlagRoutes = { adults: AdultFlagRoute; includeUnder18: boolean };

/** The club's choice before an admin changes it. */
export const DEFAULT_FLAG_ROUTES: WellbeingFlagRoutes = { adults: 'physios', includeUnder18: false };

export const ADULT_FLAG_ROUTES: { value: AdultFlagRoute; label: string }[] = [
  { value: 'physios', label: 'Their physios' },
  { value: 'cso', label: 'Child Safety Officer' },
  { value: 'cso_and_physios', label: 'Both' },
];

/** The routes as wellbeing_flag_routes() returns them, or the defaults. */
export function readFlagRoutes(data: unknown): WellbeingFlagRoutes {
  const row = (data ?? {}) as { adults?: unknown; include_under_18?: unknown };
  const adults = ADULT_FLAG_ROUTES.some((r) => r.value === row.adults)
    ? (row.adults as AdultFlagRoute)
    : DEFAULT_FLAG_ROUTES.adults;
  return { adults, includeUnder18: row.include_under_18 === true };
}

/** Whether physios get anyone's flags under these routes. */
export function physiosGetFlags(routes: WellbeingFlagRoutes) {
  return routes.adults !== 'cso';
}

/** Who gets adults' flags, in words. */
export function adultFlagsGoTo(routes: WellbeingFlagRoutes) {
  switch (routes.adults) {
    case 'physios':
      return 'Their physios: the physios in their squads and teams, and the Head Physio. If no physio looks after them, the Child Safety Officer.';
    case 'cso':
      return 'The Child Safety Officer.';
    case 'cso_and_physios':
      return 'The Child Safety Officer and their physios: the physios in their squads and teams, and the Head Physio.';
  }
}

/** Who gets under 18s' flags, in words. */
export function under18FlagsGoTo(routes: WellbeingFlagRoutes) {
  return routes.includeUnder18 && physiosGetFlags(routes)
    ? 'The Child Safety Officer and their physios.'
    : 'The Child Safety Officer.';
}
