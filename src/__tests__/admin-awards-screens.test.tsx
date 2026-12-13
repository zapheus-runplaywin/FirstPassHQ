/**
 * Administration > Awards: the list (src/app/admin/awards/index.tsx), one
 * award's standings ([id].tsx) and the award form (edit.tsx), as an admin
 * uses them (section 10 of the user guide, "Awards").
 *
 * The rules: a new award needs a name, a closing date, roles that vote,
 * squads or teams unless the whole club votes, names for a listed award and a
 * preseason closing date for a weighted match award. Ages are 1 to 99, the
 * minimum below the "must be under" age. Once anyone has voted only some
 * settings change, the ages aren't sent and the award can't be removed. A
 * duplicate gets no dates and picks the squads and teams with the same names.
 * Voting opens when the award is saved, or at the start of a chosen day on or
 * before the closing day; that day is sent after the award is saved, and
 * stays as it is once anyone has voted.
 */
import { router } from 'expo-router';
import { act, fireEvent, screen } from 'expo-router/testing-library';

import AdminAwardScreen from '@/app/admin/awards/[id]';
import EditAwardScreen from '@/app/admin/awards/edit';
import AdminAwardsScreen from '@/app/admin/awards/index';
import { endOfDay, startOfDay } from '@/lib/awards';
import { formatDateString } from '@/lib/injuries';
import { supabase } from '@/lib/supabase';
import type { AdminAwardNomination, Award, AwardResult, AwardTurnout, Team } from '@/lib/types';

import { openScreen, resetClub, settle, TEAM, TEAM_B, toneOf } from './helpers/harness';
import { input, isDisabled, isSelected, type } from './helpers/settings-forms';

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

// Each test settles a whole screen several times; leave room on a busy machine.
jest.setTimeout(30000);

const rpc = () => supabase.rpc as jest.Mock;
const callsTo = (name: string) =>
  (rpc().mock.calls as [string, Record<string, unknown>][])
    .filter(([n]) => n === name)
    .map(([, args]) => args);

beforeEach(() => {
  resetClub();
  rpc().mockClear();
});

function Placeholder() {
  return null;
}

const SQUAD: Team = { ...TEAM, id: 'squad-open', name: 'Open Squad', kind: 'squad', sort_order: 0 };
const TEAMS: Team[] = [SQUAD, TEAM, TEAM_B];

function award(extra: Partial<Award> = {}): Award {
  return {
    id: 'aw-1',
    season: 2026,
    name: 'Volunteer of the year',
    description: 'Who helped most',
    opens_at: null,
    closes_at: '2026-11-30T15:59:00Z',
    club_wide: true,
    per_group: false,
    voter_roles: ['member'],
    nominees: 'members',
    points: [1],
    by_match: false,
    match_vote_hours: 48,
    preseason_weight: 0,
    preseason_closes_at: null,
    annual: false,
    copied_from: null,
    nominee_min_age: null,
    nominee_max_age: null,
    nominee_age_on: null,
    nominations_close_at: null,
    nominations_each: 1,
    score_max: null,
    award_groups: [],
    award_candidates: [],
    ...extra,
  };
}

// ---------------------------------------------------------------------------
// The list

async function openList(awards: Award[], teams: Team[] = TEAMS) {
  await openScreen(
    'admin',
    { 'admin/awards/index': AdminAwardsScreen, 'admin/awards/edit': Placeholder, 'admin/awards/[id]': Placeholder },
    '/admin/awards',
    { awards, teams },
  );
}

describe('the awards list', () => {
  it('shows this season’s awards with who votes for whom and when they close', async () => {
    await openList([
      award(),
      award({ id: 'aw-2', name: 'Coaches award', club_wide: false, voter_roles: ['coach', 'manager'], nominees: 'athletes', points: [3, 2, 1], award_groups: [{ team_id: TEAM.id }, { team_id: 'gone' }] }),
      award({ id: 'aw-old', season: 2025, name: 'Last year’s award' }),
    ]);
    expect(screen.getByText('Volunteer of the year')).toBeTruthy();
    expect(screen.getByText('Every member across the club vote for any member · One vote')).toBeTruthy();
    expect(screen.getByText('Coaches, Managers in Open A, Archived group vote for athletes · 3-2-1 votes')).toBeTruthy();
    expect(screen.getAllByText(/^Closes /)).toHaveLength(2);
    expect(screen.queryByText('Last year’s award')).toBeNull();
  });

  it('says when voting opens for an award that hasn’t opened yet', async () => {
    await openList([
      award({ opens_at: '2026-11-01T00:00:00Z' }),
      award({ id: 'aw-2', name: 'Already open', opens_at: '2026-10-01T00:00:00Z' }),
    ]);
    expect(screen.getAllByText(/^Opens .* · Closes /)).toHaveLength(1);
    expect(screen.getAllByText(/^Closes /)).toHaveLength(1);
  });

  it('switches to an earlier season', async () => {
    await openList([award(), award({ id: 'aw-old', season: 2025, name: 'Last year’s award', closes_at: '2025-11-30T00:00:00Z' })]);
    expect(isSelected('2026–27')).toBe(true);
    await fireEvent.press(screen.getByText('2025–26'));
    expect(screen.getByText('Last year’s award')).toBeTruthy();
    expect(screen.getByText(/^Closed /)).toBeTruthy();
    expect(screen.queryByText('Volunteer of the year')).toBeNull();
  });

  it('says when a season has no awards, with no season chips for one season', async () => {
    await openList([]);
    expect(screen.getByText('No awards for 2026–27 yet.')).toBeTruthy();
    expect(screen.queryByText('2025–26')).toBeNull();
  });

  it('opens New award and an award', async () => {
    await openList([award()]);
    await fireEvent.press(screen.getByText('New award'));
    await settle();
    expect(screen).toHavePathname('/admin/awards/edit');
    await act(() => router.back());
    await settle();
    await fireEvent.press(screen.getByText('Volunteer of the year'));
    await settle();
    expect(screen).toHavePathname('/admin/awards/aw-1');
  });
});

// ---------------------------------------------------------------------------
// One award

async function openAward(
  a: Award | null,
  {
    results = [] as AwardResult[],
    turnout = [] as AwardTurnout[],
    fixtures = [] as unknown[],
    missing = 0,
    nominations = [] as AdminAwardNomination[],
  } = {},
) {
  await openScreen(
    'admin',
    {
      'admin/awards/[id]': AdminAwardScreen,
      'admin/awards/edit': Placeholder,
      'admin/reports/award': Placeholder,
    },
    '/admin/awards/aw-1',
    { teams: TEAMS, fixtures },
    {
      tableHandlers: { awards: (q) => (q.eq('id') === 'aw-1' && a ? [a] : []) },
      rpcs: {
        award_results: results,
        award_turnout: turnout,
        admin_award_missing_birthdays: missing,
        admin_award_nominations: nominations,
        admin_set_award_nominee_removed: null,
      },
    },
  );
}

function result(nominee_name: string, score: number, extra: Partial<AwardResult> = {}): AwardResult {
  return { team_id: null, team_name: null, nominee_name, preseason_points: 0, match_points: score, votes: score, score, ...extra };
}

