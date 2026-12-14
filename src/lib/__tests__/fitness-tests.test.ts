import {
  estimatedMax,
  forBodyWeight,
  formatResult,
  formatTime,
  goalProgress,
  goalText,
  isBetter,
  meetsGoal,
  parseTime,
  parseValue,
  parseYoyo,
  personalBests,
  ratioProblem,
  reachedLine,
  recordGroups,
  recordResult,
  repsProblem,
  testsForAthlete,
  valueText,
  type ClubRecord,
  type FitnessGoal,
  type FitnessResult,
  type FitnessTest,
} from '@/lib/fitness-tests';

jest.mock('@/lib/auth', () => ({ useAuth: () => ({ profile: null }) }));
jest.mock('@/lib/club', () => ({ useFeature: () => false }));

const bronco: FitnessTest = { id: 'b', key: 'bronco', name: 'Bronco', kind: 'time', self_entry: false };
const squat: FitnessTest = { id: 's', key: 'back_squat', name: 'Back squat', kind: 'lift', self_entry: false };
const yoyo: FitnessTest = { id: 'y', key: 'yoyo_ir1', name: 'Yo-yo IR1', kind: 'yoyo', self_entry: false };

function result(over: Partial<FitnessResult>): FitnessResult {
  return {
    id: Math.random().toString(),
    test_id: 'b',
    done_on: '2026-11-01',
    value: 300,
    reps: null,
    ratio: null,
    checked: true,
    recorded_by_name: 'Casey Coach',
    ...over,
  };
}

const goal = (over: Partial<FitnessGoal>): FitnessGoal => ({
  id: 'g',
  test_id: 'b',
  target: 290,
  target_reps: null,
  set_by_name: 'Casey Coach',
  set_on: '2026-10-01',
  ...over,
});

describe('times', () => {
  it.each([
    [298, '4:58'],
    [298.3, '4:58.3'],
    [62, '1:02'],
    [3725, '1:02:05'],
  ])('%s seconds reads %s', (s, text) => {
    expect(formatTime(s)).toBe(text);
  });

  it.each([
    ['4:58', 298],
    ['4:58.3', 298.3],
    ['1:02:05', 3725],
    ['298', 298],
    [' 7:45 ', 465],
  ])('reads "%s" as %s seconds', (text, s) => {
    expect(parseTime(text)).toBe(s);
  });

  it.each(['4:61', 'four', '', '0', '4:5:6:7', '4:58.33'])('refuses "%s"', (text) => {
    expect(parseTime(text)).toBeNull();
  });
});

describe('yo-yo', () => {
  it.each([
    ['19.2', 19.2],
    ['19 2', 19.2],
    ['5.1', 5.1],
    ['23.8', 23.8],
  ])('reads "%s"', (text, v) => {
    expect(parseYoyo(text)).toBe(v);
  });

  it.each(['19.9', '24.1', '4.1', '19.0', '19'])('refuses "%s" (level 5 to 23, shuttle 1 to 8)', (text) => {
    expect(parseYoyo(text)).toBeNull();
  });
});

describe('parseValue', () => {
  it('times, yo-yo, reps, distances and lifts', () => {
    expect(parseValue('time', '4:58')).toEqual({ value: 298 });
    expect(parseValue('yoyo', '19.2')).toEqual({ value: 19.2 });
    expect(parseValue('reps', '12')).toEqual({ value: 12 });
    expect(parseValue('distance', '1,850')).toEqual({ value: 1850 });
    expect(parseValue('lift', '102.5')).toEqual({ value: 102.5 });
  });

  it('says why it can’t', () => {
    expect(parseValue('time', '')).toEqual({ problem: 'Enter a result' });
    expect(parseValue('reps', '8.5')).toEqual({ problem: 'Reps are a whole number' });
    expect(parseValue('lift', '600')).toEqual({ problem: 'A lift is at most 500 kg' });
    expect(parseValue('distance', '-3')).toEqual({ problem: 'Enter a number' });
    expect('problem' in parseValue('yoyo', '19.9')).toBe(true);
  });
});

