import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useAuth } from '@/lib/auth';
import { useFeature } from '@/lib/club';
import { hasRole } from '@/lib/roles';
import { supabase } from '@/lib/supabase';

/**
 * The club milestones wall (docs/specs/milestones.md). HQ suggests games,
 * years, adults' new club records and adults' reached goals, an admin approves
 * each one, and only then does it show. A child's
 * milestone shows on the whole wall only with a parent's yes, by first name
 * and last initial. Everyone who sees the wall sees the same list. The
 * database decides who sees what (`milestone_wall`).
 */

/** record: a new open club record (adults only); goal: an adult reached a coach-set goal. */
export type MilestoneKind = 'games' | 'years' | 'record' | 'goal' | 'custom';

/** A milestone on the wall, as the signed-in member may see it. */
export type Milestone = {
  id: string;
  /** A child's first name and last initial ("Jordan S."); an adult's name. */
  member_name: string;
  is_child: boolean;
  is_me: boolean;
  kind: MilestoneKind;
  value: number | null;
  team_name: string | null;
  title: string;
  /** "2026-12-06" style. */
  achieved_on: string;
};

/** A milestone HQ suggests, for an admin to approve, change or leave. */
export type MilestoneSuggestion = {
  profile_id: string;
  member_name: string;
  is_child: boolean;
  kind: Exclude<MilestoneKind, 'custom'>;
  value: number | null;
  team_id: string | null;
  team_name: string | null;
  title: string;
  achieved_on: string;
  /** How HQ counted it, for the admin to check. */
  how: string;
  /** False while a child's parent hasn't said yes: approved, it waits for them. */
  consent: boolean;
};

/** A milestone on the wall, as admins look after it. */
export type AdminMilestone = {
  id: string;
  profile_id: string;
  member_name: string;
  is_child: boolean;
  kind: MilestoneKind;
  value: number | null;
  team_name: string | null;
  title: string;
  achieved_on: string;
  /** False when a child's parent hasn't said yes, or an adult left the wall. */
  showing: boolean;
  decided_by_name: string | null;
};

/** What an admin has entered for a member's milestones. */
export type MilestoneDetails = {
  club_since_year: number | null;
  games_before_hq: number;
  milestones_off: boolean;
};

/** Games milestones come every 50 games, years milestones every 5 years. */
export const GAMES_STEP = 50;
export const YEARS_STEP = 5;

/** The longest a milestone's words may be. */
export const TITLE_MAX = 120;

/** How many milestones the card on a tab names. */
export const CARD_COUNT = 3;

/** The latest milestone mark a count has reached, or null before the first. */
export function markReached(count: number, step: number) {
  if (!Number.isFinite(count) || count < step) return null;
  return Math.floor(count / step) * step;
}

/** The short label on a milestone's badge: "100", "10 yrs", or a star. */
export function badgeLabel(m: Pick<Milestone, 'kind' | 'value'>) {
  if (m.kind === 'games') return String(m.value ?? '');
  if (m.kind === 'years') return `${m.value ?? ''} yrs`;
  if (m.kind === 'record') return 'Record';
  if (m.kind === 'goal') return 'Goal';
  return '★';
}

/** The words a suggestion starts with, if the admin doesn't change them. */
export function suggestedTitle(kind: MilestoneKind, value: number | null) {
  if (kind === 'games') return `${value} games for the club`;
  if (kind === 'years') return `${value} years with the club`;
  return '';
}

/**
 * How a child's name shows on the wall: their first name and the first letter
 * of their surname, "Jordan S." (the database's `milestone_name` does the
 * same). One word shows alone.
 */
export function childWallName(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'Athlete';
  if (words.length === 1) return words[0];
  return `${words[0]} ${words[words.length - 1][0].toUpperCase()}.`;
}

/** A milestone's words, checked: a reason it can't be saved, or null when it can. */
export function titleProblem(title: string) {
  const words = title.trim();
  if (words.length === 0) return 'Say what the milestone is.';
  if (words.length > TITLE_MAX) return `Keep it to ${TITLE_MAX} characters.`;
  return null;
}

