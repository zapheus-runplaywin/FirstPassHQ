/**
 * Daily actions: a member's own tasks that come back on the days they choose,
 * with the streak they build (docs/specs/to-dos-and-session-plans.md, TODO-8
 * to TODO-11). Only the member sees them. The database works out the streak
 * and says what is due; these helpers only word it.
 */
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useAuth } from '@/lib/auth';
import { useFeature } from '@/lib/club';
import { supabase } from '@/lib/supabase';

export type DailyAction = {
  id: string;
  title: string;
  /** Days of the week, 1 for Monday to 7 for Sunday, in order. */
  days: number[];
  /** Today is one of its days, it isn't paused and the member hasn't said they won't do it. */
  due_today: boolean;
  done_today: boolean;
  /** The member said they won't do it today (TODO-11). Missing until the club's database has it. */
  skipped_today?: boolean;
  paused: boolean;
  streak: number;
  best: number;
};

export const WEEK = [
  { value: 1, label: 'Mon' },
  { value: 2, label: 'Tue' },
  { value: 3, label: 'Wed' },
  { value: 4, label: 'Thu' },
  { value: 5, label: 'Fri' },
  { value: 6, label: 'Sat' },
  { value: 7, label: 'Sun' },
] as const;

export const EVERY_DAY: number[] = WEEK.map((d) => d.value);

/** Such as "6-day streak". It counts days done, so a forgiven miss never makes it untrue. */
export function streakLabel(streak: number) {
  return `${streak}-day streak`;
}

/** The actions still to do today. */
export function dueActions(actions: DailyAction[]) {
  return actions.filter((a) => a.due_today && !a.done_today);
}

/**
 * Such as "Personal · 6-day streak", "Personal · Rest day · 6-day streak" or
 * "Personal · Paused" or "Personal · Won't do today". Never says anything was missed.
 */
export function actionDetail(action: DailyAction) {
  const state = action.paused ? 'Paused' : action.skipped_today ? 'Won’t do today' : action.due_today ? null : 'Rest day';
  const streak = action.streak > 0 ? streakLabel(action.streak) : null;
  return ['Personal', state, streak ?? (state ? null : 'Daily')].filter(Boolean).join(' · ');
}

/** The action as it will be once today's tick is made or taken back. */
export function withTick(action: DailyAction, done: boolean): DailyAction {
  if (action.done_today === done) return action;
  const streak = Math.max(0, action.streak + (done ? 1 : -1));
  return { ...action, done_today: done, streak, best: Math.max(action.best, streak) };
}

/** The action as it will be once the member says they won't do it today, or takes that back. */
export function withSkip(action: DailyAction, skipped: boolean): DailyAction {
  return { ...action, skipped_today: skipped, due_today: !skipped };
}

/** The signed-in member's own daily actions; none while the club has them off. */
export function useDailyActions() {
  const { profile } = useAuth();
  const on = useFeature('dailyStreaks') && profile?.status === 'approved';
  const [actions, setActions] = useState<DailyAction[]>([]);

  const load = useCallback(async () => {
    if (!on) return;
    const { data, error } = await supabase.rpc('my_daily_actions');
    if (!error) setActions((data as DailyAction[] | null) ?? []);
  }, [on]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  /** Ticks one off for today, or takes it back, straight away on screen. */
  const setActionDone = useCallback(
    async (action: DailyAction, done: boolean) => {
      setActions((all) => all.map((a) => (a.id === action.id ? withTick(a, done) : a)));
      const { error } = await supabase.rpc('tick_daily_action', { p_id: action.id, p_done: done });
      if (error) await load();
      return error;
    },
    [load],
  );

  /** Takes one off today's list without doing it, or puts it back, straight away on screen. */
  const setActionSkipped = useCallback(
    async (action: DailyAction, skipped: boolean) => {
      setActions((all) => all.map((a) => (a.id === action.id ? withSkip(a, skipped) : a)));
      const { error } = await supabase.rpc('skip_daily_action', { p_id: action.id, p_skipped: skipped });
      if (error) await load();
      return error;
    },
    [load],
  );

  return {
    dailyActions: on ? actions : [],
    reloadDailyActions: load,
    setActionDone,
    setActionSkipped,
  };
}

export async function loadDailyAction(id: string) {
  const { data, error } = await supabase.rpc('my_daily_actions');
  const action = ((data as DailyAction[] | null) ?? []).find((a) => a.id === id) ?? null;
  return { action, error };
}

/** Adds a daily action, or changes one's name or days. */
export async function saveDailyAction(id: string | null, title: string, days: number[]) {
  const { error } = await supabase.rpc('save_daily_action', {
    p_id: id,
    p_title: title.trim(),
    p_days: days,
  });
  return error;
}

export async function pauseDailyAction(id: string, paused: boolean) {
  const { error } = await supabase.rpc('pause_daily_action', { p_id: id, p_paused: paused });
  return error;
}

export async function deleteDailyAction(id: string) {
  const { error } = await supabase.rpc('delete_daily_action', { p_id: id });
  return error;
}
