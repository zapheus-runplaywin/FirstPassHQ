/**
 * The admin's squad and team screens: Squads and teams
 * (src/app/admin/squads.tsx, with its Bring back control), a squad's or team's
 * own page where it's renamed or removed (team/[id].tsx, with
 * src/components/group-actions.tsx), naming a team
 * (admin/team/[id].tsx), placing returning members (admin/place/[id].tsx)
 * and Seasons (admin/seasons.tsx).
 *
 * The rules are in section 10 of the user guide ("Squads, teams and
 * selections", "Seasons"): removing a squad archives it with its teams and
 * keeps every record, a team is named from a squad of the same season,
 * starting a season moves nobody, and archiving deletes nothing. Each test
 * checks the exact write sent and what the screen says when it's refused.
 * Only admins reach these screens (the route tests cover that).
 */
import { act, fireEvent, screen, within } from 'expo-router/testing-library';
import { router } from 'expo-router';

import PlaceMembersScreen from '@/app/admin/place/[id]';
import SeasonsScreen from '@/app/admin/seasons';
import SquadsScreen from '@/app/admin/squads';
import CutSquadScreen from '@/app/admin/cut/[id]';
import NameTeamScreen from '@/app/admin/team/[id]';
import TeamScreen from '@/app/team/[id]';
import { supabase } from '@/lib/supabase';
import type { RosterEntry, Team } from '@/lib/types';

import {
  inSection,
  isChosen,
  optionsUnder,
  press,
  pressInSection,
  recordWrites,
  refuseTableWrites,
  rpcsNamed,
  spyOnBack,
  typeInto,
  type TableWrite,
} from './helpers/admin-screens';
import { openScreen, resetClub, setClubFeatures, settle, toneOf, type BackendOptions, type PersonaName } from './helpers/harness';

