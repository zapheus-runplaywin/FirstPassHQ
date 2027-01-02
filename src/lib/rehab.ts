/**
 * Rehab exercises on an injury (docs/specs/injuries-and-medical.md, INJ-20 to
 * INJ-24): a physio sets them, or the family adds an outside physio's, and the
 * athlete ticks them off. The database decides who sees and changes what, and
 * counts the days; these helpers only word it.
 */
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { useAuth } from '@/lib/auth';
import { useFeature } from '@/lib/club';
import { EVERY_DAY, WEEK } from '@/lib/daily-actions';
import { formatDateString, parseDateString } from '@/lib/injuries';
import { hasRole } from '@/lib/roles';
import { supabase } from '@/lib/supabase';

/** Whose plan it is: the club's physios', or the family's from an outside physio. */
export type RehabSource = 'club' | 'family';

export type RehabDay = {
  day: string;
  done: boolean;
  /** Who ticked it, when it wasn't the athlete. */
  by: string | null;
};

export type RehabExercise = {
  id: string;
  name: string;
  how: string | null;
  /** Days of the week, 1 for Monday to 7 for Sunday, in order. */
  days: number[];
  starts_on: string;
  stopped_on: string | null;
  stopped_by_name: string | null;
  stop_reason: string | null;
  /** Stopped because a changed wording took its place. */
  replaced: boolean;
  added_by_name: string | null;
  /** The days it was for in the last two weeks. */
  recent: RehabDay[];
};

export type RehabPlan = {
  source: RehabSource;
  review_on: string;
  set_by_name: string | null;
  /** Days so far with something to do, and those with all of it done. */
  due: number;
  done: number;
  exercises: RehabExercise[];
};

export type InjuryRehab = {
  injury_id: string;
  athlete_id: string;
  athlete_name: string | null;
  /** The plan the member writes; null for someone keeping a former member's record. */
  side: RehabSource | null;
  /** The injury is still open, so exercises can be changed and ticked. */
  open: boolean;
  /** A plan can be started: the injury is open and nobody has asked for clearance. */
  can_start: boolean;
  plans: RehabPlan[];
};

export type RehabTick = {
  id: string;
  injury_id: string;
  name: string;
  how: string | null;
  source: RehabSource;
  done: boolean;
};

/** One person's exercises for today and yesterday, from every open injury. */
export type RehabPerson = {
  athlete_id: string;
  athlete_name: string | null;
  /** It's the member's own job: theirs, or for their child with no sign-in. */
  acts: boolean;
  today_on: string;
  today: RehabTick[];
  yesterday: RehabTick[];
  week_due: number;
  week_done: number;
};

export type RehabReview = {
  injury_id: string;
  athlete_id: string;
  athlete_name: string | null;
  source: RehabSource;
  review_on: string;
};

export type RehabHome = { people: RehabPerson[]; reviews: RehabReview[] };

/** On every screen that lists exercises to do. Fixed words: HQ gives no advice of its own. */
export const STOP_LINE = 'Stop if it hurts more than usual, and tell your physio.';

/** The most exercises a plan can hold, and the longest it runs before a review. */
export const MAX_EXERCISES = 8;
export const MAX_REVIEW_DAYS = 42;

export const planTitles: Record<RehabSource, string> = {
  club: 'From the physio',
  family: 'Added by the family',
};

/** Such as "Every day" or "Mon, Wed, Fri". */
export function daysLabel(days: number[]) {
  return days.length === EVERY_DAY.length
    ? 'Every day'
    : WEEK.filter((d) => days.includes(d.value))
        .map((d) => d.label)
        .join(', ');
}

/** Such as "Done on 9 of 12 days", or that it has only just started. */
export function planCount(plan: Pick<RehabPlan, 'due' | 'done'>) {
  if (plan.due === 0) return 'No days counted yet';
  return `Done on ${plan.done} of ${plan.due} ${plan.due === 1 ? 'day' : 'days'}`;
}

/** This week's count. Never a streak, and never that anything was missed (Matt, 2 January 2027). */
export function weekCount(person: Pick<RehabPerson, 'week_due' | 'week_done'>) {
  if (person.week_due === 0) return 'Nothing to do this week';
  return `Done on ${person.week_done} of ${person.week_due} ${person.week_due === 1 ? 'day' : 'days'} this week`;
}

/** The exercises in the plan now, and the ones stopped or changed. */
export function activeExercises(plan: RehabPlan) {
  return plan.exercises.filter((e) => !e.stopped_on);
}
export function stoppedExercises(plan: RehabPlan) {
  return plan.exercises.filter((e) => e.stopped_on);
}

/** The plan passed its review date with nobody keeping it, so nothing shows to the athlete. */
export function planLapsed(plan: RehabPlan, today: string) {
  return plan.review_on < today && activeExercises(plan).length > 0;
}

