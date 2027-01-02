/**
 * Who can open each member screen, through the real root layout's
 * `<Stack.Protected>` guards (src/app/_layout.tsx and src/lib/route-access.ts):
 * every screen outside Administration, for every kind of member, both ways.
 * Same set-up as route-guards.test.tsx; feature switches are in
 * route-guards-features.test.tsx.
 *
 * These are defence in depth: the database's row level security already
 * decides what each screen shows. A member turned away from a screen lands on
 * Home. A role paused by a lapsed check or a stand-down opens none of its
 * screens, and a member waiting for approval opens only the screens everyone
 * signed in has.
 *
 * Who is meant to reach each screen comes from the Home card or link that
 * leads to it, the access hooks in src/lib and the user guide's role tables
 * (docs/user-guide.md, sections 1 and 11).
 */
import {
  ADMIN_ROUTES,
  expectReaches,
  expectTurnedAway,
  MEMBER_ROUTES,
  personas,
  resetClub,
  ROUTES,
  setClubFeatures,
  type PersonaName,
} from "./helpers/harness";

jest.mock("@/lib/club", () =>
  jest.requireActual("./helpers/harness").clubModuleMock(),
);
jest.mock("@/lib/club-choice", () =>
  jest.requireActual("./helpers/harness").clubChoiceModuleMock(),
);
jest.mock("@/constants/club", () =>
  jest.requireActual("./helpers/harness").constantsClubMock(),
);
jest.mock("@/lib/push", () => ({
  usePushNotifications: jest.fn(),
  useTodoNotifications: jest.fn(() => ({
    on: true,
    permission: "granted",
    save: jest.fn(),
  })),
  useMessageNotifications: jest.fn(() => ({
    settings: { messages: true, chat: true },
    save: jest.fn(),
  })),
  useEventNotifications: jest.fn(() => ({ on: true, save: jest.fn() })),
  openNotificationSettings: jest.fn(),
  unregisterForPush: jest.fn(async () => {}),
}));
jest.mock("@/lib/log", () => ({
  ...jest.requireActual("@/lib/log"),
  startAppLog: jest.fn(),
}));
jest.mock("@/components/brand-intro", () => ({ BrandIntro: () => null }));
jest.mock("@react-native-async-storage/async-storage", () =>
  jest.requireActual(
    "@react-native-async-storage/async-storage/jest/async-storage-mock",
  ),
);
jest.mock("@/global.css", () => ({}));
jest.mock("expo-font", () => ({
  ...jest.requireActual("expo-font"),
  useFonts: () => [true, null],
}));

// Each route test renders the whole app, and the mocks keep every call they
// were given. Cleared between tests, the file runs in under 1GB instead of
// running a CI worker out of memory.
afterEach(() => {
  jest.clearAllMocks();
});

// Every feature on, Season KPIs, the registers, milestones, tests and training load flags included, so only
// the role guards decide.
beforeEach(() => {
  resetClub();
  setClubFeatures({
    kpis: true,
    communityHours: true,
    tours: true,
    playingUp: true,
    registers: true,
    trainingLoad: true,
    selectionAssessments: true,
    chatGroups: true,
    teamEvents: true,
    milestones: true,
    fitnessTests: true,
    clubRecords: true,
    dailyStreaks: true,
    rehabExercises: true,
    gameDayCard: true,
    celebrations: true,
  });
});

// ---------------------------------------------------------------------------
// The kinds of member, by the roles they can use right now

const ATHLETES: PersonaName[] = [
  "athlete",
  "minorAthlete",
  "captain",
  "clubCaptain",
  "athleteCoach",
  // A stand-down pauses adult roles, never the athlete role.
  "stoodDownAthlete",
];
const GUARDIANS: PersonaName[] = [
  "guardian",
  "guardianOfAdult",
  "coachGuardian",
  "adminGuardian",
];
/** Coaches of a current squad or team. */
const GROUP_COACHES: PersonaName[] = [
  "coach",
  "assistantCoach",
  "coachGuardian",
  "athleteCoach",
];
/** Also a coach whose only squad has finished its squad phase. */
const COACHES: PersonaName[] = [...GROUP_COACHES, "doneSquadCoach"];
const MANAGERS: PersonaName[] = [
  "manager",
  "safeguardingOfficer",
  "wwcOfficer",
  "managerStudio",
];
const PHYSIOS: PersonaName[] = ["physio", "headPhysio"];
/**
 * The committee, including one exempted with a reason, one with no check
 * before the committee checks date and one cleared by a volunteer exemption:
 * the same member screens. (Only those screened to work with children also
 * read the reports, in route-guards.test.tsx.)
 */
