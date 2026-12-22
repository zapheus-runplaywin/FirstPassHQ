import { useEffect, useState } from 'react';

import { supabase } from '@/lib/supabase';

/** A club's season starts in May unless an admin chooses another month (Club options). */
export const DEFAULT_SEASON_START_MONTH = 5;

export const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/**
 * The first day of the season the club is in, "2026-05-01" style. Next
 * season's squads are often set up before it starts, so a season that hasn't
 * started yet gives the start of the one before.
 */
export function seasonStartDay(season: number, month: number, today: string) {
  const startOf = (year: number) => `${year}-${String(month).padStart(2, '0')}-01`;
  return startOf(season) > today ? startOf(season - 1) : startOf(season);
}

/** The month the club's season starts, May until it has loaded. */
export function useSeasonStartMonth() {
  const [month, setMonth] = useState(DEFAULT_SEASON_START_MONTH);
  useEffect(() => {
    supabase
      .rpc('club_season_start_month')
      .then(({ data }) => setMonth(typeof data === 'number' ? data : DEFAULT_SEASON_START_MONTH));
  }, []);
  return month;
}
