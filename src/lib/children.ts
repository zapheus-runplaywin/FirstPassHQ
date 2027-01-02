/**
 * A parent or guardian's children: who they are, what each child's card in
 * Family says, and the things a parent opens for one child (src/app/child/[id].tsx).
 *
 * Nothing here decides what a parent may see. Each screen a link opens keeps
 * its own rule, in the app and in the database; this only gathers the links
 * for one child in one place.
 */
import { useFocusEffect, type Href } from 'expo-router';
import { useCallback, useState } from 'react';

import type { IconName } from '@/components/icon';
import { attendanceCountLabel, CARD_ATTENDANCE_WEEKS } from '@/lib/attendance';
import { progressHeadline, type CommunityHoursPerson } from '@/lib/community-hours';
import { asksCheckIns, type ChildConsent, consentTodoDetail, needsConsent } from '@/lib/consents';
import type { CalendarEvent } from '@/lib/calendar';
import { consentSummary } from '@/lib/home-labels';
import { formatDateString, injuriesSummary } from '@/lib/injuries';
import type { MedicalReview } from '@/lib/medical';
import { weekCount, type RehabPerson } from '@/lib/rehab';
import { supabase } from '@/lib/supabase';
import { nextForAthlete, nextLabel } from '@/lib/today';
import type { Injury } from '@/lib/types';

/** A child a parent or guardian looks after, with the consents in force for them. */
export type MyChild = {
  id: string;
  name: string;
  data: boolean;
  health: boolean;
  canConsent: boolean;
  checkInsOn: boolean;
  needsConsent: boolean;
  consentDetail: string;
};

export function toMyChild(a: ChildConsent): MyChild {
  return {
    id: a.athlete_id,
    name: a.full_name ?? 'Unnamed athlete',
    data: a.data,
    health: a.health,
    canConsent: a.can_consent,
    checkInsOn: asksCheckIns(a),
    needsConsent: needsConsent(a),
    consentDetail: consentTodoDetail(a),
  };
}

/**
 * The children under 18 the member is a parent or guardian of, and how many
 * changes each has had since they last looked. The database answers for the
 * caller only, so anyone else gets nobody.
 */
export function useMyChildren(enabled: boolean) {
  const [children, setChildren] = useState<MyChild[]>([]);
  const [activityNew, setActivityNew] = useState<Record<string, number>>({});
  const [loaded, setLoaded] = useState(false);

  const reloadChildren = useCallback(async () => {
    if (!enabled) return;
    const [{ data }, activity] = await Promise.all([
      supabase.rpc('my_child_consents'),
      supabase.rpc('child_activity_new'),
    ]);
    const counts: Record<string, number> = {};
    for (const row of (activity.data as { athlete_id: string; new_count: number }[] | null) ?? []) {
      counts[row.athlete_id] = row.new_count;
    }
    setActivityNew(counts);
    setChildren(((data as ChildConsent[] | null) ?? []).map(toMyChild));
    setLoaded(true);
  }, [enabled]);

  useFocusEffect(
    useCallback(() => {
      reloadChildren();
    }, [reloadChildren]),
  );

  return { children, activityNew, loaded, reloadChildren };
}

/** What the app already knows about a child that their parent may see. */
export type ChildFacts = {
  /** Changes around the child since their parent last looked. */
  newActivity: number;
  /** Current injuries the parent can see, for any of their children. */
  injuries: Pick<Injury, 'athlete_id' | 'waiting_for_me'>[];
  /** Medical details that need adding or their yearly check, for any of their children. */
  medicalReviews: Pick<MedicalReview, 'athlete_id' | 'status' | 'due_on'>[];
  /** This child's sessions in the last four weeks, on their own page. */
  attendance?: { present: boolean }[] | null;
  /**
   * The community hours the parent sees (community_hours_home's people), on
   * the child's own page; the link shows only for a child listed there.
   */
  communityHours?: CommunityHoursPerson[];
  /** The exercises running for the parent's children (rehab_home's people), on the child's own page. */
  rehab?: RehabPerson[];
};

export type ChildStatusLine = {
  key: 'consent' | 'injuries' | 'medical' | 'changes';
  text: string;
  /** Something for the parent to do or look at, shown in the club's colour. */
  attention: boolean;
};

function medicalLine(review: Pick<MedicalReview, 'status' | 'due_on'>) {
  return review.status === 'missing' || !review.due_on
    ? 'Medical details to add'
    : `Medical details to check by ${formatDateString(review.due_on)}`;
}

export function changesLabel(count: number) {
  return count === 1 ? '1 change since you last looked' : `${count} changes since you last looked`;
}

