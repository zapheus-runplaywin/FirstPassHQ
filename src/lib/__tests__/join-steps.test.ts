/**
 * The rules of asking to join in steps (src/lib/join-steps.ts): which steps
 * each role goes through, what each is called, and what each step still
 * needs before the next opens.
 */
import { under13Message } from '@/lib/age';
import {
  firstJoinProblem,
  hasDetailsStep,
  isChildAthlete,
  joinRoleHelp,
  joinsAGroup,
  joinStepProblem,
  joinSteps,
  joinStepTitle,
  type JoinAnswers,
} from '@/lib/join-steps';
import { requestableRoles } from '@/lib/labels';
import type { AppRole } from '@/lib/types';

// Today is 18 October 2026, at noon so it's the same day in the club's time zone and in UTC.
beforeEach(() => {
  jest.useFakeTimers().setSystemTime(new Date(Date.UTC(2026, 9, 18, 4)));
});
afterEach(() => {
  jest.useRealTimers();
});

const adult: JoinAnswers = {
  fullName: 'Sample Newcomer',
  dateOfBirth: '05/05/1990',
  role: 'guest',
  guardianEmail: '',
  noApp: false,
  childName: '',
  childDob: '',
  childCode: '',
  task: '',
  from: '',
  until: '',
  screening: null,
  cardNumber: '',
  playhqEmail: '',
  needsPassword: false,
  password: '',
};
const helper: JoinAnswers = {
  ...adult,
  role: 'volunteer',
  task: 'Canteen',
  from: '24/10/2026',
  until: '25/10/2026',
  screening: 'card',
  cardNumber: 'WWC1',
};

describe('which steps a role goes through', () => {
  it.each(['athlete', 'coach', 'manager', 'physio', 'guardian', 'volunteer'] as AppRole[])(
    'a %s has a step of their own after the role',
    (role) => {
      expect(hasDetailsStep(role)).toBe(true);
      expect(joinSteps(role)).toEqual(['you', 'role', 'details', 'club', 'send']);
    },
  );

  it.each(['committee', 'statistician', 'studio', 'guest'] as AppRole[])(
    'a %s goes straight from the role to confirming who they are',
    (role) => {
      expect(hasDetailsStep(role)).toBe(false);
      expect(joinSteps(role)).toEqual(['you', 'role', 'club', 'send']);
    },
  );

  it('before a role is chosen there are four steps', () => {
    expect(joinSteps(null)).toEqual(['you', 'role', 'club', 'send']);
  });

  it('covers every role a member can ask for, with a line on what it is', () => {
    for (const role of requestableRoles) {
      expect(joinRoleHelp[role]).toBeTruthy();
      expect(joinSteps(role)[0]).toBe('you');
      expect(joinSteps(role).at(-1)).toBe('send');
    }
    // Admin is never asked for.
    expect(joinRoleHelp.admin).toBeUndefined();
  });

  it('only athletes, coaches, managers and physios pick a squad or team', () => {
    expect(requestableRoles.filter(joinsAGroup)).toEqual(['athlete', 'coach', 'manager', 'physio']);
    // Parents follow their children.
    expect(joinsAGroup('guardian')).toBe(false);
    expect(joinsAGroup(null)).toBe(false);
  });
});

describe('what each step is called', () => {
  it('names the fixed steps', () => {
    expect(joinStepTitle('you', null, 'squad')).toBe('About you');
    expect(joinStepTitle('role', null, 'squad')).toBe('Your role');
    expect(joinStepTitle('club', 'guest', 'squad')).toBe('Confirm it’s you');
    expect(joinStepTitle('send', 'guest', 'squad')).toBe('Check and send');
  });

  it('names the role’s own step for what it asks', () => {
    expect(joinStepTitle('details', 'athlete', 'squad')).toBe('Your squad');
    expect(joinStepTitle('details', 'coach', 'team')).toBe('Your team');
    expect(joinStepTitle('details', 'guardian', 'squad')).toBe('Your child');
    expect(joinStepTitle('details', 'volunteer', 'team')).toBe('Helping out');
  });
});

describe('an athlete who needs a parent or guardian', () => {
  it.each([
    ['17, the day before turning 18', '19/10/2008', true],
    ['18 today', '18/10/2008', false],
    ['13 today', '18/10/2013', true],
    // Under 13 can't join at all, so no parent is asked for.
    ['12, the day before turning 13', '19/10/2013', false],
    ['an adult', '05/05/1990', false],
    ['no date yet', '', false],
    ['a date that isn’t one', '31/02/2010', false],
  ])('%s', (_l, dob, expected) => {
    expect(isChildAthlete('athlete', dob)).toBe(expected);
  });

  it.each(requestableRoles.filter((r) => r !== 'athlete'))('never a %s, whatever their age', (role) => {
    expect(isChildAthlete(role, '02/03/2011')).toBe(false);
  });

  it('nor before a role is chosen', () => {
    expect(isChildAthlete(null, '02/03/2011')).toBe(false);
  });
});

describe('About you', () => {
  it.each([
    [{ fullName: '  ' }, 'Please enter your name.'],
    [{ dateOfBirth: '' }, 'Please enter your date of birth as DD/MM/YYYY.'],
    [{ dateOfBirth: '31/02/2010' }, 'Please enter your date of birth as DD/MM/YYYY.'],
    [{ dateOfBirth: '2010-03-14' }, 'Please enter your date of birth as DD/MM/YYYY.'],
    [{ dateOfBirth: '19/10/2013' }, under13Message],
    [{ dateOfBirth: '18/10/2013' }, null],
    [{}, null],
  ] as [Partial<JoinAnswers>, string | null][])('%p: %s', (change, problem) => {
    expect(joinStepProblem('you', { ...adult, ...change })).toBe(problem);
  });

  it.each(requestableRoles)('turns away a %s under 13 here, before anything else is asked', (role) => {
    const child = { ...adult, role, dateOfBirth: '19/10/2013', needsPassword: true };
    expect(firstJoinProblem(child)).toEqual({ step: 'you', problem: under13Message });
  });
});

