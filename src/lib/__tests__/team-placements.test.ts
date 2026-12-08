import { leaveOtherGroups, teamsAfterSquadPhase } from '@/lib/team-placements';
import type { Team, TeamRole } from '@/lib/types';

const group = (
  id: string,
  kind: Team['kind'],
  squad_id: string | null = null,
  season = 2026,
): Team => ({
  id,
  name: id,
  sort_order: 1,
  kind,
  season,
  squad_id,
  selections_completed_at: null,
});

const SQUAD = group('Open Squad', 'squad');
const OPEN_A = group('Open A', 'team', SQUAD.id);
const OPEN_B = group('Open B', 'team', SQUAD.id);
const U20_SQUAD = group('20 & Under Squad', 'squad');
const U20 = group('20 & Under', 'team', U20_SQUAD.id);
const FREE = group('Free Team', 'team');
const NEXT_SQUAD = group('Open Squad 2027', 'squad', null, 2027);
const NEXT_TEAM = group('Open A 2027', 'team', NEXT_SQUAD.id, 2027);
const TEAMS = [SQUAD, OPEN_A, OPEN_B, U20_SQUAD, U20, FREE, NEXT_SQUAD, NEXT_TEAM];

const as = (role: TeamRole, ...ids: string[]) =>
  Object.fromEntries(ids.map((id) => [id, { team_role: role }]));

describe('leaveOtherGroups', () => {
  it('moves an athlete from the squad’s other team', () => {
    const placed = as('athlete', SQUAD.id, OPEN_A.id, OPEN_B.id);
    expect(Object.keys(leaveOtherGroups(placed, TEAMS, OPEN_B.id))).toEqual([SQUAD.id, OPEN_B.id]);
  });

  it('moves an athlete from a team in another squad or with no squad', () => {
    expect(
      Object.keys(leaveOtherGroups(as('athlete', U20.id, OPEN_A.id), TEAMS, OPEN_A.id)),
    ).toEqual([OPEN_A.id]);
    expect(
      Object.keys(leaveOtherGroups(as('athlete', FREE.id, OPEN_A.id), TEAMS, OPEN_A.id)),
    ).toEqual([OPEN_A.id]);
  });

  it('moves an athlete to another squad, out of the old squad’s teams', () => {
    const placed = as('athlete', SQUAD.id, OPEN_A.id, U20_SQUAD.id);
    expect(Object.keys(leaveOtherGroups(placed, TEAMS, U20_SQUAD.id))).toEqual([U20_SQUAD.id]);
  });

  it('keeps next season’s places', () => {
    const placed = as('athlete', SQUAD.id, OPEN_A.id, NEXT_SQUAD.id, NEXT_TEAM.id);
    expect(leaveOtherGroups(placed, TEAMS, NEXT_TEAM.id)).toEqual(placed);
  });

  it.each<TeamRole>(['coach', 'manager', 'physio'])('lets a %s stay in several teams', (role) => {
    const placed = as(role, SQUAD.id, OPEN_A.id, OPEN_B.id, FREE.id);
    expect(leaveOtherGroups(placed, TEAMS, OPEN_B.id)).toEqual(placed);
  });

  it('keeps a place where they are something other than an athlete', () => {
    const placed = { ...as('coach', OPEN_A.id), ...as('athlete', OPEN_B.id) };
    expect(leaveOtherGroups(placed, TEAMS, OPEN_B.id)).toEqual(placed);
  });

  it('changes nothing for a group they aren’t in, or one that doesn’t exist', () => {
    const placed = as('athlete', OPEN_A.id);
    expect(leaveOtherGroups(placed, TEAMS, OPEN_B.id)).toBe(placed);
    expect(
      leaveOtherGroups({ ...placed, gone: { team_role: 'athlete' as TeamRole } }, TEAMS, 'gone'),
    ).toEqual({
      ...placed,
      gone: { team_role: 'athlete' },
    });
  });
});

describe('teamsAfterSquadPhase', () => {
  const DONE = '2026-11-01T00:00:00Z';
  const done = (squad: Team): Team => ({
    ...squad,
    selections_completed_at: DONE,
  });
  const names = (teams: Team[]) => teams.map((t) => t.id);

  it('offers no team while every squad phase is still on', () => {
    expect(teamsAfterSquadPhase(TEAMS, [])).toEqual([]);
  });

  it('offers the teams of each squad whose squad phase is complete, and only those', () => {
    const teams = [done(SQUAD), OPEN_A, OPEN_B, U20_SQUAD, U20, FREE];
    expect(names(teamsAfterSquadPhase(teams, []))).toEqual([OPEN_A.id, OPEN_B.id]);
  });

  it('puts the teams of the squad they are in first', () => {
    const teams = [done(SQUAD), OPEN_A, OPEN_B, done(U20_SQUAD), U20];
    expect(names(teamsAfterSquadPhase(teams, []))).toEqual([U20.id, OPEN_A.id, OPEN_B.id]);
    expect(names(teamsAfterSquadPhase(teams, [SQUAD.id]))).toEqual([OPEN_A.id, OPEN_B.id, U20.id]);
  });

  it('offers only the newest season, the one new members join', () => {
    const teams = [done(SQUAD), OPEN_A, done(NEXT_SQUAD), NEXT_TEAM];
    expect(names(teamsAfterSquadPhase(teams, [SQUAD.id]))).toEqual([NEXT_TEAM.id]);
    // The newest season's squad phase still on: nothing yet, not last season's teams.
    expect(teamsAfterSquadPhase([done(SQUAD), OPEN_A, NEXT_SQUAD, NEXT_TEAM], [])).toEqual([]);
  });

  it('offers nothing in a club without squads, where members join a team straight away', () => {
    expect(teamsAfterSquadPhase([FREE, group('Other Team', 'team')], [])).toEqual([]);
    expect(teamsAfterSquadPhase([FREE, group('Other Team', 'team')], [], true)).toEqual([]);
  });

  it('offers a coach, manager or physio every team of the newest season, whatever the phase (Matt, 8 December 2026)', () => {
    const teams = [SQUAD, OPEN_A, OPEN_B, U20_SQUAD, U20, FREE];
    // An athlete waits for selections; staff don't.
    expect(teamsAfterSquadPhase(teams, [])).toEqual([]);
    expect(names(teamsAfterSquadPhase(teams, [], true)).sort()).toEqual(
      [OPEN_A.id, OPEN_B.id, U20.id].sort(),
    );
    expect(names(teamsAfterSquadPhase(teams, [U20_SQUAD.id], true))[0]).toBe(U20.id);
    // Still only the newest season.
    expect(names(teamsAfterSquadPhase([SQUAD, OPEN_A, NEXT_SQUAD, NEXT_TEAM], [], true))).toEqual([
      NEXT_TEAM.id,
    ]);
  });
});
