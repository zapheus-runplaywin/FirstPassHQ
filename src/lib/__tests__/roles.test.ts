import { hasRole, roleCombinationProblem, rolesOf, toggleHeldRole, withMainRole } from '@/lib/roles';

beforeEach(() => {
  jest.useFakeTimers().setSystemTime(new Date(2026, 9, 18, 12));
});

afterEach(() => {
  jest.useRealTimers();
});

// Born well under and well over 18 on 18 October 2026.
const CHILD = '2012-05-01';
const ADULT = '1990-05-01';

describe('rolesOf', () => {
  it('puts the main role first', () => {
    expect(rolesOf({ role: 'coach', extra_roles: ['guardian', 'committee'] })).toEqual([
      'coach',
      'guardian',
      'committee',
    ]);
  });

  it('copes with no extra roles', () => {
    expect(rolesOf({ role: 'guest', extra_roles: ['guest', 'guest'] })).toEqual(['guest']);
    expect(rolesOf({ role: 'coach', extra_roles: ['guardian', 'guardian'] })).toEqual(['coach', 'guardian']);
    expect(rolesOf({ role: 'athlete' })).toEqual(['athlete']);
    expect(rolesOf({ role: 'athlete', extra_roles: null })).toEqual(['athlete']);
    expect(rolesOf({ role: 'athlete', extra_roles: [] })).toEqual(['athlete']);
  });

  it('lists the main role once when it is also an extra role', () => {
    expect(rolesOf({ role: 'coach', extra_roles: ['coach', 'manager'] })).toEqual([
      'coach',
      'manager',
    ]);
  });
});

describe('hasRole', () => {
  it('checks the main role and extra roles', () => {
    const member = { role: 'coach' as const, extra_roles: ['guardian' as const] };
    expect(hasRole(member, 'coach')).toBe(true);
    expect(hasRole(member, 'guardian')).toBe(true);
    expect(hasRole(member, 'admin', 'guardian')).toBe(true);
    expect(hasRole(member, 'admin', 'committee')).toBe(false);
  });

  it('is false for no member', () => {
    expect(hasRole(null, 'admin')).toBe(false);
    expect(hasRole(undefined, 'admin')).toBe(false);
  });

  it('is false when no roles are asked about', () => {
    expect(hasRole({ role: 'admin' })).toBe(false);
  });
});

describe('roleCombinationProblem', () => {
  it('allows a single role', () => {
    expect(roleCombinationProblem(['athlete'], CHILD, true)).toBeNull();
    expect(roleCombinationProblem(['guest'], null, false)).toBeNull();
    expect(roleCombinationProblem(['volunteer'], null, false)).toBeNull();
  });

  it('allows adult combinations', () => {
    expect(roleCombinationProblem(['coach', 'guardian', 'committee'], ADULT, false)).toBeNull();
    expect(roleCombinationProblem(['admin', 'coach', 'manager'], ADULT, false)).toBeNull();
    expect(roleCombinationProblem(['athlete', 'coach', 'committee'], ADULT, false)).toBeNull();
    expect(roleCombinationProblem(['athlete', 'guardian'], ADULT, false)).toBeNull();
  });

  it('stops guests having another role', () => {
    expect(roleCombinationProblem(['guest', 'athlete'], ADULT, false)).toBe(
      'Guests can’t have another role.',
    );
  });

  it('stops temporary helpers having another role', () => {
    expect(roleCombinationProblem(['volunteer', 'coach'], ADULT, false)).toBe(
      'Temporary helpers can’t have another role.',
    );
  });

  it('checks guests before temporary helpers', () => {
    expect(roleCombinationProblem(['guest', 'volunteer'], ADULT, false)).toBe(
      'Guests can’t have another role.',
    );
  });

  it('stops admins being athletes unless the club allows it', () => {
    expect(roleCombinationProblem(['admin', 'athlete'], ADULT, false)).toBe(
      'Admins can’t also be athletes. Club options can allow it.',
    );
    expect(roleCombinationProblem(['admin', 'athlete'], ADULT, false, false)).toBe(
      'Admins can’t also be athletes. Club options can allow it.',
    );
  });

  it('lets an adult admin be an athlete when the club allows it (Matt, 1 December 2026)', () => {
    expect(roleCombinationProblem(['admin', 'athlete'], ADULT, false, true)).toBeNull();
    expect(roleCombinationProblem(['athlete', 'admin', 'committee'], ADULT, false, true)).toBeNull();
  });

  it('still stops an athlete under 18 being an admin when the club allows admins to be athletes', () => {
    expect(roleCombinationProblem(['admin', 'athlete'], CHILD, false, true)).toBe(
      'Athletes under 18 can only also be a coach.',
    );
  });

  it('allowing admin athletes changes no other rule', () => {
    expect(roleCombinationProblem(['athlete', 'manager', 'admin'], ADULT, false, true)).toBe(
      'Athletes can’t also be managers.',
    );
    expect(roleCombinationProblem(['guest', 'admin'], ADULT, false, true)).toBe('Guests can’t have another role.');
  });

  it('stops athletes being managers', () => {
    expect(roleCombinationProblem(['athlete', 'manager'], ADULT, false)).toBe(
      'Athletes can’t also be managers.',
    );
  });

  it('stops athletes being physios', () => {
    expect(roleCombinationProblem(['physio', 'athlete'], ADULT, false)).toBe(
      'Athletes can’t also be physios.',
    );
  });

  it('lets an athlete under 18 also coach, and nothing else', () => {
    expect(roleCombinationProblem(['athlete', 'coach'], CHILD, false)).toBeNull();
    expect(roleCombinationProblem(['athlete', 'committee'], CHILD, false)).toBe(
      'Athletes under 18 can only also be a coach.',
    );
    expect(roleCombinationProblem(['athlete', 'coach', 'statistician'], CHILD, false)).toBe(
      'Athletes under 18 can only also be a coach.',
    );
  });

  it('uses the admin choice for an athlete with no date of birth', () => {
    expect(roleCombinationProblem(['athlete', 'committee'], null, true)).toBe(
      'Athletes under 18 can only also be a coach.',
    );
    expect(roleCombinationProblem(['athlete', 'committee'], undefined, false)).toBeNull();
  });

  it('goes by the date of birth over the admin choice', () => {
    expect(roleCombinationProblem(['athlete', 'committee'], ADULT, true)).toBeNull();
    expect(roleCombinationProblem(['athlete', 'committee'], CHILD, false)).not.toBeNull();
  });

  it('stops an athlete under 18 being a guardian', () => {
    expect(roleCombinationProblem(['athlete', 'guardian'], CHILD, false)).toBe(
      'Athletes under 18 can only also be a coach.',
    );
  });

  it('stops guardians under 18', () => {
    expect(roleCombinationProblem(['guardian'], CHILD, false)).toBe(
      'Parents and guardians must be 18 or over.',
    );
    expect(roleCombinationProblem(['guardian', 'coach'], CHILD, false)).toBe(
      'Parents and guardians must be 18 or over.',
    );
  });

  it('goes by the admin’s under-18 choice for a guardian with no date of birth', () => {
    expect(roleCombinationProblem(['guardian'], null, true)).toBe('Parents and guardians must be 18 or over.');
    expect(roleCombinationProblem(['guardian'], null, false)).toBeNull();
  });

  it('counts a role listed twice once', () => {
    expect(roleCombinationProblem(['guest', 'guest'], null, false)).toBeNull();
    expect(roleCombinationProblem(['volunteer', 'volunteer'], null, false)).toBeNull();
    expect(roleCombinationProblem(['guest', 'guest', 'coach'], null, false)).toBe('Guests can’t have another role.');
  });

  it('switches at the 18th birthday', () => {
    jest.setSystemTime(new Date(2026, 9, 17, 12));
    expect(roleCombinationProblem(['guardian'], '2008-10-18', false)).toBe(
      'Parents and guardians must be 18 or over.',
    );
    jest.setSystemTime(new Date(2026, 9, 18, 12));
    expect(roleCombinationProblem(['guardian'], '2008-10-18', false)).toBeNull();
  });
});

