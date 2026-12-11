/**
 * Tests, personal bests and coach-set goals (docs/specs/fitness-tests.md):
 * where Tests starts (src/app/tests/index.tsx), one athlete's page
 * (src/app/tests/athlete/[id].tsx, src/components/fitness-tests.tsx), a
 * coach recording a test for a squad or team (src/app/tests/team/[id].tsx)
 * and an admin choosing the club's tests (src/app/tests/setup.tsx).
 *
 * Whose page anyone sees is the database's call (supabase/tests/
 * fitness-tests.sql). The screens keep to the rest: nothing is ranked, an
 * athlete's own time counts once a coach confirms it, and under 18s get no
 * body weight and lift for 3 or more reps. The route guards are in
 * route-access.test.tsx.
 */
import { fireEvent, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';

import AthleteTestsScreen from '@/app/tests/athlete/[id]';
import TestsScreen from '@/app/tests/index';
import FitnessTestSetupScreen from '@/app/tests/setup';
import RecordTestScreen from '@/app/tests/team/[id]';
import type {
  AdminFitnessTest,
  AthleteFitness,
  FitnessHome,
  FitnessResult,
  FitnessTest,
  SheetRow,
} from '@/lib/fitness-tests';
import { formatDateString } from '@/lib/injuries';

import { clearCalls, fieldLabelled, onlyRpcCall, rpcNames } from './helpers/calls';
import { openScreen, resetClub, setClubFeatures, settle, type BackendOptions, type PersonaName } from './helpers/harness';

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

jest.setTimeout(20000);

beforeEach(() => {
  resetClub();
  setClubFeatures({ fitnessTests: true });
  clearCalls();
});

const placeholder = (route: string) =>
  function Shown() {
    return <Text>{`screen:${route}`}</Text>;
  };

const press = async (text: string | RegExp, index = 0) => {
  await fireEvent.press(screen.getAllByText(text)[index]);
  await settle(6);
};

const fill = async (label: string, value: string) => {
  await fireEvent.changeText(fieldLabelled(label), value);
  await settle(2);
};

const TESTS: FitnessTest[] = [
  { id: 'yoyo', key: 'yoyo_ir1', name: 'Yo-yo IR1', kind: 'yoyo', self_entry: false },
  { id: 'bronco', key: 'bronco', name: 'Bronco', kind: 'time', self_entry: false },
  { id: '2km', key: 'run_2km', name: '2 km', kind: 'time', self_entry: true },
  { id: 'squat', key: 'back_squat', name: 'Back squat', kind: 'lift', self_entry: false },
];

function result(extra: Partial<FitnessResult>): FitnessResult {
  return {
    id: `r-${Math.random()}`,
    test_id: 'bronco',
    done_on: '2026-10-09',
    value: 298,
    reps: null,
    body_weight_kg: null,
    checked: true,
    recorded_by_name: 'Casey Coach',
    ...extra,
  };
}

function page(extra: Partial<AthleteFitness> = {}): AthleteFitness {
  return {
    athlete_id: 'athlete',
    athlete_name: 'Kai Sample',
    minor: false,
    self: true,
    can_coach: false,
    season: 2026,
    goals: [
      { id: 'g1', test_id: 'bronco', target: 300, target_reps: null, set_by_name: 'Casey Coach', set_on: '2026-09-01' },
      { id: 'g2', test_id: 'yoyo', target: 19.4, target_reps: null, set_by_name: 'Casey Coach', set_on: '2026-09-01' },
    ],
    results: [
      result({ id: 'r1' }),
      result({ id: 'r2', test_id: 'yoyo', value: 19.2, done_on: '2026-09-18' }),
      result({ id: 'r3', test_id: 'squat', value: 110, reps: 3, body_weight_kg: 75, done_on: '2026-10-01' }),
    ],
    ...extra,
  };
}

// ---------------------------------------------------------------------------
// Where Tests starts

async function openHome(who: PersonaName, home: FitnessHome | null, rpcs: BackendOptions['rpcs'] = {}) {
  await openScreen(
    who,
    {
      'tests/index': TestsScreen,
      'tests/athlete/[id]': placeholder('tests/athlete/[id]'),
      'tests/team/[id]': placeholder('tests/team/[id]'),
      'tests/setup': placeholder('tests/setup'),
    },
    '/tests',
    {},
    { rpcs: { fitness_home: home, fitness_tests_in_use: TESTS, fitness_athlete_page: page(), ...rpcs } },
  );
}

const SELF: FitnessHome = {
  people: [{ athlete_id: 'athlete', athlete_name: 'Kai Sample', relation: 'self' }],
  teams: [],
  can_set_up: false,
};

describe('where Tests starts', () => {
  it('opens an athlete’s own page straight away when it is all they have', async () => {
    await openHome('athlete', SELF);
    expect(screen.getByText('1 of 2 reached')).toBeTruthy();
    expect(screen.queryByText('Record a test')).toBeNull();
  });

  it('lists a coach’s squads and teams to record, and opens one', async () => {
    await openHome('coach', {
      people: [],
      teams: [{ id: 'team-open-a', name: 'Open A', kind: 'team', athletes: 12, has_minors: true }],
      can_set_up: false,
    });
    expect(screen.getByText('Record a test')).toBeTruthy();
    expect(screen.getByText('12 athletes · under 18s')).toBeTruthy();
    await press('Open A');
    expect(screen.getByText('screen:tests/team/[id]')).toBeTruthy();
  });

  it('gives a parent their child’s page', async () => {
    await openHome('guardian', {
      people: [
        { athlete_id: 'kid', athlete_name: 'Jordan Sample', relation: 'child' },
        { athlete_id: 'kid2', athlete_name: 'Riley Sample', relation: 'child' },
      ],
      teams: [],
      can_set_up: false,
    });
    await press('Jordan Sample');
    expect(screen.getByText('screen:tests/athlete/[id]')).toBeTruthy();
  });

  it('offers an admin the club’s tests', async () => {
    await openHome('admin', { people: [], teams: [], can_set_up: true });
    await press('The club’s tests');
    expect(screen.getByText('screen:tests/setup')).toBeTruthy();
  });

  it('asks the database for nothing while Tests is off', async () => {
    setClubFeatures({ fitnessTests: false });
    await openHome('athlete', SELF);
    expect(rpcNames()).not.toContain('fitness_home');
    expect(screen.getByText('Tests aren’t turned on for you.')).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------
// One athlete's page

async function openPage(who: PersonaName, p: AthleteFitness | null, options: BackendOptions = {}) {
  await openScreen(who, { 'tests/athlete/[id]': AthleteTestsScreen }, `/tests/athlete/${p?.athlete_id ?? 'x'}`, {}, {
    ...options,
    rpcs: { fitness_athlete_page: p, fitness_tests_in_use: TESTS, ...options.rpcs },
  });
}

describe('an athlete’s goals', () => {
  it('shows each goal with their best since it was set, and which are reached', async () => {
    await openPage('athlete', page());
    expect(screen.getByText('1 of 2 reached')).toBeTruthy();
    expect(screen.getByText('4:58 · goal 5:00')).toBeTruthy();
    expect(screen.getByText('19.2 · goal 19.4')).toBeTruthy();
    expect(screen.getAllByText('Reached')).toHaveLength(1);
  });

  it('lets nobody but a coach or admin set a goal', async () => {
    await openPage('athlete', page());
    expect(screen.queryByText(/Set a goal/)).toBeNull();
    expect(screen.getByText('Nothing is ranked. Only you, your coaches and admins see your results.')).toBeTruthy();
  });

  it('ranks nothing and names nobody else', async () => {
    await openPage('athlete', page());
    for (const word of [/rank(ed|ing)? \d/i, /leaderboard/i, /place/i, /\b1st\b/]) expect(screen.queryByText(word)).toBeNull();
  });

  it('says when there are no goals yet', async () => {
    await openPage('athlete', page({ goals: [] }));
    expect(screen.getByText('No goals yet this season. Your coach sets one with you for each test.')).toBeTruthy();
  });

  it('turns away someone who may not see it', async () => {
    await openPage('athlete', null);
    expect(screen.getByText('You can’t see this athlete’s tests.')).toBeTruthy();
  });
});

describe('a coach sets goals', () => {
  it('sets a Bronco goal from minutes and seconds', async () => {
    await openPage('coach', page({ self: false, can_coach: true, goals: [] }), { rpcs: { save_fitness_goal: null } });
    expect(screen.getByText('Kai Sample')).toBeTruthy();
    await press('Bronco');
    await fill('Goal: Minutes:seconds, such as 4:58', '4:50');
    await press('Set the goal');
    expect(onlyRpcCall('save_fitness_goal')).toEqual({
      p_athlete_id: 'athlete',
      p_test_id: 'bronco',
      p_target: 290,
      p_target_reps: null,
    });
  });

  it('changes an existing goal, starting from it', async () => {
    await openPage('coach', page({ self: false, can_coach: true }), { rpcs: { save_fitness_goal: null } });
    await press('Bronco', 1);
    expect(fieldLabelled('Goal: Minutes:seconds, such as 4:58').props.value).toBe('5:00');
    expect(screen.getByText('Change the goal')).toBeTruthy();
    expect(screen.getByText('Remove the goal')).toBeTruthy();
  });

  it('never sets an under 18 a goal under 3 reps', async () => {
    await openPage('coach', page({ self: false, can_coach: true, minor: true, athlete_name: 'Jordan Sample', goals: [], results: [] }), {
      rpcs: { save_fitness_goal: null },
    });
    await press('Back squat');
    expect(screen.getByText('Under 18s have goals of reps at a set weight, never a 1-rep max.')).toBeTruthy();
    await fill('Weight (kg)', '45');
    await fill('Reps (3 or more)', '1');
    await press('Set the goal');
    expect(screen.getByText('Under 18s lift for 3 or more reps, never a 1-rep max')).toBeTruthy();
    expect(rpcNames()).not.toContain('save_fitness_goal');
    await fill('Reps (3 or more)', '5');
    await press('Set the goal');
    expect(onlyRpcCall('save_fitness_goal')).toMatchObject({ p_target: 45, p_target_reps: 5 });
  });

  it('tells a coach the child’s parents see it too', async () => {
    await openPage('coach', page({ self: false, can_coach: true, minor: true, athlete_name: 'Jordan Sample' }));
    expect(screen.getByText('Nothing is ranked. Only Jordan, their parents, their coaches and admins see these.')).toBeTruthy();
  });
});

describe('personal bests', () => {
  it('shows each best, and an adult’s lift for one and for body weight', async () => {
    await openPage('athlete', page());
    await press('Personal bests');
    expect(screen.getByText(`4:58 · ${formatDateString('2026-10-09')}`)).toBeTruthy();
    expect(screen.getByText(`110 kg × 3 · ${formatDateString('2026-10-01')}`)).toBeTruthy();
    expect(screen.getByText('About 121 kg for one · 1.61 × body weight')).toBeTruthy();
  });

  it('works out no maximal lift for an under 18', async () => {
    await openPage('minorAthlete', page({ minor: true, athlete_name: 'Jordan Sample', results: [result({ test_id: 'squat', value: 40, reps: 5 })] }));
    await press('Personal bests');
    expect(screen.getByText(`40 kg × 5 · ${formatDateString('2026-10-09')}`)).toBeTruthy();
    expect(screen.queryByText(/for one|body weight/)).toBeNull();
    expect(screen.getByText('Nothing is ranked. Only you, your parents, your coaches and admins see your results.')).toBeTruthy();
  });

  it('keeps an athlete’s own time apart until a coach confirms it, and lets them take it back', async () => {
    const own = result({ id: 'own', test_id: '2km', value: 455, checked: false, recorded_by_name: 'Kai Sample' });
    await openPage('athlete', page({ results: [own] }), { rpcs: { remove_fitness_result: null } });
    await press(/Personal bests/);
    expect(screen.getByText('No results yet. Personal bests show here once a coach records a test.')).toBeTruthy();
    expect(screen.getByText('Waiting for a coach')).toBeTruthy();
    await press('Take it back');
    expect(onlyRpcCall('remove_fitness_result')).toEqual({ p_result_id: 'own' });
  });

  it('lets an athlete add their own 2 km time', async () => {
    await openPage('athlete', page(), { rpcs: { add_my_fitness_result: 'new' } });
    await press('Personal bests');
    await press('Add your own 2 km time');
    await fill('Time (Minutes:seconds, such as 4:58)', '7:35');
    await press('Add the time');
    expect(onlyRpcCall('add_my_fitness_result')).toEqual({ p_test_id: '2km', p_done_on: '2026-10-18', p_value: 455 });
  });

  it('lets a coach confirm it', async () => {
    const own = result({ id: 'own', test_id: '2km', value: 455, checked: false });
    await openPage('coach', page({ self: false, can_coach: true, results: [own] }), { rpcs: { confirm_fitness_result: null } });
    await press('Personal bests (1)');
    expect(screen.getByText('1 to confirm')).toBeTruthy();
    await press('Confirm');
    expect(onlyRpcCall('confirm_fitness_result')).toEqual({ p_result_id: 'own' });
  });

  it('offers no own time to anyone but the athlete', async () => {
    await openPage('coach', page({ self: false, can_coach: true }));
    await press('Personal bests');
    expect(screen.queryByText(/Add your own/)).toBeNull();
  });
});

describe('all results', () => {
  it('lists every result with who recorded it, and marks one not checked', async () => {
    const own = result({ id: 'own', test_id: '2km', value: 455, checked: false });
    await openPage('athlete', page({ results: [own, result({ id: 'r1' })] }));
    await press('All results');
    expect(screen.getByText(`${formatDateString('2026-10-09')} · Not checked`)).toBeTruthy();
    expect(screen.getByText(`${formatDateString('2026-10-09')} · Casey Coach`)).toBeTruthy();
    expect(screen.queryByText('Remove')).toBeNull();
  });

  it('lets a coach remove one', async () => {
    await openPage('coach', page({ self: false, can_coach: true }));
    await press('All results');
    expect(screen.getAllByText('Remove').length).toBe(3);
  });
});

// ---------------------------------------------------------------------------
// A coach records a test

const SHEET: SheetRow[] = [
  { athlete_id: 'kai', athlete_name: 'Kai Sample', minor: false, injured: false, last_value: 298, last_reps: null, last_on: '2026-10-09', goal_target: 290, goal_reps: null },
  { athlete_id: 'jordan', athlete_name: 'Jordan Sample', minor: true, injured: false, last_value: null, last_reps: null, last_on: null, goal_target: null, goal_reps: null },
  { athlete_id: 'riley', athlete_name: 'Riley Sample', minor: true, injured: true, last_value: null, last_reps: null, last_on: null, goal_target: null, goal_reps: null },
];

async function openSheet(rpcs: BackendOptions['rpcs'] = {}) {
  await openScreen('coach', { 'tests/team/[id]': RecordTestScreen, 'tests/athlete/[id]': placeholder('tests/athlete/[id]') }, '/tests/team/team-open-a', {}, {
    rpcs: {
      fitness_tests_in_use: TESTS,
      fitness_teams: [{ id: 'team-open-a', name: 'Open A', kind: 'team', athletes: 3, has_minors: true }],
      fitness_team_sheet: SHEET,
      save_fitness_results: 2,
      ...rpcs,
    },
  });
}

describe('recording a test for a squad or team', () => {
  it('shows each athlete’s last result and goal, and leaves the injured out', async () => {
    await openSheet();
    expect(screen.getByText('Open A')).toBeTruthy();
    expect(screen.getByText(/Under 18s: no body weight, and lifts of 3 or more reps only/)).toBeTruthy();
    await press('Bronco');
    expect(screen.getByText('Last 4:58 · goal 4:50')).toBeTruthy();
    expect(screen.getByText('Injured, left out')).toBeTruthy();
    expect(screen.getAllByText('Minutes:seconds, such as 4:58')).toHaveLength(2);
  });

  it('saves what was entered, leaving blanks out', async () => {
    await openSheet();
    await press('Bronco');
    await fireEvent.changeText(screen.container.queryAll((n) => n.type === 'TextInput').at(-2)!, '4:52');
    await settle(2);
    await press('Save results');
    expect(onlyRpcCall('save_fitness_results')).toEqual({
      p_test_id: 'bronco',
      p_team_id: 'team-open-a',
      p_done_on: '2026-10-18',
      p_results: [{ athlete_id: 'kai', value: 292, reps: null, body_weight_kg: null }],
    });
    expect(screen.getByText('1 result saved')).toBeTruthy();
  });

  it('says so when nothing was entered', async () => {
    await openSheet();
    await press('Bronco');
    await press('Save results');
    expect(screen.getByText('Enter at least one result')).toBeTruthy();
    expect(rpcNames()).not.toContain('save_fitness_results');
  });

  it('asks an adult’s lift for weight, reps and an optional body weight, and an under 18’s for 3+ reps only', async () => {
    await openSheet();
    await press('Back squat');
    expect(screen.getAllByText('Body weight (optional)')).toHaveLength(1);
    expect(screen.getAllByText('Reps (3+)')).toHaveLength(1);
    const inputs = () => screen.container.queryAll((n) => n.type === 'TextInput');
    // Kai: weight, reps, body weight; Jordan: weight, reps.
    await fireEvent.changeText(inputs()[0], '120');
    await fireEvent.changeText(inputs()[1], '1');
    await fireEvent.changeText(inputs()[2], '82');
    await fireEvent.changeText(inputs()[3], '40');
    await fireEvent.changeText(inputs()[4], '1');
    await settle(2);
    await press('Save results');
    expect(screen.getByText('Jordan: Under 18s lift for 3 or more reps, never a 1-rep max')).toBeTruthy();
    expect(rpcNames()).not.toContain('save_fitness_results');
    await fireEvent.changeText(inputs()[4], '5');
    await settle(2);
    await press('Save results');
    expect(onlyRpcCall('save_fitness_results').p_results).toEqual([
      { athlete_id: 'kai', value: 120, reps: 1, body_weight_kg: 82 },
      { athlete_id: 'jordan', value: 40, reps: 5, body_weight_kg: null },
    ]);
  });

  it('opens an athlete’s page from their name', async () => {
    await openSheet();
    await press('Bronco');
    await press('Kai Sample ›');
    expect(screen.getByText('screen:tests/athlete/[id]')).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------
// An admin chooses the club's tests

const ADMIN_TESTS: AdminFitnessTest[] = [
  { ...TESTS[1], in_use: true, results: 14 },
  { ...TESTS[2], in_use: true, results: 0 },
  { id: '400', key: null, name: '400 m', kind: 'time', self_entry: false, in_use: false, results: 0 },
];

async function openSetup() {
  await openScreen('admin', { 'tests/setup': FitnessTestSetupScreen }, '/tests/setup', {}, {
    rpcs: { admin_fitness_tests: ADMIN_TESTS, admin_set_fitness_test_in_use: null, admin_add_fitness_test: 'new' },
  });
}

describe('the club’s tests', () => {
  it('lists each test with what it is', async () => {
    await openSetup();
    expect(screen.getByText('Timed · 14 results')).toBeTruthy();
    expect(screen.getByText('Timed · athletes can add their own time')).toBeTruthy();
    expect(screen.getByText('Timed · the club’s own')).toBeTruthy();
  });

  it('switches one off', async () => {
    await openSetup();
    await fireEvent(screen.getByLabelText('Bronco'), 'valueChange', false);
    await settle(4);
    expect(onlyRpcCall('admin_set_fitness_test_in_use')).toEqual({ p_test_id: 'bronco', p_in_use: false });
  });

  it('adds the club’s own reps test', async () => {
    await openSetup();
    await fill('Name', 'Push-ups');
    await press('Reps');
    await press('Add the test');
    expect(onlyRpcCall('admin_add_fitness_test')).toEqual({ p_name: 'Push-ups', p_kind: 'reps' });
  });
});
