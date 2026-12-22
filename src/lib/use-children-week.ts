/**
 * How each of a parent's children is going, for their cards in Family: the
 * squads and teams they are in (to find what's next), their sessions in the
 * last four weeks and the days they checked in.
 *
 * Everything is asked for at once, about the children the database has already
 * listed as the caller's own, and each answer is one a parent already gets on
 * the child's own page. Only the days of check-ins are read here, never the
 * answers or whether a day was low.
 */
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { CARD_ATTENDANCE_WEEKS } from '@/lib/attendance';
import { useAuth } from '@/lib/auth';
import type { ChildWeek } from '@/lib/children';
import { toDateString } from '@/lib/injuries';
import { supabase } from '@/lib/supabase';
import type { RosterEntry } from '@/lib/types';

export function useChildrenWeek(
  childIds: string[],
  features: { attendance: boolean; checkIns: boolean },
) {
  const { memberships } = useAuth();
  const [weeks, setWeeks] = useState<Record<string, ChildWeek>>({});
  const { attendance, checkIns } = features;
  const ids = childIds.join(',');
  const teams = memberships.map((m) => m.team.id).join(',');
  // A parent follows their children into squads and teams (CS-8). With one
  // child and no other place, every group they are in is that child's;
  // otherwise each group's people say which child is in it.
  const allTheirs = childIds.length === 1 && memberships.every((m) => m.team_role === 'guardian');

  const load = useCallback(async () => {
    const children = ids ? ids.split(',') : [];
    const teamIds = teams ? teams.split(',') : [];
    if (children.length === 0) return;
    const from = new Date();
    from.setDate(from.getDate() - CARD_ATTENDANCE_WEEKS * 7);
    const since = toDateString(from);
    const [rosters, days, ...sessions] = await Promise.all([
      Promise.all(
        allTheirs ? [] : teamIds.map((id) => supabase.rpc('team_roster', { p_team_id: id })),
      ),
      checkIns
        ? supabase.from('check_ins').select('athlete_id, day').in('athlete_id', children).gte('day', since)
        : null,
      ...(attendance
        ? children.map((id) =>
            supabase.rpc('athlete_attendance', { p_profile_id: id, p_since: since }),
          )
        : []),
    ]);
    const checkInRows = (days?.data as { athlete_id: string; day: string }[] | null) ?? null;
    const next: Record<string, ChildWeek> = {};
    children.forEach((child, i) => {
      next[child] = {
        teamIds: allTheirs
          ? teamIds
          : rosters.some((r) => !r.data)
            ? null
            : teamIds.filter((_, t) =>
                (rosters[t].data as RosterEntry[]).some(
                  (m) => m.profile_id === child && m.team_role === 'athlete',
                ),
              ),
        attendance: (sessions[i]?.data as { present: boolean }[] | null | undefined) ?? null,
        checkInDays: checkInRows?.filter((r) => r.athlete_id === child).map((r) => r.day) ?? null,
      };
    });
    setWeeks(next);
  }, [ids, teams, allTheirs, attendance, checkIns]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return { weeks, reloadWeeks: load };
}