const COMMITTEE: PersonaName[] = [
  "committee",
  "committeeExempt",
  "committeeBeforeChecksDate",
  "committeeVolunteerExempt",
  // The same screens, but no injuries: the club chose who on the committee
  // sees them and left this one out (customer review R7).
  "committeeNotChosen",
];
const COMMITTEE_SEEING_INJURIES = COMMITTEE.filter(
  (p) => p !== "committeeNotChosen",
);
// An expired check never pauses the admin role; a lapsed admin's coaching pauses.
const ADMINS: PersonaName[] = [
  "admin",
  "adminExpiredCheck",
  "adminGuardian",
  "adminLapsedCoach",
  // Over 30 days without a check: no under 18s' injuries, every admin screen still.
  "adminLapsedCheck",
];
/** Statisticians, including one with no check before the club's statistician checks date. */
const STATISTICIANS: PersonaName[] = [
  "statistician",
  "statisticianBeforeChecksDate",
];
const CAPTAINS: PersonaName[] = ["captain", "clubCaptain"];

/** Approved, holding a role they can use other than guest or temporary helper. */
const CLUB_MEMBERS: PersonaName[] = [
  ...ATHLETES,
  ...GUARDIANS,
  ...COACHES,
  ...MANAGERS,
  ...PHYSIOS,
  ...COMMITTEE,
  ...ADMINS,
  ...STATISTICIANS,
];

/**
 * Members with no screen beyond the ones everyone has: waiting for approval,
 * turned down, guests, temporary helpers, and members whose every role is
 * paused (a lapsed check, the committee checks date passed, or a stand-down).
 */
const NO_ROLE_SCREENS: PersonaName[] = [
  "pending",
  "rejected",
  "pendingAdmin",
  "guest",
  "volunteer",
  "studio",
  "stoodDownStudio",
  "stoodDownAdmin",
  "coachExpiredCheck",
  "stoodDownCoach",
  "committeeExpiredCheck",
  "committeePastChecksDate",
  "statisticianPastChecksDate",
  "physioExpiredCheck",
  "waitingChild",
  "lockedChild",
];

/**
 * Children under 18 waiting for a parent or guardian: asking to join, or
 * approved and locked until a verified one is linked.
 */
const WAITING_FOR_GUARDIAN: PersonaName[] = ["waitingChild", "lockedChild"];

const SIGNED_IN = (Object.keys(personas) as PersonaName[]).filter(
  (p) => p !== "signedOut",
);

const union = (...groups: PersonaName[][]) => [...new Set(groups.flat())];

// ---------------------------------------------------------------------------
// Who opens each screen