/** Such as "Review by Fri 16 Jan 2027". */
export function reviewLabel(plan: RehabPlan, today: string) {
  return planLapsed(plan, today)
    ? `Stopped on its review date, ${formatDateString(plan.review_on)}`
    : `Review by ${formatDateString(plan.review_on)}`;
}

/** One line for an exercise no longer in the plan. */
export function stoppedLabel(exercise: RehabExercise) {
  const who = exercise.stopped_by_name ? ` by ${exercise.stopped_by_name}` : '';
  return `${exercise.replaced ? 'Changed' : 'Stopped'} ${formatDateString(exercise.stopped_on!)}${who}`;
}

/** What a screen reader says for one day's mark, such as "Mon 4 Jan 2027, done by Logan Parent". */
export function dayMarkLabel(day: RehabDay) {
  const state = day.done ? (day.by ? `done by ${day.by}` : 'done') : 'not ticked';
  return `${formatDateString(day.day)}, ${state}`;
}

/** The letter over a day's mark. */
export function dayLetter(day: string) {
  return WEEK[(parseDateString(day).getDay() + 6) % 7].label[0];
}

/** How many of a person's exercises are still to do today. */
export function leftToday(person: RehabPerson) {
  return person.today.filter((t) => !t.done).length;
}

/** The person as they will be once one tick is made or taken back, until the database answers. */
export function withRehabTick(
  person: RehabPerson,
  id: string,
  when: 'today' | 'yesterday',
  done: boolean,
): RehabPerson {
  return { ...person, [when]: person[when].map((t) => (t.id === id ? { ...t, done } : t)) };
}

/** The Rehab exercises switch is on, and Injuries, which they are part of. */
export function useRehabOn() {
  const injuries = useFeature('injuries');
  const rehab = useFeature('rehabExercises');
  return injuries && rehab;
}

const NOTHING: RehabHome = { people: [], reviews: [] };

/** Today's exercises for the member and their children, and the plans to review. */
export function useRehabHome() {
  const { profile, memberships } = useAuth();
  // Coaches, managers, the committee and admins never see exercises, so they
  // aren't asked for.
  const concerned =
    hasRole(profile, 'athlete', 'guardian', 'physio') ||
    memberships.some((m) => m.team_role === 'athlete' || m.team_role === 'physio');
  const on = useRehabOn() && concerned && profile?.status === 'approved';
  const [home, setHome] = useState<RehabHome>(NOTHING);
  const [loaded, setLoaded] = useState(false);
  // Ticks still being saved: the list is read again after the last of them,
  // so an older answer never takes back a newer tap.
  const saving = useRef(0);

  const reloadRehab = useCallback(async () => {
    if (!on) return;
    const { data, error } = await supabase.rpc('rehab_home');
    if (error) return;
    setHome((data as RehabHome | null) ?? NOTHING);
    setLoaded(true);
  }, [on]);

  useFocusEffect(
    useCallback(() => {
      reloadRehab();
    }, [reloadRehab]),
  );

  const setRehabTick = useCallback(
    async (athleteId: string, id: string, when: 'today' | 'yesterday', day: string, done: boolean) => {
      setHome((all) => ({
        ...all,
        people: all.people.map((p) =>
          p.athlete_id === athleteId ? withRehabTick(p, id, when, done) : p,
        ),
      }));
      saving.current += 1;
      const { error } = await supabase.rpc('tick_rehab_exercise', {
        p_exercise_id: id,
        p_day: day,
        p_done: done,
      });
      saving.current -= 1;
      // The week's count is the database's.
      if (saving.current === 0) await reloadRehab();
      return error;
    },
    [reloadRehab],
  );

  return { rehab: on ? home : NOTHING, rehabLoaded: loaded, reloadRehab, setRehabTick };
}

export async function loadInjuryRehab(injuryId: string) {
  const { data, error } = await supabase.rpc('injury_rehab', { p_injury_id: injuryId });
  return { rehab: (data as InjuryRehab | null) ?? null, error };
}

/** Adds an exercise to the member's side of the plan, or changes one (`exerciseId`). */
export async function saveRehabExercise(
  injuryId: string,
  exerciseId: string | null,
  exercise: { name: string; how: string; days: number[] },
) {
  const { error } = await supabase.rpc('save_rehab_exercise', {
    p_injury_id: injuryId,
    p_exercise_id: exerciseId,
    p_name: exercise.name.trim(),
    p_how: exercise.how.trim() || null,
    p_days: exercise.days,
  });
  return error;
}

export async function stopRehabExercise(exerciseId: string, reason: string | null) {
  const { error } = await supabase.rpc('stop_rehab_exercise', {
    p_exercise_id: exerciseId,
    p_reason: reason?.trim() || null,
  });
  return error;
}

/** Keeps the plan going to a new review date, or ends it (null). */
export async function reviewRehabPlan(injuryId: string, reviewOn: string | null) {
  const { error } = await supabase.rpc('review_rehab_plan', {
    p_injury_id: injuryId,
    p_review_on: reviewOn,
  });
  return error;
}
