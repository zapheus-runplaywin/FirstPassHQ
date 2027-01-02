/**
 * Feature switches in the real root layout (src/app/_layout.tsx): a feature an
 * admin turns off in Club settings is gone for every role, admins included,
 * and its screens can't be opened even from a link. Same set-up as
 * route-guards.test.tsx. Video tutorials are the one exception: admins
 * keep them while the switch is off (the end of this file).
 */
import { FEATURES } from '@/lib/club';
import {
  expectReaches,
  expectTurnedAway,
  resetClub,
  ROUTES,
  setClubFeatures,
  type PersonaName,
} from './helpers/harness';

jest.mock('@/lib/club', () => jest.requireActual('./helpers/harness').clubModuleMock());
jest.mock('@/lib/club-choice', () => jest.requireActual('./helpers/harness').clubChoiceModuleMock());
jest.mock('@/constants/club', () => jest.requireActual('./helpers/harness').constantsClubMock());
jest.mock('@/lib/push', () => ({
  usePushNotifications: jest.fn(),
  useTodoNotifications: jest.fn(() => ({ on: true, permission: 'granted', save: jest.fn() })),
  useMessageNotifications: jest.fn(() => ({ settings: { messages: true, chat: true }, save: jest.fn() })),
  useEventNotifications: jest.fn(() => ({ on: true, save: jest.fn() })),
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
// Feature switches: a feature that's off is gone for every role, admins included.

type FeatureCase = {
  feature: string;
  routes: string[];
  /** Whether the feature starts off until an admin turns it on. */
  offByDefault?: boolean;
  /** Other switches it needs on, which start off. */
  needs?: Record<string, boolean>;
};

const FEATURE_ROUTES: FeatureCase[] = [
  {
    feature: 'calendar',
    // event/edit also needs Squad and team events, which starts off: its own row, and the test below.
    routes: ['(tabs)/calendar', 'event/[id]', 'event/edit', 'event/copy', 'admin/calendars', 'admin/event-suggestions'],
  },
  {
    feature: 'messages',
    // Club setup > Chat groups is where chat groups are turned on, so it needs only Messages.
    routes: ['(tabs)/messages', 'messages/new', 'messages/[id]', 'admin/chat-groups/index'],
  },
  {
    feature: 'surveys',
    routes: ['surveys/index', 'surveys/new', 'surveys/[id]', 'surveys/results'],
  },
  {
    feature: 'injuries',
    routes: ['injuries/index', 'injuries/new', 'injuries/[id]', 'injuries/document', 'admin/injuries'],
  },
  {
    // The rehab screens go with Injuries, and need Rehab exercises too, which starts off: its own row below.
    feature: 'injuries',
    needs: { rehabExercises: true },
    routes: ['injuries/rehab', 'injuries/rehab-exercise', 'rehab/[athlete]'],
  },
  {
    feature: 'attendance',
    routes: [
      'attendance/index',
      'attendance/new',
      'attendance/[id]',
      'attendance/athlete/[id]',
      'attendance/family/[id]',
      'attendance/absence',
      'admin/reports/attendance',
      'admin/absence-reasons',
    ],
  },
  {
    feature: 'sessionPlans',
    routes: [
      'session-plans/index',
      'session-plans/edit',
      'session-plans/[id]',
      'session-plans/file',
      'admin/reports/session-plans',
    ],
  },
  { feature: 'checkIns', routes: ['check-in', 'check-ins/index', 'check-ins/athlete/[id]'] },
  { feature: 'trainingLoad', offByDefault: true, routes: ['check-ins/load'] },
  {
    feature: 'awards',
    routes: [
      'awards/index',
      'awards/vote',
      'awards/nominate',
      'admin/awards/index',
      'admin/awards/edit',
      'admin/awards/[id]',
      'admin/reports/awards',
      'admin/reports/award',
    ],
  },
  { feature: 'goals', routes: ['goals/athlete/[id]', 'goals/game', 'goals/team'] },
  {
    feature: 'kpis',
    offByDefault: true,
    routes: ['kpis/index', 'kpis/person', 'kpis/edit', 'admin/reports/kpis', 'admin/kpi-reviews'],
  },
  {
    feature: 'communityHours',
    offByDefault: true,
    routes: [
      'community-hours/index',
      'community-hours/person',
      'community-hours/log',
      'community-hours/approve',
      'community-hours/report',
      'community-hours/athletes',
      'community-hours/settings',
      'community-hours/adjust',
      'community-hours/opportunity',
      'community-hours/post',
      'community-hours/signups',
    ],
  },
  {
    feature: 'integrity',
    routes: [
      'training/index',
      'training/submit',
      'training/review',
      'training/progress',
      'training/requirement/[id]',
      'training/document',
      'admin/training/index',
      'admin/training/edit',
      'admin/reports/integrity',
    ],
  },
  {
    feature: 'playingUp',
    offByDefault: true,
    // A game's playing up screen also needs a head coach: its own tests (route-guards-roles).
    routes: ['admin/reports/playing-up'],
  },
  {
    feature: 'registers',
    offByDefault: true,
    routes: [
      'registers/index',
      'registers/policies',
      'registers/policy',
      'registers/review',
      'registers/conflicts',
      'registers/conflict',
      'declare-conflicts',
    ],
  },
  {
    feature: 'milestones',
    offByDefault: true,
    routes: ['milestones/index', 'milestones/approve', 'milestones/details/[id]'],
  },
  {
    feature: 'fitnessTests',
    offByDefault: true,
    routes: ['tests/index', 'tests/athlete/[id]', 'tests/team/[id]', 'tests/setup'],
  },
  {
    // Club records also need Tests and records, the row above.
    feature: 'clubRecords',
    offByDefault: true,
    needs: { fitnessTests: true },
    routes: ['tests/records'],
  },
  {
    feature: 'chatGroups',
    offByDefault: true,
    routes: [
      'messages/group/[id]',
      'messages/blocked',
      'concerns/blocks',
      'admin/chat-groups/edit',
    ],
  },
  {
    // Also needs Injuries, its rows above.
    feature: 'rehabExercises',
    offByDefault: true,
    routes: ['injuries/rehab', 'injuries/rehab-exercise', 'rehab/[athlete]'],
  },
  { feature: 'dailyStreaks', offByDefault: true, routes: ['tasks/daily/[id]'] },
  {
    // The game day card's screen also needs Calendar, its own row above.
    feature: 'gameDayCard',
    offByDefault: true,
    routes: ['game-day/[id]'],
  },
  {
    feature: 'selectionAssessments',
    offByDefault: true,
    routes: [
      'assessments/index',
      'assessments/round',
      'assessments/athlete',
      'assessments/observe',
      'assessments/summary',
      'assessments/feedback',
      'assessments/release',
      'assessments/signed',
      'assessments/agree',
      'assessments/propose',
      'audits/index',
      'audits/round',
      'audits/athlete',
      'admin/assessments/index',
      'admin/assessments/criteria',
      'admin/assessments/round',
      'admin/assessments/audit',
      'admin/assessments/register',
      'admin/assessments/committee',
      'admin/assessments/open',
      'admin/assessments/usual-dates',
      'admin/assessments/milestone',
      'admin/assessments/summaries',
      'selection',
      'selection-assessment',
    ],
  },
];

/**
 * Member screens an admin doesn't use (route-guards-roles.test.tsx), with a
 * member who opens each one while its feature is on. Every other screen is
 * checked with an admin.
 */
const OPENED_BY: Record<string, PersonaName> = {
  'injuries/new': 'athlete',
  'attendance/family/[id]': 'athlete',
  'attendance/absence': 'athlete',
  'check-in': 'athlete',
  'check-ins/athlete/[id]': 'coach',
  'check-ins/load': 'coach',
  'goals/athlete/[id]': 'coach',
  'goals/game': 'athlete',
  'goals/team': 'coach',
  'declare-conflicts': 'committee',
  selection: 'athlete',
  'selection-assessment': 'athlete',
  'audits/index': 'committee',
  'audits/round': 'committee',
  'audits/athlete': 'committee',
  // Only an athlete, or a parent for their child, logs hours.
  'community-hours/log': 'athlete',
};
const openerOf = (route: string): PersonaName => OPENED_BY[route] ?? 'admin';

it('the feature table names real screens', () => {
  for (const { routes } of FEATURE_ROUTES) {
    for (const route of routes) expect(ROUTES).toContain(route);
  }
  for (const route of Object.keys(OPENED_BY)) expect(ROUTES).toContain(route);
});

it('club records stay closed while Tests and records is off', async () => {
  setClubFeatures({ clubRecords: true, fitnessTests: false });
  await expectTurnedAway('admin', 'tests/records', '(tabs)/index');
});

describe.each(FEATURE_ROUTES)('the $feature switch', ({ feature, routes, offByDefault, needs }) => {
  const cases = routes.map((route) => ({ route, who: openerOf(route) }));

  it.each(cases)('off: an admin can’t open $route', async ({ route }) => {
    setClubFeatures({ ...needs, [feature]: false });
    await expectTurnedAway('admin', route, '(tabs)/index');
  });

  const memberOnly = cases.filter(({ who }) => who !== 'admin');
  if (memberOnly.length > 0) {
    it.each(memberOnly)('off: the $who who uses $route can’t open it', async ({ route, who }) => {
      setClubFeatures({ ...needs, [feature]: false });
      await expectTurnedAway(who, route, '(tabs)/index');
    });
  }

  it.each(cases)('on: the $who opens $route', async ({ route, who }) => {
    setClubFeatures({ ...needs, [feature]: true });
    await expectReaches(who, route);
  });

  const memberRoutes = cases.filter(({ route }) => !route.startsWith('admin/'));
  if (memberRoutes.length > 0) {
    it.each(memberRoutes)('off: a coach can’t open $route either', async ({ route }) => {
      setClubFeatures({ ...needs, [feature]: false });
      await expectTurnedAway('coach', route, '(tabs)/index');
    });
  }

  it(offByDefault ? 'starts off until an admin turns it on' : 'starts on', async () => {
    setClubFeatures({ ...needs });
    if (offByDefault) await expectTurnedAway(openerOf(routes[0]), routes[0], '(tabs)/index');
    else await expectReaches(openerOf(routes[0]), routes[0]);
  });
});

describe('Club setup › Chat groups', () => {
  it('opens for an admin while chat groups are off, since that’s where they’re turned on', async () => {
    setClubFeatures({ chatGroups: false });
    await expectReaches('admin', 'admin/chat-groups/index');
  });

  it('is closed to everyone but admins', async () => {
    setClubFeatures({ chatGroups: true });
    await expectTurnedAway('coach', 'admin/chat-groups/index', '(tabs)/index');
  });
});

describe('adding an event', () => {
  it('needs the calendar on as well as Squad and team events', async () => {
    setClubFeatures({ calendar: false, teamEvents: true });
    await expectTurnedAway('admin', 'event/edit', '(tabs)/index');
    await expectTurnedAway('coach', 'event/edit', '(tabs)/index');
  });

  // The form also adds to, or suggests for, a calendar kept in the app, so
  // it no longer closes with Squad and team events. The form itself offers
  // only what the member may add to (team-events-screens, hq-calendar-screens).
  it('still opens with Squad and team events off, for a calendar kept in the app', async () => {
    setClubFeatures({ teamEvents: false });
    await expectReaches('admin', 'event/edit');
    await expectReaches('coach', 'event/edit');
    await expectReaches('committee', 'event/edit');
    await expectTurnedAway('athlete', 'event/edit', '(tabs)/index');
    await expectTurnedAway('guardian', 'event/edit', '(tabs)/index');
  });
});

describe('fixtures', () => {
  it('can’t be opened once calendar, awards and game goals are all off', async () => {
    setClubFeatures({ calendar: false, awards: false, goals: false });
    await expectTurnedAway('admin', 'admin/fixtures', '(tabs)/index');
  });

  it.each(['calendar', 'awards', 'goals'])('open while %s alone is on', async (feature) => {
    setClubFeatures({ calendar: false, awards: false, goals: false, [feature]: true });
    await expectReaches('admin', 'admin/fixtures');
  });

  it('stay admin-only while every feature is on', async () => {
    await expectTurnedAway('coach', 'admin/fixtures', '(tabs)/index');
  });
});

describe('features that are off never open for anyone', () => {
  // Every feature off at once: these screens are gone for every role.
  const ALL_OFF = Object.fromEntries(FEATURE_ROUTES.map(({ feature }) => [feature, false]));
  const gated = FEATURE_ROUTES.flatMap(({ routes }) => routes).filter(
    (r) => !r.startsWith('admin/'),
  );
  // Admins and coaches are checked feature by feature above.
  const everyone: PersonaName[] = ['athlete', 'guardian', 'physio'];

  describe.each(everyone)('%s', (who) => {
    it.each(gated)('can’t open %s', async (route) => {
      setClubFeatures(ALL_OFF);
      await expectTurnedAway(who, route, '(tabs)/index');
    });
  });

  it('still leaves the screens that no switch controls', async () => {
    setClubFeatures(ALL_OFF);
    for (const route of ['(tabs)/index', 'concern/new', 'tasks/index', 'my-details', 'administration']) {
      await expectReaches('admin', route);
    }
  });
});

// Video tutorials have no club switch (Matt, 7 December 2026: "We should
// always show the appropriate video guides"; DOC-10): every member opens them
// whatever the club has turned off. Each video still follows its own feature.
describe('video tutorials', () => {
  it.each<PersonaName>(['admin', 'athlete', 'guardian', 'coach', 'manager', 'physio', 'committee', 'guest'])(
    'the %s opens video-tutorials with every feature off',
    async (who) => {
      setClubFeatures(Object.fromEntries(FEATURES.map((f) => [f.key, false])));
      await expectReaches(who, 'video-tutorials/index');
      await expectReaches(who, 'video-tutorials/play');
    },
  );

  it('has no switch of its own in Club features', () => {
    expect(FEATURES.map((f) => f.key as string)).not.toContain('videoTutorials');
  });
});