jest.mock('@/lib/club', () => jest.requireActual('./helpers/harness').clubModuleMock());
jest.mock('@/lib/club-choice', () => jest.requireActual('./helpers/harness').clubChoiceModuleMock());
jest.mock('@/constants/club', () => jest.requireActual('./helpers/harness').constantsClubMock());
jest.mock('@/lib/push', () => ({
  usePushNotifications: jest.fn(),
  useTodoNotifications: jest.fn(() => ({ on: true, permission: 'granted', save: jest.fn() })),
  useMessageNotifications: jest.fn(() => ({ settings: { messages: true, chat: true }, save: jest.fn() })),
  openNotificationSettings: jest.fn(),
  unregisterForPush: jest.fn(async () => {}),
}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@/global.css', () => ({}));

// Every wait in this file is on the screen settling (untilQuiet) or on fake
// timers, never on the clock. A test's wall time only grows when the machine
// is busy, so allow for that instead of failing at Jest's default 5 seconds.
jest.setTimeout(20_000);

let back: jest.SpyInstance;

beforeEach(() => {
  resetClub();
  (supabase.rpc as jest.Mock).mockClear();
  back = spyOnBack();
});

afterEach(() => back.mockRestore());

function group(id: string, name: string, extra: Partial<Team> = {}): Team {
  return {
    id,
    name,
    sort_order: 1,
    kind: 'squad',
    season: 2026,
    squad_id: null,
    selections_completed_at: null,
    ...extra,
  };
}

const SQUAD = group('squad-open', 'Open Squad');
const TEAM_A = group('team-open-a', 'Open A', { kind: 'team', squad_id: SQUAD.id });
const EMPTY_SQUAD = group('squad-17u', '17 & Under Squad', { sort_order: 2 });
const TEAM_B = group('team-open-b', 'Open B', { kind: 'team', squad_id: SQUAD.id, sort_order: 3 });

/** Answers the teams table: current groups, removed ones, or one by id. */
function teamsTable(current: Team[], removed: Team[] = [], log: TableWrite[] = []) {
  return recordWrites('teams', log, (q) => {
    const squadId = q.eq('squad_id');
    if (squadId !== undefined) return current.filter((t) => t.squad_id === squadId);
    if (q.eq('archived') === false) return current;
    if (q.eq('archived') === true) return removed;
    const id = q.eq('id');
    if (id !== undefined) return [...current, ...removed].filter((t) => t.id === id);
    return undefined;
  });
}

// ---------------------------------------------------------------------------
// Squads and teams

async function openSquads({
  current = [SQUAD, TEAM_A, EMPTY_SQUAD] as Team[],
  removed = [] as Team[],
  template = 'ammna_state_teams' as string | null,
  log = [] as TableWrite[],
  rpcErrors = {} as BackendOptions['rpcErrors'],
} = {}) {
  await openScreen('admin', { 'admin/squads': SquadsScreen }, '/admin/squads', {}, {
    tableHandlers: { teams: teamsTable(current, removed, log) },
    rpcs: { club_team_template: template },
    rpcErrors,
  });
}

/** The values a write's builder call was given, such as insert's row. */
const argsOf = (w: TableWrite, method: string) => w.calls.find((c) => c.method === method)?.args;

describe('Squads and teams, for a club with squads', () => {
  it('lists each squad with its teams and where its squad phase is up to', async () => {
    await openSquads();
    expect(screen.getByText(/^Your club uses squads\./)).toBeTruthy();
    expect(screen.getAllByText('Open Squad')[0]).toBeTruthy();
    expect(screen.getAllByText('2026–27 squad')).toHaveLength(2);
    // Open A's own line; the other is the form's Team choice.
    expect(screen.getAllByText('Team')).toHaveLength(2);
    // Renaming and removing are on each one's own page (UX review item 10).
    expect(screen.queryByText('Rename')).toBeNull();
    expect(screen.queryByText('Remove')).toBeNull();
    expect(screen.getByText('Squad phase in progress. Coaches look after everyone in the squad.')).toBeTruthy();
    expect(screen.getByText('Name the teams from this squad to finish the squad phase.')).toBeTruthy();
    // Only the squad with a team can be marked complete.
    expect(screen.getAllByText('Mark squad phase complete')).toHaveLength(1);
    expect(screen.queryByText('Choose a starting setup')).toBeNull();
  });

  it('opens a squad’s page and a team’s page, where an admin names the team and chooses captains', async () => {
    const push = jest.spyOn(router, 'push').mockImplementation(() => {});
    await openSquads();
    // The squad's card comes before the Named from squad choice.
    await fireEvent.press(screen.getAllByText('Open Squad')[0]);
    expect(push).toHaveBeenLastCalledWith({ pathname: '/team/[id]', params: { id: SQUAD.id } });
    await fireEvent.press(screen.getByText('Open A'));
    expect(push).toHaveBeenLastCalledWith({ pathname: '/team/[id]', params: { id: TEAM_A.id } });
    push.mockRestore();
  });

  it('shows a new name, or a group gone, on the way back from its page', async () => {
    const current = [SQUAD, TEAM_A];
    await openScreen('admin', { 'admin/squads': SquadsScreen, 'team/[id]': TeamScreen }, '/admin/squads', {}, {
      tableHandlers: { teams: (q) => teamsTable(current)(q) },
      rpcs: { club_team_template: 'ammna_state_teams' },
    });
    await act(() => router.push({ pathname: '/team/[id]', params: { id: TEAM_A.id } }));
    await settle();
    current[1] = { ...TEAM_A, name: 'Open Gold' };
    await act(() => router.dismissTo('/admin/squads'));
    await settle();
    expect(screen.getByText('Open Gold')).toBeTruthy();
    expect(screen.queryByText('Open A')).toBeNull();
  });

  it('needs a name, then a squad, before adding a team named from it', async () => {
    const log: TableWrite[] = [];
    await openSquads({ log });
    await press('Add team');
    expect(screen.getByText('Please enter a name.')).toBeTruthy();
    await typeInto('Name', '  Open B  ');
    await press('Add team');
    expect(screen.getByText('Choose the squad the team is named from.')).toBeTruthy();
    expect(log).toEqual([]);

    await pressInSection('Named from squad', 'Open Squad');
    await press('Add team');
    expect(log).toHaveLength(1);
    expect(argsOf(log[0], 'insert')).toEqual([
      { name: 'Open B', kind: 'team', squad_id: SQUAD.id, season: 2026, sort_order: 2 },
    ]);
    expect(screen.queryByText('Choose the squad the team is named from.')).toBeNull();
  });

  it('adds a squad to the newest season, after the other squads', async () => {
    const log: TableWrite[] = [];
    await openSquads({ log });
    await press('Squad');
    expect(screen.queryByText('Named from squad')).toBeNull();
    await typeInto('Name', '20 & Under Squad');
    await press('Add squad');
    expect(argsOf(log[0], 'insert')).toEqual([
      { name: '20 & Under Squad', kind: 'squad', season: 2026, sort_order: 3 },
    ]);
  });

  it('says when the name is already taken this season', async () => {
    await openSquads();
    refuseTableWrites('teams', { message: 'duplicate key value', code: '23505' });
    await press('Squad');
    await typeInto('Name', 'Open Squad');
    await press('Add squad');
    expect(screen.getByText('There is already a squad or team with that name this season.')).toBeTruthy();
  });

  it('shows any other refusal as the database gives it', async () => {
    await openSquads();
    refuseTableWrites('teams', { message: 'Only admins can add squads' });
    await press('Squad');
    await typeInto('Name', 'New Squad');
    await press('Add squad');
    expect(screen.getByText('Only admins can add squads')).toBeTruthy();
  });

  it('marks a squad phase complete after asking, and can undo it', async () => {
    await openSquads();
    await press('Mark squad phase complete');
    expect(screen.getByText('Mark the squad phase complete for Open Squad?')).toBeTruthy();
    await press('Cancel');
    expect(rpcsNamed('set_selections_complete')).toEqual([]);
    await press('Mark squad phase complete');
    await press('Mark complete');
    expect(rpcsNamed('set_selections_complete')).toEqual([
      ['set_selections_complete', { p_squad_id: SQUAD.id, p_complete: true }],
    ]);
  });

  it('undoes a completed squad phase', async () => {
    await openSquads({
      current: [{ ...SQUAD, selections_completed_at: '2026-09-01T00:00:00Z' }, TEAM_A],
    });
    expect(screen.getByText(/^Squad phase complete since .*\. Coaches look after their team’s athletes\.$/)).toBeTruthy();
    await press('Undo');
    expect(rpcsNamed('set_selections_complete')).toEqual([
      ['set_selections_complete', { p_squad_id: SQUAD.id, p_complete: false }],
    ]);
  });

  it('shows a refused squad phase change', async () => {
    await openSquads({ rpcErrors: { set_selections_complete: 'Name a team first' } });
    await press('Mark squad phase complete');
    await press('Mark complete');
    expect(screen.getByText('Name a team first')).toBeTruthy();
  });

  it('puts a team that has no squad into a squad of the same season', async () => {
    const ownTeam = group('team-own', 'Opens Team', { kind: 'team', sort_order: 3 });
    const lastSeason = group('squad-old', 'Old Squad', { season: 2025 });
    await openSquads({ current: [SQUAD, ownTeam, lastSeason] });
    await press('Put Opens Team in a squad');
    expect(optionsUnder('Put Opens Team in')).toEqual(['Open Squad']);
    await press('Put in squad');
    expect(screen.getByText('Choose a squad.')).toBeTruthy();
    expect(rpcsNamed('admin_put_team_in_squad')).toEqual([]);
    await pressInSection('Put Opens Team in', 'Open Squad');
    await press('Put in squad');
    expect(rpcsNamed('admin_put_team_in_squad')).toEqual([
      ['admin_put_team_in_squad', { p_team_id: ownTeam.id, p_squad_id: SQUAD.id }],
    ]);
  });
});

/** A squad's or team's own page, where an admin renames or removes it. */
async function openGroup(target: Team, { log = [], who = 'admin' }: { log?: TableWrite[]; who?: PersonaName } = {}) {
  await openScreen(who, { 'team/[id]': TeamScreen }, `/team/${target.id}`, {}, {
    tableHandlers: { teams: teamsTable([target], [], log) },
  });
}

describe('renaming and removing a squad or team', () => {
  it.each<[string, PersonaName]>([
    ['a member of the squad', 'athlete'],
    ['its coach', 'coach'],
  ])('offers neither to %s', async (_l, who) => {
    await openGroup(SQUAD, { who });
    expect(screen.queryByText('Rename')).toBeNull();
    expect(screen.queryByText('Remove')).toBeNull();
  });

  it('renames a squad, needing a name', async () => {
    const log: TableWrite[] = [];
    await openGroup(SQUAD, { log });
    await press('Rename');
    await typeInto('Squad name', '   ');
    await press('Save name');
    expect(screen.getByText('Please enter a name.')).toBeTruthy();
    expect(log).toEqual([]);
    await typeInto('Squad name', ' Mixed Open Squad ');
    await press('Save name');
    expect(log).toEqual([
      {
        table: 'teams',
        calls: [
          { method: 'update', args: [{ name: 'Mixed Open Squad' }] },
          { method: 'eq', args: ['id', SQUAD.id] },
        ],
      },
    ]);
    expect(screen.queryByText('Save name')).toBeNull();
    // The page stays open, for the renamed squad.
    expect(back).not.toHaveBeenCalled();
  });

  it('says when the new name is already taken', async () => {
    await openGroup(SQUAD);
    refuseTableWrites('teams', { message: 'duplicate', code: '23505' });
    await press('Rename');
    await typeInto('Squad name', 'Open A');
    await press('Save name');
    expect(screen.getByText('There is already a squad or team with that name this season.')).toBeTruthy();
    expect(screen.getByText('Save name')).toBeTruthy();
  });

  it('removes a squad with its teams after asking, archiving rather than deleting', async () => {
    const replace = jest.spyOn(router, 'replace').mockImplementation(() => {});
    const log: TableWrite[] = [];
    await openGroup(SQUAD, { log });
    await press('Remove');
    expect(screen.getByText('Remove Open Squad from this season?')).toBeTruthy();
    expect(screen.getByText(/^It and its teams leave this season’s lists/)).toBeTruthy();
    await press('Cancel');
    expect(log).toEqual([]);
    await press('Remove');
    await pressInSection('Remove Open Squad from this season?', 'Remove');
    expect(log).toEqual([
      {
        table: 'teams',
        calls: [
          { method: 'update', args: [{ archived: true }] },
          { method: 'or', args: [`id.eq.${SQUAD.id},squad_id.eq.${SQUAD.id}`] },
        ],
      },
    ]);
    expect(log[0].calls.map((c) => c.method)).not.toContain('delete');
    // Its page has nothing left to show, so the admin is back at the list.
    expect(replace).toHaveBeenCalledWith('/admin/squads');
    replace.mockRestore();
  });

  it('removes only the team when it’s a team', async () => {
    const log: TableWrite[] = [];
    const ownTeam = group('team-own', 'Opens Team', { kind: 'team' });
    await openGroup(ownTeam, { log });
    await press('Remove');
    expect(screen.getByText(/^It leaves this season’s lists/)).toBeTruthy();
    await pressInSection('Remove Opens Team from this season?', 'Remove');
    expect(log[0].calls).toContainEqual({ method: 'or', args: [`id.eq.${ownTeam.id},squad_id.eq.${ownTeam.id}`] });
  });

  it('shows a refused removal and keeps asking', async () => {
    await openGroup(SQUAD);
    refuseTableWrites('teams', { message: 'Only admins can remove squads' });
    await press('Remove');
    await pressInSection('Remove Open Squad from this season?', 'Remove');
    expect(screen.getByText('Only admins can remove squads')).toBeTruthy();
    expect(screen.getByText('Remove Open Squad from this season?')).toBeTruthy();
  });

  it.each<[string, Team, string]>([
    ['a squad with its teams', group('old-squad', 'Old Squad'), 'id.eq.old-squad,squad_id.eq.old-squad'],
    [
      'a team with its squad',
      group('old-team', 'Old Team', { kind: 'team', squad_id: SQUAD.id }),
      `id.eq.old-team,id.eq.${SQUAD.id}`,
    ],
    ['a team on its own', group('lone-team', 'Lone Team', { kind: 'team' }), 'id.eq.lone-team'],
  ])('brings back %s', async (_l, removed, filter) => {
    const log: TableWrite[] = [];
    await openSquads({ current: [SQUAD], removed: [removed], log });
    expect(screen.getByText('Removed this season')).toBeTruthy();
    expect(screen.getByText(`${removed.name} · ${removed.kind}`)).toBeTruthy();
    await press('Bring back');
    expect(log).toEqual([
      {
        table: 'teams',
        calls: [
          { method: 'update', args: [{ archived: false }] },
          { method: 'or', args: [filter] },
        ],
      },
    ]);
  });

  it('shows a refused bring-back', async () => {
    await openSquads({ current: [SQUAD], removed: [group('old-squad', 'Old Squad')] });
    refuseTableWrites('teams', { message: 'That season is archived' });
    await press('Bring back');
    expect(screen.getByText('That season is archived')).toBeTruthy();
  });
});

describe('a club’s starting setup', () => {
  it('asks a new club to choose a setup, and applies the one chosen', async () => {
    await openSquads({ current: [], template: null });
    expect(screen.getByText('Choose a starting setup')).toBeTruthy();
    expect(screen.getByText('Mixed Open Squad, Open Squad, 20 & Under Squad, 17 & Under Squad')).toBeTruthy();
    // Nothing to add to until a setup is chosen, and no way out of choosing.
    expect(screen.queryByText('Add a squad or team')).toBeNull();
    expect(screen.queryByText('Cancel')).toBeNull();
    await press('Use WA Netball League');
    expect(rpcsNamed('admin_apply_team_template')).toEqual([
      ['admin_apply_team_template', { p_template: 'wanl' }],
    ]);
    expect(screen.queryByText('Choose a starting setup')).toBeNull();
  });

  it('shows a refused setup and keeps asking', async () => {
    await openSquads({
      current: [],
      template: null,
      rpcErrors: { admin_apply_team_template: 'The club already has squads' },
    });
    await press('Start blank');
    expect(screen.getByText('The club already has squads')).toBeTruthy();
    expect(screen.getByText('Choose a starting setup')).toBeTruthy();
  });

  it('lets a club that started blank pick a setup until it adds a group', async () => {
    await openSquads({ current: [], template: 'blank' });
    expect(screen.getByText('No squads or teams yet. Add your first squad below.')).toBeTruthy();
    expect(screen.getByText('Add a squad or team')).toBeTruthy();
    await press('Use a starting setup instead');
    expect(screen.getByText('Choose a starting setup')).toBeTruthy();
    await press('Cancel');
    expect(screen.queryByText('Choose a starting setup')).toBeNull();
  });

  it('never offers a setup to a club that has squads', async () => {
    await openSquads({ template: null });
    expect(screen.queryByText('Choose a starting setup')).toBeNull();
    expect(screen.queryByText('Use a starting setup instead')).toBeNull();
  });
});

describe('Teams, for a club without squads', () => {
  const OWN = group('team-opens', 'Opens Team', { kind: 'team' });

  it('adds a team straight away, with no squad to choose', async () => {
    setClubFeatures({ squads: false });
    const log: TableWrite[] = [];
    await openSquads({ current: [OWN], log });
    expect(screen.getByText(/^Your club doesn’t use squads/)).toBeTruthy();
    expect(screen.getByText('2026–27 team')).toBeTruthy();
    expect(screen.queryByText('Squad')).toBeNull();
    expect(screen.queryByText(/^Put .* in a squad$/)).toBeNull();
    expect(screen.queryByText(/squad phase/)).toBeNull();
    expect(screen.queryByText('End squads now instead')).toBeNull();
    await typeInto('Name', 'Futures Team');
    await press('Add team');
    expect(argsOf(log[0], 'insert')).toEqual([{ name: 'Futures Team', kind: 'team', season: 2026, sort_order: 2 }]);
  });

  it('ends squads left from before they were switched off, after asking', async () => {
    setClubFeatures({ squads: false });
    await openSquads({ current: [SQUAD, TEAM_A, OWN] });
    expect(screen.getByText(/Squads from before squads were switched off keep working until their season ends/)).toBeTruthy();
    await press('End squads now instead');
    expect(screen.getByText('Are you sure you want to end squads now?')).toBeTruthy();
    await press('Cancel');
    expect(rpcsNamed('admin_end_squads_now')).toEqual([]);
    await press('End squads now instead');
    await press('Yes, end squads now');
    expect(rpcsNamed('admin_end_squads_now')).toEqual([['admin_end_squads_now', undefined]]);
    expect(screen.queryByText('Are you sure you want to end squads now?')).toBeNull();
  });

  it('shows a refused end to squads', async () => {
    setClubFeatures({ squads: false });
    await openSquads({ current: [SQUAD, OWN], rpcErrors: { admin_end_squads_now: 'Turn squads off first' } });
    await press('End squads now instead');
    await press('Yes, end squads now');
    expect(screen.getByText('Turn squads off first')).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------
// Naming a team

function entry(profile_id: string, full_name: string, team_role: RosterEntry['team_role'], extra: Partial<RosterEntry> = {}): RosterEntry {
  return { profile_id, full_name, team_role, coach_title: null, selection: null, ...extra };
}

const SQUAD_ROSTER = [
  entry('a1', 'Ava Athlete', 'athlete'),
  entry('a2', 'Ben Athlete', 'athlete'),
  entry('c1', 'Cam Coach', 'coach', { coach_title: 'assistant_coach' }),
  entry('m1', 'Mo Manager', 'manager'),
  entry('p1', 'Pat Physio', 'physio'),
];

async function openTeam(
  teamId: string,
  {
    rosters = {} as Record<string, RosterEntry[]>,
    people = [] as unknown[],
    elsewhere = {} as Record<string, unknown[]>,
    proposal = null as unknown,
    markers = [] as unknown[],
    rpcErrors = {} as BackendOptions['rpcErrors'],
  } = {},
) {
  await openScreen('admin', { 'admin/team/[id]': NameTeamScreen }, `/admin/team/${teamId}`, {}, {
    tableHandlers: {
      teams: teamsTable([SQUAD, TEAM_A, TEAM_B, group('team-own', 'Opens Team', { kind: 'team' })]),
      profiles: (q) => (q.eq('status') === 'approved' ? people : undefined),
    },
    rpcHandlers: {
      team_roster: (args) => rosters[args.p_team_id as string] ?? [],
      athletes_in_other_teams: (args) => elsewhere[args.p_team_id as string] ?? [],
      team_injury_markers: () => markers,
      admin_team_proposal: () => proposal,
    },
    rpcErrors,
  });
}

describe('cutting a squad after its rounds (SEL-29)', () => {
  const roster = [
    entry('c1', 'Cam Coach', 'coach'),
    entry('a1', 'Ava Athlete', 'athlete'),
    entry('a2', 'Ben Athlete', 'athlete'),
    entry('a3', 'Remy Coach', 'athlete'),
    entry('a4', 'Tay Temporary', 'athlete', { temporary_until: '2027-01-10' }),
  ];
  const proposal = {
    id: 'tp1', round_name: 'Trials', sent_by_name: 'Casey Coach', sent_at: '2026-12-20T04:00:00Z',
    places: [{ athlete_id: 'a1', selection: 'touring' }], left_to_you: [{ id: 'a3', name: 'Remy Coach' }],
  };
  const openCut = (waiting: unknown = null, rpcErrors: BackendOptions['rpcErrors'] = {}, squad = SQUAD) =>
    openScreen('admin', { 'admin/cut/[id]': CutSquadScreen }, `/admin/cut/${squad.id}`, {}, {
      tableHandlers: { teams: teamsTable([SQUAD, TEAM_A]) },
      rpcHandlers: { team_roster: () => roster, admin_team_proposal: () => waiting },
      rpcErrors,
    });

  it('starts with everyone staying, and names who leaves before anything changes', async () => {
    await openCut();
    expect(screen.getByText('3 staying · 0 not staying')).toBeTruthy();
    expect(screen.queryByText('Cam Coach')).toBeNull();
    expect(screen.queryByText('Tay Temporary')).toBeNull();
    expect(screen.queryByText(/^Cut \d/)).toBeNull();
    await pressInSection('Ben Athlete', 'Not staying');
    await press('Cut 1 from the squad');
    expect(screen.getByText(/^Leaving: Ben Athlete\. .*Check the head coach has talked to them first\.$/)).toBeTruthy();
    expect(rpcsNamed('admin_cut_squad')).toEqual([]);
    await press('Confirm the squad');
    expect(rpcsNamed('admin_cut_squad')).toEqual([['admin_cut_squad', { p_squad_id: SQUAD.id, p_leaving: ['a2'], p_proposal_id: null }]]);
  });

  it('warns that the auditor hasn’t signed off and who doesn’t agree, in counts, and never stops the admin (SEL-33, SEL-35)', async () => {
    await openScreen('admin', { 'admin/cut/[id]': CutSquadScreen }, `/admin/cut/${SQUAD.id}`, {}, {
      tableHandlers: { teams: teamsTable([SQUAD, TEAM_A]) },
      rpcHandlers: {
        team_roster: () => roster, admin_team_proposal: () => proposal,
        team_proposal_answers_for: () => ({ agreement: { agreed: 2, disagreed: 1, waiting: 0 }, audit: { auditors: 1, signed: 0, raised: 0 }, selectors: [{ name: 'Ola Selector', proposed: false, agrees: false, reason: 'SECRET', reason_hidden: false, answered_at: null }] }),
      },
    });
    expect(screen.getByText('2 of 3 selectors agree · 1 doesn’t')).toBeTruthy();
    expect(screen.getByText('The auditor hasn’t signed off yet')).toBeTruthy();
    expect(screen.queryByText(/SECRET|Ola Selector/)).toBeNull();
    await press('Use what they proposed');
    await press('Cut 1 from the squad');
    expect(screen.getByText(/^Before you confirm: The auditor hasn’t signed off yet\. .*Leaving: Ben Athlete\./)).toBeTruthy();
    await press('Confirm the squad');
    expect(rpcsNamed('admin_cut_squad')).toEqual([['admin_cut_squad', { p_squad_id: SQUAD.id, p_leaving: ['a2'], p_proposal_id: 'tp1' }]]);
  });

  it('uses who the head coach proposed, leaving their own child as they are', async () => {
    await openCut(proposal);
    expect(screen.getByText('Casey Coach proposed who stays')).toBeTruthy();
    expect(screen.getByText(/so Remy Coach is left to you\.$/)).toBeTruthy();
    expect(screen.getByText('3 staying · 0 not staying')).toBeTruthy();
    await press('Use what they proposed');
    expect(isChosen(inSection('Ben Athlete', 'Not staying'))).toBe(true);
    expect(isChosen(inSection('Remy Coach', 'Staying'))).toBe(true);
    await press('Cut 1 from the squad');
    await press('Confirm the squad');
    expect(rpcsNamed('admin_cut_squad')).toEqual([['admin_cut_squad', { p_squad_id: SQUAD.id, p_leaving: ['a2'], p_proposal_id: 'tp1' }]]);
  });

  it('sends it back, and shows why a cut was refused', async () => {
    await openCut(proposal, { admin_cut_squad: 'Someone you chose has already left the squad. Open it again.' });
    await press('Send back');
    await press('Send back');
    expect(rpcsNamed('admin_send_back_team_proposal')).toEqual([['admin_send_back_team_proposal', { p_proposal_id: 'tp1' }]]);
    expect(screen.queryByText('Casey Coach proposed who stays')).toBeNull();
    await pressInSection('Ava Athlete', 'Not staying');
    await press('Cut 1 from the squad');
    await press('Confirm the squad');
    expect(screen.getByText('Someone you chose has already left the squad. Open it again.')).toBeTruthy();
    expect(screen.getByText('2 staying · 1 not staying')).toBeTruthy();
  });

  it('is only for a squad', async () => {
    await openCut(null, {}, TEAM_A as typeof SQUAD);
    expect(screen.getByText('Squad not found.')).toBeTruthy();
  });
});

describe('naming a team from its squad', () => {
  const rosters = {
    [SQUAD.id]: SQUAD_ROSTER,
    [TEAM_A.id]: [entry('a1', 'Ava Athlete', 'athlete', { selection: 'training_partner' })],
    // Pip moved out of the squad into Open B, so Open A can pick them from there.
    [TEAM_B.id]: [entry('p2', 'Pip Physio', 'physio')],
  };

  it('marks an injured or recently cleared athlete, with no details (Matt, 5 December 2026)', async () => {
    await openTeam(TEAM_A.id, {
      rosters,
      markers: [
        { athlete_id: 'a1', marker: 'injured', since: '2026-11-28' },
        { athlete_id: 'a2', marker: 'cleared', since: '2026-12-03' },
      ],
    });
    expect(rpcsNamed('team_injury_markers')).toEqual([['team_injury_markers', { p_team_id: TEAM_A.id }]]);
    expect(screen.getByText(/^Injured since /)).toBeTruthy();
    expect(screen.getByText(/^Cleared /)).toBeTruthy();
  });

  it('marks nobody when the club has injuries switched off', async () => {
    setClubFeatures({ injuries: false });
    await openTeam(TEAM_A.id, { rosters, markers: [{ athlete_id: 'a1', marker: 'injured', since: '2026-11-28' }] });
    expect(screen.queryByText(/^Injured since /)).toBeNull();
  });

  it('shows an admin their own place as an athlete without letting them change it (ACC-19)', async () => {
    await openTeam(TEAM_A.id, {
      rosters: {
        ...rosters,
        [SQUAD.id]: [...SQUAD_ROSTER, entry('admin', 'Alex Admin', 'athlete')],
        [TEAM_A.id]: [...rosters[TEAM_A.id], entry('admin', 'Alex Admin', 'athlete', { selection: 'touring' })],
      },
    });
    expect(screen.getByText('Alex Admin · Athlete')).toBeTruthy();
    expect(screen.getByText('Final team. Another admin picks you.')).toBeTruthy();
    // Only the others have Final team chips to press.
    expect(screen.getAllByText('Final team')).toHaveLength(2);
    expect(screen.getByText('1 final team · 1 training partner')).toBeTruthy();
    await press('Save team');
    await press('Save now');
    // Their place goes back as it was, so the save doesn't change it.
    expect(rpcsNamed('admin_set_team_members')[0]?.[1]).toMatchObject({
      p_members: expect.arrayContaining([
        { profile_id: 'admin', team_role: 'athlete', selection: 'touring', coach_title: null },
      ]),
    });
  });

  it('starts from who is in the team, and saves the people picked with their roles', async () => {
    await openTeam(TEAM_A.id, { rosters });
    expect(screen.getByText('0 final team · 1 training partner')).toBeTruthy();
    expect(screen.getByText('Choosing from the Open Squad. People not selected stay in the squad. A physio selected for a team moves out of the squad, and back when selected for none of its teams.')).toBeTruthy();
    expect(isChosen(inSection('Ava Athlete · Athlete', 'Training partner'))).toBe(true);
    expect(isChosen(inSection('Ben Athlete · Athlete', 'Not selected this time'))).toBe(true);

    await pressInSection('Ben Athlete · Athlete', 'Final team');
    await pressInSection('Mo Manager · Manager', 'In this team');
    expect(screen.getByText('1 final team · 1 training partner')).toBeTruthy();
    await press('Save team');
    await press('Save now');
    expect(rpcsNamed('admin_set_team_members')).toEqual([
      [
        'admin_set_team_members',
        {
          p_team_id: TEAM_A.id,
          p_members: [
            { profile_id: 'a1', team_role: 'athlete', selection: 'training_partner', coach_title: null },
            { profile_id: 'a2', team_role: 'athlete', selection: 'touring', coach_title: null },
            { profile_id: 'm1', team_role: 'manager', selection: null, coach_title: null },
          ],
        },
      ],
    ]);
    expect(back).toHaveBeenCalledTimes(1);
  });

  it('says who joins, leaves or changes place before it saves', async () => {
    await openTeam(TEAM_A.id, { rosters });
    await pressInSection('Ava Athlete · Athlete', 'Final team');
    await pressInSection('Ben Athlete · Athlete', 'Final team');
    await press('Save team');
    expect(rpcsNamed('admin_set_team_members')).toEqual([]);
    expect(screen.getByText(/^Joining: Ben Athlete\. New place: Ava Athlete\. Everyone in the team sees it as soon as you save\./)).toBeTruthy();
    await press('Cancel');
    expect(rpcsNamed('admin_set_team_members')).toEqual([]);
  });

  describe('a team its head coach proposed (SEL-27)', () => {
    const proposal = {
      id: 'tp1', round_name: 'Trials', sent_by_name: 'Casey Coach', sent_at: '2026-12-20T04:00:00Z',
      places: [{ athlete_id: 'a2', selection: 'touring' }],
      left_to_you: [{ id: 'a3', name: 'Remy Coach' }],
    };
    const withOwnChild = {
      ...rosters,
      [SQUAD.id]: [...SQUAD_ROSTER, entry('a3', 'Remy Coach', 'athlete')],
      [TEAM_A.id]: [...rosters[TEAM_A.id], entry('a3', 'Remy Coach', 'athlete', { selection: 'touring' })],
    };

    it('changes nothing until the admin uses it, then confirms it with the team', async () => {
      await openTeam(TEAM_A.id, { rosters: withOwnChild, proposal });
      expect(screen.getByText('Casey Coach proposed this team')).toBeTruthy();
      expect(screen.getByText(/^1 final team · 0 training partners, from Trials, sent .*20.*2026$/)).toBeTruthy();
      expect(screen.getByText(/so Remy Coach is left to you\.$/)).toBeTruthy();
      expect(isChosen(inSection('Ava Athlete · Athlete', 'Training partner'))).toBe(true);

      await press('Use these places');
      expect(isChosen(inSection('Ava Athlete · Athlete', 'Not selected this time'))).toBe(true);
      expect(isChosen(inSection('Ben Athlete · Athlete', 'Final team'))).toBe(true);
      // The head coach's own child keeps the place they have.
      expect(isChosen(inSection('Remy Coach · Athlete', 'Final team'))).toBe(true);
      expect(rpcsNamed('admin_confirm_team_proposal')).toEqual([]);

      await press('Save team');
      expect(screen.getByText(/^Joining: Ben Athlete\. Leaving: Ava Athlete\. /)).toBeTruthy();
      await press('Confirm the team');
      expect(rpcsNamed('admin_set_team_members')).toEqual([]);
      expect(rpcsNamed('admin_confirm_team_proposal')).toEqual([
        [
          'admin_confirm_team_proposal',
          {
            p_proposal_id: 'tp1',
            p_members: [
              { profile_id: 'a2', team_role: 'athlete', selection: 'touring', coach_title: null },
              { profile_id: 'a3', team_role: 'athlete', selection: 'touring', coach_title: null },
            ],
          },
        ],
      ]);
    });

    it('goes on waiting when the admin saves without using it', async () => {
      await openTeam(TEAM_A.id, { rosters, proposal });
      await press('Save team');
      await press('Save now');
      expect(rpcsNamed('admin_confirm_team_proposal')).toEqual([]);
      expect(rpcsNamed('admin_set_team_members')).toHaveLength(1);
    });

    it('goes back to the head coach once confirmed', async () => {
      await openTeam(TEAM_A.id, { rosters, proposal });
      await press('Send back');
      expect(rpcsNamed('admin_send_back_team_proposal')).toEqual([]);
      await press('Send back');
      expect(rpcsNamed('admin_send_back_team_proposal')).toEqual([['admin_send_back_team_proposal', { p_proposal_id: 'tp1' }]]);
      expect(screen.queryByText('Casey Coach proposed this team')).toBeNull();
    });
  });

  it('brings a coach’s title from the squad, and saves the one chosen', async () => {
    await openTeam(TEAM_A.id, { rosters });
    expect(screen.queryByText('Cam Coach: head or assistant coach')).toBeNull();
    await pressInSection('Cam Coach · Assistant Coach', 'In this team');
    expect(isChosen(inSection('Cam Coach: head or assistant coach', 'Assistant Coach'))).toBe(true);
    await pressInSection('Cam Coach: head or assistant coach', 'Head Coach');
    await press('Save team');
    await press('Save now');
    expect(rpcsNamed('admin_set_team_members')[0][1]!.p_members).toContainEqual({
      profile_id: 'c1',
      team_role: 'coach',
      selection: null,
      coach_title: 'head_coach',
    });
  });

  it('picks a physio from the squad, or one already moved into another of its teams (Matt, 20 October)', async () => {
    await openTeam(TEAM_A.id, { rosters });
    expect(isChosen(inSection('Pat Physio · Physio', 'Not in this team'))).toBe(true);
    expect(isChosen(inSection('Pip Physio · Physio', 'Not in this team'))).toBe(true);
    await pressInSection('Pat Physio · Physio', 'In this team');
    await pressInSection('Pip Physio · Physio', 'In this team');
    await press('Save team');
    await press('Save now');
    const picked = rpcsNamed('admin_set_team_members')[0][1]!.p_members;
    expect(picked).toContainEqual({ profile_id: 'p1', team_role: 'physio', selection: null, coach_title: null });
    expect(picked).toContainEqual({ profile_id: 'p2', team_role: 'physio', selection: null, coach_title: null });
  });

  it('lists a physio in this team who has left the squad, as in the team', async () => {
    await openTeam(TEAM_A.id, {
      rosters: { ...rosters, [TEAM_A.id]: [...rosters[TEAM_A.id], entry('p3', 'Pia Physio', 'physio')] },
    });
    expect(isChosen(inSection('Pia Physio · Physio', 'In this team'))).toBe(true);
    expect(screen.getAllByText(/Pia Physio/)).toHaveLength(1);
  });

  it('says an athlete is in one team at a time, and coaches can be in more', async () => {
    await openTeam(TEAM_A.id, { rosters });
    expect(
      screen.getByText(
        'An athlete can be in only one team at a time. Selecting an athlete who is in another team moves them here when you save. Coaches can be in more than one team.',
      ),
    ).toBeTruthy();
    expect(rpcsNamed('athletes_in_other_teams')).toEqual([['athletes_in_other_teams', { p_team_id: TEAM_A.id }]]);
  });

  it('shows the team an athlete is in now, and that saving moves them (Matt, 20 November 2026)', async () => {
    await openTeam(TEAM_A.id, {
      rosters,
      elsewhere: { [TEAM_A.id]: [{ profile_id: 'a2', team_id: TEAM_B.id, team_name: TEAM_B.name }] },
    });
    expect(screen.getByText(`In ${TEAM_B.name} now.`)).toBeTruthy();
    // Ava is in no other team, so nothing is said about her.
    expect(screen.getAllByText(/ now\.$/)).toHaveLength(1);
    await pressInSection('Ben Athlete · Athlete', 'Final team');
    expect(screen.queryByText(`In ${TEAM_B.name} now.`)).toBeNull();
    expect(screen.getByText(`Moves here from ${TEAM_B.name} when you save.`)).toBeTruthy();
    await press('Save team');
    await press('Save now');
    expect(rpcsNamed('admin_set_team_members')[0][1]!.p_members).toContainEqual({
      profile_id: 'a2',
      team_role: 'athlete',
      selection: 'touring',
      coach_title: null,
    });
  });

  it('shows the squad’s other teams a coach is in, and keeps them', async () => {
    await openTeam(TEAM_A.id, {
      rosters: { ...rosters, [TEAM_B.id]: [...rosters[TEAM_B.id], entry('c1', 'Cam Coach', 'coach')] },
    });
    expect(screen.getByText(`Also coaches ${TEAM_B.name}.`)).toBeTruthy();
    await pressInSection('Cam Coach · Assistant Coach', 'In this team');
    expect(screen.queryByText(/Moves here from/)).toBeNull();
    expect(screen.getByText(`Also coaches ${TEAM_B.name}.`)).toBeTruthy();
  });

  it('shows the database’s refusal when an athlete would be in two teams', async () => {
    await openTeam(TEAM_A.id, {
      rosters,
      rpcErrors: {
        admin_set_team_members: 'Ben Athlete is already in Open B. An athlete can be in only one team at a time.',
      },
    });
    await press('Save team');
    await press('Save now');
    expect(
      screen.getByText('Ben Athlete is already in Open B. An athlete can be in only one team at a time.'),
    ).toBeTruthy();
    expect(back).not.toHaveBeenCalled();
  });

  it('leaves out everyone not selected', async () => {
    await openTeam(TEAM_A.id, { rosters });
    await pressInSection('Ava Athlete · Athlete', 'Not selected this time');
    await press('Save team');
    await press('Save now');
    expect(rpcsNamed('admin_set_team_members')[0][1]!.p_members).toEqual([]);
  });

  it('shows a refused save and stays', async () => {
    await openTeam(TEAM_A.id, { rosters, rpcErrors: { admin_set_team_members: 'Only admins can name teams' } });
    await press('Save team');
    await press('Save now');
    expect(screen.getByText('Only admins can name teams')).toBeTruthy();
    expect(back).not.toHaveBeenCalled();
  });

  it('says when nobody is in the squad yet', async () => {
    await openTeam(TEAM_A.id);
    expect(screen.getByText('No one is in the squad yet. Add members to the squad from Members first.')).toBeTruthy();
  });

  it.each([
    ['a squad', SQUAD.id],
    ['a group that doesn’t exist', 'nothing'],
  ])('refuses to name %s as a team', async (_l, id) => {
    await openTeam(id, { rosters });
    expect(screen.getByText('Team not found.')).toBeTruthy();
    expect(screen.queryByText('Save team')).toBeNull();
    expect(rpcsNamed('team_roster')).toEqual([]);
  });
});

describe('choosing who is in a team without a squad', () => {
  it('lists approved athletes first, then coaches and managers, by the role they’re in the team as', async () => {
    await openTeam('team-own', {
      rosters: { 'team-own': [entry('ac', 'Alex Both', 'coach', { coach_title: 'assistant_coach' })] },
      people: [
        { id: 'mg', full_name: 'Mia Manager', email: null, role: 'manager', extra_roles: [] },
        { id: 'ac', full_name: 'Alex Both', email: null, role: 'athlete', extra_roles: ['coach'] },
        { id: 'at', full_name: null, email: 'nameless@example.test', role: 'athlete', extra_roles: [] },
      ],
    });
    expect(
      screen.getByText('Choosing from everyone approved as an athlete, coach or manager. Add guardians from their member page.'),
    ).toBeTruthy();
    const labels = screen
      .container.queryAll((n) => typeof n.type === 'string' && typeof n.props.children === 'string')
      .map((n) => n.props.children as string)
      .filter((t) => / · /.test(t) && !/final team/.test(t));
    expect(labels).toEqual([
      'nameless@example.test · Athlete',
      'Alex Both · Assistant Coach',
      'Mia Manager · Manager',
    ]);
    expect(isChosen(inSection('Alex Both · Assistant Coach', 'In this team'))).toBe(true);
    await press('Save team');
    await press('Save now');
    expect(rpcsNamed('admin_set_team_members')[0][1]).toEqual({
      p_team_id: 'team-own',
      p_members: [{ profile_id: 'ac', team_role: 'coach', selection: null, coach_title: 'assistant_coach' }],
    });
  });

  it('says when nobody is approved yet', async () => {
    await openTeam('team-own');
    expect(
      screen.getByText('No athletes, coaches or managers are approved yet. Approve them from Members first.'),
    ).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------
// Placing returning members

const NEW_SQUAD = group('squad-open-27', 'Open Squad', { season: 2027 });

const RETURNING = [
  { profile_id: 'r1', full_name: 'Remy Return', role: 'athlete', last_squad_id: 'old-1', last_squad_name: 'Mixed Open Squad' },
  { profile_id: 'r2', full_name: 'Rae Return', role: 'coach', last_squad_id: 'old-2', last_squad_name: 'Open Squad' },
  { profile_id: 'r3', full_name: null, role: 'athlete', last_squad_id: 'old-2', last_squad_name: 'Open Squad' },
];

async function openPlace(members: unknown[] = RETURNING, rpcErrors: BackendOptions['rpcErrors'] = {}) {
  await openScreen('admin', { 'admin/place/[id]': PlaceMembersScreen }, `/admin/place/${NEW_SQUAD.id}`, {}, {
    tableHandlers: { teams: teamsTable([NEW_SQUAD, SQUAD]) },
    rpcs: { returning_members: members },
    rpcErrors,
  });
}

describe('placing returning members', () => {
  it('lists last season’s members by squad, the same-named squad first', async () => {
    await openPlace();
    expect(screen.getByText(/^Pick who is coming back for Open Squad in 2027–28\./)).toBeTruthy();
    const headings = screen.getAllByText(/^From last season’s /).map((n) => n.props.children);
    expect(headings).toEqual([
      ['From last season’s ', 'Open Squad'],
      ['From last season’s ', 'Mixed Open Squad'],
    ]);
    expect(screen.getByText('Unnamed member')).toBeTruthy();
    expect(rpcsNamed('returning_members')).toEqual([['returning_members', { p_squad_id: NEW_SQUAD.id }]]);
    // Nothing picked, nothing to add.
    expect(screen.getByText('Pick who is coming back')).toBeTruthy();
    await press('Pick who is coming back');
    expect(rpcsNamed('admin_place_members')).toEqual([]);
  });

  it('places the members picked, one by one or a whole squad at once', async () => {
    await openPlace();
    await fireEvent.press(screen.getAllByText('Pick all')[0]);
    await press('Remy Return');
    expect(screen.getAllByText('Clear')).toHaveLength(2);
    await press('Add 3 to Open Squad');
    expect(rpcsNamed('admin_place_members')).toEqual([
      ['admin_place_members', { p_squad_id: NEW_SQUAD.id, p_profile_ids: ['r2', 'r3', 'r1'] }],
    ]);
    expect(back).toHaveBeenCalledTimes(1);
  });

  it('leaves the admin out: another admin places them (ACC-19)', async () => {
    await openPlace([
      ...RETURNING,
      { profile_id: 'admin', full_name: 'Alex Admin', role: 'admin', last_squad_id: 'old-2', last_squad_name: 'Open Squad' },
    ]);
    expect(screen.queryByText('Alex Admin')).toBeNull();
    await fireEvent.press(screen.getAllByText('Pick all')[0]);
    await press('Add 2 to Open Squad');
    expect(rpcsNamed('admin_place_members')[0]?.[1]).toEqual({ p_squad_id: NEW_SQUAD.id, p_profile_ids: ['r2', 'r3'] });
  });

  it('clears a squad picked by mistake', async () => {
    await openPlace();
    await fireEvent.press(screen.getAllByText('Pick all')[0]);
    await press('Clear');
    expect(screen.getByText('Pick who is coming back')).toBeTruthy();
    await press('Remy Return');
    await press('Remy Return');
    expect(screen.getByText('Pick who is coming back')).toBeTruthy();
  });

  it('shows a refused placement and stays', async () => {
    await openPlace(RETURNING, { admin_place_members: 'They are already in a squad this season' });
    await press('Remy Return');
    await press('Add 1 to Open Squad');
    expect(screen.getByText('They are already in a squad this season')).toBeTruthy();
    expect(back).not.toHaveBeenCalled();
  });

  it('says when everyone has been placed', async () => {
    await openPlace([]);
    expect(screen.getByText('Everyone from last season has been placed.')).toBeTruthy();
    expect(screen.queryByText('Pick who is coming back')).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Seasons

type SeasonRow = { season: number; archived: boolean; squad_count: number; team_count: number };

async function openSeasons(
  seasons: SeasonRow[],
  current: Team[] = [],
  rpcErrors: BackendOptions['rpcErrors'] = {},
  /** Last season's members in no squad or team of the new season yet. */
  toPlace: { profile_id: string }[] | null = null,
) {
  await openScreen('admin', { 'admin/seasons': SeasonsScreen }, '/admin/seasons', {}, {
    tableHandlers: { teams: teamsTable(current) },
    rpcs: { season_list: seasons, returning_members: toPlace },
    rpcErrors,
  });
  await settle();
}

/** The change-over card's steps: each one's mark, or null for a step still to come. */
function changeoverMarks() {
  return (['start', 'place', 'archive'] as const).map((key) => {
    const mark = screen.queryByTestId(`changeover-${key}`);
    return mark ? within(mark).getByText(/./).props.children : null;
  });
}

const S2026: SeasonRow = { season: 2026, archived: false, squad_count: 2, team_count: 1 };
const S2025: SeasonRow = { season: 2025, archived: false, squad_count: 1, team_count: 0 };
const S2024: SeasonRow = { season: 2024, archived: true, squad_count: 1, team_count: 1 };

describe('Seasons', () => {
  it('starts the next season after asking, moving nobody', async () => {
    await openSeasons([S2026]);
    expect(screen.getByText(['2026–27', ' · current'].join(''))).toBeTruthy();
    expect(screen.getByText('2 squads · 1 team')).toBeTruthy();
    await press('Start the 2027–28 season');
    expect(screen.getByText('Start the 2027–28 season?')).toBeTruthy();
    expect(screen.getByText(/Nobody is moved: place returning members in each\s+squad next\./)).toBeTruthy();
    await press('Cancel');
    expect(rpcsNamed('admin_start_season')).toEqual([]);
    await press('Start the 2027–28 season');
    await press('Start 2027–28');
    expect(rpcsNamed('admin_start_season')).toEqual([['admin_start_season', { p_season: 2027 }]]);
    // The list is loaded again.
    expect(rpcsNamed('season_list').length).toBeGreaterThanOrEqual(2);
  });

  it('shows a refused start and keeps asking', async () => {
    await openSeasons([S2026], [], { admin_start_season: 'Archive last season first' });
    await press('Start the 2027–28 season');
    await press('Start 2027–28');
    expect(screen.getByText('Archive last season first')).toBeTruthy();
    expect(screen.getByText('Start the 2027–28 season?')).toBeTruthy();
  });

  it('runs one season alongside the next, with no third, and archives the older one after asking', async () => {
    await openSeasons([S2026, S2025]);
    expect(screen.queryByText(/^Start the \d{4}/)).toBeNull();
    expect(screen.getByText('2025–26 · still running')).toBeTruthy();
    expect(screen.queryByText('Archive 2026–27')).toBeNull();
    await press('Archive 2025–26');
    expect(screen.getByText('Archive 2025–26?')).toBeTruthy();
    expect(screen.getByText(/Attendance, injuries and check-ins are kept/)).toBeTruthy();
    await fireEvent.press(screen.getAllByText('Archive 2025–26').at(-1)!);
    await settle();
    expect(screen.queryByText('Archive 2025–26?')).toBeNull();
    expect(rpcsNamed('admin_set_season_archived')).toEqual([
      ['admin_set_season_archived', { p_season: 2025, p_archived: true }],
    ]);
  });

  it('brings back an archived season', async () => {
    await openSeasons([S2026, S2024]);
    expect(screen.getByText('2024–25 · archived')).toBeTruthy();
    await press('Bring back 2024–25');
    expect(rpcsNamed('admin_set_season_archived')).toEqual([
      ['admin_set_season_archived', { p_season: 2024, p_archived: false }],
    ]);
  });

  it('shows a refused bring-back under the list', async () => {
    await openSeasons([S2026, S2024], [], { admin_set_season_archived: 'Only one earlier season can run' });
    await press('Bring back 2024–25');
    expect(screen.getByText('Only one earlier season can run')).toBeTruthy();
  });

  it('offers to place returning members in each new squad while last season is still there', async () => {
    const push = jest.spyOn(router, 'push').mockImplementation(() => {});
    const NEW_TEAM = group('team-27', 'Open A', { season: 2027, kind: 'team', squad_id: NEW_SQUAD.id });
    await openSeasons(
      [{ ...S2026, season: 2027 }, S2026],
      [NEW_SQUAD, NEW_TEAM, SQUAD],
    );
    // Squads only: teams are named from them later.
    expect(screen.getAllByText('Place returning members')).toHaveLength(1);
    await fireEvent.press(screen.getByText('Place returning members'));
    expect(push).toHaveBeenCalledWith({ pathname: '/admin/place/[id]', params: { id: NEW_SQUAD.id } });
    push.mockRestore();
  });

  it('counts only teams for a club without squads', async () => {
    setClubFeatures({ squads: false });
    await openSeasons([{ season: 2026, archived: false, squad_count: 0, team_count: 4 }]);
    expect(screen.getByText('4 teams')).toBeTruthy();
    expect(screen.getByText(/^Creates empty 2027–28 teams with the same names and team calendars/)).toBeTruthy();
  });

  describe('the change-over steps', () => {
    const NEW_TEAM = group('team-27', 'Open A', { season: 2027, kind: 'team', squad_id: NEW_SQUAD.id });
    const BOTH: [SeasonRow[], Team[]] = [[{ ...S2026, season: 2027 }, S2026], [NEW_SQUAD, NEW_TEAM, SQUAD]];

    it('lists the three steps, with starting the season next for a club in one season', async () => {
      await openSeasons([S2026, S2024]);
      expect(screen.getByText('Changing over to 2027–28')).toBeTruthy();
      for (const step of ['1. Start the new season', '2. Place returning members', '3. Archive the season before']) {
        expect(screen.getByText(step)).toBeTruthy();
      }
      expect(within(screen.getByTestId('changeover-summary')).getByText('0 of 3 done')).toBeTruthy();
      expect(changeoverMarks()).toEqual(['Next', null, null]);
      // Nobody to count yet.
      expect(rpcsNamed('returning_members')).toEqual([]);
    });

    it('ticks the start and counts who is still to place while both seasons run', async () => {
      await openSeasons(...BOTH, {}, [{ profile_id: 'a' }, { profile_id: 'b' }, { profile_id: 'c' }]);
      expect(screen.getByText('Changing over to 2027–28')).toBeTruthy();
      expect(within(screen.getByTestId('changeover-summary')).getByText('1 of 3 done')).toBeTruthy();
      expect(changeoverMarks()).toEqual(['Done', '3 not placed yet', null]);
      expect(toneOf(screen.getByText('Done'))).toBe('done');
      expect(
        screen.getByText('Open each 2027–28 squad below and pick who’s coming back from 2026–27. Anyone not coming back stays unplaced.'),
      ).toBeTruthy();
      // Asked once, for the new season's squad: the database lists the same people for each.
      expect(rpcsNamed('returning_members')).toEqual([['returning_members', { p_squad_id: NEW_SQUAD.id }]]);
    });

    it('moves on to archiving once everyone from last season is placed', async () => {
      await openSeasons(...BOTH, {}, []);
      expect(changeoverMarks()).toEqual(['Done', 'Everyone placed', 'Next']);
      expect(within(screen.getByTestId('changeover-summary')).getByText('2 of 3 done')).toBeTruthy();
      expect(
        screen.getByText('Once 2026–27 has finished, archive it below. Its squads leave everyone’s tabs, and nothing is deleted.'),
      ).toBeTruthy();
      expect(screen.getByText('Archive 2026–27')).toBeTruthy();
    });

    it('just says Next for placing when the count can’t be read', async () => {
      await openSeasons(...BOTH, { returning_members: 'Only admins can place members' });
      expect(changeoverMarks()).toEqual(['Done', 'Next', null]);
    });

    it('starts over for the season after once last season is archived', async () => {
      await openSeasons([{ ...S2026, season: 2027 }, { ...S2026, archived: true }], [NEW_SQUAD, NEW_TEAM]);
      expect(screen.getByText('Changing over to 2028–29')).toBeTruthy();
      expect(changeoverMarks()).toEqual(['Next', null, null]);
      expect(screen.getByText('Start the 2028–29 season')).toBeTruthy();
    });
  });
});