const MESSAGE_SENDERS = union(ADMINS, COMMITTEE, COACHES, MANAGERS, CAPTAINS);
const SURVEY_SENDERS = union(ADMINS, COMMITTEE, COACHES, MANAGERS, ["captain"]);
// Coaches, managers and physios log injuries; managers open the injury
// screens only to do that, and see no records there.
const INJURY_LOGGERS = union(COACHES, MANAGERS, PHYSIOS);
const INJURIES = union(
  ATHLETES,
  GUARDIANS,
  COACHES,
  PHYSIOS,
  COMMITTEE_SEEING_INJURIES,
  ADMINS,
  INJURY_LOGGERS,
);
const FAMILY_OF_ATHLETES = union(ATHLETES, GUARDIANS);
const ATTENDANCE_TAKERS = union(COACHES, MANAGERS, COMMITTEE, ADMINS);
const ATTENDANCE_VIEWERS = union(COACHES, COMMITTEE, ADMINS);
const PLAN_READERS = union(ADMINS, COACHES, ATHLETES, GUARDIANS);
const PLAN_AUTHORS = union(ADMINS, COACHES);
// A squad's or team's coaches and managers add its events, and admins.
// Coaches and managers for their squads and teams; with the committee, they
// suggest events for a calendar kept in the app; admins add to either.
const EVENT_AUTHORS = union(ADMINS, COACHES, MANAGERS, COMMITTEE);
// A game's game day card: its coaches and managers, and admins to add the score.
const GAME_DAY_EDITORS = union(ADMINS, COACHES, MANAGERS);
const CHECK_IN_VIEWERS = union(GROUP_COACHES, COMMITTEE, PHYSIOS, ADMINS);
const AWARD_VOTERS = union(
  ATHLETES,
  COACHES,
  MANAGERS,
  COMMITTEE,
  ADMINS,
  STATISTICIANS,
);
const KPI_READERS = union(
  ATHLETES,
  COACHES,
  MANAGERS,
  GUARDIANS,
  COMMITTEE,
  ADMINS,
);
const KPI_SETTERS = union(COMMITTEE, ADMINS, COACHES);
const CERTIFICATE_CHECKERS = union(COMMITTEE, ADMINS);
// Community hours: athletes and parents log and follow their own; coaches and
// managers see their athletes' totals; the committee and admins approve and
// read the logs; admins set the target and extra hours.
const COMMUNITY_HOURS = union(
  ATHLETES,
  GUARDIANS,
  COACHES,
  MANAGERS,
  COMMITTEE,
  ADMINS,
);
const COMMUNITY_HOURS_APPROVERS = union(COMMITTEE, ADMINS);
// Tours: the touring teams' people and parents read a roster, only the team's
// managers run it, and admins set up tours (TOUR-1 to TOUR-3).
const TOUR_READERS = union(
  ATHLETES,
  GUARDIANS,
  COACHES,
  MANAGERS,
  PHYSIOS,
  ADMINS,
);
// Playing up: coaches (the database decides which games) and admins (PLAY-3).
const PLAY_UP = union(COACHES, ADMINS);
// Medical and emergency details: an athlete's own, a guardian's child's, and
// the coaches, managers and physios of a squad or team (a Head Physio in no
// group reaches them only from a link). Never admins or the committee as such.
const MEDICAL_READERS = union(ATHLETES, GUARDIANS, COACHES, MANAGERS, [
  "physio",
]);
const GROUP_STAFF = union(COACHES, MANAGERS, ["physio"]);
// The policy and conflict registers: the committee and admins read them, a
// policy's owner (a club official) records its review, and committee members
// and coaches declare their conflicts of interest.
const REGISTER_READERS = union(COMMITTEE, ADMINS);
const POLICY_REVIEWERS = union(
  ADMINS,
  COMMITTEE,
  COACHES,
  MANAGERS,
  PHYSIOS,
  STATISTICIANS,
);
const CONFLICT_DECLARERS = union(COMMITTEE, COACHES);

/**
 * Who could sit on a selection panel: coaches (by role or by place in a
 * group) and admins. A guest needs a current check, which the sample guest
 * doesn't hold; the database decides who is on which panel.
 */
const SELECTORS = union(COACHES, ADMINS);
/** Tests and records: athletes, parents and guardians, coaches and admins. */
const FITNESS_READERS = union(ATHLETES, GUARDIANS, COACHES, ADMINS);
/** Who could audit a selection round: committee members (an admin on the committee too). */
const AUDITORS = COMMITTEE;

