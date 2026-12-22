import { useState } from 'react';

import type { ReportGroup, ReportScope } from '@/lib/report-groups';
import type { Placement } from '@/lib/reports';
import { teamLabel, teamsIn, topGroups, useTeamList } from '@/lib/use-teams';

const ALL = 'all';
const CLUB = 'club';

/**
 * The squads and teams picker the reports share: All, or any number of
 * squads and teams, where a squad includes the teams named from it. With
 * `clubEvents`, "Whole club events" can be chosen too.
 */
export function useGroupPicker({ clubEvents = false }: { clubEvents?: boolean } = {}) {
  const { teams, loaded, error } = useTeamList();
  const [selected, setSelected] = useState<string[]>([ALL]);

  // Squads (or teams, without squads) with their teams under them.
  const groups: ReportGroup[] = topGroups(teams)
    .flatMap((g) => [g, ...teamsIn(teams, g.id)])
    .map((g) => ({
      id: g.id,
      name: teamLabel(g, teams),
      teamIds: [g.id, ...teamsIn(teams, g.id).map((t) => t.id)],
    }));
  const options = [
    { value: ALL, label: 'All' },
    ...(clubEvents ? [{ value: CLUB, label: 'Whole club events' }] : []),
    ...groups.map((g) => ({ value: g.id, label: g.name })),
  ];

  function toggle(value: string) {
    if (value === ALL) {
      setSelected([ALL]);
      return;
    }
    const next = selected.includes(value)
      ? selected.filter((v) => v !== value)
      : [...selected.filter((v) => v !== ALL), value];
    setSelected(next.length ? next : [ALL]);
  }

  const all = selected.includes(ALL);
  const teamIds = new Set(groups.filter((g) => selected.includes(g.id)).flatMap((g) => g.teamIds));
  const chosen = all ? groups : groups.filter((g) => teamIds.has(g.id));
  const label = all
    ? null
    : options
        .filter((o) => selected.includes(o.value))
        .map((o) => o.label)
        .join(', ');

  return {
    teams,
    /** The squads and teams are in: a report without them would sum up nobody. */
    ready: loaded && !error,
    error,
    /** For the ChipGroup at the top of the report. */
    picker: { label: 'Squads and teams', options, selected, onToggle: toggle },
    all,
    /** The chosen groups with the teams of any chosen squad, or every group for All. */
    chosen,
    /** Ids of the chosen squads and teams, with a chosen squad's teams. Empty for All. */
    teamIds,
    /** Whether whole-club events are in: always for All. */
    clubEventsChosen: all || selected.includes(CLUB),
    /** The chosen groups by name, or null for All. */
    label,
    scope: (placements: Placement[]): ReportScope => ({ label, groups: chosen, placements }),
  };
}
