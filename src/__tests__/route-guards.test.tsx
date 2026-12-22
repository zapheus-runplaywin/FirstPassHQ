/**
 * Who can open which screen, through the real root layout's
 * `<Stack.Protected>` guards (src/app/_layout.tsx): signed-out members, the
 * admin screens, and the screens only signed-out members get.
 *
 * Every route file in src/app is mounted from disk, so a new screen is
 * covered as soon as it's added; each screen is swapped for a placeholder
 * that names its route, so no screen's own data loading runs. The real
 * AuthProvider works out each member's usable roles (and `isAdmin`) from the
 * fake backend, so paused and stood-down roles are the app's own rules.
 *
 * Each test deep-links straight to a URL, as a notification, a shared link
 * or a typed web address would, and checks where the member ends up.
 * Feature switches are in route-guards-features.test.tsx.
 */
import { router } from 'expo-router';
import { act, screen } from 'expo-router/testing-library';

import {
  ADMIN_ROUTES,
  expectReaches,
  expectTurnedAway,
  MEMBER_ROUTES,
  openRoute,
  PUBLIC,
  resetClub,
  ROUTES,
  setClubChosen,
  setClubFeatures,
  settle,
  shownRoute,
  type PersonaName,
} from './helpers/harness';

const { readFileSync } = jest.requireActual('fs') as {
  readFileSync(path: string, encoding: 'utf8'): string;
};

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
jest.mock('@/lib/log', () => ({ ...jest.requireActual('@/lib/log'), startAppLog: jest.fn() }));
jest.mock('@/components/brand-intro', () => ({ BrandIntro: () => null }));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@/global.css', () => ({}));
jest.mock('expo-font', () => ({ ...jest.requireActual('expo-font'), useFonts: () => [true, null] }));

beforeEach(() => resetClub());

// ---------------------------------------------------------------------------

it('finds the app’s screens on disk', () => {
  // Guards against the file walk silently finding nothing and every sweep passing.
  expect(ROUTES).toEqual(expect.arrayContaining(['(tabs)/index', 'administration', 'admin/club/brand', 'sign-in']));
  expect(ADMIN_ROUTES.length).toBeGreaterThan(30);
  expect(MEMBER_ROUTES.length).toBeGreaterThan(50);
});

// Affiliation was removed on 7 November 2026: the app is for clubs only, with
// no screens for reporting up to an association.
it('has no affiliation or association screens', () => {
  expect(ROUTES.filter((r) => /affiliation|association/i.test(r))).toEqual([]);
});

// The reports a committee member screened to work with children reads, and
// nothing else under admin (customer review C14). Under 18s, injuries,
// session plans and Season KPIs stay with admins.
const COMMITTEE_REPORTS = [
  'admin/reports/index',
  'admin/reports/wwcc',
  'admin/reports/medical',
  'admin/reports/integrity',
  'admin/reports/attendance',
  'admin/reports/awards',
  'admin/reports/award',
  'admin/reports/playing-up',
];

describe('admin screens', () => {
  const REPRESENTATIVE = [
    'administration',
    'admin/index',
    'admin/[id]',
    'admin/club/brand',
    'admin/club/features',
    'admin/club/options',
    'admin/club/records',
    'admin/safeguarding',
    'admin/concern-times',
    'admin/reports/index',
    'admin/reports/wwcc',
    'admin/reports/under-18s',
    'admin/reports/conduct',
    'admin/injuries',
    'admin/awards/index',
    'admin/training/index',
  ];

  const turnedAway: PersonaName[] = [
    'pending',
    'rejected',
    'pendingAdmin',
    'athlete',
    'guardian',
    'guest',
    'volunteer',
    'coach',
    'manager',
    'physio',
    'committeeExempt',
    'committeeBeforeChecksDate',
    'committeeExpiredCheck',
    'stoodDownAdmin',
    'waitingChild',
    'lockedChild',
  ];

  describe.each(turnedAway)('%s', (who) => {
    it.each(REPRESENTATIVE)('never lands on %s, and is sent home', async (route) => {
      await expectTurnedAway(who, route, '(tabs)/index');
    });
  });

  describe('signed out', () => {
    it.each(REPRESENTATIVE)('never lands on %s, and is sent to sign-in', async (route) => {
      await expectTurnedAway('signedOut', route, 'sign-in');
    });
  });

  describe.each(['admin', 'adminExpiredCheck'] as PersonaName[])('%s', (who) => {
    it.each(REPRESENTATIVE)('opens %s', async (route) => {
      await expectReaches(who, route);
    });
  });

  // Every admin screen, not just the sample above: a new admin screen that
  // isn't inside the isAdmin guard fails here.
  describe('every admin screen on disk', () => {
    beforeEach(() => setClubFeatures({ kpis: true, selectionAssessments: true, chatGroups: true, playingUp: true }));

    it.each(ADMIN_ROUTES.filter((r) => !COMMITTEE_REPORTS.includes(r)))(
      'the committee can’t open %s',
      async (route) => {
        await expectTurnedAway('committee', route, '(tabs)/index');
      },
    );

    it.each(ADMIN_ROUTES)('a stood-down admin can’t open %s', async (route) => {
      await expectTurnedAway('stoodDownAdmin', route, '(tabs)/index');
    });

    it.each(ADMIN_ROUTES)('an admin opens %s with every feature on', async (route) => {
      await expectReaches('admin', route);
    });
  });
});

