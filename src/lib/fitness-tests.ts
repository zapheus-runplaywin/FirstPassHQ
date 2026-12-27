import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useAuth } from '@/lib/auth';
import { useFeature } from '@/lib/club';
import { supabase } from '@/lib/supabase';

/**
 * Tests, personal bests and coach-set goals (docs/specs/fitness-tests.md).
 * Coaches of the athlete and admins record results and set goals; an athlete
 * adds their own 1 km or 2 km time, which counts for nothing until a coach
 * confirms it. Nothing ranks or compares athletes. Under 18s have no body
 * weight and no lifts.
 * The database decides who sees what (`fitness_athlete_page`).
 */

/**
 * yoyo: level and shuttle, stored as 19.2; time: seconds, lower is better;
 * distance: metres; reps: a count; lift: the weight in kg, with reps.
 */
export type TestKind = 'yoyo' | 'time' | 'distance' | 'reps' | 'lift';

export type FitnessTest = {
  id: string;
  key: string | null;
  name: string;
  kind: TestKind;
  /** Only 1 km and 2 km: an athlete may add their own time. */
  self_entry: boolean;
};

/** A test as an admin chooses the club's. */
export type AdminFitnessTest = FitnessTest & { in_use: boolean; results: number };

export type FitnessResult = {
  id: string;
  test_id: string;
  /** "2026-12-09" style. */
  done_on: string;
  value: number;
  reps: number | null;
  /**
   * An adult's lift for body weight as the coach entered it (the weight
   * lifted over their body weight, such as 1.4). Lifts only; no body weight
   * is ever taken or shown.
   */
  ratio: number | null;
  /** False for an athlete's own time until a coach confirms it. */
  checked: boolean;
  recorded_by_name: string | null;
};

export type FitnessGoal = {
  id: string;
  test_id: string;
  target: number;
  /** A lift's goal is a weight for this many reps. */
  target_reps: number | null;
  set_by_name: string | null;
  /** The day it was set: only results from then count towards it. */
  set_on: string;
};

/** One athlete's tests page, as the signed-in member may see it. */
export type AthleteFitness = {
  athlete_id: string;
  athlete_name: string;
  minor: boolean;
  self: boolean;
  /** One of their coaches, or an admin: records, confirms and sets goals. */
  can_coach: boolean;
  season: number;
  goals: FitnessGoal[];
  results: FitnessResult[];
};

export type FitnessTeam = {
  id: string;
  name: string;
  kind: string;
  athletes: number;
  has_minors: boolean;
};

/** Where the Tests screen starts. */
export type FitnessHome = {
  people: { athlete_id: string; athlete_name: string; relation: 'self' | 'child' }[];
  teams: FitnessTeam[];
  can_set_up: boolean;
};

/** One athlete on a coach's sheet for entering a test. */
export type SheetRow = {
  athlete_id: string;
  athlete_name: string;
  minor: boolean;
  /** Left out: an open injury, as the registers show it. */
  injured: boolean;
  last_value: number | null;
  last_reps: number | null;
  last_on: string | null;
  goal_target: number | null;
  goal_reps: number | null;
};

/**
 * The tests an athlete's page shows: every test for an adult, none of the
 * lifts for an under 18 (Matt, 12 December 2026: no lifts for under 18s).
 */
export function testsForAthlete(tests: FitnessTest[], minor: boolean) {
  return minor ? tests.filter((t) => t.kind !== 'lift') : tests;
}

/** What each kind of test asks for, for the field's label. */
export const kindHint: Record<TestKind, string> = {
  yoyo: 'Level.shuttle, such as 19.2',
  time: 'Minutes:seconds, such as 4:58',
  distance: 'Metres',
  reps: 'Reps',
  lift: 'kg',
};

/** An example in each empty field. */
export const kindPlaceholder: Record<TestKind, string> = {
  yoyo: '19.2',
  time: '4:58',
  distance: '1850',
  reps: '12',
  lift: '80',
};

export const kindLabel: Record<TestKind, string> = {
  yoyo: 'Level and shuttle',
  time: 'Timed',
  distance: 'Distance',
  reps: 'Reps',
  lift: 'Weight and reps',
};

const num = (v: number | string | null | undefined) => (v == null ? null : Number(v));