describe('one award', () => {
  it('shows nothing for an award the database doesn’t return', async () => {
    await openAward(null);
    expect(screen.queryByText('Edit award')).toBeNull();
  });

  it('shows its settings and the standings in order, in points', async () => {
    await openAward(award(), { results: [result('Jo Smith', 3), result('Sam Lee', 1)] });
    expect(screen.getByText('Who helped most')).toBeTruthy();
    expect(screen.getByText('1. Jo Smith')).toBeTruthy();
    expect(screen.getByText('3 points')).toBeTruthy();
    expect(screen.getByText('2. Sam Lee')).toBeTruthy();
    expect(screen.getByText('1 point')).toBeTruthy();
    expect(screen.getByText(/^2026–27 · Closes /)).toBeTruthy();
    expect(screen.getByText('Only admins see results. Nobody, admins included, can see who voted for whom.')).toBeTruthy();
    // Still open: no full results report.
    expect(screen.queryByText('Full results report')).toBeNull();
    expect(callsTo('award_results')).toEqual([{ p_award_id: 'aw-1' }]);
    expect(callsTo('admin_award_missing_birthdays')).toEqual([]);
  });

  it('says when voting opens, before it has', async () => {
    await openAward(award({ opens_at: '2026-11-01T00:00:00Z' }));
    expect(screen.getByText(/^2026–27 · Opens .* · Closes /)).toBeTruthy();
  });

  it('says when nobody has voted', async () => {
    await openAward(award());
    expect(screen.getByText('No votes yet.')).toBeTruthy();
  });

  it('offers the full results report once voting has closed', async () => {
    await openAward(award({ closes_at: '2026-10-01T00:00:00Z' }));
    await fireEvent.press(screen.getByText('Full results report'));
    await settle();
    expect(screen).toHavePathname('/admin/reports/award');
  });

  it('opens Edit and Duplicate for this award', async () => {
    await openAward(award());
    await fireEvent.press(screen.getByText('Edit award'));
    await settle();
    expect(screen).toHavePathnameWithParams('/admin/awards/edit?id=aw-1');
    await act(() => router.back());
    await settle();
    await fireEvent.press(screen.getByText('Duplicate'));
    await settle();
    expect(screen).toHavePathnameWithParams('/admin/awards/edit?from=aw-1');
  });

  it('lists the names to vote for on a listed award', async () => {
    await openAward(award({ nominees: 'listed', award_candidates: [{ id: 'c1', name: 'Umpire One' }, { id: 'c2', name: 'Umpire Two' }] }));
    expect(screen.getByText('Nominees: Umpire One, Umpire Two')).toBeTruthy();
  });

  it('counts possible nominees with no date of birth on an age-limited award', async () => {
    await openAward(award({ nominee_min_age: 16, nominee_max_age: 21 }), { missing: 2 });
    expect(callsTo('admin_award_missing_birthdays')).toEqual([{ p_award_id: 'aw-1' }]);
    expect(screen.getByText(/^2 possible nominees have no date of birth, so they can’t be voted for\./)).toBeTruthy();
    expect(toneOf(screen.getByText(/^2 possible nominees have no date of birth/))).toBe('attention');
  });

  it('says it once for a single nominee', async () => {
    await openAward(award({ nominee_max_age: 21 }), { missing: 1 });
    expect(screen.getByText(/^1 possible nominee has no date of birth/)).toBeTruthy();
  });

  it('doesn’t count birthdays for listed names', async () => {
    await openAward(award({ nominees: 'listed', nominee_max_age: 21 }), { missing: 2 });
    expect(callsTo('admin_award_missing_birthdays')).toEqual([]);
    expect(screen.queryByText(/no date of birth/)).toBeNull();
  });

  it('shows a weighted award’s shares, each group’s standings and who has voted', async () => {
    const a = award({
      club_wide: false,
      per_group: true,
      by_match: true,
      preseason_weight: 25,
      preseason_closes_at: '2026-10-30T00:00:00Z',
      award_groups: [{ team_id: TEAM.id }, { team_id: TEAM_B.id }],
    });
    await openAward(a, {
      results: [result('Jo Smith', 62.5, { team_id: TEAM.id, preseason_points: 3, match_points: 5 })],
      turnout: [
        { team_id: TEAM.id, team_name: 'Open A', fixture_id: null, fixture_label: null, starts_at: null, preseason: true, ballots: 4, voters: 9 },
        { team_id: TEAM.id, team_name: 'Open A', fixture_id: 'f1', fixture_label: 'Round 1 v Rockets', starts_at: '2026-10-11T02:00:00Z', preseason: false, ballots: 6, voters: 9 },
      ],
      fixtures: [{ team_id: TEAM.id, opponent: 'Comets', round_name: 'Round 3', starts_at: '2026-10-25T02:00:00Z' }],
    });
    expect(screen.getByText('62.5%')).toBeTruthy();
    expect(screen.getByText('25% from the preseason vote, 75% from matches. Points: Jo Smith 3 + 5.')).toBeTruthy();
    expect(screen.getByText('Preseason')).toBeTruthy();
    expect(screen.getByText('4 of 9')).toBeTruthy();
    expect(screen.getByText(/^Round 1 v Rockets · /)).toBeTruthy();
    expect(screen.getByText(/^Next match: Round 3 v Comets · .*\. Its vote opens when it starts\.$/)).toBeTruthy();
    // The other team has no linked games.
    expect(screen.getByText('No PlayHQ games are linked to 17 & Under A, so no match votes will open. Link it under Fixtures.')).toBeTruthy();
    expect(toneOf(screen.getByText(/^No PlayHQ games are linked to 17 & Under A/))).toBe('attention');
    expect(screen.getByText(/· Preseason vote closes /)).toBeTruthy();
  });

  it('never shows a preseason closing day on an award without a preseason vote', async () => {
    // Older awards could be saved with one left over from a match award.
    await openAward(award({ preseason_weight: 0, preseason_closes_at: '2026-10-30T00:00:00Z' }));
    expect(screen.getByText(/Closes /)).toBeTruthy();
    expect(screen.queryByText(/Preseason vote/)).toBeNull();
  });

  it('asks for only this award’s groups’ games that are still to come', async () => {
    const from = supabase.from as jest.Mock;
    await openAward(award({ club_wide: false, per_group: true, by_match: true, award_groups: [{ team_id: TEAM.id }] }));
    expect(from).toHaveBeenCalledWith('fixtures');
  });

  it('says there are no more matches once the linked ones are done', async () => {
    await openAward(
      award({ club_wide: false, per_group: true, by_match: true, award_groups: [{ team_id: TEAM.id }] }),
      { turnout: [{ team_id: TEAM.id, team_name: 'Open A', fixture_id: 'f1', fixture_label: 'Round 1', starts_at: null, preseason: false, ballots: 1, voters: 2 }] },
    );
    expect(screen.getByText('No more matches from PlayHQ.')).toBeTruthy();
    expect(screen.getByText('Round 1')).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------
// The award form

type FormOptions = {
  url?: string;
  awards?: Award[];
  turnout?: AwardTurnout[];
  fixtures?: { team_id: string }[];
  copyGroups?: { name: string; kind: string }[];
  teams?: Team[];
  rpcErrors?: Record<string, string>;
};

/** Opens the form from the awards list, so Remove can go back to it. */
async function openForm({ url = '/admin/awards/edit', awards = [], turnout = [], fixtures = [], copyGroups = [], teams = TEAMS, rpcErrors = {} }: FormOptions = {}) {
  await openScreen(
    'admin',
    { 'admin/awards/index': Placeholder, 'admin/awards/edit': EditAwardScreen, 'admin/awards/[id]': Placeholder },
    '/admin/awards',
    { fixtures, teams },
    {
      tableHandlers: {
        awards: (q) => {
          const id = q.eq('id');
          return id ? awards.filter((a) => a.id === id) : awards.map(({ id: i, name, season }) => ({ id: i, name, season }));
        },
        teams: (q) => (q.calls.some((c) => c.method === 'in') ? copyGroups : undefined),
      },
      rpcs: { award_turnout: turnout, admin_save_award: 'aw-new', admin_set_award_opens: null, admin_set_award_ages: null, admin_delete_award: null },
      rpcErrors,
    },
  );
  await act(() => router.push(url));
  await settle();
}

// A new award is set up in steps; changing one is a single form in folded
// sections. The same settings sit under these names in both.
const STEPS = ['The award', 'Who votes', 'Who can be voted for', 'How they vote', 'When voting happens', 'Check and save'];
const STEP_OF: Record<string, string> = {
  'Season and voting dates': 'When voting happens',
  Voters: 'Who votes',
  Nominees: 'Who can be voted for',
  'Age restricted': 'Who can be voted for',
  Ballot: 'How they vote',
  Check: 'Check and save',
};

/** The step a new award is on, counted from 0, or -1 on the folded form. */
function stepNow() {
  const label = screen.queryByText(/^Step \d of 6$/);
  return label ? Number(String(label.props.children).slice(5, 6)) - 1 : -1;
}

/** Walks Next or Back to a step of a new award. Next waits for what the steps before it need. */
async function goTo(title: string) {
  const target = STEPS.indexOf(title);
  for (let i = 0; i < STEPS.length && stepNow() !== target; i++) {
    await fireEvent.press(screen.getByText(stepNow() < target ? 'Next' : 'Back'));
  }
  expect(stepNow()).toBe(target);
}

/** Opens a part of the form: its step for a new award, its folded section when changing one. */
const section = (title: string) =>
  stepNow() >= 0 ? goTo(STEP_OF[title]) : fireEvent.press(screen.getByText(title));

async function saveAward() {
  if (stepNow() >= 0) await goTo('Check and save');
  await fireEvent.press(screen.getByText('Save award'));
  await settle();
}

const DEFAULT_SAVE = {
  p_id: null,
  p_season: 2026,
  p_name: 'Volunteer of the year',
  p_description: '',
  p_closes_at: endOfDay('2026-11-17'),
  p_club_wide: true,
  p_per_group: false,
  p_voter_roles: ['member'],
  p_nominees: 'members',
  p_points: [1],
  p_by_match: false,
  p_match_vote_hours: 48,
  p_preseason_weight: 0,
  p_preseason_closes_at: null,
  p_annual: false,
  p_group_ids: [],
  p_candidates: [],
};

describe('a new award', () => {
  it('needs a name before it can be saved', async () => {
    await openForm();
    expect(screen.getByText('Still needed: a name.')).toBeTruthy();
    expect(isDisabled('Next')).toBe(true);
    await type('Name', '   ');
    expect(isDisabled('Next')).toBe(true);
    expect(screen.queryByText('Save award')).toBeNull();
  });

  it('saves a whole-club award that closes in 30 days, then opens it', async () => {
    await openForm();
    await type('Name', 'Volunteer of the year');
    await section('Check');
    expect(screen.getByText(`2026–27 · opens when saved · closes ${formatDateString('2026-11-17')}`)).toBeTruthy();
    await saveAward();
    expect(callsTo('admin_save_award')).toEqual([DEFAULT_SAVE]);
    // Open as soon as it's saved: no opening time.
    expect(callsTo('admin_set_award_opens')).toEqual([{ p_award_id: 'aw-new', p_opens_at: null }]);
    expect(callsTo('admin_set_award_ages')).toEqual([
      { p_award_id: 'aw-new', p_min_age: null, p_max_age: null, p_age_on: null },
    ]);
    expect(screen).toHavePathname('/admin/awards/aw-new');
  });

  it('saves the chosen closing day, description and ballot', async () => {
    await openForm();
    await type('Name', 'Volunteer of the year');
    await type('Description', 'Think about the whole season');
    await section('Season and voting dates');
    await fireEvent.press(screen.getByLabelText(new Date(2026, 10, 20).toDateString()));
    await section('Ballot');
    await fireEvent.press(screen.getByText('3-2-1 votes'));
    await saveAward();
    expect(callsTo('admin_save_award')[0]).toMatchObject({
      p_description: 'Think about the whole season',
      p_closes_at: endOfDay('2026-11-20'),
      p_points: [3, 2, 1],
    });
  });

  it('needs squads or teams when chosen groups vote, and saves them', async () => {
    await openForm();
    await type('Name', 'Best and fairest');
    await section('Voters');
    await fireEvent.press(screen.getByText('Chosen squads and teams'));
    expect(screen.getByText('Still needed: squads or teams.')).toBeTruthy();
    await fireEvent.press(screen.getByText('Open A'));
    await fireEvent.press(screen.getByText('17 & Under A'));
    await fireEvent.press(screen.getByText('17 & Under A'));
    await saveAward();
    expect(callsTo('admin_save_award')[0]).toMatchObject({
      p_club_wide: false,
      p_per_group: false,
      p_group_ids: [TEAM.id],
    });
  });

  it('sends no groups for a whole-club award, even after some were picked', async () => {
    await openForm();
    await type('Name', 'Club award');
    await section('Voters');
    await fireEvent.press(screen.getByText('Chosen squads and teams'));
    await fireEvent.press(screen.getByText('Open A'));
    await fireEvent.press(screen.getByText('The whole club'));
    await saveAward();
    expect(callsTo('admin_save_award')[0]).toMatchObject({ p_club_wide: true, p_per_group: false, p_group_ids: [] });
  });

  it('chooses the roles that vote: Every member on its own, or named roles', async () => {
    await openForm();
    await type('Name', 'Coaches choice');
    await section('Voters');
    await fireEvent.press(screen.getByText('Athletes'));
    await fireEvent.press(screen.getByText('Coaches'));
    expect(isSelected('Every member')).toBe(false);
    await fireEvent.press(screen.getByText('Athletes'));
    await saveAward();
    expect(callsTo('admin_save_award')[0].p_voter_roles).toEqual(['coach']);
  });

  it('needs at least one role that votes', async () => {
    await openForm();
    await type('Name', 'Nobody votes');
    await section('Voters');
    await fireEvent.press(screen.getByText('Coaches'));
    await fireEvent.press(screen.getByText('Coaches'));
    expect(screen.getByText('Still needed: roles that vote.')).toBeTruthy();
    await fireEvent.press(screen.getByText('Every member'));
    expect(screen.queryByText(/^Still needed/)).toBeNull();
  });

  it('saves a match award with a preseason vote and its own closing day', async () => {
    await openForm({ fixtures: [{ team_id: TEAM.id }, { team_id: TEAM.id }] });
    await type('Name', 'Match MVP');
    await section('Voters');
    await fireEvent.press(screen.getByText('Chosen squads and teams'));
    await fireEvent.press(screen.getByText('Open A'));
    await fireEvent.press(screen.getByText('A winner for each'));
    await section('Ballot');
    await fireEvent.press(screen.getByText('After every match'));
    expect(screen.getByText('Open A: 2 games from PlayHQ.')).toBeTruthy();
    await fireEvent.press(screen.getByText('3 days'));
    await fireEvent.press(screen.getByText('25%'));
    expect(screen.getByText(/The result is 25% the share of preseason points and 75% the share of match points\./)).toBeTruthy();
    await saveAward();
    expect(callsTo('admin_save_award')[0]).toMatchObject({
      p_club_wide: false,
      p_per_group: true,
      p_by_match: true,
      p_match_vote_hours: 72,
      p_preseason_weight: 25,
      p_preseason_closes_at: endOfDay('2026-11-01'),
      p_group_ids: [TEAM.id],
    });
  });

  it('warns when a match award’s team has no PlayHQ games', async () => {
    await openForm();
    await type('Name', 'Match MVP');
    await section('Voters');
    await fireEvent.press(screen.getByText('Chosen squads and teams'));
    await fireEvent.press(screen.getByText('Open Squad'));
    await fireEvent.press(screen.getByText('A winner for each'));
    await section('Ballot');
    await fireEvent.press(screen.getByText('After every match'));
    expect(
      screen.getByText('Open Squad: no PlayHQ games are linked, so no match votes will open. Link it under Fixtures, or choose the team its games are linked to.'),
    ).toBeTruthy();
    // It doesn't stop the award: the last step says so again.
    await section('Check');
    expect(screen.getByText('No PlayHQ games linked to Open Squad')).toBeTruthy();
    expect(isDisabled('Save award')).toBe(false);
  });

  it('never sends match voting or a preseason share for a single-winner award', async () => {
    await openForm();
    await type('Name', 'Match MVP');
    await section('Voters');
    await fireEvent.press(screen.getByText('Chosen squads and teams'));
    await fireEvent.press(screen.getByText('Open A'));
    await fireEvent.press(screen.getByText('A winner for each'));
    await section('Ballot');
    await fireEvent.press(screen.getByText('After every match'));
    await fireEvent.press(screen.getByText('25%'));
    // Back to one winner: the match options go.
    await section('Voters');
    await fireEvent.press(screen.getByText('One winner'));
    await section('Ballot');
    expect(screen.queryByText('Match votes stay open for')).toBeNull();
    expect(screen.queryByText('Preseason vote closes')).toBeNull();
    await section('Check');
    expect(screen.getByText(/once, before it closes$/)).toBeTruthy();
    await saveAward();
    expect(callsTo('admin_save_award')[0]).toMatchObject({
      p_per_group: false,
      p_by_match: false,
      p_preseason_weight: 0,
      p_preseason_closes_at: null,
    });
  });

  it('doesn’t ask for a preseason closing day once the award has one winner', async () => {
    // A copy of a past award starts with no preseason closing day.
    await openForm({ url: '/admin/awards/edit?from=aw-1', awards: [award()] });
    await section('Voters');
    await fireEvent.press(screen.getByText('Chosen squads and teams'));
    await fireEvent.press(screen.getByText('Open A'));
    await fireEvent.press(screen.getByText('A winner for each'));
    await section('Ballot');
    await fireEvent.press(screen.getByText('After every match'));
    await fireEvent.press(screen.getByText('25%'));
    expect(screen.getByText('Still needed: when the preseason vote closes.')).toBeTruthy();
    expect(isDisabled('Next')).toBe(true);
    await section('Voters');
    await fireEvent.press(screen.getByText('One winner'));
    await section('Ballot');
    expect(screen.queryByText(/^Still needed/)).toBeNull();
    // Its closing day is still needed, as for any copy.
    await section('Season and voting dates');
    expect(screen.getByText('Still needed: when voting closes.')).toBeTruthy();
  });

  it('saves listed names, one per line, trimmed, and has no age limit for them', async () => {
    await openForm();
    await type('Name', 'Umpire of the year');
    await section('Nominees');
    await fireEvent.press(screen.getByText('Names I list'));
    expect(screen.getByText('Still needed: names to vote for.')).toBeTruthy();
    await type('Names, one per line', ' Jo Smith \n\n Sam Lee\n');
    expect(screen.queryByText('Nominee age')).toBeNull();
    await section('Check');
    expect(screen.getByText('2 listed names')).toBeTruthy();
    expect(screen.queryByText('Nominee age')).toBeNull();
    await saveAward();
    expect(callsTo('admin_save_award')[0]).toMatchObject({ p_nominees: 'listed', p_candidates: ['Jo Smith', 'Sam Lee'] });
    expect(callsTo('admin_set_award_ages')[0]).toMatchObject({ p_min_age: null, p_max_age: null, p_age_on: null });
  });

  describe('age limits', () => {
    async function setAges(min: string, max: string) {
      await openForm();
      await type('Name', 'Rising Star');
      await section('Age restricted');
      await fireEvent.press(screen.getByText('Set ages'));
      await type('Minimum age', min);
      await type('Must be under', max);
    }

    it.each([
      ['', '', 'enter a minimum or maximum age'],
      ['0', '', 'ages must be 1 to 99'],
      ['21', '16', 'the minimum age must be below the maximum'],
      ['16', '16', 'the minimum age must be below the maximum'],
    ])('refuses minimum “%s” and under “%s”: %s', async (min, max, problem) => {
      await setAges(min, max);
      expect(screen.getByText(`Still needed: ${problem}.`)).toBeTruthy();
      expect(isDisabled('Next')).toBe(true);
    });

    it('keeps only digits in the ages', async () => {
      await setAges('1a6', '2-1');
      await section('Check');
      expect(screen.getByText('Aged 16 to 20 on the day voting closes')).toBeTruthy();
    });

    it('saves minimum 16 and under 21 as aged 16 to 20 on the closing day', async () => {
      await setAges('16', '21');
      await saveAward();
      expect(callsTo('admin_set_award_ages')).toEqual([
        { p_award_id: 'aw-new', p_min_age: 16, p_max_age: 21, p_age_on: null },
      ]);
    });

    it.each([
      ['16', '', 'Aged 16 or over on the day voting closes', 16, null],
      ['', '21', 'Under 21 on the day voting closes', null, 21],
    ])('saves just one age (%s, %s)', async (min, max, summary, pMin, pMax) => {
      await setAges(min, max);
      await section('Check');
      expect(screen.getByText(summary)).toBeTruthy();
      await saveAward();
      expect(callsTo('admin_set_award_ages')[0]).toMatchObject({ p_min_age: pMin, p_max_age: pMax });
    });

    it('needs the day ages are measured on when one is to be chosen, and saves it', async () => {
      await setAges('', '21');
      await fireEvent.press(screen.getByText('A day I choose'));
      expect(screen.getByText('Still needed: choose the day ages are measured on.')).toBeTruthy();
      await fireEvent.press(screen.getAllByLabelText(new Date(2026, 9, 31).toDateString()).at(-1)!);
      await saveAward();
      expect(callsTo('admin_set_award_ages')[0]).toMatchObject({ p_max_age: 21, p_age_on: '2026-10-31' });
    });

    it('sends no ages when switched back to Any age', async () => {
      await setAges('16', '21');
      await fireEvent.press(screen.getByText('Any age'));
      await saveAward();
      expect(callsTo('admin_set_award_ages')[0]).toMatchObject({ p_min_age: null, p_max_age: null, p_age_on: null });
    });
  });

  describe('when voting opens', () => {
    async function chooseOpeningDay() {
      await openForm();
      await type('Name', 'Volunteer of the year');
      await section('Season and voting dates');
      expect(isSelected('When I save')).toBe(true);
      expect(screen.getByText('Members can vote as soon as you save.')).toBeTruthy();
      await fireEvent.press(screen.getByText('On a day I choose'));
    }

    it('needs the day when one is to be chosen, then saves the start of that day after the award', async () => {
      await chooseOpeningDay();
      expect(screen.getByText('Still needed: the day voting opens.')).toBeTruthy();
      expect(isDisabled('Next')).toBe(true);
      expect(
        screen.getByText('Voting opens at the start of that day. Until then members don’t see the award, and the app refuses any vote.'),
      ).toBeTruthy();
      // The opening calendar comes first, then the closing one.
      await fireEvent.press(screen.getAllByLabelText(new Date(2026, 9, 25).toDateString())[0]);
      await section('Check');
      expect(
        screen.getByText(`2026–27 · opens ${formatDateString('2026-10-25')} · closes ${formatDateString('2026-11-17')}`),
      ).toBeTruthy();
      expect(
        screen.getByText(
          `Nothing is saved until you tap Save award. Members see the award and can vote from the start of ${formatDateString('2026-10-25')}.`,
        ),
      ).toBeTruthy();
      await saveAward();
      expect(callsTo('admin_save_award')).toEqual([DEFAULT_SAVE]);
      expect(callsTo('admin_set_award_opens')).toEqual([{ p_award_id: 'aw-new', p_opens_at: startOfDay('2026-10-25') }]);
      expect(callsTo('admin_set_award_ages')).toHaveLength(1);
      expect(screen).toHavePathname('/admin/awards/aw-new');
    });

    it('lets voting open and close on the same day', async () => {
      await openForm({ url: '/admin/awards/edit?id=aw-1', awards: [award({ closes_at: '2026-10-25T15:59:00Z' })] });
      await section('Season and voting dates');
      await fireEvent.press(screen.getByText('On a day I choose'));
      await fireEvent.press(screen.getAllByLabelText(new Date(2026, 9, 25).toDateString())[0]);
      expect(screen.queryByText(/^Still needed/)).toBeNull();
      await saveAward();
      expect(callsTo('admin_set_award_opens')[0]).toEqual({ p_award_id: 'aw-new', p_opens_at: startOfDay('2026-10-25') });
    });

    it('refuses an opening day after the closing day', async () => {
      await openForm({
        url: '/admin/awards/edit?id=aw-1',
        awards: [award({ closes_at: '2026-10-20T15:59:00Z', opens_at: new Date(2026, 9, 25).toISOString() })],
      });
      expect(screen.getByText('Still needed: an opening day on or before the closing day.')).toBeTruthy();
      expect(toneOf(screen.getByText(/^2026–27 · opens /))).toBe('attention');
      expect(isDisabled('Save award')).toBe(true);
    });

    it('sends no opening time when switched back to When I save', async () => {
      await chooseOpeningDay();
      await fireEvent.press(screen.getAllByLabelText(new Date(2026, 9, 25).toDateString())[0]);
      await fireEvent.press(screen.getByText('When I save'));
      await saveAward();
      expect(callsTo('admin_set_award_opens')).toEqual([{ p_award_id: 'aw-new', p_opens_at: null }]);
    });

    it('shows a refused opening time and stays on the form, without setting ages', async () => {
      await openForm({ rpcErrors: { admin_set_award_opens: 'Voting must open before it closes' } });
      await type('Name', 'Volunteer of the year');
      await saveAward();
      expect(screen.getByText('Voting must open before it closes')).toBeTruthy();
      expect(callsTo('admin_set_award_ages')).toEqual([]);
      expect(screen).toHavePathname('/admin/awards/edit');
    });

    it('doesn’t set an opening time when the award itself is refused', async () => {
      await openForm({ rpcErrors: { admin_save_award: 'Only admins can manage awards' } });
      await type('Name', 'Volunteer of the year');
      await saveAward();
      expect(callsTo('admin_set_award_opens')).toEqual([]);
    });
  });

  it('shows a refused save and doesn’t set ages or leave the form', async () => {
    await openForm({ rpcErrors: { admin_save_award: 'Only admins can manage awards' } });
    await type('Name', 'Volunteer of the year');
    await saveAward();
    expect(screen.getByText('Only admins can manage awards')).toBeTruthy();
    expect(callsTo('admin_set_award_ages')).toEqual([]);
    expect(screen).toHavePathname('/admin/awards/edit');
  });

  it('shows refused ages and stays on the form', async () => {
    await openForm({ rpcErrors: { admin_set_award_ages: 'Choose ages between 1 and 99' } });
    await type('Name', 'Volunteer of the year');
    await saveAward();
    expect(screen.getByText('Choose ages between 1 and 99')).toBeTruthy();
    expect(screen).toHavePathname('/admin/awards/edit');
  });

  it('offers to start from the newest award of each name, and has no Remove', async () => {
    await openForm({
      awards: [
        award({ id: 'aw-2026', name: 'Volunteer of the year' }),
        award({ id: 'aw-2025', season: 2025, name: 'Volunteer of the year' }),
        award({ id: 'aw-coach', name: 'Coach award' }),
      ],
    });
    expect(screen.getByText('Start from a past award')).toBeTruthy();
    expect(screen.getAllByText('Volunteer of the year')).toHaveLength(1);
    expect(screen.getByText('Coach award')).toBeTruthy();
    expect(screen.queryByText('Remove award')).toBeNull();
  });
});

describe('changing an award', () => {
  const SAVED = award({
    club_wide: false,
    per_group: true,
    voter_roles: ['athlete', 'partner' as never],
    points: [3, 2, 1],
    award_groups: [{ team_id: TEAM.id }],
    nominee_min_age: 16,
    nominee_max_age: 21,
    nominee_age_on: '2027-01-01',
    annual: true,
  });

  it('loads its settings and saves them back under its id, dropping roles that no longer exist', async () => {
    await openForm({ url: '/admin/awards/edit?id=aw-1', awards: [SAVED] });
    expect(screen.queryByText('Start from a past award')).toBeNull();
    await saveAward();
    expect(callsTo('admin_save_award')).toEqual([
      {
        ...DEFAULT_SAVE,
        p_id: 'aw-1',
        p_description: 'Who helped most',
        p_closes_at: endOfDay('2026-11-30'),
        p_club_wide: false,
        p_per_group: true,
        p_voter_roles: ['athlete'],
        p_points: [3, 2, 1],
        p_annual: true,
        p_group_ids: [TEAM.id],
      },
    ]);
    expect(callsTo('admin_set_award_ages')).toEqual([
      { p_award_id: 'aw-new', p_min_age: 16, p_max_age: 21, p_age_on: '2027-01-01' },
    ]);
  });

  it('removes an award nobody has voted in, after asking', async () => {
    await openForm({ url: '/admin/awards/edit?id=aw-1', awards: [SAVED] });
    await fireEvent.press(screen.getByText('Remove award'));
    expect(screen.getByText('Nobody has voted yet, so nothing else is lost.')).toBeTruthy();
    expect(callsTo('admin_delete_award')).toEqual([]);
    await fireEvent.press(screen.getAllByText('Remove award').at(-1)!);
    await settle();
    expect(callsTo('admin_delete_award')).toEqual([{ p_id: 'aw-1' }]);
    expect(screen).toHavePathname('/admin/awards');
  });

  it('shows a refused removal and stays', async () => {
    await openForm({ url: '/admin/awards/edit?id=aw-1', awards: [SAVED], rpcErrors: { admin_delete_award: 'People have voted' } });
    await fireEvent.press(screen.getByText('Remove award'));
    await fireEvent.press(screen.getAllByText('Remove award').at(-1)!);
    await settle();
    expect(screen.getByText('People have voted')).toBeTruthy();
    expect(screen).toHavePathname('/admin/awards/edit');
  });

  it('once anyone has voted, locks the settings, keeps the ages as they are and can’t be removed', async () => {
    await openForm({
      url: '/admin/awards/edit?id=aw-1',
      awards: [SAVED],
      turnout: [{ team_id: TEAM.id, team_name: 'Open A', fixture_id: null, fixture_label: null, starts_at: null, preseason: false, ballots: 1, voters: 5 }],
    });
    expect(screen.getByText(/^People have voted, so only the name, description, closing dates/)).toBeTruthy();
    expect(screen.queryByText('Remove award')).toBeNull();
    await section('Voters');
    expect(screen.queryByText('Who votes')).toBeNull();
    await type('Name', 'Renamed award');
    await saveAward();
    expect(callsTo('admin_save_award')[0]).toMatchObject({ p_id: 'aw-1', p_name: 'Renamed award' });
    expect(callsTo('admin_set_award_ages')).toEqual([]);
    expect(screen).toHavePathname('/admin/awards/aw-new');
  });

  it('loads the day voting opens and saves it back', async () => {
    await openForm({
      url: '/admin/awards/edit?id=aw-1',
      awards: [{ ...SAVED, opens_at: new Date(2026, 10, 2).toISOString() }],
    });
    expect(screen.getByText(`2026–27 · opens ${formatDateString('2026-11-02')} · closes ${formatDateString('2026-11-30')}`)).toBeTruthy();
    await saveAward();
    expect(callsTo('admin_set_award_opens')).toEqual([{ p_award_id: 'aw-new', p_opens_at: startOfDay('2026-11-02') }]);
  });

  it('once anyone has voted, shows the day voting opened and doesn’t send it', async () => {
    await openForm({
      url: '/admin/awards/edit?id=aw-1',
      awards: [{ ...SAVED, opens_at: new Date(2026, 9, 10).toISOString() }],
      turnout: [{ team_id: TEAM.id, team_name: 'Open A', fixture_id: null, fixture_label: null, starts_at: null, preseason: false, ballots: 1, voters: 5 }],
    });
    expect(screen.getByText(`2026–27 · opened ${formatDateString('2026-10-10')} · closes ${formatDateString('2026-11-30')}`)).toBeTruthy();
    expect(screen.getByText(/The day voting opened stays as it is\.$/)).toBeTruthy();
    await section('Season and voting dates');
    expect(screen.queryByText('On a day I choose')).toBeNull();
    await saveAward();
    expect(callsTo('admin_set_award_opens')).toEqual([]);
  });

  it('asks who voted only for its own id', async () => {
    await openForm({ url: '/admin/awards/edit?id=aw-1', awards: [SAVED] });
    expect(callsTo('award_turnout')).toEqual([{ p_award_id: 'aw-1' }]);
  });
});

describe('a new award’s steps', () => {
  it('opens on the first of six steps, with nothing but the award itself', async () => {
    await openForm();
    expect(screen.getByText('Step 1 of 6')).toBeTruthy();
    expect(screen.getByRole('header', { name: 'The award' })).toBeTruthy();
    expect(input('Name')).toBeTruthy();
    expect(screen.queryByText('Who votes')).toBeNull();
    expect(screen.queryByText('Voting closes')).toBeNull();
    expect(screen.queryByText('Save award')).toBeNull();
  });

  it('walks the steps in order, each with its own part of the form', async () => {
    await openForm();
    await type('Name', 'Volunteer of the year');
    const shown: [string, string][] = [];
    for (const [title, marker] of [
      ['Who votes', 'Roles that vote'],
      ['Who can be voted for', 'Nominee age'],
      ['How they vote', 'Ballot'],
      ['When voting happens', 'Voting closes'],
      ['Check and save', 'Save award'],
    ]) {
      await fireEvent.press(screen.getByText('Next'));
      expect(screen.getByRole('header', { name: title })).toBeTruthy();
      expect(screen.getAllByText(marker).length).toBeGreaterThan(0);
      shown.push([title, String(screen.getByText(/^Step \d of 6$/).props.children)]);
    }
    expect(shown.map(([, step]) => step)).toEqual(['Step 2 of 6', 'Step 3 of 6', 'Step 4 of 6', 'Step 5 of 6', 'Step 6 of 6']);
    expect(callsTo('admin_save_award')).toEqual([]);
  });

  it('reads everything back on the last step before anything is saved', async () => {
    await openForm();
    await type('Name', ' Volunteer of the year ');
    await type('Description', 'Think about the whole season');
    await section('Check');
    for (const text of [
      'Volunteer of the year',
      'Think about the whole season',
      'Every member across the club',
      'Any member',
      'Any age',
      `2026–27 · opens when saved · closes ${formatDateString('2026-11-17')}`,
      'Nothing is saved until you tap Save award. Members can vote as soon as you do.',
    ]) {
      expect(screen.getByText(text)).toBeTruthy();
    }
    expect(callsTo('admin_save_award')).toEqual([]);
    expect(callsTo('admin_set_award_opens')).toEqual([]);
    expect(isDisabled('Save award')).toBe(false);
  });

  it('keeps what was entered when going back', async () => {
    await openForm();
    await type('Name', 'Coaches choice');
    await section('Voters');
    await fireEvent.press(screen.getByText('Coaches'));
    await section('Ballot');
    await fireEvent.press(screen.getByText('3-2-1 votes'));
    await goTo('The award');
    expect(input('Name').props.value).toBe('Coaches choice');
    await section('Voters');
    expect(isSelected('Coaches')).toBe(true);
    await saveAward();
    expect(callsTo('admin_save_award')[0]).toMatchObject({ p_name: 'Coaches choice', p_voter_roles: ['coach'], p_points: [3, 2, 1] });
  });

  it('holds Next until the step has what it needs, and no later step’s', async () => {
    // A copy has no closing day: that belongs to the dates step, not the first.
    await openForm({ url: '/admin/awards/edit?from=aw-1', awards: [award()] });
    expect(screen.queryByText(/^Still needed/)).toBeNull();
    expect(isDisabled('Next')).toBe(false);
    await section('Voters');
    await fireEvent.press(screen.getByText('Chosen squads and teams'));
    expect(screen.getByText('Still needed: squads or teams.')).toBeTruthy();
    await fireEvent.press(screen.getByText('Next'));
    expect(screen.getByRole('header', { name: 'Who votes' })).toBeTruthy();
  });

  it('leaves for the awards list from Back on the first step, saving nothing', async () => {
    await openForm();
    await type('Name', 'Never saved');
    await fireEvent.press(screen.getByText('Back'));
    await settle();
    expect(screen).toHavePathname('/admin/awards');
    expect(callsTo('admin_save_award')).toEqual([]);
  });

  it('chooses the season on the first step, before its squads and teams, and not again with the dates', async () => {
    const LAST: Team = { ...TEAM, id: 'old-open-a', name: 'Open A (last year)', season: 2025 };
    await openForm({ teams: [...TEAMS, LAST] });
    await type('Name', 'Best and fairest');
    expect(screen.getByText('Season')).toBeTruthy();
    await fireEvent.press(screen.getByText('2025–26'));
    await section('Voters');
    await fireEvent.press(screen.getByText('Chosen squads and teams'));
    expect(screen.getByText('Open A (last year)')).toBeTruthy();
    expect(screen.queryByText('17 & Under A')).toBeNull();
    await fireEvent.press(screen.getByText('Open A (last year)'));
    await section('Season and voting dates');
    expect(screen.queryByText('Season')).toBeNull();
    await saveAward();
    expect(callsTo('admin_save_award')[0]).toMatchObject({ p_season: 2025, p_group_ids: ['old-open-a'] });
  });

  it('stays on the last step with the reason when the save is refused', async () => {
    await openForm({ rpcErrors: { admin_save_award: 'Only admins can manage awards' } });
    await type('Name', 'Volunteer of the year');
    await saveAward();
    expect(screen.getByText('Only admins can manage awards')).toBeTruthy();
    expect(screen.getByText('Step 6 of 6')).toBeTruthy();
  });

  it('isn’t used to change an award: that stays one form', async () => {
    await openForm({ url: '/admin/awards/edit?id=aw-1', awards: [award()] });
    expect(screen.queryByText(/^Step \d of 6$/)).toBeNull();
    expect(screen.queryByText('Next')).toBeNull();
    for (const title of ['Season and voting dates', 'Voters', 'Nominees', 'Age restricted', 'Ballot']) {
      expect(screen.getByText(title)).toBeTruthy();
    }
    expect(screen.getByText('Save award')).toBeTruthy();
  });
});

describe('duplicating an award', () => {
  const PAST = award({
    id: 'aw-past',
    season: 2025,
    club_wide: false,
    per_group: true,
    award_groups: [{ team_id: 'old-open-a' }, { team_id: 'old-mixed' }],
    preseason_closes_at: '2025-11-01T00:00:00Z',
  });

  it('copies the settings with no dates, and picks the squads and teams with the same names', async () => {
    await openForm({
      url: '/admin/awards/edit?from=aw-past',
      awards: [PAST],
      copyGroups: [
        { name: 'Open A', kind: 'team' },
        { name: 'Mixed Open A', kind: 'team' },
      ],
    });
    expect(
      screen.getByText(/^Copied from Volunteer of the year \(2025–26\)\. Choose when voting opens and closes, and check the rest before saving\. 1 squad or team has no match by name in 2026–27\.$/),
    ).toBeTruthy();
    expect(callsTo('award_turnout')).toEqual([]);
    // The copied settings carry through the steps to the dates, which a copy never has.
    await section('Season and voting dates');
    expect(screen.getByText('Still needed: when voting closes.')).toBeTruthy();
    expect(isDisabled('Next')).toBe(true);
    await fireEvent.press(screen.getByLabelText(new Date(2026, 9, 31).toDateString()));
    await saveAward();
    expect(callsTo('admin_save_award')[0]).toMatchObject({
      p_id: null,
      p_season: 2026,
      p_closes_at: endOfDay('2026-10-31'),
      p_preseason_closes_at: null,
      p_group_ids: [TEAM.id],
      p_per_group: true,
    });
  });

  it('doesn’t copy the day voting opened', async () => {
    await openForm({
      url: '/admin/awards/edit?from=aw-past',
      awards: [{ ...PAST, opens_at: '2025-10-01T00:00:00Z' }],
      copyGroups: [{ name: 'Open A', kind: 'team' }],
    });
    await section('Season and voting dates');
    expect(isSelected('When I save')).toBe(true);
    await fireEvent.press(screen.getByLabelText(new Date(2026, 9, 31).toDateString()));
    await section('Check');
    expect(screen.getByText(`2026–27 · opens when saved · closes ${formatDateString('2026-10-31')}`)).toBeTruthy();
    await saveAward();
    expect(callsTo('admin_set_award_opens')[0]).toEqual({ p_award_id: 'aw-new', p_opens_at: null });
  });

  it('starts a new award from a past one picked on the form', async () => {
    await openForm({ awards: [PAST], copyGroups: [] });
    await fireEvent.press(screen.getByText('Volunteer of the year'));
    await settle();
    expect(screen).toHavePathnameWithParams('/admin/awards/edit?from=aw-past');
    expect(screen.getByText(/^Copied from Volunteer of the year \(2025–26\)\./)).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------
// Nominations and score cards (AWD-8, AWD-9)

describe('a new award with nominations', () => {
  async function turnNominationsOn(each = 'Up to 2') {
    await openForm();
    await type('Name', 'Volunteer of the year');
    await section('Nominees');
    expect(isSelected('No, straight to the vote')).toBe(true);
    await fireEvent.press(screen.getByText('Nominations first'));
    expect(isSelected('One person')).toBe(true);
    await fireEvent.press(screen.getByText(each));
    expect(screen.getByText(/^The people who vote nominate first, never themselves\. Adults can add a reason; under 18s pick names only\./)).toBeTruthy();
  }

  it('needs when nominations close, then saves them with voting opening the next day', async () => {
    await turnNominationsOn();
    await section('Season and voting dates');
    expect(screen.getByText('Still needed: when nominations close.')).toBeTruthy();
    expect(isSelected('When nominations close')).toBe(true);
    expect(screen.queryByText('When I save')).toBeNull();
    // The nominations calendar comes first.
    await fireEvent.press(screen.getAllByLabelText(new Date(2026, 9, 25).toDateString())[0]);
    await section('Check');
    expect(screen.getByText('Any member · nominations first, up to 2 each')).toBeTruthy();
    expect(
      screen.getByText(
        `2026–27 · nominations close ${formatDateString('2026-10-25')} · voting opens as nominations close · closes ${formatDateString('2026-11-17')}`,
      ),
    ).toBeTruthy();
    expect(screen.getByText('Nothing is saved until you tap Save award. Members can nominate as soon as you do.')).toBeTruthy();
    await saveAward();
    expect(callsTo('admin_save_award')).toEqual([DEFAULT_SAVE]);
    expect(callsTo('admin_set_award_nominations')).toEqual([
      { p_award_id: 'aw-new', p_close_at: endOfDay('2026-10-25'), p_each: 2, p_opens_at: startOfDay('2026-10-26') },
    ]);
    expect(callsTo('admin_set_award_opens')).toEqual([]);
    expect(callsTo('admin_set_award_scores')).toEqual([]);
  });

  it('saves a later day for voting to open', async () => {
    await turnNominationsOn('One person');
    await section('Season and voting dates');
    await fireEvent.press(screen.getAllByLabelText(new Date(2026, 9, 25).toDateString())[0]);
    await fireEvent.press(screen.getByText('On a day I choose'));
    // Nominations, then voting opens, then voting closes.
    await fireEvent.press(screen.getAllByLabelText(new Date(2026, 9, 25).toDateString())[1]);
    expect(screen.getByText('Still needed: a voting day after nominations close.')).toBeTruthy();
    await fireEvent.press(screen.getAllByLabelText(new Date(2026, 9, 28).toDateString())[1]);
    await saveAward();
    expect(callsTo('admin_set_award_nominations')).toEqual([
      { p_award_id: 'aw-new', p_close_at: endOfDay('2026-10-25'), p_each: 1, p_opens_at: startOfDay('2026-10-28') },
    ]);
  });

  it('needs nominations to close before voting closes', async () => {
    await openForm({ url: '/admin/awards/edit?id=aw-1', awards: [award({ closes_at: endOfDay('2026-10-24') })] });
    await fireEvent.press(screen.getByText('Nominees'));
    await fireEvent.press(screen.getByText('Nominations first'));
    await fireEvent.press(screen.getByText('Season and voting dates'));
    await fireEvent.press(screen.getAllByLabelText(new Date(2026, 9, 25).toDateString())[0]);
    expect(screen.getByText('Still needed: nominations closing before voting closes.')).toBeTruthy();
    expect(isDisabled('Save award')).toBe(true);
  });

  it('shows a refused nominations setting and stays on the form', async () => {
    await openForm({ rpcErrors: { admin_set_award_nominations: 'Nominations must close before voting closes' } });
    await type('Name', 'Volunteer of the year');
    await section('Nominees');
    await fireEvent.press(screen.getByText('Nominations first'));
    await section('Season and voting dates');
    await fireEvent.press(screen.getAllByLabelText(new Date(2026, 9, 25).toDateString())[0]);
    await saveAward();
    expect(screen.getByText('Nominations must close before voting closes')).toBeTruthy();
    expect(callsTo('admin_set_award_ages')).toEqual([]);
    expect(screen).toHavePathname('/admin/awards/edit');
  });
});

describe('a score card', () => {
  async function perGroupAward() {
    await openForm();
    await type('Name', 'Best and fairest');
    await section('Voters');
    await fireEvent.press(screen.getByText('Chosen squads and teams'));
    await fireEvent.press(screen.getByText('Open A'));
  }

  it('is offered only with a winner for each squad or team', async () => {
    await perGroupAward();
    await section('Ballot');
    expect(screen.queryByText('Score card')).toBeNull();
    await section('Voters');
    await fireEvent.press(screen.getByText('A winner for each'));
    await section('Ballot');
    expect(screen.getByText('Score card')).toBeTruthy();
  });

  it('saves a score card out of 5, with one point sent for older apps', async () => {
    await perGroupAward();
    await fireEvent.press(screen.getByText('A winner for each'));
    await section('Ballot');
    await fireEvent.press(screen.getByText('Score card'));
    expect(isSelected('0 to 10')).toBe(true);
    expect(screen.getByText('Each voter scores everyone in the squad or team, and can skip anyone who didn’t play. The highest total wins.')).toBeTruthy();
    await fireEvent.press(screen.getByText('0 to 5'));
    await section('Check');
    expect(screen.getByText('Score card, 0 to 5 · once, before it closes')).toBeTruthy();
    await saveAward();
    expect(callsTo('admin_save_award')[0]).toMatchObject({ p_per_group: true, p_points: [1] });
    expect(callsTo('admin_set_award_scores')).toEqual([{ p_award_id: 'aw-new', p_score_max: 5 }]);
  });

  it('turns the score card off when changed back to one winner', async () => {
    await openForm({
      url: '/admin/awards/edit?id=aw-1',
      awards: [award({ club_wide: false, per_group: true, award_groups: [{ team_id: TEAM.id }], score_max: 10 })],
    });
    await fireEvent.press(screen.getByText('Voters'));
    await fireEvent.press(screen.getByText('One winner'));
    await saveAward();
    expect(callsTo('admin_save_award')[0]).toMatchObject({ p_per_group: false, p_points: [1] });
    expect(callsTo('admin_set_award_scores')).toEqual([{ p_award_id: 'aw-new', p_score_max: null }]);
  });
});

describe('changing an award with nominations', () => {
  const WITH = award({ nominations_close_at: endOfDay('2026-10-25'), nominations_each: 3, opens_at: startOfDay('2026-10-26') });

  it('loads them and saves them back as they were', async () => {
    await openForm({ url: '/admin/awards/edit?id=aw-1', awards: [WITH] });
    expect(screen.getByText(/· nominations first, up to 3 each$/)).toBeTruthy();
    await saveAward();
    expect(callsTo('admin_set_award_nominations')).toEqual([
      { p_award_id: 'aw-new', p_close_at: endOfDay('2026-10-25'), p_each: 3, p_opens_at: startOfDay('2026-10-26') },
    ]);
  });

  it('turns them off, opening voting when saved', async () => {
    await openForm({ url: '/admin/awards/edit?id=aw-1', awards: [WITH] });
    await fireEvent.press(screen.getByText('Nominees'));
    await fireEvent.press(screen.getByText('No, straight to the vote'));
    await saveAward();
    expect(callsTo('admin_set_award_nominations')).toEqual([
      { p_award_id: 'aw-new', p_close_at: null, p_each: 3, p_opens_at: null },
    ]);
  });
});

describe('one award’s nominations', () => {
  const nomination = (extra: Partial<AdminAwardNomination> = {}): AdminAwardNomination => ({
    team_id: null,
    team_name: null,
    nominee_key: 'p1',
    is_candidate: false,
    nominee_name: 'Jo Smith',
    nominations: 2,
    reasons: ['Runs the canteen', 'Always there'],
    removed: false,
    ...extra,
  });
  const OPEN = award({ nominations_close_at: '2026-10-25T15:59:00Z', opens_at: '2026-10-25T16:00:00Z' });

  it('lists each nominee’s count and reasons, never who nominated', async () => {
    await openAward(OPEN, {
      nominations: [nomination(), nomination({ nominee_key: 'p2', nominee_name: 'Sam Lee', nominations: 1, reasons: [], removed: true })],
    });
    expect(callsTo('admin_award_nominations')).toEqual([{ p_award_id: 'aw-1' }]);
    expect(screen.getByText(/^1 on the shortlist, 1 taken off · Closes /)).toBeTruthy();
    expect(screen.getByText('Jo Smith · 2 nominations')).toBeTruthy();
    expect(screen.getByText('“Runs the canteen”')).toBeTruthy();
    expect(screen.getByText('Sam Lee · 1 nomination · taken off')).toBeTruthy();
    expect(screen.getByText(/Nobody, admins included, sees who nominated whom\./)).toBeTruthy();
  });

  it('takes a nominee off the shortlist and puts one back', async () => {
    await openAward(OPEN, {
      nominations: [nomination(), nomination({ nominee_key: 'p2', nominee_name: 'Sam Lee', removed: true })],
    });
    await fireEvent.press(screen.getByText('Take off'));
    await settle();
    await fireEvent.press(screen.getByText('Put back'));
    await settle();
    expect(callsTo('admin_set_award_nominee_removed')).toEqual([
      { p_award_id: 'aw-1', p_team_id: null, p_nominee: 'p1', p_removed: true },
      { p_award_id: 'aw-1', p_team_id: null, p_nominee: 'p2', p_removed: false },
    ]);
  });

  it('fixes the shortlist once anyone has voted', async () => {
    await openAward(OPEN, {
      nominations: [nomination()],
      turnout: [{ team_id: null, team_name: null, fixture_id: null, fixture_label: null, starts_at: null, preseason: false, ballots: 1, voters: 5 }],
    });
    expect(screen.queryByText('Take off')).toBeNull();
  });

  it('asks for no nominations on an award without them', async () => {
    await openAward(award());
    expect(callsTo('admin_award_nominations')).toEqual([]);
    expect(screen.queryByText('Nominations')).toBeNull();
  });

  it('shows a score card’s totals, scores and average', async () => {
    await openAward(award({ per_group: false, score_max: 10 }), { results: [result('Jo Smith', 16, { votes: 2 })] });
    expect(screen.getByText('16 points · 2 scores · average 8')).toBeTruthy();
  });
});
