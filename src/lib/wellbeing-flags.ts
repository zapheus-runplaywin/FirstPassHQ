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

/**
 * The roles adults' wellbeing flags can go to (Administration > Club
 * options), any number of them (Matt, 8 December 2026).
 */
export type AdultFlagRole =
  | 'physios'
  | 'cso'
  | 'head_coach'
  | 'manager'
  | 'complaints_manager'
  | 'committee_member'
  | 'admins';

/**
 * Where the club sends wellbeing flags. Under 18s' flags always go to the
 * Child Safety Officer; `includeUnder18` also sends them to the roles chosen
 * for adults, except the team manager and the named committee member.
 */
export type WellbeingFlagRoutes = {
  adultRoles: AdultFlagRole[];
  /** The committee member named, when that role is chosen. */
  committeeMember: string | null;
  includeUnder18: boolean;
};

/** The club's choice before an admin changes it. */
export const DEFAULT_FLAG_ROUTES: WellbeingFlagRoutes = {
  adultRoles: ['physios'],
  committeeMember: null,
  includeUnder18: false,
};

/** The roles, in the order the screen lists them (and the database keeps them). */
export const ADULT_FLAG_ROLES: { value: AdultFlagRole; label: string }[] = [
  { value: 'physios', label: 'Their physios' },
  { value: 'cso', label: 'Child Safety Officer' },
  { value: 'head_coach', label: 'Team head coach' },
  { value: 'manager', label: 'Team manager' },
  { value: 'complaints_manager', label: 'Complaints Manager' },
  { value: 'committee_member', label: 'A committee member' },
  { value: 'admins', label: 'Admins' },
];

/** Roles that never get a child's flags, even with Include under 18s ticked. */
export const NEVER_UNDER_18: AdultFlagRole[] = ['manager', 'committee_member'];

const isRole = (value: unknown): value is AdultFlagRole =>
  ADULT_FLAG_ROLES.some((r) => r.value === value);

/** The old three choices, as apps before 8 December 2026 saved them. */
const OLD_CHOICES: Record<string, AdultFlagRole[]> = {
  physios: ['physios'],
  cso: ['cso'],
  cso_and_physios: ['physios', 'cso'],
};

/** In the screen's order, once each. */
function inOrder(roles: AdultFlagRole[]): AdultFlagRole[] {
  return ADULT_FLAG_ROLES.map((r) => r.value).filter((r) => roles.includes(r));
}

/** The routes as wellbeing_flag_routes() returns them, or the defaults. */
export function readFlagRoutes(data: unknown): WellbeingFlagRoutes {
  const row = (data ?? {}) as {
    adult_roles?: unknown;
    adults?: unknown;
    committee_member?: unknown;
    include_under_18?: unknown;
  };
  const listed = Array.isArray(row.adult_roles) ? row.adult_roles.filter(isRole) : [];
  const adultRoles =
    listed.length > 0
      ? inOrder(listed)
      : typeof row.adults === 'string' && OLD_CHOICES[row.adults]
        ? OLD_CHOICES[row.adults]
        : DEFAULT_FLAG_ROUTES.adultRoles;
  return {
    adultRoles,
    committeeMember:
      adultRoles.includes('committee_member') && typeof row.committee_member === 'string'
        ? row.committee_member
        : null,
    includeUnder18: row.include_under_18 === true,
  };
}

/**
 * The routes with one role switched on or off. The last role chosen can't be
 * switched off (null): someone always gets adults' flags. Switching the
 * committee member off forgets who was named.
 */
export function toggleFlagRole(
  routes: WellbeingFlagRoutes,
  role: AdultFlagRole,
): WellbeingFlagRoutes | null {
  const on = routes.adultRoles.includes(role);
  if (on && routes.adultRoles.length === 1) return null;
  const adultRoles = on
    ? routes.adultRoles.filter((r) => r !== role)
    : inOrder([...routes.adultRoles, role]);
  return {
    ...routes,
    adultRoles,
    committeeMember: adultRoles.includes('committee_member') ? routes.committeeMember : null,
  };
}

/** The roles chosen for adults that a child's flags also go to when ticked. */
export function under18Roles(routes: WellbeingFlagRoutes): AdultFlagRole[] {
  return routes.adultRoles.filter((r) => r !== 'cso' && !NEVER_UNDER_18.includes(r));
}

/** Whether ticking Include under 18s would send a child's flags to anyone more. */
export function includeUnder18Adds(routes: WellbeingFlagRoutes) {
  return under18Roles(routes).length > 0;
}

/** Whether physios get anyone's flags under these routes. */
export function physiosGetFlags(routes: WellbeingFlagRoutes) {
  return routes.adultRoles.includes('physios');
}

/** One role in words, as the sentences below use it. */
const ROLE_WORDS: Record<AdultFlagRole, string> = {
  physios: 'their physios',
  cso: 'the Child Safety Officer',
  head_coach: 'their team’s head coach',
  manager: 'their team’s manager',
  complaints_manager: 'the Complaints Manager',
  committee_member: 'a committee member',
  admins: 'admins with a check',
};

/** A list in words: "a, b and c". */
function listWords(words: string[]) {
  return words.length <= 1
    ? (words[0] ?? '')
    : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Who gets adults' flags, in words, naming the committee member if known. */
export function adultFlagsGoTo(routes: WellbeingFlagRoutes, committeeName?: string | null) {
  const words = routes.adultRoles.map((r) =>
    r === 'committee_member' ? (committeeName ?? 'a committee member') : ROLE_WORDS[r],
  );
  const fallback = routes.adultRoles.includes('cso')
    ? ''
    : ' If none of them can act for an athlete, the Child Safety Officer.';
  const physios = routes.adultRoles.includes('physios')
    ? ' Their physios are the physios in their squads and teams, and the Head Physio.'
    : '';
  return `${capital(listWords(words))}.${physios}${fallback}`;
}

/** Who gets under 18s' flags, in words. */
export function under18FlagsGoTo(routes: WellbeingFlagRoutes) {
  const extra = routes.includeUnder18 ? under18Roles(routes).map((r) => ROLE_WORDS[r]) : [];
  return `${capital(listWords([ROLE_WORDS.cso, ...extra]))}.`;
}