/** "4:58", "4:58.3" or "1:02:05" from seconds. */
export function formatTime(seconds: number) {
  const whole = Math.floor(seconds);
  const tenths = Math.round((seconds - whole) * 10);
  const h = Math.floor(whole / 3600);
  const m = Math.floor((whole % 3600) / 60);
  const s = whole % 60;
  const ss = String(s).padStart(2, '0') + (tenths ? `.${tenths}` : '');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

/** Seconds from "4:58", "4:58.3", "1:02:05" or "298"; null if it isn't a time. */
export function parseTime(text: string): number | null {
  const t = text.trim();
  if (!/^\d+(:\d{1,2}){0,2}(\.\d)?$/.test(t)) return null;
  const [main, tenth] = t.split('.');
  const parts = main.split(':').map(Number);
  if (parts.slice(1).some((p) => p > 59)) return null;
  const seconds = parts.reduce((total, p) => total * 60 + p, 0) + (tenth ? Number(tenth) / 10 : 0);
  return seconds > 0 ? seconds : null;
}

/** A yo-yo result from "19.2" or "19 2"; null unless level 5 to 23, shuttle 1 to 8. */
export function parseYoyo(text: string): number | null {
  const m = text.trim().match(/^(\d{1,2})[.\s/-](\d)$/);
  if (!m) return null;
  const level = Number(m[1]);
  const shuttle = Number(m[2]);
  if (level < 5 || level > 23 || shuttle < 1 || shuttle > 8) return null;
  return level + shuttle / 10;
}

/** A result's value from what was typed, or why it can't be. */
export function parseValue(kind: TestKind, text: string): { value: number } | { problem: string } {
  const t = text.trim();
  if (!t) return { problem: 'Enter a result' };
  if (kind === 'time') {
    const v = parseTime(t);
    return v ? { value: v } : { problem: 'Enter a time as minutes:seconds, such as 4:58' };
  }
  if (kind === 'yoyo') {
    const v = parseYoyo(t);
    return v ? { value: v } : { problem: 'Enter a level (5 to 23) and shuttle (1 to 8), such as 19.2' };
  }
  const v = Number(t.replace(/,/g, ''));
  if (!Number.isFinite(v) || v <= 0) return { problem: 'Enter a number' };
  if (kind === 'reps' && !Number.isInteger(v)) return { problem: 'Reps are a whole number' };
  if (kind === 'lift' && v > 500) return { problem: 'A lift is at most 500 kg' };
  if (kind === 'distance' && v > 100000) return { problem: 'A distance is at most 100 km' };
  return { value: Math.round(v * 10) / 10 };
}

/** A lift's reps from what was typed, or why they can't be. */
export function repsProblem(text: string): string | null {
  const reps = Number(text.trim());
  if (!text.trim() || !Number.isInteger(reps) || reps < 1 || reps > 50) {
    return 'Enter the reps, 1 to 50';
  }
  return null;
}

/**
 * A lift for body weight from what was typed, such as "1.4": blank is fine;
 * otherwise 0.1 to 5 with at most two decimals (the database's rule).
 */
export function ratioProblem(text: string): string | null {
  const t = text.trim();
  if (!t) return null;
  const v = Number(t);
  return /^\d+(\.\d{1,2})?$/.test(t) && v >= 0.1 && v <= 5
    ? null
    : 'A lift for body weight is 0.1 to 5, such as 1.4';
}

/** "4:58", "19.2", "1,850 m", "8" or "110 kg × 3". */
export function formatResult(kind: TestKind, value: number, reps?: number | null) {
  const v = Number(value);
  switch (kind) {
    case 'time':
      return formatTime(v);
    case 'yoyo':
      return v.toFixed(1);
    case 'distance':
      return `${v.toLocaleString('en-AU')} m`;
    case 'reps':
      return String(v);
    case 'lift':
      return `${trimKg(v)} kg × ${reps ?? 1}`;
  }
}

/** A checked result from the days of a selection round, for its selectors (SEL-30). */
export type RoundTest = {
  id: string;
  test_name: string;
  kind: TestKind;
  done_on: string;
  value: number;
  reps: number | null;
};

/** What a field shows for a value already saved, to change it. */
export function valueText(kind: TestKind, value: number) {
  return kind === 'time' ? formatTime(value) : kind === 'yoyo' ? Number(value).toFixed(1) : String(value);
}

const trimKg = (kg: number) => (Number.isInteger(kg) ? String(kg) : kg.toFixed(1));

/**
 * About how much an adult could lift once, from a lift for several reps
 * (Epley: weight × (1 + reps / 30)), to the nearest half kilo. Never worked
 * out for an under 18.
 */
export function estimatedMax(weight: number, reps: number) {
  const max = reps <= 1 ? weight : weight * (1 + reps / 30);
  return Math.round(max * 2) / 2;
}

/** An adult's lift for their body weight, such as "1.60 ×", if the coach entered one. */
export function forBodyWeight(result: Pick<FitnessResult, 'ratio'>) {
  const ratio = num(result.ratio);
  if (!ratio) return null;
  return `${ratio.toFixed(2)} ×`;
}

/**
 * Whether result a beats result b. Times are lower; everything else higher.
 * An adult's lifts compare by the estimated one-rep max; an under 18's by
 * weight, then reps.
 */
export function isBetter(
  kind: TestKind,
  a: Pick<FitnessResult, 'value' | 'reps'>,
  b: Pick<FitnessResult, 'value' | 'reps'>,
  minor: boolean,
) {
  if (kind === 'time') return Number(a.value) < Number(b.value);
  if (kind !== 'lift') return Number(a.value) > Number(b.value);
  if (!minor) {
    return estimatedMax(Number(a.value), a.reps ?? 1) > estimatedMax(Number(b.value), b.reps ?? 1);
  }
  return Number(a.value) > Number(b.value) ||
    (Number(a.value) === Number(b.value) && (a.reps ?? 0) > (b.reps ?? 0));
}

/** Each test's personal best: the best checked result, earliest first on a tie. */
export function personalBests(results: FitnessResult[], tests: FitnessTest[], minor: boolean) {
  const kinds = new Map(tests.map((t) => [t.id, t.kind]));
  const bests = new Map<string, FitnessResult>();
  const oldestFirst = [...results].sort((a, b) => a.done_on.localeCompare(b.done_on));
  for (const r of oldestFirst) {
    const kind = kinds.get(r.test_id);
    if (!kind || !r.checked) continue;
    const best = bests.get(r.test_id);
    if (!best || isBetter(kind, r, best, minor)) bests.set(r.test_id, r);
  }
  return bests;
}

/** Whether a result meets a goal: a lift's weight for at least its reps. */
export function meetsGoal(kind: TestKind, result: Pick<FitnessResult, 'value' | 'reps'>, goal: FitnessGoal) {
  const v = Number(result.value);
  const target = Number(goal.target);
  if (kind === 'time') return v <= target;
  if (kind === 'lift') return v >= target && (result.reps ?? 0) >= (goal.target_reps ?? 1);
  return v >= target;
}

/**
 * Where an athlete is with a goal: their best checked result since it was set
 * (or none), and whether it's reached. Only what a coach saw counts.
 */
export function goalProgress(
  kind: TestKind,
  goal: FitnessGoal,
  results: FitnessResult[],
  minor: boolean,
): { best: FitnessResult | null; reached: boolean } {
  let best: FitnessResult | null = null;
  let reached = false;
  for (const r of results) {
    if (r.test_id !== goal.test_id || !r.checked || r.done_on < goal.set_on) continue;
    if (meetsGoal(kind, r, goal)) reached = true;
    if (!best || isBetter(kind, r, best, minor)) best = r;
  }
  return { best, reached };
}

/** "goal 4:50", "goal 45 kg × 5". */
export function goalText(kind: TestKind, goal: Pick<FitnessGoal, 'target' | 'target_reps'>) {
  return `goal ${formatResult(kind, goal.target, goal.target_reps)}`;
}

/** "2 of 4 reached", or nothing when there are no goals. */
export function reachedLine(reached: number, total: number) {
  return total === 0 ? null : `${reached} of ${total} reached`;
}

// ---------------------------------------------------------------------------
// Club records (FIT-10 to FIT-13)
// ---------------------------------------------------------------------------

/**
 * One open club record, as a member 18 or over sees it: the holder's initial
 * and surname and the year. A lift has two: 'best' (the heaviest) and
 * 'body_weight' (the most for body weight), which carries its ratio and reps
 * but never the weight lifted, so no body weight can be worked out.
 */
export type ClubRecord = {
  test_id: string;
  test_name: string;
  test_key: string | null;
  kind: TestKind;
  way: 'best' | 'body_weight';
  holder_name: string;
  value: number | null;
  reps: number | null;
  ratio: number | null;
  year: number;
};

/** "4:40", "150 kg × 3", or "2.00 × body weight for 5 reps". */
export function recordResult(r: ClubRecord) {
  if (r.way === 'body_weight') {
    const reps = r.reps ?? 1;
    return `${Number(r.ratio).toFixed(2)} × body weight for ${reps} ${reps === 1 ? 'rep' : 'reps'}`;
  }
  return formatResult(r.kind, Number(r.value), r.reps);
}

export type RecordLine = { label: string | null; holder: string; result: string; year: number };
export type RecordRow = { test_id: string; test_name: string; lines: RecordLine[] };
export type RecordGroup = { title: string; rows: RecordRow[] };

/**
 * The records in two groups, in the club's order: fitness tests, then lifts,
 * where each lift has its heaviest line and then its body-weight line.
 */
export function recordGroups(records: ClubRecord[]): RecordGroup[] {
  const rows = new Map<string, RecordRow & { lift: boolean }>();
  for (const r of records) {
    let row = rows.get(r.test_id);
    if (!row) {
      row = { test_id: r.test_id, test_name: r.test_name, lines: [], lift: r.kind === 'lift' };
      rows.set(r.test_id, row);
    }
    const line: RecordLine = {
      label: r.kind === 'lift' ? (r.way === 'best' ? 'Heaviest' : 'For body weight') : null,
      holder: r.holder_name,
      result: recordResult(r),
      year: r.year,
    };
    if (r.way === 'best') row.lines.unshift(line);
    else row.lines.push(line);
  }
  const all = [...rows.values()];
  const strip = (list: typeof all): RecordRow[] =>
    list.map(({ test_id, test_name, lines }) => ({ test_id, test_name, lines }));
  return [
    { title: 'Fitness', rows: strip(all.filter((r) => !r.lift)) },
    { title: 'Lifts', rows: strip(all.filter((r) => r.lift)) },
  ].filter((g) => g.rows.length > 0);
}

// ---------------------------------------------------------------------------
// Hooks
// ---------------------------------------------------------------------------

/** Whether tests are on for the signed-in member. */
export function useFitnessTestsOn() {
  return useFeature('fitnessTests');
}

/** Where the Tests screen starts; undefined while loading, null while off. */
export function useFitnessHome() {
  const on = useFitnessTestsOn();
  const { profile } = useAuth();
  const approved = profile?.status === 'approved';
  const [home, setHome] = useState<FitnessHome | null | undefined>(undefined);
  const load = useCallback(async () => {
    if (!on || !approved) {
      setHome(null);
      return;
    }
    const { data } = await supabase.rpc('fitness_home');
    setHome((data as FitnessHome | null) ?? null);
  }, [on, approved]);
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );
  return { home, reloadHome: load };
}

