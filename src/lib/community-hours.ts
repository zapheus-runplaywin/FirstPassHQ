import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useAuth } from '@/lib/auth';
import { useClub } from '@/lib/club';
import { supabase } from '@/lib/supabase';

/**
 * Community hours (docs/specs/community-hours.md): each athlete has a target
 * of hours for the season, plus any extra hours an admin gives them. Athletes
 * log hours they did (a verified parent logs for a child under 18), and the
 * committee and admins approve them or send them back with a reason.
 *
 * The database decides who may read and do what; this file loads what the
 * screens show and holds the words they use.
 */

export type CommunityHoursStatus = 'pending' | 'approved' | 'returned' | 'withdrawn';

/** The member's own hours this season, or a child's. */
export type CommunityHoursPerson = {
  profile_id: string;
  full_name: string;
  relation: 'self' | 'guardian';
  target_hours: number;
  extra_hours: number;
  approved_hours: number;
  pending_hours: number;
  /** Logs the committee sent back, still to fix or withdraw. */
  returned_count: number;
};

/** What the tabs and the Community hours screen need. */
export type CommunityHoursHome = {
  season: number;
  target_hours: number;
  /** What the club calls extra hours, such as "AUSTEAM". */
  extra_label: string;
  /** False until an admin has set a target. */
  target_set: boolean;
  people: CommunityHoursPerson[];
  can_approve: boolean;
  /** Logs waiting for this member to approve. */
  to_approve: number;
  /** Sees athletes' totals: the committee, admins, coaches and managers. */
  sees_athletes: boolean;
  /** Sets the target and extra hours: admins. */
  can_set: boolean;
  /**
   * The reminder an admin sent, for each of the member's own people with
   * hours left to log (no name for the member). Missing on an older database.
   */
  reminders?: CommunityHoursReminded[];
  /** What waits for the member among the opportunities. Missing on an older database. */
  opportunities?: CommunityOpportunitiesWaiting;
  /** Who community hours apply to (CH-22). Missing on an older database: athletes. */
  applies_to?: CommunityHoursRole[];
};

/** The roles an admin can choose community hours to apply to (CH-22). */
export const COMMUNITY_HOURS_ROLES = [
  { value: 'athlete', label: 'Athletes' },
  { value: 'coach', label: 'Coaches' },
  { value: 'manager', label: 'Managers' },
] as const;

export type CommunityHoursRole = (typeof COMMUNITY_HOURS_ROLES)[number]['value'];

/** Who community hours apply to, athletes only until an admin chooses. */
export function appliesTo(home: Pick<CommunityHoursHome, 'applies_to'> | null | undefined) {
  const chosen = (home?.applies_to ?? []).filter((r) =>
    COMMUNITY_HOURS_ROLES.some((c) => c.value === r),
  );
  return chosen.length > 0 ? chosen : (['athlete'] as CommunityHoursRole[]);
}

/** Whether community hours apply to athletes only, as they did before CH-22. */
export function athletesOnly(home: Pick<CommunityHoursHome, 'applies_to'> | null | undefined) {
  const roles = appliesTo(home);
  return roles.length === 1 && roles[0] === 'athlete';
}