/**
 * What a child's card in Family asks the parent to do or look at, under how
 * the child is going: a consent still to give, a current injury, medical
 * details to add or check, and changes since they last looked. Consent already
 * chosen says nothing here; it stays on the child's own page.
 */
export function childStatus(child: MyChild, facts: ChildFacts): ChildStatusLine[] {
  const lines: ChildStatusLine[] = [];
  if (child.needsConsent) {
    lines.push({ key: 'consent', text: child.consentDetail, attention: true });
  } else if (!child.canConsent && !child.data && !child.health) {
    lines.push({ key: 'consent', text: consentSummary(child), attention: false });
  }
  const injuries = facts.injuries.filter((i) => i.athlete_id === child.id);
  if (injuries.length > 0) {
    lines.push({ key: 'injuries', text: injuriesSummary(injuries), attention: true });
  }
  const review = facts.medicalReviews.find((r) => r.athlete_id === child.id);
  if (review) lines.push({ key: 'medical', text: medicalLine(review), attention: true });
  if (facts.newActivity > 0) {
    lines.push({ key: 'changes', text: changesLabel(facts.newActivity), attention: true });
  }
  return lines;
}

/** How many days a card's "Checked in" counts, today included. */
export const CHECKED_IN_DAYS = 7;

/** What the app has loaded about how one child is going (src/lib/use-children-week.ts). */
export type ChildWeek = {
  /** The squads and teams the child is in. Null when they couldn't be read. */
  teamIds: string[] | null;
  /** Their sessions in the last four weeks. Null when they couldn't be read. */
  attendance: { present: boolean }[] | null;
  /**
   * The days they checked in, over the last four weeks. Only the days: a
   * parent is never told here how a day went (docs/specs/child-safety.md).
   */
  checkInDays: string[] | null;
};

/** One line of how a child is going: "Attendance, 4 weeks" and "11 of 12 sessions". */
export type ChildWeekLine = {
  key: 'next' | 'attendance' | 'checkIns' | 'injuries';
  label: string;
  /** Null while it loads: the line keeps its place, so nothing under it moves. */
  value: string | null;
};

/**
 * How a child is going, for the top of their card in Family: what's next,
 * attendance, how many days they checked in, and that they have no current
 * injury (one they have is a line to look at, in childStatus). A line is left
 * out with nothing to say: a feature that's off, no sessions yet, or a child
 * who hasn't checked in for four weeks, such as one who doesn't use the app.
 */
export function childWeekLines(
  child: MyChild,
  week: ChildWeek | undefined,
  {
    features,
    events,
    injuries,
    now,
    since,
  }: {
    features: { attendance: boolean; checkIns: boolean };
    /** The calendar's events, soonest first, or null until they load. */
    events: CalendarEvent[] | null;
    /** The child's current injuries, or null while unknown or switched off. */
    injuries: Pick<Injury, 'athlete_id'>[] | null;
    now: Date;
    /** The first of the days "Checked in" counts, such as "2026-12-16". */
    since: string;
  },
): ChildWeekLine[] {
  const lines: ChildWeekLine[] = [];
  if (!week || !events) {
    lines.push({ key: 'next', label: 'Next', value: null });
  } else if (week.teamIds) {
    const next = nextForAthlete(events, week.teamIds, now);
    const value = next ? nextLabel(next, now) : 'Nothing on the calendar';
    lines.push({ key: 'next', label: 'Next', value });
  }
  if (features.attendance && (!week || week.attendance?.length)) {
    const sessions = week?.attendance;
    lines.push({
      key: 'attendance',
      label: `Attendance, ${CARD_ATTENDANCE_WEEKS} weeks`,
      value: sessions
        ? `${sessions.filter((s) => s.present).length} of ${sessions.length} ${sessions.length === 1 ? 'session' : 'sessions'}`
        : null,
    });
  }
  if (features.checkIns && child.checkInsOn && (!week || week.checkInDays?.length)) {
    const days = week?.checkInDays;
    lines.push({
      key: 'checkIns',
      label: 'Checked in',
      value: days ? checkedInLabel(days, since) : null,
    });
  }
  if (injuries && !injuries.some((i) => i.athlete_id === child.id)) {
    lines.push({ key: 'injuries', label: 'Injuries', value: 'None current' });
  }
  return lines;
}

/** Such as "5 of the last 7 days": how many days they checked in, never how a day went. */
function checkedInLabel(days: string[], since: string) {
  const count = new Set(days.filter((day) => day >= since)).size;
  return count === 0
    ? `Not in the last ${CHECKED_IN_DAYS} days`
    : `${count} of the last ${CHECKED_IN_DAYS} days`;
}

