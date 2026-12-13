/** The steps a new award is set up in, and what each still needs (src/lib/award-steps.ts). */
import {
  awardMissing,
  awardStepMissing,
  awardSteps,
  awardStepTitles,
  stillNeeded,
  type AwardProblems,
} from '@/lib/award-steps';

const fine: AwardProblems = {
  name: false,
  roles: false,
  groups: false,
  listedNames: false,
  ages: null,
  preseasonDate: false,
  closingDay: false,
  opening: null,
};

describe('the steps', () => {
  it('are six, ending with the read-back', () => {
    expect(awardSteps).toEqual(['award', 'voters', 'nominees', 'ballot', 'dates', 'confirm']);
    expect(awardSteps.map((s) => awardStepTitles[s])).toEqual([
      'The award',
      'Who votes',
      'Who can be voted for',
      'How they vote',
      'When voting happens',
      'Check and save',
    ]);
  });

  it('need nothing when nothing is unfinished', () => {
    const missing = awardStepMissing(fine);
    for (const step of awardSteps) expect(missing[step]).toEqual([]);
    expect(awardMissing(fine)).toEqual([]);
  });
});

describe('what each step still needs', () => {
  it.each<[Partial<AwardProblems>, string, string[]]>([
    [{ name: true }, 'award', ['a name']],
    [{ roles: true }, 'voters', ['roles that vote']],
    [{ groups: true }, 'voters', ['squads or teams']],
    [{ roles: true, groups: true }, 'voters', ['roles that vote', 'squads or teams']],
    [{ listedNames: true }, 'nominees', ['names to vote for']],
    [{ ages: 'ages must be 1 to 99' }, 'nominees', ['ages must be 1 to 99']],
    [{ preseasonDate: true }, 'ballot', ['when the preseason vote closes']],
    [{ closingDay: true }, 'dates', ['when voting closes']],
    [{ opening: 'the day voting opens' }, 'dates', ['the day voting opens']],
    [{ nominations: 'when nominations close' }, 'dates', ['when nominations close']],
    [
      { closingDay: true, nominations: 'a voting day after nominations close', opening: 'the day voting opens' },
      'dates',
      ['when voting closes', 'a voting day after nominations close', 'the day voting opens'],
    ],
    [
      { closingDay: true, opening: 'the day voting opens' },
      'dates',
      ['when voting closes', 'the day voting opens'],
    ],
  ])('%j holds the %s step, and only that one', (problem, step, expected) => {
    const missing = awardStepMissing({ ...fine, ...problem });
    for (const other of awardSteps) {
      if (other === 'confirm') continue;
      expect(missing[other]).toEqual(other === step ? expected : []);
    }
    // Nothing unfinished is ever missing from the whole list.
    expect([...missing.confirm].sort()).toEqual([...expected].sort());
  });

  it('lists everything in the order the folded form always has', () => {
    expect(
      awardMissing({
        name: true,
        roles: true,
        groups: true,
        listedNames: true,
        ages: 'ages must be 1 to 99',
        preseasonDate: true,
        closingDay: true,
        opening: 'the day voting opens',
      }),
    ).toEqual([
      'a name',
      'when voting closes',
      'the day voting opens',
      'roles that vote',
      'squads or teams',
      'names to vote for',
      'when the preseason vote closes',
      'ages must be 1 to 99',
    ]);
  });
});

describe('still needed', () => {
  it('joins what is missing into one sentence', () => {
    expect(stillNeeded(['a name'])).toBe('Still needed: a name.');
    expect(stillNeeded(['a name', 'squads or teams'])).toBe('Still needed: a name, squads or teams.');
  });

  it('says nothing when nothing is', () => {
    expect(stillNeeded([])).toBeNull();
  });
});