/** The club's tests in use. */
export function useFitnessTests() {
  const on = useFitnessTestsOn();
  const [tests, setTests] = useState<FitnessTest[]>([]);
  const load = useCallback(async () => {
    if (!on) return;
    const { data } = await supabase.rpc('fitness_tests_in_use');
    setTests((data as FitnessTest[] | null) ?? []);
  }, [on]);
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );
  return tests;
}

/** One athlete's page; undefined while loading, null if the member may not see it. */
export function useAthleteFitness(athleteId: string | undefined) {
  const on = useFitnessTestsOn();
  const [page, setPage] = useState<AthleteFitness | null | undefined>(undefined);
  const load = useCallback(async () => {
    if (!on || !athleteId) {
      setPage(null);
      return;
    }
    const { data } = await supabase.rpc('fitness_athlete_page', { p_athlete_id: athleteId });
    setPage((data as AthleteFitness | null) ?? null);
  }, [on, athleteId]);
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );
  return { page, reloadPage: load };
}

/**
 * The club's open records; undefined while loading. Members under 18 never
 * get any (the route guard and `club_records` both say so).
 */
export function useClubRecords() {
  const recordsOn = useFeature('clubRecords');
  const testsOn = useFitnessTestsOn();
  const on = recordsOn && testsOn;
  const [records, setRecords] = useState<ClubRecord[] | undefined>(undefined);
  const load = useCallback(async () => {
    if (!on) {
      setRecords([]);
      return;
    }
    const { data } = await supabase.rpc('club_records');
    setRecords((data as ClubRecord[] | null) ?? []);
  }, [on]);
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );
  return { records, reloadRecords: load };
}
