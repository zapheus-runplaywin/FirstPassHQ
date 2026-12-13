/**
 * A new award is set up in short steps (src/app/admin/awards/edit.tsx): what
 * the award is, who votes, who can be voted for, how they vote, when voting
 * happens, then everything read back before it is saved. Changing an award
 * that exists keeps the one folded form, so one setting can change without
 * walking every step.
 *
 * Each step has its own list of what is still needed, in the words the form
 * already used, and Next waits for it. Nothing is saved until the last step.
 */
export type AwardStep = 'award' | 'voters' | 'nominees' | 'ballot' | 'dates' | 'confirm';

export const awardSteps: AwardStep[] = ['award', 'voters', 'nominees', 'ballot', 'dates', 'confirm'];

export const awardStepTitles: Record<AwardStep, string> = {
  award: 'The award',
  voters: 'Who votes',
  nominees: 'Who can be voted for',
  ballot: 'How they vote',
  dates: 'When voting happens',
  confirm: 'Check and save',
};

/** What the form knows is unfinished; each problem is the words to show, or null. */
export type AwardProblems = {
  name: boolean;
  roles: boolean;
  groups: boolean;
  listedNames: boolean;
  ages: string | null;
  preseasonDate: boolean;
  closingDay: boolean;
  opening: string | null;
  // With nominations: when they close, and voting opening after it.
  nominations?: string | null;
};

/** What each step still needs before the next one opens. */
export function awardStepMissing(problems: AwardProblems): Record<AwardStep, string[]> {
  const list = (...items: (string | false | null)[]) => items.filter(Boolean) as string[];
  const steps = {
    award: list(problems.name && 'a name'),
    voters: list(problems.roles && 'roles that vote', problems.groups && 'squads or teams'),
    nominees: list(problems.listedNames && 'names to vote for', problems.ages),
    ballot: list(problems.preseasonDate && 'when the preseason vote closes'),
    dates: list(
      problems.closingDay && 'when voting closes',
      problems.nominations ?? null,
      problems.opening,
    ),
  };
  return {
    ...steps,
    // Everything, in the order the folded form has always listed it. Each
    // step waits for its own, so the last step is reached with nothing here.
    confirm: list(
      ...steps.award,
      ...steps.dates,
      problems.roles && 'roles that vote',
      problems.groups && 'squads or teams',
      problems.listedNames && 'names to vote for',
      ...steps.ballot,
      problems.ages,
    ),
  };
}

/** Everything still needed, for the folded form that changes an award. */
export function awardMissing(problems: AwardProblems) {
  return awardStepMissing(problems).confirm;
}

/** "Still needed: a name, squads or teams." */
export function stillNeeded(missing: string[]) {
  return missing.length > 0 ? `Still needed: ${missing.join(', ')}.` : null;
}