const WHO_OPENS: Record<string, PersonaName[]> = {
  // The hubs in the tab bar (src/lib/home-layout.ts): Team for people who
  // play, coach, manage or are a physio, by role or by a place in a squad or
  // team; Family for parents and guardians; Club for the committee and admins.
  "(tabs)/team": union(ATHLETES, COACHES, MANAGERS, PHYSIOS),
  "(tabs)/family": GUARDIANS,
  "(tabs)/club": union(COMMITTEE, ADMINS),
  "(tabs)/messages": CLUB_MEMBERS,
  "messages/[id]": CLUB_MEMBERS,
  // Everyone who reads messages has a Groups tab; the database decides which groups.
  "messages/group/[id]": CLUB_MEMBERS,
  // Blocked people in chat groups: everyone who reads groups.
  "messages/blocked": CLUB_MEMBERS,
  "messages/new": MESSAGE_SENDERS,

  "surveys/index": CLUB_MEMBERS,
  "surveys/[id]": CLUB_MEMBERS,
  "surveys/new": SURVEY_SENDERS,
  "surveys/results": SURVEY_SENDERS,

  "injuries/index": INJURIES,
  "injuries/[id]": INJURIES,
  "injuries/document": INJURIES,
  // The database says who sees any exercises: never a coach, the committee or an admin.
  "injuries/rehab": INJURIES,
  "injuries/rehab-exercise": INJURIES,
  "rehab/[athlete]": INJURIES,
  "injuries/new": FAMILY_OF_ATHLETES,
  "injuries/log": INJURY_LOGGERS,

  "attendance/index": ATTENDANCE_TAKERS,
  "attendance/[id]": ATTENDANCE_TAKERS,
  "attendance/new": ATTENDANCE_TAKERS,
  "attendance/athlete/[id]": ATTENDANCE_VIEWERS,
  "attendance/family/[id]": FAMILY_OF_ATHLETES,
  "attendance/absence": FAMILY_OF_ATHLETES,

  "session-plans/index": PLAN_READERS,
  "session-plans/[id]": PLAN_READERS,
  "session-plans/file": PLAN_READERS,
  "session-plans/edit": PLAN_AUTHORS,

  "event/edit": EVENT_AUTHORS,
  "event/copy": EVENT_AUTHORS,
  "game-day/[id]": GAME_DAY_EDITORS,

  "check-in": ATHLETES,
  "check-ins/index": CHECK_IN_VIEWERS,
  "check-ins/athlete/[id]": union(GROUP_COACHES, GUARDIANS),
  "check-ins/load": GROUP_COACHES,

  "awards/index": AWARD_VOTERS,
  "awards/vote": AWARD_VOTERS,
  "awards/nominate": AWARD_VOTERS,

  "goals/game": union(ATHLETES, GROUP_COACHES, GUARDIANS),
  // An athlete opens their own played games from the Team tab.
  "goals/athlete/[id]": union(ATHLETES, GROUP_COACHES, GUARDIANS),
  // Team goals stay with the team: admins no longer read them (Matt, 27 November 2026).
  "goals/team": GROUP_COACHES,

  "kpis/index": KPI_READERS,
  "kpis/person": KPI_READERS,
  "kpis/edit": KPI_SETTERS,

  "tours/index": TOUR_READERS,
  "tours/roster": TOUR_READERS,
  "tours/bring-in": TOUR_READERS,
  "tours/task": MANAGERS,
  "tours/day": MANAGERS,
  "tours/edit": ADMINS,
  "playing-up/[id]": PLAY_UP,

  "community-hours/index": COMMUNITY_HOURS,
  // One athlete's logs: never their coaches or managers, who see totals only.
  "community-hours/person": union(
    FAMILY_OF_ATHLETES,
    COMMUNITY_HOURS_APPROVERS,
  ),
  "community-hours/log": FAMILY_OF_ATHLETES,
  "community-hours/approve": COMMUNITY_HOURS_APPROVERS,
  // The season's report: the people who already read every athlete's hours (CH-19).
  "community-hours/report": COMMUNITY_HOURS_APPROVERS,
  "community-hours/athletes": union(
    COMMUNITY_HOURS_APPROVERS,
    COACHES,
    MANAGERS,
  ),
  "community-hours/settings": ADMINS,
  "community-hours/adjust": ADMINS,
  // An opportunity: everyone with Community hours reads it. Posting is the
  // committee's and admins'; who signed up is theirs and the club adult named
  // on it, who is a coach, a manager, the committee or an admin (CH-13, CH-14).
  "community-hours/opportunity": COMMUNITY_HOURS,
  "community-hours/post": COMMUNITY_HOURS_APPROVERS,
  "community-hours/signups": union(
    COMMUNITY_HOURS_APPROVERS,
    COACHES,
    MANAGERS,
  ),

  "training/index": CLUB_MEMBERS,
  "training/submit": CLUB_MEMBERS,
  "training/document": CLUB_MEMBERS,
  "training/review": CERTIFICATE_CHECKERS,
  "training/progress": CERTIFICATE_CHECKERS,
  "training/requirement/[id]": CERTIFICATE_CHECKERS,

  "concerns/index": union(ADMINS, ["safeguardingOfficer"]),
  "concerns/[id]": union(ADMINS, ["safeguardingOfficer"]),
  "concerns/report": union(ADMINS, ["safeguardingOfficer"]),
  // Wellbeing flags: also physios, whom the club may send flags to (Club
  // options); the database decides whose flags each one sees.
  // Physios, team head coaches and managers, and a committee member, when the
  // club sends them flags (Matt, 8 December 2026); the database decides whose.
  "concerns/wellbeing": union(
    ADMINS,
    ["safeguardingOfficer"],
    PHYSIOS,
    COACHES,
    MANAGERS,
    COMMITTEE,
  ),
  "concerns/load": union(ADMINS, ["safeguardingOfficer"]),
  // Blocks in chat groups: admins and the two safeguarding officers follow them up.
  "concerns/blocks": union(ADMINS, ["safeguardingOfficer"]),
  // Message access requests: the officers ask, admins answer; the database
  // keeps each request from the member it's about.
  "concerns/message-access/index": union(ADMINS, ["safeguardingOfficer"]),
  "concerns/message-access/new": union(ADMINS, ["safeguardingOfficer"]),
  "concerns/message-access/[id]": union(ADMINS, ["safeguardingOfficer"]),
  // A chat file from an opened message, shown inside the app (MSG-17).
  "concerns/message-access/file": union(ADMINS, ["safeguardingOfficer"]),

  children: union(GUARDIANS, ADMINS),
  // A child's page shows a child only to their own parents (src/__tests__/child-screen.test.tsx).
  "child/[id]": union(GUARDIANS, ADMINS),
  "consent/[id]": union(GUARDIANS, ADMINS),
  "records/[id]": union(GUARDIANS, ADMINS),
  "medical/[id]": MEDICAL_READERS,
  "medical/team/[id]": GROUP_STAFF,
  "activity/[id]": union(GUARDIANS, ADMINS),

  "team/captains/[id]": union(ADMINS, COACHES),

  // The milestones wall: every member with a role (the database decides
  // whose milestones each sees); admins approve them and enter the counts.
  "milestones/index": CLUB_MEMBERS,
  "milestones/approve": ADMINS,
  "milestones/details/[id]": ADMINS,

  // Tests: athletes their own, parents their child's, coaches and admins
  // record results and set goals (the database decides whose); admins choose
  // the club's tests.
  "tests/index": FITNESS_READERS,
  "tests/athlete/[id]": FITNESS_READERS,
  "tests/team/[id]": union(COACHES, ADMINS),
  "tests/setup": ADMINS,
  // Club records: members 18 or over with a role, never a member under 18.
  "tests/records": CLUB_MEMBERS.filter((p) => p !== "minorAthlete"),

  "registers/index": REGISTER_READERS,
  "registers/conflicts": REGISTER_READERS,
  "registers/policies": union(REGISTER_READERS, POLICY_REVIEWERS),
  "registers/review": POLICY_REVIEWERS,
  "registers/policy": ADMINS,
  "registers/conflict": ADMINS,
  "declare-conflicts": CONFLICT_DECLARERS,
  "assessments/index": SELECTORS,
  "assessments/round": SELECTORS,
  "assessments/athlete": SELECTORS,
  "assessments/observe": SELECTORS,
  "assessments/summary": SELECTORS,
  "assessments/feedback": SELECTORS,
  "assessments/release": SELECTORS,
  "assessments/signed": SELECTORS,
  "assessments/agree": SELECTORS,
  "assessments/propose": SELECTORS,
  // Rounds to audit: committee members; the database decides which rounds.
  "audits/index": AUDITORS,
  "audits/round": AUDITORS,
  "audits/athlete": AUDITORS,
  // The criteria and shared dates of a round: athletes, and parents and guardians.
  selection: union(ATHLETES, GUARDIANS),
  "selection-assessment": union(ATHLETES, GUARDIANS),
};