/** One thing a parent opens for a child. */
export type ChildLink = {
  key:
    | 'attendance'
    | 'goals'
    | 'checkIns'
    | 'injuries'
    | 'rehab'
    | 'communityHours'
    | 'consent'
    | 'medical'
    | 'changes'
    | 'records';
  icon: IconName;
  title: string;
  detail: string;
  attention: boolean;
  badge: number;
  href: Href;
};

/**
 * Everything a parent or guardian opens for one child, always in the same
 * order: day to day first (attendance, game goals, check-ins, injuries,
 * rehab exercises, community hours), then what the
 * parent decides and keeps (consent, medical details), then who has been near
 * the child's records. A feature the club has switched off is left out, and
 * medical details and record views are for verified parents, as before.
 */
export function childLinks(
  child: MyChild,
  {
    features,
    injuries,
    verified,
    facts,
  }: {
    features: { goals: boolean; attendance: boolean; checkIns: boolean };
    /** Injuries is switched on and the parent may open the injuries list. */
    injuries: boolean;
    /** A club admin has verified the parent. */
    verified: boolean;
    facts: ChildFacts;
  },
): ChildLink[] {
  const { id, name } = child;
  const review = facts.medicalReviews.find((r) => r.athlete_id === id);
  const current = facts.injuries.filter((i) => i.athlete_id === id);
  const hours = facts.communityHours?.find((p) => p.profile_id === id && p.relation === 'guardian');
  const rehab = facts.rehab?.find((p) => p.athlete_id === id);
  const links: (ChildLink | false)[] = [
    features.attendance && {
      key: 'attendance',
      icon: 'clipboard',
      title: 'Attendance',
      detail: attendanceCountLabel(facts.attendance) ?? 'Their sessions and absences',
      attention: false,
      badge: 0,
      href: { pathname: '/attendance/family/[id]', params: { id, name } },
    },
    // Guardians aren't in a squad, so their athletes' game goals open from here.
    features.goals && {
      key: 'goals',
      icon: 'target',
      title: 'Game goals',
      detail: 'Goals and reflections',
      attention: false,
      badge: 0,
      href: { pathname: '/goals/athlete/[id]', params: { id, name, view: 'guardian' } },
    },
    features.checkIns && {
      key: 'checkIns',
      icon: 'activity',
      title: 'Check-ins',
      detail: 'Check-ins and notes, last four weeks',
      attention: false,
      badge: 0,
      href: { pathname: '/check-ins/athlete/[id]', params: { id, name } },
    },
    injuries && {
      key: 'injuries',
      icon: 'plus-circle',
      title: 'Injuries',
      detail: injuriesSummary(current),
      attention: current.length > 0,
      badge: current.filter((i) => i.waiting_for_me).length,
      href: '/injuries',
    },
    // Only while a plan is running for them (INJ-20).
    !!rehab && {
      key: 'rehab',
      icon: 'check-circle',
      title: 'Rehab exercises',
      detail: weekCount(rehab),
      attention: false,
      badge: 0,
      href: { pathname: '/rehab/[athlete]', params: { athlete: id } },
    },
    // The child's community hours, as an athlete has theirs in Team (Matt, 18
    // December 2026): only for a child the database lists as the parent's.
    !!hours && {
      key: 'communityHours',
      icon: 'clock',
      title: 'Community hours',
      detail:
        hours.returned_count > 0
          ? `${progressHeadline(hours)} · ${hours.returned_count} sent back`
          : progressHeadline(hours),
      attention: hours.returned_count > 0,
      badge: 0,
      href: { pathname: '/community-hours/person', params: { profile: id } },
    },
    {
      key: 'consent',
      icon: 'check-square',
      title: 'Consent',
      detail: consentSummary(child),
      attention: child.needsConsent,
      badge: 0,
      href: { pathname: '/consent/[id]', params: { id } },
    },
    verified && {
      key: 'medical',
      icon: 'heart',
      title: 'Medical and emergency',
      detail: review ? medicalLine(review) : 'Emergency contacts and medical details',
      attention: !!review,
      badge: 0,
      href: { pathname: '/medical/[id]', params: { id } },
    },
    {
      key: 'changes',
      icon: 'clock',
      title: 'What’s changed',
      detail:
        facts.newActivity > 0
          ? changesLabel(facts.newActivity)
          : 'People around them, consents and shared documents',
      attention: false,
      badge: facts.newActivity,
      href: { pathname: '/activity/[id]', params: { id, name } },
    },
    verified && {
      key: 'records',
      icon: 'eye',
      title: 'Who has viewed their records',
      detail: 'Everyone at the club who opened them',
      attention: false,
      badge: 0,
      href: { pathname: '/records/[id]', params: { id, name } },
    },
  ];
  return links.filter((l): l is ChildLink => l !== false);
}
