/**
 * The list of what a new club needs (src/lib/club-setup.ts): the steps and
 * their order, the screen each opens, when each is ticked, what a half-done
 * step still needs, and the line that sums the list up. The screen is in
 * src/__tests__/club-setup-screen.test.tsx.
 */
import { clubSetupSteps, setupProgress, setupSummary, type SetupFacts } from '@/lib/club-setup';

const NEW_CLUB: SetupFacts = {
  hasName: false,
  hasLogo: false,
  hasTimeZone: false,
  hasSeasonStart: false,
  settingsSaved: false,
  hasPassword: false,
  groups: 0,
  hasChildSafetyOfficer: false,
  hasComplaintsManager: false,
  hasGoverningBody: false,
  admins: 1,
  others: 0,
};

const SET_UP: SetupFacts = {
  hasName: true,
  hasLogo: true,
  hasTimeZone: true,
  hasSeasonStart: true,
  settingsSaved: true,
  hasPassword: true,
  groups: 3,
  hasChildSafetyOfficer: true,
  hasComplaintsManager: true,
  hasGoverningBody: true,
  admins: 2,
  others: 40,
};

const step = (facts: Partial<SetupFacts>, key: string, squads = true) =>
  clubSetupSteps({ ...NEW_CLUB, ...facts }, squads).find((s) => s.key === key)!;

describe('the steps', () => {
  it('lists them in the order they’re best done, each opening its own screen', () => {
    expect(clubSetupSteps(NEW_CLUB, true).map((s) => [s.title, s.href])).toEqual([
      ['Name, logo and colours', '/admin/club/brand'],
      ['Time zone and season start', '/admin/club/options'],
      ['Features to start with', '/admin/club/features'],
      ['Club password', '/admin/club-password'],
      ['Squads and teams', '/admin/squads'],
      ['Safeguarding contacts', '/admin/safeguarding'],
      ['A second admin', '/admin'],
      ['Invite members', '/admin/invite'],
    ]);
  });

  it('says what each is for', () => {
    for (const s of clubSetupSteps(NEW_CLUB, true)) expect(s.detail).toMatch(/\.$/);
    expect(step({}, 'second-admin').detail).toMatch(/Nobody checks their own Working With Children Check/);
    expect(step({}, 'password').detail).toMatch(/only people you’ve told can ask/);
  });

  it('calls the groups step Teams in a club without squads', () => {
    expect(step({}, 'groups', false).title).toBe('Teams');
    expect(step({}, 'groups', false).detail).toMatch(/this season’s teams first/);
    expect(step({}, 'groups', true).detail).toMatch(/this season’s squads and teams first/);
  });

  it('ticks nothing for a brand-new club, and everything for one that is set up', () => {
    expect(clubSetupSteps(NEW_CLUB, true).map((s) => s.done)).toEqual(Array(8).fill(false));
    expect(clubSetupSteps(SET_UP, true).map((s) => s.done)).toEqual(Array(8).fill(true));
    expect(clubSetupSteps(SET_UP, true).map((s) => s.missing)).toEqual(Array(8).fill(null));
  });
});

describe('when each step is ticked', () => {
  it('needs both the name and the logo, and says which is missing', () => {
    expect(step({}, 'brand')).toMatchObject({ done: false, missing: null });
    expect(step({ hasName: true }, 'brand')).toMatchObject({ done: false, missing: 'Still to add: its logo' });
    expect(step({ hasLogo: true }, 'brand')).toMatchObject({
      done: false,
      missing: 'Still to add: the club’s name',
    });
    expect(step({ hasName: true, hasLogo: true }, 'brand')).toMatchObject({ done: true, missing: null });
  });

  it.each<[string, Partial<SetupFacts>]>([
    ['options', { hasTimeZone: true, hasSeasonStart: true }],
    ['features', { settingsSaved: true }],
    ['password', { hasPassword: true }],
    ['groups', { groups: 1 }],
    ['invite', { others: 1 }],
  ])('ticks %s from one fact, and nothing else', (key, fact) => {
    expect(step({}, key).done).toBe(false);
    const steps = clubSetupSteps({ ...NEW_CLUB, ...fact }, true);
    expect(steps.filter((s) => s.done).map((s) => s.key)).toEqual([key]);
  });

  it('needs an admin to have chosen the season’s start: every club has a time zone from the start', () => {
    expect(step({ hasTimeZone: true }, 'options')).toMatchObject({ done: false, missing: null });
    expect(step({ hasTimeZone: true, hasSeasonStart: true }, 'options').done).toBe(true);
    expect(step({}, 'options').detail).toMatch(/the month it starts/);
  });

  it('needs two admins', () => {
    expect(step({ admins: 1 }, 'second-admin').done).toBe(false);
    expect(step({ admins: 2 }, 'second-admin').done).toBe(true);
    expect(step({ admins: 3 }, 'second-admin').done).toBe(true);
  });

  it('needs both safeguarding posts and the governing body, and names what is missing', () => {
    expect(step({}, 'safeguarding')).toMatchObject({ done: false, missing: null });
    expect(step({ hasChildSafetyOfficer: true }, 'safeguarding')).toMatchObject({
      done: false,
      missing: 'Still to name: a Complaints Manager and the governing body',
    });
    expect(step({ hasChildSafetyOfficer: true, hasComplaintsManager: true }, 'safeguarding')).toMatchObject({
      done: false,
      missing: 'Still to name: the governing body',
    });
    expect(step({ hasComplaintsManager: true, hasGoverningBody: true }, 'safeguarding')).toMatchObject({
      done: false,
      missing: 'Still to name: a Child Safety Officer',
    });
    expect(
      step({ hasChildSafetyOfficer: true, hasComplaintsManager: true, hasGoverningBody: true }, 'safeguarding'),
    ).toMatchObject({ done: true, missing: null });
  });
});

describe('how far along the list is', () => {
  it('counts what is done and names the first step still to do', () => {
    const fresh = clubSetupSteps(NEW_CLUB, true);
    expect(setupProgress(fresh)).toMatchObject({ done: 0, total: 8 });
    expect(setupProgress(fresh).next?.key).toBe('brand');
    expect(setupSummary(fresh)).toBe('0 of 8 done. Next: Name, logo and colours');
  });

  it('skips steps done out of order', () => {
    const steps = clubSetupSteps({ ...NEW_CLUB, hasName: true, hasLogo: true, hasPassword: true }, true);
    expect(setupProgress(steps)).toMatchObject({ done: 2, total: 8 });
    expect(setupProgress(steps).next?.key).toBe('options');
    expect(setupSummary(steps)).toBe('2 of 8 done. Next: Time zone and season start');
  });

  it('has nothing next once everything is done', () => {
    const steps = clubSetupSteps(SET_UP, true);
    expect(setupProgress(steps)).toEqual({ done: 8, total: 8, next: null });
    expect(setupSummary(steps)).toBe('All 8 done');
  });
});