/**
 * Screens every signed-in member has, including those waiting for approval.
 * A child waiting for a parent or guardian only has those in OPEN_WHILE_WAITING.
 */
const EVERYONE_SIGNED_IN = [
  "(tabs)/index",
  "join",
  "team/[id]",
  "event/[id]",
  "declaration",
  "wwcc-application",
  "wwcc",
  "concern/new",
  "conduct/[id]",
  "tasks/index",
  "tasks/new",
  "tasks/[id]",
  "tasks/daily/[id]",
  "my-details",
  "notifications",
  "my-account",
  // Every member; a member under 18 sees only a note until an admin turns on
  // emoji pictures for them (UI-13).
  "my-picture",
  // Every member, with no club switch: each sees the videos for their own
  // roles and titles (Matt, 7 December 2026; DOC-10).
  // Every member: the videos and the guides for their own roles (UI-24).
  "help",
  "video-tutorials/index",
  "video-tutorials/play",
  "delete-account",
];

/**
 * People with one job to do keep one screen and no tab bar, so no Me tab:
 * waiting for approval or turned down, a child waiting for a parent, a
 * temporary helper, and someone whose only role is Studio. Their account
 * links stay on that one screen.
 */
const ONE_SCREEN: PersonaName[] = [
  "pending",
  "rejected",
  "pendingAdmin",
  "volunteer",
  "studio",
  "stoodDownStudio",
  "waitingChild",
  "lockedChild",
];

