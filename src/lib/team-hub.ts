/**
 * The Team tab for coaches, managers and physios: which readiness tile comes
 * first for each of them, what each tile's number is, and what a squad or
 * team's list of people says beside each name.
 *
 * Nothing here decides who may see anything. The numbers come from questions
 * the database already answers for the member (their athletes' check-ins,
 * attendance and injuries), and a status only shows beside a name when the
 * database gave this member that athlete's injury.
 */
import type { HomeCard } from '@/lib/home-layout';
import { teamPositionLabel } from '@/lib/labels';
import type {
  AthleteAttendanceSummary,
  GoalBoardRow,
  Injury,
  RosterEntry,
  Team,
  TeamMembership,
  TeamRole,
} from '@/lib/types';

/** The tiles that say how ready a coach's athletes are. */
export const READINESS_CARDS: HomeCard[] = ['checkIns', 'attendance', 'injuries'];

/** What someone mostly does for their squads and teams. */
export type StaffKind = 'coach' | 'physio' | 'manager';

const STAFF_KINDS: StaffKind[] = ['coach', 'physio', 'manager'];

/**
 * A coach first, then a physio, then a manager: someone who coaches one team
 * and manages another sees the coach's Team tab.
 */
export function staffKind(
  roles: string[],
  memberships: Pick<TeamMembership, 'team_role'>[],
): StaffKind | null {
  const held = new Set<string>([...roles, ...memberships.map((m) => m.team_role)]);
  return STAFF_KINDS.find((kind) => held.has(kind)) ?? null;
}

/**
 * The order of the readiness tiles. A coach has check-ins, then attendance,
 * then injuries (Matt, 12 November 2026); a physio starts with injuries and a
 * manager with attendance.
 */
const ORDER: Record<StaffKind, HomeCard[]> = {
  coach: ['checkIns', 'attendance', 'injuries'],
  physio: ['injuries', 'checkIns', 'attendance'],
  manager: ['attendance', 'injuries', 'checkIns'],
};

/** The readiness tiles this member has, in their order. */
export function readinessTiles(cards: HomeCard[], kind: StaffKind | null): HomeCard[] {
  return ORDER[kind ?? 'coach'].filter((card) => cards.includes(card));
}

/** Attendance across the athletes the member can see, such as "88%". Null with no sessions. */
export function attendanceRate(
  athletes: Pick<AthleteAttendanceSummary, 'session_count' | 'present_count'>[] | null,
): string | null {
  if (!athletes) return null;
  const sessions = athletes.reduce((n, a) => n + a.session_count, 0);
  const present = athletes.reduce((n, a) => n + a.present_count, 0);
  return sessions === 0 ? null : `${Math.round((present / sessions) * 100)}%`;
}

/** Such as "2 new absences", for the attendance tile. */
export function absencesLabel(count: number) {
  return `${count} new or changed ${count === 1 ? 'absence' : 'absences'}`;
}

/** What a list of people says beside an athlete with an open or recently cleared injury. */
export type RosterStatus = {
  label: string;
  /** The injury it opens, when this member may read it; a marker alone opens nothing. */
  injuryId: string | null;
  /** Cleared in the last 14 days, shown in green. */
  cleared?: boolean;
  /** This member's to answer, such as a clearance to review. */
  waitingForMe?: boolean;
};

/** One athlete's marker from team_injury_markers: no details from the record. */
export type InjuryMarker = { athlete_id: string; marker: 'injured' | 'cleared'; since: string };

type OpenInjury = Pick<Injury, 'id' | 'athlete_id' | 'status' | 'waiting_for_me'>;

/** Most pressing first: one waiting on the member, then injured, then clearance asked for. */
function injuryRank(injury: OpenInjury) {
  if (injury.waiting_for_me) return 0;
  return injury.status === 'injured' ? 1 : 2;
}

function injuryLabel(injury: OpenInjury) {
  if (injury.waiting_for_me) return 'Clearance to review';
  return injury.status === 'injured' ? 'Injured' : 'Clearance asked for';
}

/**
 * The members of a squad or team's staff who see injury status beside its
 * athletes' names: its coaches, managers and physios (Matt, 5 December 2026,
 * "Team staff only"). Managers see the marker but not the record, and
 * athletes see only names and positions.
 */
export function seesRosterStatus(role: TeamRole | undefined) {
  return role === 'coach' || role === 'manager' || role === 'physio';
}

/**
 * The statuses from injuries this member reads, with the database's markers
 * for everyone else: "Injured", or "Cleared" for 14 days after an injury is
 * cleared. A marker never says more than that.
 */
export function withMarkers(
  statuses: Map<string, RosterStatus>,
  markers: InjuryMarker[],
): Map<string, RosterStatus> {
  const all = new Map(statuses);
  for (const m of markers) {
    if (all.has(m.athlete_id)) continue;
    all.set(
      m.athlete_id,
      m.marker === 'injured'
        ? { label: 'Injured', injuryId: null }
        : { label: 'Cleared', injuryId: null, cleared: true },
    );
  }
  return all;
}