/** Such as "athletes", "athletes and coaches" or "athletes, coaches and managers". */
export function appliesToLabel(home: Pick<CommunityHoursHome, 'applies_to'> | null | undefined) {
  const names = COMMUNITY_HOURS_ROLES.filter((c) => appliesTo(home).includes(c.value)).map((c) =>
    c.label.toLowerCase(),
  );
  if (names.length <= 1) return names[0] ?? 'athletes';
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/**
 * What to call the people with community hours: "athlete" while they apply
 * to athletes only, as before, and "member" once coaches or managers have them.
 */
export function hoursNoun(
  home: Pick<CommunityHoursHome, 'applies_to'> | null | undefined,
  count: 'one' | 'many' = 'many',
) {
  if (athletesOnly(home)) return count === 'one' ? 'athlete' : 'athletes';
  return count === 'one' ? 'member' : 'members';
}

/** Opportunities that need the member, for the to-do list and the tab. */
export type CommunityOpportunitiesWaiting = {
  /** A child's sign-ups waiting for this parent's yes or no. */
  asks: { signup_id: string; opportunity_id: string; full_name: string }[];
  /** Finished opportunities where this member still says who came. */
  came: string[];
  /**
   * Places that opened from a waiting list for the member (no name) or their
   * child, since they last opened the list. Missing on an older database.
   */
  places?: { signup_id: string; opportunity_id: string; full_name: string | null }[];
  /** Opportunities posted since the member last opened the list. */
  new_count: number;
  newest_id: string | null;
};

/** Hours an admin added to or took away from an athlete's season by hand. */
export type CommunityHoursAdjustment = {
  id: string;
  season: number;
  /** Above zero: added. Below zero: taken away. */
  hours: number;
  reason: string;
  adjusted_by_name: string | null;
  adjusted_on: string;
  /** For an admin, never on their own hours or their own child's. */
  can_remove: boolean;
};

/** Such as "2.5 hours added" or "1 hour taken away". */
export function adjustmentLabel(hours: number) {
  const n = Math.abs(Number(hours) || 0);
  return `${hoursLabel(n)} ${Number(hours) < 0 ? 'taken away' : 'added'}`;
}

/** One person a reminder is showing for, and the hours they have left to log. */
export type CommunityHoursReminded = {
  reminder_id: string;
  profile_id: string;
  full_name: string | null;
  hours: number;
};

/** The reminder as an admin reads it: `id` is null while none is showing. */
export type CommunityHoursReminder = {
  id: string | null;
  ends_on: string | null;
  sent_on: string | null;
  sent_by_name: string | null;
  /** Athletes with hours left to log: who has, or would get, the to-do. */
  athletes: number;
};

/** How long a reminder can show for. */
export const REMINDER_DAYS = [
  { value: 7, label: '1 week' },
  { value: 14, label: '2 weeks' },
  { value: 28, label: '4 weeks' },
] as const;

/** One log of hours, as the athlete, their parent or the committee reads it. */
export type CommunityHoursEntry = {
  id: string;
  season: number;
  done_on: string;
  hours: number;
  what: string;
  status: CommunityHoursStatus;
  /** Who logged it, when it wasn't the athlete. */
  logged_by_name: string | null;
  created_at: string;
  decided_by_name: string | null;
  decided_at: string | null;
  /** Why it was sent back. */
  decision_note: string | null;
  can_change: boolean;
};

/** A log waiting for the committee or an admin. */
export type CommunityHoursToApprove = {
  id: string;
  profile_id: string;
  full_name: string;
  is_child: boolean;
  done_on: string;
  hours: number;
  what: string;
  logged_by_name: string | null;
  created_at: string;
};

/** One athlete's totals, for the committee, admins, coaches and managers. */
export type CommunityHoursProgress = {
  profile_id: string;
  full_name: string;
  is_child: boolean;
  /** Their squad and team, such as "Open Squad, Open A". */
  groups: string | null;
  target_hours: number;
  extra_hours: number;
  approved_hours: number;
  pending_hours: number;
};

type Totals = Pick<
  CommunityHoursPerson,
  'target_hours' | 'extra_hours' | 'approved_hours' | 'pending_hours'
>;

/** The longest "what you did" can be, the same as the database's. */
export const WHAT_MAX = 300;

/** Such as "1 hour", "1.5 hours" or "0 hours". */
export function hoursLabel(hours: number) {
  const n = Number(hours) || 0;
  return `${formatHours(n)} ${n === 1 ? 'hour' : 'hours'}`;
}

/** Such as "4" or "2.5": never "4.0". */
export function formatHours(hours: number) {
  return String(Math.round((Number(hours) || 0) * 2) / 2);
}

/** Everything the athlete is aiming for: the club's target and their extra hours. */
export function goalHours(p: Totals) {
  return Number(p.target_hours) + Number(p.extra_hours);
}

/** Approved hours still to do; never below zero. */
export function hoursToDo(p: Totals) {
  return Math.max(0, goalHours(p) - Number(p.approved_hours));
}

/** Whether the athlete has reached a target that is more than nothing. */
export function targetReached(p: Totals) {
  return goalHours(p) > 0 && Number(p.approved_hours) >= goalHours(p);
}

/** How full the progress bar is, from 0 to 1. */
export function progressFraction(p: Totals) {
  const goal = goalHours(p);
  if (goal <= 0) return 0;
  return Math.min(1, Math.max(0, Number(p.approved_hours) / goal));
}

/** The headline, such as "2.5 of 6 hours", or "2.5 hours" when there's no target. */
export function progressHeadline(p: Totals) {
  const goal = goalHours(p);
  return goal > 0
    ? `${formatHours(p.approved_hours)} of ${hoursLabel(goal)}`
    : hoursLabel(p.approved_hours);
}

/** Such as "Target 4 hours + 2 AUSTEAM", or null when there's no target. */
export function targetLine(p: Totals, extraLabel: string) {
  if (goalHours(p) <= 0) return null;
  const target = `Target ${hoursLabel(p.target_hours)}`;
  return Number(p.extra_hours) > 0
    ? `${target} + ${formatHours(p.extra_hours)} ${extraLabel}`
    : target;
}

/** Such as "3.5 to do this season · 1 hour waiting for approval". */
export function progressLine(p: Totals) {
  const parts: string[] = [];
  if (goalHours(p) > 0 && !targetReached(p)) parts.push(`${formatHours(hoursToDo(p))} to do this season`);
  if (Number(p.pending_hours) > 0) parts.push(`${hoursLabel(p.pending_hours)} waiting for approval`);
  return parts.join(' · ');
}

/** What the card on the tabs says. */
export function communityHoursLabel(home: CommunityHoursHome | null) {
  if (!home) return '';
  const parts: string[] = [];
  const own = home.people.find((p) => p.relation === 'self');
  if (own) parts.push(progressHeadline(own));
  const children = home.people.filter((p) => p.relation === 'guardian');
  if (children.length > 0 && !own) {
    parts.push(children.length === 1 ? `${children[0].full_name}’s hours` : 'Your children’s hours');
  }
  const returned = home.people.reduce((n, p) => n + p.returned_count, 0);
  if (returned > 0) parts.push(`${returned} sent back`);
  if (home.to_approve > 0) parts.push(`${home.to_approve} to approve`);
  if (parts.length === 0) {
    if (!home.sees_athletes) return 'Hours this season';
    return athletesOnly(home) || !home.can_approve
      ? 'Athletes’ hours this season'
      : 'Members’ hours this season';
  }
  return parts.join(' · ');
}

/** How a log's status reads, and whether it needs the member. */
export function statusText(entry: Pick<CommunityHoursEntry, 'status' | 'decided_by_name'>): {
  text: string;
  tone: 'quiet' | 'attention' | 'done';
} {
  switch (entry.status) {
    case 'approved':
      return {
        text: entry.decided_by_name ? `Approved by ${entry.decided_by_name}` : 'Approved',
        tone: 'done',
      };
    case 'returned':
      return { text: 'Sent back', tone: 'attention' };
    case 'withdrawn':
      return { text: 'Withdrawn', tone: 'quiet' };
    default:
      return { text: 'Waiting for approval', tone: 'quiet' };
  }
}

/**
 * Hours as typed, such as "1.5" or "1,5": a number in half hours between the
 * least and most allowed, or null.
 */
export function parseHours(text: string, { min = 0.5, max = 24 } = {}): number | null {
  const cleaned = text.trim().replace(',', '.');
  if (!/^\d{1,3}(\.\d)?$/.test(cleaned)) return null;
  const n = Number(cleaned);
  if (!Number.isFinite(n) || n < min || n > max || (n * 2) % 1 !== 0) return null;
  return n;
}

/** Whether the club has Community hours on and the member is approved. */
export function useCommunityHoursOn() {
  const { profile } = useAuth();
  const { features } = useClub();
  return features.communityHours && profile?.status === 'approved';
}

/** The member's community hours summary, loaded each time the screen shows. */
export function useCommunityHoursHome() {
  const on = useCommunityHoursOn();
  const [home, setHome] = useState<CommunityHoursHome | null | undefined>(undefined);

  const load = useCallback(async () => {
    if (!on) return;
    const { data } = await supabase.rpc('community_hours_home');
    setHome((data as CommunityHoursHome | null) ?? null);
  }, [on]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return {
    /** Undefined while loading; null when the club has it off for the member. */
    communityHours: on ? home : null,
    reloadCommunityHours: load,
  };
}

export async function fetchCommunityHourEntries(profileId: string) {
  const { data, error } = await supabase.rpc('community_hour_entries_of', {
    p_profile_id: profileId,
  });
  if (error) throw error;
  return (data as CommunityHoursEntry[] | null) ?? [];
}

export async function fetchCommunityHoursToApprove() {
  const { data, error } = await supabase.rpc('community_hours_to_approve');
  if (error) throw error;
  return (data as CommunityHoursToApprove[] | null) ?? [];
}

export async function fetchCommunityHoursProgress() {
  const { data, error } = await supabase.rpc('community_hours_progress');
  if (error) throw error;
  return (data as CommunityHoursProgress[] | null) ?? [];
}

/** Each of these returns what went wrong, or null when it saved. */
export async function logCommunityHours(
  profileId: string,
  doneOn: string,
  hours: number,
  what: string,
) {
  const { error } = await supabase.rpc('log_community_hours', {
    p_profile_id: profileId,
    p_done_on: doneOn,
    p_hours: hours,
    p_what: what,
  });
  return error?.message ?? null;
}

export async function changeCommunityHours(id: string, doneOn: string, hours: number, what: string) {
  const { error } = await supabase.rpc('change_community_hours', {
    p_id: id,
    p_done_on: doneOn,
    p_hours: hours,
    p_what: what,
  });
  return error?.message ?? null;
}

export async function withdrawCommunityHours(id: string) {
  const { error } = await supabase.rpc('withdraw_community_hours', { p_id: id });
  return error?.message ?? null;
}

export async function decideCommunityHours(id: string, approve: boolean, note?: string) {
  const { error } = await supabase.rpc('decide_community_hours', {
    p_id: id,
    p_approve: approve,
    p_note: note ?? null,
  });
  return error?.message ?? null;
}

export async function setCommunityHoursTarget(hours: number, extraLabel: string) {
  const { error } = await supabase.rpc('admin_set_community_hours_target', {
    p_hours: hours,
    p_extra_label: extraLabel,
  });
  return error?.message ?? null;
}

/** Who community hours apply to: admins, any of athletes, coaches and managers (CH-22). */
export async function setCommunityHoursRoles(roles: CommunityHoursRole[]) {
  const { error } = await supabase.rpc('admin_set_community_hours_roles', { p_roles: roles });
  return error?.message ?? null;
}

/** An athlete's adjustments, for whoever reads their logs. Empty on an older database. */
export async function fetchCommunityHourAdjustments(profileId: string) {
  const { data, error } = await supabase.rpc('community_hour_adjustments_of', {
    p_profile_id: profileId,
  });
  if (error) return [];
  return (data as CommunityHoursAdjustment[] | null) ?? [];
}

/** Adds hours (above zero) or takes them away (below zero), with a reason. */
export async function adjustCommunityHours(profileId: string, hours: number, reason: string) {
  const { error } = await supabase.rpc('admin_adjust_community_hours', {
    p_profile_id: profileId,
    p_hours: hours,
    p_reason: reason,
  });
  return error?.message ?? null;
}

export async function removeCommunityHoursAdjustment(id: string) {
  const { error } = await supabase.rpc('admin_remove_community_hours_adjustment', { p_id: id });
  return error?.message ?? null;
}

/** The reminder card's figures. Null for everyone but admins. */
export async function fetchCommunityHoursReminder() {
  const { data, error } = await supabase.rpc('community_hours_reminder');
  if (error) throw error;
  return (data as CommunityHoursReminder | null) ?? null;
}

export async function sendCommunityHoursReminder(days: number) {
  const { error } = await supabase.rpc('admin_send_community_hours_reminder', { p_days: days });
  return error?.message ?? null;
}

export async function stopCommunityHoursReminder() {
  const { error } = await supabase.rpc('admin_stop_community_hours_reminder');
  return error?.message ?? null;
}

export async function setExtraCommunityHours(profileId: string, hours: number) {
  const { error } = await supabase.rpc('admin_set_extra_community_hours', {
    p_profile_id: profileId,
    p_hours: hours,
  });
  return error?.message ?? null;
}