/** What a child waiting for a parent or guardian can open: their link code, help, and leaving. */
const OPEN_WHILE_WAITING: Record<string, PersonaName[]> = {
  "(tabs)/index": WAITING_FOR_GUARDIAN,
  "concern/new": WAITING_FOR_GUARDIAN,
  "delete-account": WAITING_FOR_GUARDIAN,
  // Changing the request, until they're approved.
  join: ["waitingChild"],
};

const ME = "(tabs)/me";

/**
 * Tabs every member with the tab bar has, whatever their role. People who keep
 * one screen have no bar to get back with, so these send them to that screen
 * (until this layout, a member waiting for approval who typed the calendar's
 * address got an empty calendar).
 */
const TABS_FOR_ALL = [ME, "(tabs)/calendar"];

// ---------------------------------------------------------------------------

describe("the route table", () => {
  it("covers every member screen on disk, so a new screen must be placed in it", () => {
    const placed = [
      ...Object.keys(WHO_OPENS),
      ...EVERYONE_SIGNED_IN,
      ...TABS_FOR_ALL,
    ].sort();
    expect(placed).toEqual([...MEMBER_ROUTES].sort());
  });

  it("covers every member screen on disk, with Me", () => {
    expect(MEMBER_ROUTES).toContain(ME);
  });

  it("names only real screens and sample members", () => {
    for (const [route, who] of Object.entries(WHO_OPENS)) {
      expect(ROUTES).toContain(route);
      expect(ADMIN_ROUTES).not.toContain(route);
      for (const p of who) expect(SIGNED_IN).toContain(p);
    }
  });

  it("gives no role screen to a member who can’t use a role", () => {
    for (const who of Object.values(WHO_OPENS)) {
      for (const p of NO_ROLE_SCREENS) expect(who).not.toContain(p);
    }
  });

  // On a tablet these lists show the item's own screen beside them, with no
  // guard between the two (src/components/list-detail.tsx). So nobody who
  // opens the list may be someone the item's screen turns away. Each side of
  // the table is checked against the real guards below. Members and a
  // member's page are both Administration screens (route-guards.test.tsx).
  it.each([
    ["(tabs)/messages", "messages/[id]"],
    ["(tabs)/messages", "messages/group/[id]"],
    ["injuries/index", "injuries/[id]"],
    ["attendance/index", "attendance/[id]"],
    ["concerns/index", "concerns/[id]"],
  ])("opens %s for nobody its item beside it, %s, turns away", (list, item) => {
    expect(WHO_OPENS[list].length).toBeGreaterThan(0);
    for (const p of WHO_OPENS[list]) expect(WHO_OPENS[item]).toContain(p);
  });

  it("considers every kind of member", () => {
    // The kinds in docs/testing-strategy.md, all signed in.
    expect(SIGNED_IN).toEqual(
      expect.arrayContaining([
        ...ATHLETES,
        ...GUARDIANS,
        ...COACHES,
        ...MANAGERS,
        ...PHYSIOS,
        ...COMMITTEE,
        ...ADMINS,
        ...NO_ROLE_SCREENS,
        ...STATISTICIANS,
      ]),
    );
  });
});

// ---------------------------------------------------------------------------
// Which members each screen is opened as
//
// Every screen used to be opened as every sample member, 2,815 renders of the
// whole app and about 5 minutes of CI (Matt chose to trim it, 19 December
// 2026). Each screen is now opened as a few members, both ways, chosen so
// that a screen guarded by any other screen's rule would fail (checked
// below), and every sample member is still signed in through the real
// AuthProvider, both let in and turned away. The full member-by-member answer for every
// screen is in src/lib/__tests__/route-access.test.tsx, without the layout.

const everyoneReaches = (route: string): PersonaName[] =>
  SIGNED_IN.filter(
    (p) =>
      !WAITING_FOR_GUARDIAN.includes(p) ||
      (OPEN_WHILE_WAITING[route] ?? []).includes(p),
  );