describe('under 18s: no lifts and no body weight', () => {
  const tests = [
    { id: 'bronco', key: 'bronco', name: 'Bronco', kind: 'time', self_entry: false },
    { id: 'squat', key: 'back_squat', name: 'Back squat', kind: 'lift', self_entry: false },
    { id: 'chins', key: 'chin_ups', name: 'Chin-ups', kind: 'reps', self_entry: false },
  ] as FitnessTest[];

  it('an under 18’s page has no lifts; chin-ups stay', () => {
    expect(testsForAthlete(tests, true).map((t) => t.id)).toEqual(['bronco', 'chins']);
  });

  it('an adult’s page has every test', () => {
    expect(testsForAthlete(tests, false)).toBe(tests);
  });

  it('an adult may lift for one', () => {
    expect(repsProblem('1')).toBeNull();
    expect(repsProblem('')).toBe('Enter the reps, 1 to 50');
    expect(repsProblem('60')).toBe('Enter the reps, 1 to 50');
  });

  it('a lift for body weight is optional, 0.1 to 5 with two decimals at most', () => {
    expect(ratioProblem('')).toBeNull();
    expect(ratioProblem('1.4')).toBeNull();
    expect(ratioProblem('2.25')).toBeNull();
    expect(ratioProblem('7')).toBe('A lift for body weight is 0.1 to 5, such as 1.4');
    expect(ratioProblem('1.605')).toBe('A lift for body weight is 0.1 to 5, such as 1.4');
    expect(ratioProblem('82')).toBe('A lift for body weight is 0.1 to 5, such as 1.4');
  });

  it('an under 18’s lifts compare by weight, then reps, never an estimated max', () => {
    // For an adult 45 kg × 8 estimates higher than 50 kg × 3; an under 18's go by weight.
    expect(isBetter('lift', { value: 50, reps: 3 }, { value: 45, reps: 8 }, true)).toBe(true);
    expect(isBetter('lift', { value: 45, reps: 8 }, { value: 45, reps: 5 }, true)).toBe(true);
    expect(isBetter('lift', { value: 45, reps: 8 }, { value: 50, reps: 3 }, false)).toBe(true);
  });
});

describe('formatting', () => {
  it.each([
    ['time', 298, null, '4:58'],
    ['yoyo', 19.2, null, '19.2'],
    ['distance', 1850, null, '1,850 m'],
    ['reps', 8, null, '8'],
    ['lift', 110, 3, '110 kg × 3'],
    ['lift', 102.5, 5, '102.5 kg × 5'],
  ] as const)('%s %s reads %s', (kind, value, reps, text) => {
    expect(formatResult(kind, value, reps)).toBe(text);
  });

  it('a goal', () => {
    expect(goalText('time', { target: 290, target_reps: null })).toBe('goal 4:50');
    expect(goalText('lift', { target: 45, target_reps: 5 })).toBe('goal 45 kg × 5');
  });

  it('a value back in its field', () => {
    expect(valueText('time', 298)).toBe('4:58');
    expect(valueText('yoyo', 19)).toBe('19.0');
    expect(valueText('reps', 12)).toBe('12');
  });

  it('how many goals are reached', () => {
    expect(reachedLine(2, 4)).toBe('2 of 4 reached');
    expect(reachedLine(0, 0)).toBeNull();
  });
});

describe('an adult’s strength', () => {
  it('estimates a one-rep max (Epley), to the half kilo', () => {
    expect(estimatedMax(100, 1)).toBe(100);
    expect(estimatedMax(100, 5)).toBe(116.5);
    expect(estimatedMax(110, 3)).toBe(121);
  });

  it('for body weight, the ratio the coach entered, only when there is one', () => {
    expect(forBodyWeight({ ratio: 1.47 })).toBe('1.47 ×');
    expect(forBodyWeight({ ratio: 1.4 })).toBe('1.40 ×');
    expect(forBodyWeight({ ratio: null })).toBeNull();
  });
});

describe('personal bests', () => {
  it('the best checked result for each test, the earliest on a tie', () => {
    const results = [
      result({ id: '1', value: 310, done_on: '2026-09-01' }),
      result({ id: '2', value: 298, done_on: '2026-10-01' }),
      result({ id: '3', value: 298, done_on: '2026-11-01' }),
      result({ id: '4', value: 280, done_on: '2026-11-05', checked: false }),
      result({ id: '5', test_id: 'y', value: 19.2 }),
      result({ id: '6', test_id: 'y', value: 18.8 }),
    ];
    const bests = personalBests(results, [bronco, yoyo], false);
    expect(bests.get('b')?.id).toBe('2');
    expect(bests.get('y')?.id).toBe('5');
  });

  it('an athlete’s own time counts for nothing until a coach confirms it', () => {
    const bests = personalBests([result({ value: 250, checked: false })], [bronco], false);
    expect(bests.size).toBe(0);
  });

  it('skips tests no longer in use', () => {
    expect(personalBests([result({ test_id: 'gone' })], [bronco], false).size).toBe(0);
  });
});

