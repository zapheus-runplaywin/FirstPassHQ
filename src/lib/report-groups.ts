import type { ReportColumn, ReportRow, ReportSection } from '@/lib/pdf';
import type { Placement } from '@/lib/reports';

/** A squad or team in a report's picker, with the groups it covers: a squad covers its teams too. */
export type ReportGroup = { id: string; name: string; teamIds: string[] };

/** The squads and teams a report covers. */
export type ReportScope = {
  /** The chosen groups by name, or null for the whole club. */
  label: string | null;
  /** The chosen groups, or every current one for the whole club, in the club's order. */
  groups: ReportGroup[];
  /** Who is in which group. */
  placements: Placement[];
};

/** Everyone, with no squads or teams to sum up. */
export const WHOLE_CLUB: ReportScope = { label: null, groups: [], placements: [] };

/** Whether each member is in the report: everyone for the whole club, or whoever is in a chosen group. */
export function inScope({ label, groups, placements }: ReportScope): (profileId: string | null) => boolean {
  if (label === null) return () => true;
  const teamIds = new Set(groups.flatMap((g) => g.teamIds));
  const ids = new Set(placements.filter((p) => teamIds.has(p.team_id)).map((p) => p.profile_id));
  return (id) => !!id && ids.has(id);
}

/** " in 17 & Under A", for a report's subtitle, or nothing for the whole club. */
export function scopeLine({ label }: ReportScope) {
  return label === null ? '' : ` in ${label}`;
}

/** A count in the summary, such as how many checks have expired. */
export type GroupMeasure<T> = {
  label: string;
  counts: (item: T) => boolean;
  /** Any at all puts the group in red. */
  problem?: boolean;
};

const NO_GROUP = 'Not in a squad or team';

/**
 * "By squad or team": one line for each group with how many people (or
 * records) it has and how many of them each measure counts. Someone in two
 * groups counts in both, and a squad counts its teams' people too. A last
 * line has whoever is in none, so the lines leave nobody out.
 */
export function groupSection<T>(
  scope: ReportScope,
  items: T[],
  /** The groups an item is in: the member's places, or the record's own. */
  teamIdsOf: (item: T) => string[],
  countLabel: string,
  measures: GroupMeasure<T>[],
): ReportSection | null {
  if (scope.groups.length === 0) return null;
  const columns: ReportColumn[] = [
    { label: 'Squad or team', width: 2 },
    { label: countLabel, width: 0.9 },
    ...measures.map((m) => ({ label: m.label, width: 0.9 })),
  ];
  const line = (name: string, own: T[]): ReportRow => {
    const counted = measures.map((m) => own.filter(m.counts).length);
    return {
      cells: [name, String(own.length), ...counted.map(String)],
      flag: measures.some((m, i) => m.problem && counted[i] > 0),
    };
  };
  const placed = items.map((item) => ({ item, teamIds: new Set(teamIdsOf(item)) }));
  const known = new Set(scope.groups.flatMap((g) => g.teamIds));
  const rows = scope.groups.map((g) =>
    line(g.name, placed.filter((p) => g.teamIds.some((id) => p.teamIds.has(id))).map((p) => p.item)),
  );
  const rest = placed.filter((p) => ![...known].some((id) => p.teamIds.has(id))).map((p) => p.item);
  if (rest.length > 0) rows.push(line(NO_GROUP, rest));
  const problems = measures.filter((m) => m.problem).map((m) => m.label.toLowerCase());
  return {
    title: 'By squad or team',
    note: `Squads and teams as they are now. A squad includes its teams, and someone in two groups counts in both.${problems.length > 0 ? ` Red: at least one ${problems.join(' or ')}.` : ''}`,
    columns,
    rows,
  };
}

/** The groups a member is in, for `groupSection`. */
export function placesOf(placements: Placement[]) {
  const byMember = new Map<string, string[]>();
  for (const p of placements) byMember.set(p.profile_id, [...(byMember.get(p.profile_id) ?? []), p.team_id]);
  return (profileId: string) => byMember.get(profileId) ?? [];
}