const tabReaches: PersonaName[] = SIGNED_IN.filter(
  (p) => !ONE_SCREEN.includes(p),
);

/** Every screen in this file and who opens it. */
const RULES: [string, PersonaName[]][] = [
  ...Object.entries(WHO_OPENS),
  ...EVERYONE_SIGNED_IN.map((route): [string, PersonaName[]] => [
    route,
    everyoneReaches(route),
  ]),
  ...TABS_FOR_ALL.map((route): [string, PersonaName[]] => [route, tabReaches]),
];

/**
 * The members each screen is opened as: a few chosen so that any other screen
 * with a different rule lets in or turns away at least one of them
 * differently, with at least one member let in and one turned away. Picked
 * in turn (the member who tells apart the most screens still alike, the one
 * used least so far on a tie), then topped up so every sample member is let
 * in somewhere and turned away somewhere it can be.
 */
const OPENS_AS: Map<string, PersonaName[]> = (() => {
  const used = new Map<PersonaName, number>(SIGNED_IN.map((p) => [p, 0]));
  const chosen = new Map<string, PersonaName[]>();
  for (const [route, who] of RULES) {
    const lets = (p: PersonaName) => who.includes(p);
    let alike = RULES.filter(([, other]) =>
      SIGNED_IN.some((p) => other.includes(p) !== lets(p)),
    ).map(([, o]) => o);
    const as: PersonaName[] = [];
    const take = (p: PersonaName) => {
      as.push(p);
      used.set(p, (used.get(p) ?? 0) + 1);
      alike = alike.filter((other) => other.includes(p) === lets(p));
    };
    const best = (pool: PersonaName[]) =>
      pool
        .filter((p) => !as.includes(p))
        .map((p) => ({
          p,
          tells: alike.filter((o) => o.includes(p) !== lets(p)).length,
          n: used.get(p) ?? 0,
        }))
        .sort((x, y) => y.tells - x.tells || x.n - y.n)[0]?.p;
    const inside = SIGNED_IN.filter(lets);
    const outside = SIGNED_IN.filter((p) => !lets(p));
    if (inside.length > 0) take(best(inside)!);
    if (outside.length > 0) take(best(outside)!);
    while (alike.length > 0) take(best(SIGNED_IN)!);
    chosen.set(route, as);
  }
  for (const p of SIGNED_IN) {
    for (const wanted of [true, false]) {
      const fits = RULES.filter(([, who]) => who.includes(p) === wanted);
      if (
        fits.length === 0 ||
        fits.some(([route]) => chosen.get(route)!.includes(p))
      )
        continue;
      const [route] = fits.reduce((x, y) =>
        chosen.get(y[0])!.length < chosen.get(x[0])!.length ? y : x,
      );
      chosen.get(route)!.push(p);
    }
  }
  return chosen;
})();

const opensAs = (route: string) => OPENS_AS.get(route)!;

describe("who each screen is opened as", () => {
  it("opens every screen as at least one member it lets in and, where there is one, one it turns away", () => {
    for (const [route, who] of RULES) {
      const as = opensAs(route);
      if (who.length > 0) expect(as.some((p) => who.includes(p))).toBe(true);
      if (who.length < SIGNED_IN.length)
        expect(as.some((p) => !who.includes(p))).toBe(true);
    }
  });

  it("tells apart any two screens with different rules", () => {
    for (const [a, whoA] of RULES) {
      for (const [b, whoB] of RULES) {
        const differ: PersonaName[] = SIGNED_IN.filter(
          (p) => whoA.includes(p) !== whoB.includes(p),
        );
        if (differ.length === 0) continue;
        expect([a, b, opensAs(a).some((p) => differ.includes(p))]).toEqual([
          a,
          b,
          true,
        ]);
      }
    }
  });

  it("signs in as every sample member somewhere, both let in and turned away where they can be", () => {
    for (const p of SIGNED_IN) {
      const opened = RULES.filter(([route]) => opensAs(route).includes(p));
      expect([p, opened.length > 0]).toEqual([p, true]);
      if (RULES.some(([, who]) => who.includes(p))) {
        expect([
          p,
          "let in",
          opened.some(([, who]) => who.includes(p)),
        ]).toEqual([p, "let in", true]);
      }
      if (RULES.some(([, who]) => !who.includes(p))) {
        expect([
          p,
          "turned away",
          opened.some(([, who]) => !who.includes(p)),
        ]).toEqual([p, "turned away", true]);
      }
    }
  });
});

