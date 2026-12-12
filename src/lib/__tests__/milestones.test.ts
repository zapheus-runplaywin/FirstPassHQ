/**
 * The milestones wall's own rules (docs/specs/milestones.md): when a count
 * reaches a mark, the badge and suggested words, the checks on what an admin
 * types, and how the wall splits for its tabs.
 */
import {
  badgeLabel,
  cardLine,
  childWallName,
  dayProblem,
  GAMES_STEP,
  gamesProblem,
  markReached,
  splitByYear,
  suggestedTitle,
  suggestionKey,
  TITLE_MAX,
  titleProblem,
  yearProblem,
  YEARS_STEP,
  type Milestone,
  type MilestoneSuggestion,
} from '@/lib/milestones';

// The hooks in the module need the signed-in member and the club; these tests use only its rules.
jest.mock('@/lib/auth', () => ({ useAuth: jest.fn() }));
jest.mock('@/lib/club', () => ({ useFeature: jest.fn() }));

function milestone(overrides: Partial<Milestone> = {}): Milestone {
  return {
    id: 'm1',
    member_name: 'Kai Sample',
    is_child: false,
    is_me: false,
    kind: 'games',
    value: 50,
    team_name: null,
    title: '50 games for the club',
    achieved_on: '2026-12-06',
    ...overrides,
  };
}

describe('markReached', () => {
  it('is null before the first mark', () => {
    expect(markReached(0, GAMES_STEP)).toBeNull();
    expect(markReached(49, GAMES_STEP)).toBeNull();
    expect(markReached(4, YEARS_STEP)).toBeNull();
  });

  it('is the latest mark reached, never the next one', () => {
    expect(markReached(50, GAMES_STEP)).toBe(50);
    expect(markReached(99, GAMES_STEP)).toBe(50);
    expect(markReached(100, GAMES_STEP)).toBe(100);
    expect(markReached(151, GAMES_STEP)).toBe(150);
    expect(markReached(5, YEARS_STEP)).toBe(5);
    expect(markReached(14, YEARS_STEP)).toBe(10);
  });

  it('ignores counts that are not numbers', () => {
    expect(markReached(Number.NaN, GAMES_STEP)).toBeNull();
    expect(markReached(Number.POSITIVE_INFINITY, GAMES_STEP)).toBeNull();
    expect(markReached(-50, GAMES_STEP)).toBeNull();
  });
});

describe('badgeLabel', () => {
  it('says the games, the years, or a star for one an admin added', () => {
    expect(badgeLabel({ kind: 'games', value: 100 })).toBe('100');
    expect(badgeLabel({ kind: 'years', value: 10 })).toBe('10 yrs');
    expect(badgeLabel({ kind: 'custom', value: null })).toBe('★');
  });

  it('marks an adult’s club record and a goal reached', () => {
    expect(badgeLabel({ kind: 'record', value: null })).toBe('Record');
    expect(badgeLabel({ kind: 'goal', value: null })).toBe('Goal');
  });
});

describe('suggestedTitle', () => {
  it('starts each kind with plain words', () => {
    expect(suggestedTitle('games', 50)).toBe('50 games for the club');
    expect(suggestedTitle('years', 5)).toBe('5 years with the club');
    expect(suggestedTitle('custom', null)).toBe('');
  });
});

describe('childWallName', () => {
  it('shows a first name and last initial, like the database', () => {
    expect(childWallName('Jordan Sample')).toBe('Jordan S.');
    expect(childWallName('  mia  van der berg ')).toBe('mia B.');
    expect(childWallName('Jordan')).toBe('Jordan');
    expect(childWallName('   ')).toBe('Athlete');
  });
});

describe('titleProblem', () => {
  it('asks for words, and no more than the limit', () => {
    expect(titleProblem('')).toBe('Say what the milestone is.');
    expect(titleProblem('   ')).toBe('Say what the milestone is.');
    expect(titleProblem('x'.repeat(TITLE_MAX))).toBeNull();
    expect(titleProblem('x'.repeat(TITLE_MAX + 1))).toBe(`Keep it to ${TITLE_MAX} characters.`);
    expect(titleProblem(`  ${'x'.repeat(TITLE_MAX)}  `)).toBeNull();
  });
});