describe('Your role', () => {
  it('needs one chosen', () => {
    expect(joinStepProblem('role', { ...adult, role: null })).toBe('Please choose what best describes you.');
    expect(joinStepProblem('role', adult)).toBeNull();
  });
});

describe('the role’s own step', () => {
  it('an athlete under 18 gives a parent or guardian’s email; a squad can wait', () => {
    const child = { ...adult, role: 'athlete' as const, dateOfBirth: '02/03/2011' };
    expect(joinStepProblem('details', child)).toBe('Please enter the email of a parent or guardian.');
    expect(joinStepProblem('details', { ...child, guardianEmail: '   ' })).toBe(
      'Please enter the email of a parent or guardian.',
    );
    expect(joinStepProblem('details', { ...child, guardianEmail: 'parent@example.test' })).toBeNull();
  });

  it.each(['athlete', 'coach', 'manager', 'physio'] as AppRole[])('an adult %s needs nothing more', (role) => {
    expect(joinStepProblem('details', { ...adult, role })).toBeNull();
  });

  it('a parent may leave the code blank, but a code has to look like one', () => {
    const parent = { ...adult, role: 'guardian' as const };
    expect(joinStepProblem('details', parent)).toBeNull();
    expect(joinStepProblem('details', { ...parent, childCode: '7kq-4md' })).toBeNull();
    expect(joinStepProblem('details', { ...parent, childCode: '7KQ-4M0' })).toBe(
      'Enter the 6-letter code from your child’s app, such as 7KQ-4MD, or leave it blank.',
    );
  });

  it('a parent whose child won’t use the app gives the child’s name and date of birth, and no code', () => {
    const parent = { ...adult, role: 'guardian' as const, noApp: true, childCode: 'not a code' };
    expect(joinStepProblem('details', parent)).toBe('Enter the child’s name.');
    expect(joinStepProblem('details', { ...parent, childName: 'Sam Small' })).toBe(
      'Enter the child’s date of birth as DD/MM/YYYY.',
    );
    expect(joinStepProblem('details', { ...parent, childName: 'Sam Small', childDob: '04/05/2000' })).toMatch(
      /^Only children under 18/,
    );
    expect(joinStepProblem('details', { ...parent, childName: 'Sam Small', childDob: '04/05/2016' })).toBeNull();
  });

  it.each([
    [{ task: ' ' }, 'Please say what you’ll help with.'],
    [{ from: '' }, 'Please enter your first and last day as DD/MM/YYYY.'],
    [{ until: '32/10/2026' }, 'Please enter your first and last day as DD/MM/YYYY.'],
    [{ screening: null }, 'Please choose how you’re screened to work with children.'],
    [{ cardNumber: ' ' }, 'Please enter your Working With Children Check card number.'],
    [{ screening: 'parent', cardNumber: '' }, null],
    [{}, null],
  ] as [Partial<JoinAnswers>, string | null][])('a temporary helper with %p: %s', (change, problem) => {
    expect(joinStepProblem('details', { ...helper, ...change })).toBe(problem);
  });
});

describe('Confirm it’s you', () => {
  it('a parent or guardian must give the email they registered their athlete with', () => {
    const parent = { ...adult, role: 'guardian' as const };
    expect(joinStepProblem('club', parent)).toBe('Please enter the email you used to register with PlayHQ.');
    expect(joinStepProblem('club', { ...parent, playhqEmail: 'parent@playhq.test' })).toBeNull();
  });

  it.each(requestableRoles.filter((r) => r !== 'guardian'))('a %s may leave the PlayHQ email blank', (role) => {
    expect(joinStepProblem('club', { ...adult, role })).toBeNull();
  });

  it('the club password is needed only when the club has set one', () => {
    expect(joinStepProblem('club', { ...adult, needsPassword: true })).toBe(
      'Please enter the club password. A club admin can give it to you.',
    );
    expect(joinStepProblem('club', { ...adult, needsPassword: true, password: 'netball42' })).toBeNull();
    expect(joinStepProblem('club', { ...adult, password: '' })).toBeNull();
  });
});

describe('before the request is sent', () => {
  it('nothing is checked on the last step itself', () => {
    expect(joinStepProblem('send', { ...adult, fullName: '' })).toBeNull();
  });

  it('finds the first step with something missing, in the order they’re asked', () => {
    expect(firstJoinProblem(adult)).toBeNull();
    expect(firstJoinProblem({ ...adult, role: null })).toEqual({
      step: 'role',
      problem: 'Please choose what best describes you.',
    });
    expect(firstJoinProblem({ ...helper, task: '', needsPassword: true })).toEqual({
      step: 'details',
      problem: 'Please say what you’ll help with.',
    });
    expect(firstJoinProblem({ ...helper, needsPassword: true })).toEqual({
      step: 'club',
      problem: 'Please enter the club password. A club admin can give it to you.',
    });
  });

  it('skips the role’s own step for a role that has none, even with old answers left in it', () => {
    // A helper's blank task doesn't hold up someone who then chose Guest.
    expect(firstJoinProblem({ ...helper, role: 'guest', task: '' })).toBeNull();
  });
});