describe.each(Object.entries(WHO_OPENS))("%s", (route, who) => {
  const as = opensAs(route);
  const reaches = as.filter((p) => who.includes(p));
  const turnedAway = as.filter((p) => !who.includes(p));

  it.each(reaches)("opens for %s", async (p) => {
    await expectReaches(p, route);
  });

  if (turnedAway.length > 0) {
    it.each(turnedAway)("sends %s home", async (p) => {
      await expectTurnedAway(p, route, "(tabs)/index");
    });
  }
});

describe.each(EVERYONE_SIGNED_IN)("%s", (route) => {
  const as = opensAs(route);
  const reaches = as.filter((p) => everyoneReaches(route).includes(p));
  const turnedAway = as.filter((p) => !reaches.includes(p));

  it.each(reaches)("opens for %s", async (p) => {
    await expectReaches(p, route);
  });

  if (turnedAway.length > 0) {
    it.each(turnedAway)("sends %s home", async (p) => {
      await expectTurnedAway(p, route, "(tabs)/index");
    });
  }
});

// Me and Calendar are for every approved member with the tab bar, whatever
// their role: guests and members whose roles are all paused included.
describe.each(TABS_FOR_ALL)("%s", (route) => {
  const as = opensAs(route);

  it.each(as.filter((p) => tabReaches.includes(p)))(
    "opens for %s",
    async (p) => {
      await expectReaches(p, route);
    },
  );

  it.each(as.filter((p) => ONE_SCREEN.includes(p)))(
    "sends %s back to their one screen",
    async (p) => {
      await expectTurnedAway(p, route, "(tabs)/index");
    },
  );
});

describe("Season KPIs off", () => {
  it.each(["kpis/index", "kpis/person", "kpis/edit"])(
    "sends even the committee and coaches home from %s",
    async (route) => {
      setClubFeatures({});
      await expectTurnedAway("committee", route, "(tabs)/index");
      await expectTurnedAway("coach", route, "(tabs)/index");
    },
  );
});

describe("training load flags off", () => {
  it("sends even coaches home from the training load list", async () => {
    setClubFeatures({ kpis: true, registers: true });
    await expectTurnedAway("coach", "check-ins/load", "(tabs)/index");
    await expectTurnedAway("assistantCoach", "check-ins/load", "(tabs)/index");
  });
});

describe("registers off", () => {
  it.each([
    "registers/index",
    "registers/conflicts",
    "registers/policies",
    "registers/review",
    "registers/policy",
    "registers/conflict",
    "declare-conflicts",
  ])(
    "sends even admins, the committee and coaches home from %s",
    async (route) => {
      setClubFeatures({ kpis: true });
      await expectTurnedAway("admin", route, "(tabs)/index");
      await expectTurnedAway("committee", route, "(tabs)/index");
      await expectTurnedAway("coach", route, "(tabs)/index");
    },
    20000,
  );
});

describe("selection assessments off", () => {
  it.each([
    "assessments/index",
    "assessments/round",
    "assessments/athlete",
    "assessments/observe",
    "assessments/summary",
    "assessments/feedback",
    "assessments/release",
    "assessments/signed",
    "assessments/agree",
    "assessments/propose",
  ])(
    "sends even admins and coaches home from %s",
    async (route) => {
      setClubFeatures({ kpis: true, registers: true });
      await expectTurnedAway("admin", route, "(tabs)/index");
      await expectTurnedAway("coach", route, "(tabs)/index");
    },
    20000,
  );

  it("sends athletes and parents home from the criteria and dates", async () => {
    setClubFeatures({ kpis: true, registers: true });
    await expectTurnedAway("athlete", "selection", "(tabs)/index");
    await expectTurnedAway("guardian", "selection", "(tabs)/index");
  }, 20000);
});

describe("captains’ polls off", () => {
  it("a captain can no longer send polls, but keeps their polls’ results and still answers surveys", async () => {
    setClubFeatures({ kpis: true, registers: true, captainPolls: false });
    await expectTurnedAway("captain", "surveys/new", "(tabs)/index");
    await expectReaches("captain", "surveys/results");
    await expectReaches("captain", "surveys/index");
  });
});