describe('dayProblem', () => {
  const today = '2026-12-11';

  it('takes today or any day before it', () => {
    expect(dayProblem('2026-12-11', today)).toBeNull();
    expect(dayProblem('2001-03-04', today)).toBeNull();
  });

  it('refuses a day in the future, before 1900, or not a day at all', () => {
    expect(dayProblem('2026-12-12', today)).toBe('Choose a day that isn’t in the future.');
    expect(dayProblem('1899-12-31', today)).toBe('Choose a day from 1900 on.');
    expect(dayProblem('', today)).toBe('Choose a day.');
    expect(dayProblem('11/12/2026', today)).toBe('Choose a day.');
    expect(dayProblem('2026-13-45', today)).toBe('Choose a day.');
  });
});

describe('yearProblem', () => {
  it('takes a blank (not known) or a year up to this one', () => {
    expect(yearProblem('', 2026)).toBeNull();
    expect(yearProblem(' 2016 ', 2026)).toBeNull();
    expect(yearProblem('2026', 2026)).toBeNull();
  });

  it('refuses anything else', () => {
    expect(yearProblem('16', 2026)).toBe('Enter a year, like 2016.');
    expect(yearProblem('twenty', 2026)).toBe('Enter a year, like 2016.');
    expect(yearProblem('2027', 2026)).toBe('Enter a year from 1900 to 2026.');
    expect(yearProblem('1899', 2026)).toBe('Enter a year from 1900 to 2026.');
  });
});

describe('gamesProblem', () => {
  it('takes a blank or a whole number from 0 to 2000', () => {
    expect(gamesProblem('')).toBeNull();
    expect(gamesProblem('0')).toBeNull();
    expect(gamesProblem(' 45 ')).toBeNull();
    expect(gamesProblem('2000')).toBeNull();
  });

  it('refuses anything else', () => {
    for (const text of ['2001', '-3', '4.5', 'lots']) {
      expect(gamesProblem(text)).toBe('Enter a number from 0 to 2000.');
    }
  });
});

describe('splitByYear', () => {
  it('puts the last 12 months on one tab and the rest on the other', () => {
    const list = [
      milestone({ id: 'a', achieved_on: '2026-12-06' }),
      milestone({ id: 'b', achieved_on: '2025-12-12' }),
      milestone({ id: 'c', achieved_on: '2025-12-11' }),
      milestone({ id: 'd', achieved_on: '2019-05-01' }),
    ];
    const { recent, earlier } = splitByYear(list, '2026-12-11');
    expect(recent.map((m) => m.id)).toEqual(['a', 'b']);
    expect(earlier.map((m) => m.id)).toEqual(['c', 'd']);
  });

  it('keeps the order it was given', () => {
    const list = [milestone({ id: 'x', achieved_on: '2026-01-01' }), milestone({ id: 'y', achieved_on: '2026-06-01' })];
    expect(splitByYear(list, '2026-12-11').recent.map((m) => m.id)).toEqual(['x', 'y']);
  });
});

describe('cardLine', () => {
  it('names the newest, or says there is nothing yet', () => {
    expect(cardLine([])).toBe('Nothing to celebrate yet');
    expect(cardLine([milestone({ member_name: 'Jordan S.', title: 'State squad' }), milestone()])).toBe(
      'Jordan S.: State squad',
    );
  });
});

describe('suggestionKey', () => {
  const base: MilestoneSuggestion = {
    profile_id: 'p1',
    member_name: 'Kai Sample',
    is_child: false,
    kind: 'games',
    value: 50,
    team_id: 't1',
    team_name: 'Open A',
    title: '50 games for the club',
    achieved_on: '2026-12-06',
    how: '',
    consent: true,
  };

  it('tells suggestions apart by member, kind, mark and team, ignoring case', () => {
    expect(suggestionKey(base)).toBe('p1:games:50:open a');
    expect(suggestionKey({ ...base, team_name: 'OPEN A' })).toBe(suggestionKey(base));
    expect(suggestionKey({ ...base, kind: 'years', value: 5, team_name: null })).toBe('p1:years:5:');
    expect(suggestionKey({ ...base, profile_id: 'p2' })).not.toBe(suggestionKey(base));
  });
});