/** Whether a day ("2026-12-06") is a day a milestone can be on: not in the future. */
export function dayProblem(day: string, today: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(Date.parse(`${day}T00:00:00Z`))) {
    return 'Choose a day.';
  }
  if (day > today) return 'Choose a day that isn’t in the future.';
  if (day < '1900-01-01') return 'Choose a day from 1900 on.';
  return null;
}

/** An admin's entry for "With the club since": a year, or blank for not known. */
export function yearProblem(text: string, thisYear: number) {
  const value = text.trim();
  if (value === '') return null;
  if (!/^\d{4}$/.test(value)) return 'Enter a year, like 2016.';
  const year = Number(value);
  if (year < 1900 || year > thisYear) return `Enter a year from 1900 to ${thisYear}.`;
  return null;
}

/** An admin's entry for "Games before HQ": a whole number from 0 to 2000. */
export function gamesProblem(text: string) {
  const value = text.trim();
  if (value === '') return null;
  if (!/^\d+$/.test(value) || Number(value) > 2000) return 'Enter a number from 0 to 2000.';
  return null;
}

/** The wall split for its two tabs: the last 12 months, and earlier. */
export function splitByYear(milestones: Milestone[], today: string) {
  const year = Number(today.slice(0, 4)) - 1;
  const cut = `${year}${today.slice(4)}`;
  return {
    recent: milestones.filter((m) => m.achieved_on > cut),
    earlier: milestones.filter((m) => m.achieved_on <= cut),
  };
}

/** One line for the card on a tab: who and what, newest first. */
export function cardLine(milestones: Milestone[]) {
  if (milestones.length === 0) return 'Nothing to celebrate yet';
  const [newest] = milestones;
  return `${newest.member_name}: ${newest.title}`;
}

/** A suggestion's key, so the screen can tell them apart. */
export const suggestionKey = (s: MilestoneSuggestion) =>
  `${s.profile_id}:${s.kind}:${s.value ?? ''}:${(s.team_name ?? '').toLowerCase()}`;

/** The milestones the signed-in member may see, newest first. */
export function useMilestoneWall() {
  const on = useFeature('milestones');
  const { profile } = useAuth();
  const approved = profile?.status === 'approved';
  const [milestones, setMilestones] = useState<Milestone[] | null>(null);
  const load = useCallback(async () => {
    if (!on || !approved) {
      setMilestones([]);
      return;
    }
    const { data } = await supabase.rpc('milestone_wall');
    setMilestones((data as Milestone[] | null) ?? []);
  }, [on, approved]);
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );
  return { milestones, reloadMilestones: load };
}

/** Whether the signed-in member is an admin, who approves milestones. */
export function useApprovesMilestones() {
  const { profile } = useAuth();
  const on = useFeature('milestones');
  return on && profile?.status === 'approved' && hasRole(profile, 'admin');
}

/** The milestones HQ suggests, for an admin. Empty for everyone else. */
export function useMilestoneSuggestions() {
  const approves = useApprovesMilestones();
  const [suggestions, setSuggestions] = useState<MilestoneSuggestion[]>([]);
  const load = useCallback(async () => {
    if (!approves) {
      setSuggestions([]);
      return;
    }
    const { data } = await supabase.rpc('admin_milestone_suggestions');
    setSuggestions((data as MilestoneSuggestion[] | null) ?? []);
  }, [approves]);
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );
  return { suggestions, reloadSuggestions: load };
}

/**
 * An adult's own choice to be on the milestones wall or not. Saves as soon as
 * it changes; a refused change is put back. Null while loading.
 */
export function useMyMilestonesOff() {
  const on = useFeature('milestones');
  const [off, setOff] = useState<boolean | null>(null);
  const load = useCallback(async () => {
    if (!on) return;
    const { data } = await supabase.rpc('my_milestones_off');
    setOff(data === true);
  }, [on]);
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );
  async function save(next: boolean) {
    const before = off;
    setOff(next);
    const { error } = await supabase.rpc('set_my_milestones_off', { p_off: next });
    if (error) {
      setOff(before);
      throw new Error(error.message);
    }
  }
  return { off, save };
}