// Any adult member with a check can be the WWC Registration Officer (Matt,
// 7 December 2026, "Report plus card work"): they open the checks report and a
// person's card steps, and no other admin screen, not even a member's page.
describe('a WWC Registration Officer who isn’t an admin', () => {
  it.each(['admin/reports/wwcc', 'admin/wwcc-check'])('opens %s', async (route) => {
    await expectReaches('wwcOfficer', route);
  });

  it.each(['admin/[id]', 'admin/index', 'admin/reports/index', 'admin/reports/under-18s', 'admin/reports/medical', 'admin/safeguarding', 'administration'])(
    'never lands on %s, and is sent home',
    async (route) => {
      await expectTurnedAway('wwcOfficer', route, '(tabs)/index');
    },
  );

  it.each(['manager', 'safeguardingOfficer', 'committee'] as PersonaName[])(
    '%s, who isn’t the officer, never lands on the card steps',
    async (who) => {
      await expectTurnedAway(who, 'admin/wwcc-check', '(tabs)/index');
    },
  );
});

describe('committee reports', () => {
  beforeEach(() => setClubFeatures({ kpis: true, playingUp: true }));

  it('names real screens', () => {
    for (const route of COMMITTEE_REPORTS) expect(ADMIN_ROUTES).toContain(route);
  });

  describe.each(['committee', 'committeeVolunteerExempt', 'committeeNotChosen'] as PersonaName[])('%s', (who) => {
    it.each(COMMITTEE_REPORTS)('opens %s', async (route) => {
      await expectReaches(who, route);
    });

    it.each(['admin/reports/under-18s', 'admin/reports/conduct', 'admin/injuries', 'admin/reports/session-plans', 'admin/reports/kpis', 'admin/index', 'admin/club/brand', 'admin/club/features', 'admin/club/options', 'admin/club/records'])(
      'never lands on %s, and is sent home',
      async (route) => {
        await expectTurnedAway(who, route, '(tabs)/index');
      },
    );
  });

  // The reports name children: no check, no reports.
  describe.each(['committeeExempt', 'committeeBeforeChecksDate', 'committeeExpiredCheck', 'committeePastChecksDate', 'coach', 'guardian'] as PersonaName[])(
    '%s',
    (who) => {
      it.each(COMMITTEE_REPORTS)('never lands on %s, and is sent home', async (route) => {
        await expectTurnedAway(who, route, '(tabs)/index');
      });
    },
  );

  it('a committee member reads a report only while its feature is on', async () => {
    setClubFeatures({ attendance: false, awards: false, integrity: false, playingUp: false });
    for (const route of ['admin/reports/attendance', 'admin/reports/awards', 'admin/reports/integrity', 'admin/reports/playing-up']) {
      await expectTurnedAway('committee', route, '(tabs)/index');
    }
    await expectReaches('committee', 'admin/reports/wwcc');
  });
});

describe('signed-out members', () => {
  it.each([...MEMBER_ROUTES, ...ADMIN_ROUTES])(
    'can’t open %s and are sent to sign-in',
    async (route) => {
      await expectTurnedAway('signedOut', route, 'sign-in');
    },
  );

  it('only see choose-club before a club is picked, never sign-in or the home screen', async () => {
    setClubChosen(false);
    for (const route of ['(tabs)/index', 'sign-in', 'administration', '(tabs)/messages']) {
      await expectTurnedAway('signedOut', route, 'choose-club');
    }
  });

  it.each(PUBLIC)('can open %s', async (route) => {
    await expectReaches('signedOut', route);
  });

  it('see sign-in once a club is picked', async () => {
    await expectReaches('signedOut', 'sign-in');
  });
});

describe('signed-in members', () => {
  it.each(['sign-in', 'choose-club'])('are sent home from %s', async (route) => {
    await expectTurnedAway('athlete', route, '(tabs)/index');
  });

  it('a member waiting for approval has the home and join screens, never admin ones', async () => {
    await expectReaches('pending', '(tabs)/index');
    await expectReaches('pending', 'join');
    await expectTurnedAway('pending', 'administration', '(tabs)/index');
  });
});


// A link followed with the app already open, such as a notification. Since
// Expo Router 58.1 a guard with no `redirectTo` leaves the member where they
// are, as if the link were broken, instead of sending them home (ACC-6).
describe('with the app already open', () => {
  it.each([
    ['athlete', '/family'],
    ['athlete', '/club'],
    ['athlete', '/administration'],
    ['athlete', '/messages/new'],
    ['guardian', '/team'],
    ['committee', '/admin'],
    ['coach', '/sign-in'],
  ] as [PersonaName, string][])('a %s who follows a link to %s is sent home', async (who, url) => {
    await openRoute(who, '/me');
    expect(shownRoute()).toBe('(tabs)/me');
    await act(async () => {
      router.navigate(url as Parameters<typeof router.navigate>[0]);
    });
    await settle();
    expect(shownRoute()).toBe('(tabs)/index');
    expect(screen).toHavePathname('/');
  });

  it('someone signed out who follows a link to a member screen stays at sign-in', async () => {
    await openRoute('signedOut', '/sign-in');
    await act(async () => {
      router.navigate('/admin');
    });
    await settle();
    expect(shownRoute()).toBe('sign-in');
  });

  it('every guard says where it sends people, except the signed-in one', () => {
    for (const [file, without] of [
      ['src/app/_layout.tsx', ['<Stack.Protected guard={!!session}>']],
      ['src/app/(tabs)/_layout.tsx', []],
    ] as [string, string[]][]) {
      const guards = readFileSync(file, 'utf8').match(/<(Stack|Tabs)\.Protected\b[^>]*>/g) ?? [];
      expect(guards.length).toBeGreaterThan(3);
      expect(guards.filter((g) => !g.includes('redirectTo='))).toEqual(without);
    }
  });
});
