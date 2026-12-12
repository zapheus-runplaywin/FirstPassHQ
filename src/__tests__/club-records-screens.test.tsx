/**
 * Open club records (docs/specs/fitness-tests.md, FIT-10 to FIT-13): the
 * records screen (src/app/tests/records.tsx) and the ways to it from Tests
 * and the milestones wall.
 *
 * What counts as a record, and who gets them, is the database's call
 * (supabase/tests/club-records.sql). The screens keep to the rest: a lift's
 * body-weight record shows no weight, and nobody under 18 is offered the
 * screen. The route guards are in route-access.test.tsx and the route-guards
 * tests.
 */
import { fireEvent, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';

import MilestonesScreen from '@/app/milestones/index';
import TestsScreen from '@/app/tests/index';
import ClubRecordsScreen from '@/app/tests/records';
import type { AthleteFitness, ClubRecord, FitnessHome, FitnessTest } from '@/lib/fitness-tests';

import { clearCalls, rpcNames } from './helpers/calls';
import { openScreen, resetClub, setClubFeatures, settle, type PersonaName } from './helpers/harness';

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
  setClubFeatures({ fitnessTests: true, clubRecords: true, milestones: true });
  clearCalls();
});

const placeholder = (route: string) =>
  function Shown() {
    return <Text>{`screen:${route}`}</Text>;
  };

function record(extra: Partial<ClubRecord>): ClubRecord {
  return {
    test_id: 'bronco',
    test_name: 'Bronco',
    test_key: 'bronco',
    kind: 'time',
    way: 'best',
    holder_name: 'S. Ortiz',
    value: 280,
    reps: null,
    ratio: null,
    year: 2026,
    ...extra,
  };
}

const RECORDS: ClubRecord[] = [
  record({}),
  record({ test_id: 'yoyo', test_name: 'Yo-yo IR1', test_key: 'yoyo_ir1', kind: 'yoyo', holder_name: 'K. Senior', value: 20.1, year: 2025 }),
  record({ test_id: 'squat', test_name: 'Back squat', test_key: 'back_squat', kind: 'lift', way: 'body_weight', value: null, reps: 5, ratio: 2 }),
  record({ test_id: 'squat', test_name: 'Back squat', test_key: 'back_squat', kind: 'lift', holder_name: 'K. Senior', value: 150, reps: 3 }),
];

async function openRecords(who: PersonaName = 'athlete', records: ClubRecord[] = RECORDS) {
  await openScreen(who, { 'tests/records': ClubRecordsScreen }, '/tests/records', {}, { rpcs: { club_records: records } });
}

describe('the club records', () => {
  it('lists each test’s record with holder, result and year, fitness then lifts', async () => {
    await openRecords();
    expect(screen.getByText('Fitness')).toBeTruthy();
    expect(screen.getByText('Lifts')).toBeTruthy();
    expect(screen.getByText('4:40')).toBeTruthy();
    expect(screen.getAllByText('S. Ortiz, 2026')).toHaveLength(2);
    expect(screen.getByText('20.1')).toBeTruthy();
    expect(screen.getByText('K. Senior, 2025')).toBeTruthy();
  });

  it('gives a lift its heaviest and its body-weight record, never a body weight', async () => {
    await openRecords();
    expect(screen.getByText('Heaviest: 150 kg × 3')).toBeTruthy();
    expect(screen.getByText('For body weight: 2.00 × body weight for 5 reps')).toBeTruthy();
    expect(screen.queryByText(/\d kg\b(?! ×)/)).toBeNull();
  });

  it('ranks nobody: one holder for each record, no list of others', async () => {
    await openRecords();
    expect(screen.queryByText(/2nd|second|rank|place/i)).toBeNull();
  });

  it('says when there are no records yet', async () => {
    await openRecords('athlete', []);
    expect(screen.getByText(/No records yet/)).toBeTruthy();
  });

  it('asks the database for nothing while Club records is off', async () => {
    setClubFeatures({ fitnessTests: true, clubRecords: false });
    await openRecords();
    expect(rpcNames()).not.toContain('club_records');
  });
});

// ---------------------------------------------------------------------------
// The way to it

const TESTS: FitnessTest[] = [{ id: 'bronco', key: 'bronco', name: 'Bronco', kind: 'time', self_entry: false }];
const SELF_PAGE: AthleteFitness = {
  athlete_id: 'athlete',
  athlete_name: 'Kai Sample',
  minor: false,
  self: true,
  can_coach: false,
  season: 2026,
  goals: [],
  results: [],
};

async function openTests(who: PersonaName, home: FitnessHome) {
  await openScreen(
    who,
    {
      'tests/index': TestsScreen,
      'tests/records': placeholder('tests/records'),
      'tests/athlete/[id]': placeholder('tests/athlete/[id]'),
    },
    '/tests',
    {},
    { rpcs: { fitness_home: home, fitness_tests_in_use: TESTS, fitness_athlete_page: SELF_PAGE } },
  );
}

describe('the way to the records', () => {
  const self: FitnessHome = {
    people: [{ athlete_id: 'athlete', athlete_name: 'Kai Sample', relation: 'self' }],
    teams: [],
    can_set_up: false,
  };

  it('an adult athlete finds them under their own tests', async () => {
    await openTests('athlete', self);
    await fireEvent.press(screen.getByText('Club records'));
    await settle(6);
    expect(screen.getByText('screen:tests/records')).toBeTruthy();
  });

  it('a parent finds them on Tests too', async () => {
    await openTests('guardian', {
      people: [{ athlete_id: 'kid', athlete_name: 'Jordan Sample', relation: 'child' }],
      teams: [],
      can_set_up: false,
    });
    expect(screen.getByText('Club records')).toBeTruthy();
  });

  it('an athlete under 18 is never offered them', async () => {
    await openTests('minorAthlete', self);
    expect(screen.queryByText('Club records')).toBeNull();
  });

  it('nobody is offered them while Club records is off', async () => {
    setClubFeatures({ fitnessTests: true, clubRecords: false });
    await openTests('athlete', self);
    expect(screen.queryByText('Club records')).toBeNull();
  });

  it('the committee finds them on the milestones wall', async () => {
    await openScreen(
      'committee',
      { 'milestones/index': MilestonesScreen, 'tests/records': placeholder('tests/records') },
      '/milestones',
      {},
      { rpcs: { milestone_wall: [] } },
    );
    await fireEvent.press(screen.getByText('Club records'));
    await settle(6);
    expect(screen.getByText('screen:tests/records')).toBeTruthy();
  });

  it('an athlete under 18 sees the wall with no way to them', async () => {
    await openScreen('minorAthlete', { 'milestones/index': MilestonesScreen }, '/milestones', {}, { rpcs: { milestone_wall: [] } });
    expect(screen.queryByText('Club records')).toBeNull();
  });
});