describe('goals', () => {
  it('a time goal is reached at or under it', () => {
    expect(meetsGoal('time', { value: 290, reps: null }, goal({}))).toBe(true);
    expect(meetsGoal('time', { value: 291, reps: null }, goal({}))).toBe(false);
  });

  it('a lift goal needs the weight for at least the reps', () => {
    const g = goal({ test_id: 's', target: 45, target_reps: 5 });
    expect(meetsGoal('lift', { value: 45, reps: 5 }, g)).toBe(true);
    expect(meetsGoal('lift', { value: 50, reps: 4 }, g)).toBe(false);
    expect(meetsGoal('lift', { value: 47.5, reps: 6 }, g)).toBe(true);
  });

  it('only checked results since the goal was set count', () => {
    const g = goal({ set_on: '2026-10-15' });
    const before = result({ value: 280, done_on: '2026-10-01' });
    const unchecked = result({ value: 270, done_on: '2026-11-01', checked: false });
    const after = result({ value: 295, done_on: '2026-11-01' });
    expect(goalProgress('time', g, [before, unchecked, after], false)).toEqual({ best: after, reached: false });
    const better = result({ value: 288, done_on: '2026-11-20' });
    expect(goalProgress('time', g, [before, after, better], false)).toEqual({ best: better, reached: true });
  });

  it('a goal with no results yet', () => {
    expect(goalProgress('lift', goal({ test_id: 's' }), [], true)).toEqual({ best: null, reached: false });
  });

  it('works for a squat goal', () => {
    const g = goal({ test_id: 's', target: 45, target_reps: 5, set_on: '2026-01-01' });
    const r = result({ test_id: 's', value: 45, reps: 6 });
    expect(goalProgress(squat.kind, g, [r], true).reached).toBe(true);
  });
});

describe('club records', () => {
  const rec = (extra: Partial<ClubRecord>): ClubRecord => ({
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
  });

  it('says each result as members know it', () => {
    expect(recordResult(rec({}))).toBe('4:40');
    expect(recordResult(rec({ kind: 'lift', value: 152.5, reps: 3 }))).toBe('152.5 kg × 3');
    expect(recordResult(rec({ kind: 'lift', way: 'body_weight', value: null, reps: 1, ratio: 1.8 }))).toBe(
      '1.80 × body weight for 1 rep',
    );
  });

  it('never says a weight for a body-weight record, even if one were sent', () => {
    expect(recordResult(rec({ kind: 'lift', way: 'body_weight', value: 140, reps: 5, ratio: 2 }))).toBe(
      '2.00 × body weight for 5 reps',
    );
  });

  it('puts fitness first, then lifts with heaviest before body weight, in the club’s order', () => {
    const groups = recordGroups([
      rec({ test_id: 'squat', test_name: 'Back squat', kind: 'lift', way: 'body_weight', value: null, reps: 5, ratio: 2 }),
      rec({ test_id: 'squat', test_name: 'Back squat', kind: 'lift', holder_name: 'K. Senior', value: 150, reps: 3 }),
      rec({}),
      rec({ test_id: 'yoyo', test_name: 'Yo-yo IR1', kind: 'yoyo', value: 20.1 }),
    ]);
    expect(groups.map((g) => g.title)).toEqual(['Fitness', 'Lifts']);
    expect(groups[0].rows.map((r) => r.test_name)).toEqual(['Bronco', 'Yo-yo IR1']);
    expect(groups[1].rows[0].lines).toEqual([
      { label: 'Heaviest', holder: 'K. Senior', result: '150 kg × 3', year: 2026 },
      { label: 'For body weight', holder: 'S. Ortiz', result: '2.00 × body weight for 5 reps', year: 2026 },
    ]);
  });

  it('leaves out a group with no records', () => {
    expect(recordGroups([rec({})]).map((g) => g.title)).toEqual(['Fitness']);
    expect(recordGroups([])).toEqual([]);
  });
});