/**
 * Each athlete's status, from the open injuries the database gave this
 * member. An injury that is cleared says nothing.
 */
export function rosterStatuses(injuries: OpenInjury[]): Map<string, RosterStatus> {
  const statuses = new Map<string, RosterStatus>();
  const open = injuries
    .filter((i) => i.status !== 'cleared')
    .sort((a, b) => injuryRank(a) - injuryRank(b));
  for (const injury of open) {
    if (!statuses.has(injury.athlete_id)) {
      statuses.set(injury.athlete_id, {
        label: injuryLabel(injury),
        injuryId: injury.id,
        ...(injury.waiting_for_me ? { waitingForMe: true } : {}),
      });
    }
  }
  return statuses;
}

/** A squad or team's people: its athletes, then its coaches, managers and physios. */
export function splitRoster(roster: RosterEntry[]) {
  return {
    athletes: roster.filter((m) => m.team_role === 'athlete'),
    staff: roster.filter((m) => m.team_role !== 'athlete'),
  };
}

/** Some of a squad's or team's athletes, under one heading. */
export type RosterGroup = {
  key: 'look' | 'touring' | 'training_partner' | 'athletes';
  title: string;
  members: RosterEntry[];
};

/**
 * A squad's or team's athletes as its list shows them (TEAM-10): those who
 * need a look first, then everyone else by their place in the team, each in
 * the roster's own order. A cleared injury needs nothing, so it leaves an
 * athlete where they were. Someone given no statuses and no goals (an
 * athlete, a parent) has nobody who needs a look.
 */
export function rosterGroups(
  roster: RosterEntry[],
  statuses: Map<string, RosterStatus>,
  goals: Map<string, Pick<GoalBoardRow, 'reflections_to_answer'>>,
): RosterGroup[] {
  const { athletes } = splitRoster(roster);
  const rank = (m: RosterEntry) => {
    const status = statuses.get(m.profile_id);
    if (status?.waitingForMe) return 0;
    if ((goals.get(m.profile_id)?.reflections_to_answer ?? 0) > 0) return 1;
    return status && !status.cleared ? 2 : 3;
  };
  const look = athletes.filter((m) => rank(m) < 3).sort((a, b) => rank(a) - rank(b));
  const rest = athletes.filter((m) => rank(m) === 3);
  const picked = athletes.some((m) => m.selection);
  const groups: RosterGroup[] = [
    { key: 'look', title: 'Needs a look', members: look },
    { key: 'touring', title: 'Final team', members: rest.filter((m) => m.selection === 'touring') },
    {
      key: 'training_partner',
      title: 'Training partners',
      members: rest.filter((m) => m.selection === 'training_partner'),
    },
    {
      key: 'athletes',
      title: picked ? 'Other athletes' : 'Athletes',
      members: rest.filter((m) => !m.selection),
    },
  ];
  return groups.filter((g) => g.members.length > 0);
}

/** The game most of a team's athletes are setting goals for, said once above the list. */
export function sharedNextGame<T extends Pick<GoalBoardRow, 'next_fixture_id'>>(rows: T[]): T | null {
  const counts = new Map<string, number>();
  for (const { next_fixture_id: game } of rows) {
    if (game) counts.set(game, (counts.get(game) ?? 0) + 1);
  }
  const [most] = [...counts].sort((a, b) => b[1] - a[1]);
  return most ? rows.find((row) => row.next_fixture_id === most[0])! : null;
}

/** Such as "12 athletes, 3 staff". */
export function rosterCountLabel(roster: RosterEntry[]) {
  const { athletes, staff } = splitRoster(roster);
  const parts: string[] = [];
  if (athletes.length > 0) {
    parts.push(`${athletes.length} ${athletes.length === 1 ? 'athlete' : 'athletes'}`);
  }
  if (staff.length > 0) parts.push(`${staff.length} staff`);
  return parts.join(', ');
}

/**
 * What the switch between a member's squads and teams calls each one. A
 * squad and a team often share a name ("20 & Under"), and a member in both
 * has two chips, so whenever they are in both kinds each chip says which it
 * is: "20 & Under · Team" and "20 & Under · Squad". A name that already says
 * it ("20 & Under Squad") is left alone.
 */
export function groupChipLabel(
  team: Pick<Team, 'name' | 'kind'>,
  groups: { team: Pick<Team, 'kind'> }[],
) {
  const both = groups.some((m) => m.team.kind === 'squad') && groups.some((m) => m.team.kind === 'team');
  const kind = team.kind === 'squad' ? 'Squad' : 'Team';
  const says = new RegExp(`\\b${kind}\\b`, 'i').test(team.name);
  return both && !says ? `${team.name} · ${kind}` : team.name;
}

/** The member's own place in the chosen squad or team, above its rows: such as "Team · Head Coach". */
export function myPlaceLabel(membership: Pick<TeamMembership, 'team_role' | 'coach_title' | 'selection'> & { team: Pick<Team, 'kind'> }) {
  return `${membership.team.kind === 'squad' ? 'Squad' : 'Team'} · ${teamPositionLabel(
    membership.team_role,
    membership.coach_title,
    membership.selection,
  )}`;
}