describe('toggleHeldRole', () => {
  it('adds a role and keeps the main one, so a committee member who coaches stays on the committee', () => {
    expect(toggleHeldRole(['committee'], 'coach')).toEqual(['committee', 'coach']);
    expect(toggleHeldRole(['committee', 'coach'], 'guardian')).toEqual(['committee', 'coach', 'guardian']);
    expect(toggleHeldRole(['committee'], 'athlete')).toEqual(['committee', 'athlete']);
    expect(toggleHeldRole(['committee'], 'manager')).toEqual(['committee', 'manager']);
  });

  it('takes a role away, and the next one becomes main when the main one goes', () => {
    expect(toggleHeldRole(['committee', 'coach'], 'coach')).toEqual(['committee']);
    expect(toggleHeldRole(['committee', 'coach', 'guardian'], 'committee')).toEqual(['coach', 'guardian']);
  });

  it('never leaves a member with no role', () => {
    expect(toggleHeldRole(['committee'], 'committee')).toEqual(['committee']);
  });

  it('keeps guests and temporary helpers on their own, both ways', () => {
    expect(toggleHeldRole(['committee', 'coach'], 'guest')).toEqual(['guest']);
    expect(toggleHeldRole(['coach'], 'volunteer')).toEqual(['volunteer']);
    expect(toggleHeldRole(['guest'], 'committee')).toEqual(['committee']);
    expect(toggleHeldRole(['volunteer'], 'coach')).toEqual(['coach']);
  });

  it('never gives a combination the club refuses from guests or helpers alone', () => {
    const all = ['admin', 'coach', 'manager', 'athlete', 'committee', 'physio', 'guardian', 'guest', 'volunteer', 'statistician', 'studio'] as const;
    for (const start of all) {
      for (const tick of all) {
        const next = toggleHeldRole([start], tick);
        expect(next.length).toBeGreaterThan(0);
        expect(roleCombinationProblem(next, ADULT, false) ?? '').not.toMatch(/Guests|Temporary helpers/);
      }
    }
  });

  it('ignores repeats in what it is given', () => {
    expect(toggleHeldRole(['committee', 'committee'], 'coach')).toEqual(['committee', 'coach']);
  });
});

describe('withMainRole', () => {
  it('moves the chosen role first and keeps the rest in order', () => {
    expect(withMainRole(['committee', 'coach', 'guardian'], 'guardian')).toEqual(['guardian', 'committee', 'coach']);
  });

  it('leaves the roles alone when they don’t hold the one chosen', () => {
    expect(withMainRole(['committee', 'coach'], 'athlete')).toEqual(['committee', 'coach']);
  });
});
