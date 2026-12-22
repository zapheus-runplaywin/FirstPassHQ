/**
 * Everyone in a squad or team with their position, for its page and for the
 * Team tab. The database answers only for the group's own members and admins
 * (team_roster), and gives names and positions: no photos and no profiles.
 */
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { captainRoleLabels, teamPositionLabel, temporaryLabel } from '@/lib/labels';
import { supabase } from '@/lib/supabase';
import type { CaptainRole, GroupCaptain, RosterEntry, Team } from '@/lib/types';

export function useTeamRoster(id: string | undefined, team: Pick<Team, 'kind' | 'season'> | undefined) {
  const [loaded, setLoaded] = useState<{ id: string; roster: RosterEntry[] } | null>(null);
  const [captains, setCaptains] = useState<Map<string, CaptainRole>>(new Map());
  const [clubCaptains, setClubCaptains] = useState<Set<string>>(new Set());
  const season = team?.season;
  const kind = team?.kind;

  const load = useCallback(async () => {
    if (!id) return;
    const [rosterResult, captainResult, clubResult] = await Promise.all([
      supabase.rpc('team_roster', { p_team_id: id }),
      supabase.from('team_captains').select('team_id, profile_id, captain_role').eq('team_id', id),
      season === undefined
        ? Promise.resolve({ data: [] })
        : supabase.from('club_captains').select('profile_id').eq('season', season),
    ]);
    setLoaded({ id, roster: (rosterResult.data as RosterEntry[] | null) ?? [] });
    // Only a team's captains count; a squad captaincy chosen before
    // 20 November 2026 isn't shown.
    const captainRows = kind === 'team' ? (captainResult.data as GroupCaptain[] | null) : [];
    setCaptains(new Map((captainRows ?? []).map((c) => [c.profile_id, c.captain_role])));
    setClubCaptains(
      new Set(
        ((clubResult.data as { profile_id: string }[] | null) ?? []).map((c) => c.profile_id),
      ),
    );
  }, [id, season, kind]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  /** What sets someone apart from others in the same position: a captaincy or a temporary place. */
  function extras(member: RosterEntry) {
    const parts: string[] = [];
    if (member.team_role === 'athlete') {
      const captainRole = captains.get(member.profile_id);
      if (captainRole) parts.push(captainRoleLabels[captainRole]);
      if (clubCaptains.has(member.profile_id)) parts.push('Club captain');
    }
    if (member.temporary_until) parts.push(temporaryLabel(member.temporary_until));
    return parts;
  }

  /** Such as "Final team athlete · Captain". */
  function positionLabel(member: RosterEntry) {
    return [
      teamPositionLabel(member.team_role, member.coach_title, member.selection),
      ...extras(member),
    ].join(' · ');
  }

  /** The same without the position, for a row under a heading that says it; null for most people. */
  function extrasLabel(member: RosterEntry) {
    return extras(member).join(' · ') || null;
  }

  const roster = loaded && loaded.id === id ? loaded.roster : null;
  /** The team's captain, then its vice captain, by name; null when none is chosen. */
  const captainNames =
    (roster ?? [])
      .filter((m) => m.team_role === 'athlete' && captains.has(m.profile_id))
      .sort(
        (a, b) =>
          (captains.get(a.profile_id) === 'captain' ? 0 : 1) -
          (captains.get(b.profile_id) === 'captain' ? 0 : 1),
      )
      .map((m) => m.full_name ?? 'Unnamed member')
      .join(' · ') || null;

  return {
    /** Null until this group's people have loaded, so another group's never show under its name. */
    roster,
    captainNames,
    positionLabel,
    extrasLabel,
    reloadRoster: load,
  };
}
