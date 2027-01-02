/**
 * Video tutorials (src/lib/videos.ts; docs/specs/docs-and-pdfs.md, DOC-10): a
 * card in Help, opened from Me, opens a list of short videos. This file runs
 * as a build without the in-app player, where each video opens in the phone's
 * browser (DOC-11's fallback); video-playlist.test.tsx plays them in the app. Admins always see it; everyone else once an admin turns
 * on Video tutorials in Club features, and then only the videos for their
 * roles and titles.
 *
 * The real tabs render inside the real root layout, as in guide-links.test.tsx.
 */
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Linking } from 'react-native';

import {
  personas,
  placeholderScreens,
  setClubFeatures,
  signInAs,
  TODAY,
  type PersonaName,
} from './helpers/harness';
import { VIDEO_TUTORIALS, videoUrl } from '@/lib/videos';

jest.mock('@/lib/club', () => jest.requireActual('./helpers/harness').clubModuleMock());
jest.mock('@/lib/club-choice', () =>
  jest.requireActual('./helpers/harness').clubChoiceModuleMock(),
);
jest.mock('@/constants/club', () => jest.requireActual('./helpers/harness').constantsClubMock());
jest.mock('@/lib/push', () => ({
  usePushNotifications: jest.fn(),
  useTodoNotifications: jest.fn(() => ({
    on: true,
    permission: 'granted',
    save: jest.fn(),
  })),
  useMessageNotifications: jest.fn(() => ({ settings: { messages: true, chat: true }, save: jest.fn() })),
  openNotificationSettings: jest.fn(),
  unregisterForPush: jest.fn(async () => {}),
}));
jest.mock('@/lib/log', () => ({
  ...jest.requireActual('@/lib/log'),
  startAppLog: jest.fn(),
}));
jest.mock('@/components/brand-intro', () => ({ BrandIntro: () => null }));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@/global.css', () => ({}));
// A build from before the in-app player: videos open in the browser.
jest.mock('@/lib/video-support', () => ({ canPlayVideosInApp: () => false }));
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(async () => true) }));
jest.mock('expo-font', () => ({
  ...jest.requireActual('expo-font'),
  useFonts: () => [true, null],
}));

// Today, Me and Video tutorials are real; every other screen is a placeholder.
const overrides = placeholderScreens(
  '(tabs)/index',
  '(tabs)/me',
  'help',
  'video-tutorials/index',
  'video-tutorials/play',
);

const VIDEO = 'https://zapheus-runplaywin.github.io/FirstPassHQ/videos/injury-process-explainer.mp4';
const INJURY_VIDEO = 'Reporting an injury, through to clearance';
const COACH_VIDEO = 'Choosing captains';
const COACH_VIDEO_URL =
  'https://zapheus-runplaywin.github.io/FirstPassHQ/videos/coach-11-choosing-captains.mp4';
const ONE = 'A short video that walks through how something is done, step by step.';
const ATHLETE_VIDEO = 'Your daily check-in';
const ATHLETE_VIDEO_URL =
  'https://zapheus-runplaywin.github.io/FirstPassHQ/videos/athlete-03-daily-check-in.mp4';
const CAPTAIN_VIDEO = 'Being a captain';
const count = (n: number) =>
  n === 1 ? ONE : `${n} short videos that walk through how things are done, step by step.`;
// Admins see all 178 (the 34 on the newer features, Matt, 11 and 12 December 2026,
// spread over the groups below as well): 7 for everyone and 3 on selections, one for athletes and parents, 3 for staff and volunteers, 16 for
// coaches, 16 for athletes, one for captains, 10 for managers, 15 for parents and guardians, 10 for physios,
// 3 for the Head Physio, 10 for Child Safety Officers, 7 for Complaints Managers, 5 for WWC Registration
// Officers, 2 for statisticians, one for guests, 12 for the committee and 21 for admins
// and one more on selector mode (Matt, 29 December 2026).
// The "+ 3" in the counts below is the three selections process guides (Matt, 27 and 29 December 2026).
// and the "+ 1 + 1 + 1 + 1" are the injuries, tours, session plans and game goals ones (Matt, 29 December 2026).
// One more "+ 1" is the season KPIs one (Matt, 29 December 2026).
// "+ 2" is the two child safety ones, and "+ 1" the second alone, for athletes (Matt, 31 December 2026).
const ALL = count(185);
const ADMIN_VIDEO = 'Your role as admin';
// Coaches see the 16 coaches' videos beside the one for everyone; nobody else does.
const COACHES: PersonaName[] = ['coach', 'coachGuardian'];
// Athletes see the 16 athletes' videos beside the one for everyone.
const ATHLETES: PersonaName[] = ['athlete', 'minorAthlete'];
// Managers see the 10 managers' videos beside the one for everyone.
const MANAGER_VIDEO = 'Your role as manager';
// Parents and guardians see the 15 parents' videos beside the one for everyone.
const PARENTS: PersonaName[] = ['guardian', 'coachGuardian'];
const PARENT_VIDEO = 'Giving consent';
// Physios see the 10 physios' videos beside the one for everyone.
const PHYSIO_VIDEO = 'Confirming a new injury';
const PHYSIO_VIDEO_URL =
  'https://zapheus-runplaywin.github.io/FirstPassHQ/videos/physio-02-confirming-a-new-injury.mp4';
const PARENT_VIDEO_URL =
  'https://zapheus-runplaywin.github.io/FirstPassHQ/videos/parent-03-giving-consent.mp4';
const CSO_VIDEO = 'Your role as Child Safety Officer';
const CSO_VIDEO_URL =
  'https://zapheus-runplaywin.github.io/FirstPassHQ/videos/cso-01-your-role-as-child-safety-officer.mp4';
const CM_VIDEO = 'Your role as Complaints Manager';
const COMMITTEE_VIDEO = 'Your role on the committee';
const COMMITTEE_VIDEO_URL =
  'https://zapheus-runplaywin.github.io/FirstPassHQ/videos/committee-01-your-role-on-the-committee.mp4';
const MANAGER_VIDEO_URL =
  'https://zapheus-runplaywin.github.io/FirstPassHQ/videos/manager-01-your-role-as-manager.mp4';

async function settle() {
  for (let i = 0; i < 8; i++) {
    await act(async () => {
      await Promise.resolve();
    });
  }
}

// Every feature a video is about, on, so all of them show unless a test turns one off.
const ALL_ON = {
  calendar: true,
  teamEvents: true,
  attendance: true,
  sessionPlans: true,
  checkIns: true,
  trainingLoad: true,
  messages: true,
  chatGroups: true,
  surveys: true,
  goals: true,
  injuries: true,
  kpis: true,
  awards: true,
  integrity: true,
  // The newer features (Matt, 11 December 2026).
  dailyStreaks: true,
  rehabExercises: true,
  gameDayCard: true,
  fitnessTests: true,
  communityHours: true,
  milestones: true,
  selectionAssessments: true,
  clubRecords: true,
  // Tours, playing up (Matt, 12 December 2026).
  tours: true,
  playingUp: true,
};

async function open(
  who: PersonaName,
  url: string,
  features: Partial<Record<string, boolean>> = {},
) {
  jest.useFakeTimers({ now: TODAY });
  setClubFeatures({ ...ALL_ON, ...features });
  signInAs(personas[who]);
  await renderRouter({ appDir: 'src/app', overrides }, { initialUrl: url });
  await settle();
}

let openURL: jest.SpyInstance;
beforeEach(() => {
  openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
});
afterEach(() => {
  openURL.mockRestore();
  setClubFeatures({});
  jest.useRealTimers();
});

const MEMBERS: PersonaName[] = [
  'athlete',
  'minorAthlete',
  'guardian',
  'coach',
  'manager',
  'physio',
  'committee',
  'guest',
  'coachGuardian',
];

describe.each(MEMBERS)('%s', (who) => {
  // No club switch (Matt, 7 December 2026: "We should always show the
  // appropriate video guides"): every member has the videos for their roles.
  it('always has Video tutorials in Help, with the videos for their roles, and plays one in the browser', async () => {
    const coach = COACHES.includes(who);
    const athlete = ATHLETES.includes(who);
    await open(who, '/help');
    const manager = who === 'manager';
    const parent = PARENTS.includes(who);
    const physio = who === 'physio';
    const committee = who === 'committee';
    const guest = who === 'guest';
    // Eight for everyone (six for a guest, who has no Inbox or milestones wall), and three for
    // the roles that need a check. Nominating for an award goes to everyone who can nominate:
    // not guests, physios or a parent with no other role.
    const n =
      (guest ? 6 + 1 : 8) +
      (athlete || coach || manager || committee ? 1 : 0) +
      // The three selections process guides, for everyone with a part in selections.
      (guest || physio ? 0 : 3) +
      // The injuries process guide, for everyone with a part in an injury.
      (guest ? 0 : 1) +
      // The tours process guide, for everyone who can be part of a tour.
      (guest || committee ? 0 : 1) +
      // The session plans process guide, for those who write or read plans.
      (athlete || parent || coach ? 1 : 0) +
      // The season KPIs process guide, for everyone but physios and guests.
      (guest || physio ? 0 : 1) +
      // The game goals process guide, for those who set or read goals.
      (athlete || parent || coach ? 1 : 0) +
      // The child safety process guides: athletes get the second only.
      (athlete ? 1 : 2) +
      (athlete || parent ? 1 : 0) +
      (coach || manager || physio || committee ? 3 : 0) +
      (coach ? 16 + 3 + 3 : 0) +
      (athlete ? 16 + 5 : 0) +
      (manager ? 10 + 3 : 0) +
      (parent ? 15 + 5 : 0) +
      (physio ? 10 : 0) +
      (committee ? 12 + 4 : 0);
    expect(screen.getByText(count(n))).toBeTruthy();
    await fireEvent.press(screen.getByText('Video tutorials'));
    await settle();
    expect(screen).toHavePathname('/video-tutorials');
    expect(screen.queryByText(/^Only admins see these/)).toBeNull();
    if (coach) {
      expect(screen.getByText('For coaches')).toBeTruthy();
      await fireEvent.press(screen.getByText(COACH_VIDEO));
      expect(openURL).toHaveBeenCalledWith(COACH_VIDEO_URL);
      openURL.mockClear();
    } else {
      expect(screen.queryByText('For coaches')).toBeNull();
      expect(screen.queryByText(COACH_VIDEO)).toBeNull();
    }
    if (athlete) {
      expect(screen.getByText('For athletes')).toBeTruthy();
      await fireEvent.press(screen.getByText(ATHLETE_VIDEO));
      expect(openURL).toHaveBeenCalledWith(ATHLETE_VIDEO_URL);
      openURL.mockClear();
    } else {
      expect(screen.queryByText('For athletes')).toBeNull();
      expect(screen.queryByText(ATHLETE_VIDEO)).toBeNull();
    }
    if (manager) {
      expect(screen.getByText('For managers')).toBeTruthy();
      await fireEvent.press(screen.getByText(MANAGER_VIDEO));
      expect(openURL).toHaveBeenCalledWith(MANAGER_VIDEO_URL);
      openURL.mockClear();
    } else {
      expect(screen.queryByText('For managers')).toBeNull();
      expect(screen.queryByText(MANAGER_VIDEO)).toBeNull();
    }
    if (parent) {
      expect(screen.getByText('For parents and guardians')).toBeTruthy();
      await fireEvent.press(screen.getByText(PARENT_VIDEO));
      expect(openURL).toHaveBeenCalledWith(PARENT_VIDEO_URL);
      openURL.mockClear();
    } else {
      expect(screen.queryByText('For parents and guardians')).toBeNull();
      expect(screen.queryByText(PARENT_VIDEO)).toBeNull();
    }
    if (physio) {
      expect(screen.getByText('For physios')).toBeTruthy();
      await fireEvent.press(screen.getByText(PHYSIO_VIDEO));
      expect(openURL).toHaveBeenCalledWith(PHYSIO_VIDEO_URL);
      openURL.mockClear();
    } else {
      expect(screen.queryByText('For physios')).toBeNull();
      expect(screen.queryByText(PHYSIO_VIDEO)).toBeNull();
    }
    if (committee) {
      expect(screen.getByText('For the committee')).toBeTruthy();
      await fireEvent.press(screen.getByText(COMMITTEE_VIDEO));
      expect(openURL).toHaveBeenCalledWith(COMMITTEE_VIDEO_URL);
      openURL.mockClear();
    } else {
      expect(screen.queryByText('For the committee')).toBeNull();
      expect(screen.queryByText(COMMITTEE_VIDEO)).toBeNull();
    }
    // Nobody here holds a safeguarding post, so nobody gets those videos.
    expect(screen.queryByText('For Child Safety Officers')).toBeNull();
    expect(screen.queryByText(CSO_VIDEO)).toBeNull();
    expect(screen.queryByText('For Complaints Managers')).toBeNull();
    expect(screen.queryByText(CM_VIDEO)).toBeNull();
    // Nor is anyone here an admin.
    expect(screen.queryByText('For admins')).toBeNull();
    expect(screen.queryByText(ADMIN_VIDEO)).toBeNull();
    // Nobody here is a captain, so nobody gets the captains' video.
    expect(screen.queryByText('For captains')).toBeNull();
    expect(screen.queryByText(CAPTAIN_VIDEO)).toBeNull();
    await fireEvent.press(screen.getByText(INJURY_VIDEO));
    expect(openURL).toHaveBeenCalledTimes(1);
    expect(openURL).toHaveBeenCalledWith(VIDEO);
  });
});

describe.each<PersonaName>(['admin', 'adminGuardian'])('%s', (who) => {
  it('always has Video tutorials, every video, with no admins-only note', async () => {
    await open(who, '/help');
    expect(screen.queryByText(/Only admins see them/)).toBeNull();
    await fireEvent.press(screen.getByText('Video tutorials'));
    await settle();
    expect(screen).toHavePathname('/video-tutorials');
    await fireEvent.press(screen.getByText(INJURY_VIDEO));
    expect(openURL).toHaveBeenCalledWith(VIDEO);
  });

  it('keeps their own groups open, For admins among them', async () => {
    await open(who, '/help');
    expect(screen.getByText(ALL)).toBeTruthy();
    await open(who, '/video-tutorials');
    expect(screen.getByText(INJURY_VIDEO)).toBeTruthy();
    // Their own groups stay open: For everyone and For admins.
    expect(screen.getByText('For admins')).toBeTruthy();
    await fireEvent.press(screen.getByText(ADMIN_VIDEO));
    expect(openURL).toHaveBeenCalledWith(
      'https://zapheus-runplaywin.github.io/FirstPassHQ/videos/admin-01-your-role-as-admin.mp4',
    );
    expect(screen.queryByText(/^Only admins see these/)).toBeNull();
  });

  // The admin list was getting long (Matt, 7 December 2026): every group for a
  // role or title the admin doesn't hold is one row, opening as a playlist.
  it('folds the groups for other roles to one row each, and keeps their own open', async () => {
    await open(who, '/video-tutorials');
    expect(screen.getByText('For other roles')).toBeTruthy();
    const rows = [
      'For coaches',
      'For athletes',
      'For captains',
      'For managers',
      'For physios',
      'For Child Safety Officers',
      'For Complaints Managers',
      'For the committee',
    ];
    for (const row of rows) expect(screen.getByText(row)).toBeTruthy();
    // The coaches' group holds 22 and the athletes' 21 (16 each, and their newer-feature
    // videos); the parents' group holds 20 (15 and five).
    expect(screen.getAllByText('22 videos')).toHaveLength(1);
    expect(screen.getAllByText('21 videos')).toHaveLength(1);
    expect(screen.getAllByText('20 videos')).toHaveLength(1);
    for (const video of [COACH_VIDEO, ATHLETE_VIDEO, MANAGER_VIDEO, PHYSIO_VIDEO, CAPTAIN_VIDEO, CSO_VIDEO, CM_VIDEO, COMMITTEE_VIDEO]) {
      expect(screen.queryByText(video)).toBeNull();
    }
    if (who === 'adminGuardian') {
      // A parent too: the parents' videos are their own, so they stay open.
      expect(screen.getByText(PARENT_VIDEO)).toBeTruthy();
    } else {
      expect(screen.getByText('For parents and guardians')).toBeTruthy();
      expect(screen.queryByText(PARENT_VIDEO)).toBeNull();
    }
    // With no player in this build, a row opens its first video in the browser.
    await fireEvent.press(screen.getByText('For coaches'));
    expect(openURL).toHaveBeenCalledWith(
      videoUrl(VIDEO_TUTORIALS.find((video) => video.audience === 'coaches')!),
    );
  });
});

// A title, not a role: captains and vice captains of a team they play in, and
// club captains (Matt, 7 December 2026: "relevant to their role(s)/title(s)").
describe.each<PersonaName>(['captain', 'clubCaptain'])('%s', (who) => {
  it('gets the captains’ video as well as the athletes’ ones', async () => {
    await open(who, '/help');
    expect(screen.getByText(count(21 + 6 + 5 + 3 + 1 + 1 + 1 + 1 + 1 + 1))).toBeTruthy();
    await open(who, '/video-tutorials');
    expect(screen.getByText('For captains')).toBeTruthy();
    expect(screen.getByText('For athletes')).toBeTruthy();
    expect(screen.queryByText('For coaches')).toBeNull();
    await fireEvent.press(screen.getByText(CAPTAIN_VIDEO));
    expect(openURL).toHaveBeenCalledWith(
      'https://zapheus-runplaywin.github.io/FirstPassHQ/videos/athlete-16-being-a-captain.mp4',
    );
  });
});

// A post, not a role (Matt, 7 December 2026): the WWC Registration Officer, an
// admin or committee member, gets their five beside their role's videos.
describe('a WWC Registration Officer', () => {
  it('gets their five videos as well as the committee’s', async () => {
    jest.useFakeTimers({ now: TODAY });
    setClubFeatures({ ...ALL_ON });
    signInAs({
      ...personas.committee,
      rpcs: { ...personas.committee.rpcs, my_safeguarding_posts: { wwc_registration_officer: true } },
    });
    await renderRouter({ appDir: 'src/app', overrides }, { initialUrl: '/help' });
    await settle();
    // Five more for everyone and two for staff and volunteers.
    expect(screen.getByText(count(20 + 6 + 3 + 3 + 1 + 3 + 1 + 1 + 2))).toBeTruthy();
    await fireEvent.press(screen.getByText('Video tutorials'));
    await settle();
    expect(screen.getByText('For WWC Registration Officers')).toBeTruthy();
    expect(screen.getByText('For the committee')).toBeTruthy();
    await fireEvent.press(screen.getByText('Your role as WWC Registration Officer'));
    expect(openURL).toHaveBeenCalledWith(
      'https://zapheus-runplaywin.github.io/FirstPassHQ/videos/wwc-officer-01-your-role-as-wwc-registration-officer.mp4',
    );
  });

  it('isn’t given them as a committee member who doesn’t hold the post', async () => {
    jest.useFakeTimers({ now: TODAY });
    setClubFeatures({ ...ALL_ON });
    signInAs(personas.committee);
    await renderRouter({ appDir: 'src/app', overrides }, { initialUrl: '/video-tutorials' });
    await settle();
    expect(screen.getByText('For the committee')).toBeTruthy();
    expect(screen.queryByText('For WWC Registration Officers')).toBeNull();
  });
});

// A title, not a role (Matt, 7 December 2026): the Head Physio gets the physios'
// videos and their own three, listed straight after; other physios don't.
describe('the Head Physio', () => {
  it('gets their own three videos after the physios’ ones', async () => {
    jest.useFakeTimers({ now: TODAY });
    setClubFeatures({ ...ALL_ON });
    signInAs(personas.headPhysio);
    await renderRouter({ appDir: 'src/app', overrides }, { initialUrl: '/video-tutorials' });
    await settle();
    expect(screen.getByText('For physios')).toBeTruthy();
    expect(screen.getByText('For the Head Physio')).toBeTruthy();
    await fireEvent.press(screen.getByText('Being Head Physio'));
    expect(openURL).toHaveBeenCalledWith(
      'https://zapheus-runplaywin.github.io/FirstPassHQ/videos/headphysio-01-being-head-physio.mp4',
    );
  });

  it('isn’t given them as a physio who isn’t Head Physio', async () => {
    jest.useFakeTimers({ now: TODAY });
    setClubFeatures({ ...ALL_ON });
    signInAs(personas.physio);
    await renderRouter({ appDir: 'src/app', overrides }, { initialUrl: '/video-tutorials' });
    await settle();
    expect(screen.getByText('For physios')).toBeTruthy();
    expect(screen.queryByText('For the Head Physio')).toBeNull();
    expect(screen.queryByText('Being Head Physio')).toBeNull();
  });
});

// A safeguarding post, not a role (Matt, 7 December 2026): the Child Safety
// Officer's videos go to whoever holds or acts in the post, beside their roles'.
describe('a Child Safety Officer', () => {
  const officer = (posts: Record<string, boolean>) => ({
    ...personas.safeguardingOfficer,
    rpcs: { ...personas.safeguardingOfficer.rpcs, my_safeguarding_posts: posts },
  });

  it('gets the Child Safety Officers’ videos as well as the managers’ ones', async () => {
    jest.useFakeTimers({ now: TODAY });
    setClubFeatures({ ...ALL_ON });
    signInAs(officer({ child_safety_officer: true }));
    await renderRouter({ appDir: 'src/app', overrides }, { initialUrl: '/help' });
    await settle();
    // Five more for everyone and two for staff and volunteers.
    expect(screen.getByText(count(23 + 6 + 3 + 3 + 3 + 1 + 1 + 1 + 2))).toBeTruthy();
    await fireEvent.press(screen.getByText('Video tutorials'));
    await settle();
    expect(screen.getByText('For Child Safety Officers')).toBeTruthy();
    expect(screen.getByText('For managers')).toBeTruthy();
    await fireEvent.press(screen.getByText(CSO_VIDEO));
    expect(openURL).toHaveBeenCalledWith(CSO_VIDEO_URL);
  });

  it('loses the check-in videos while Daily check-ins is off', async () => {
    jest.useFakeTimers({ now: TODAY });
    setClubFeatures({ ...ALL_ON, checkIns: false });
    signInAs(officer({ child_safety_officer: true }));
    await renderRouter({ appDir: 'src/app', overrides }, { initialUrl: '/help' });
    await settle();
    expect(screen.getByText(count(21 + 6 + 3 + 3 + 3 + 1 + 1 + 1 + 2))).toBeTruthy();
  });

  it('isn’t given them as the Complaints Manager, who gets their own', async () => {
    jest.useFakeTimers({ now: TODAY });
    setClubFeatures({ ...ALL_ON });
    signInAs(officer({ complaints_manager: true }));
    await renderRouter({ appDir: 'src/app', overrides }, { initialUrl: '/help' });
    await settle();
    expect(screen.getByText(count(20 + 6 + 3 + 3 + 3 + 1 + 1 + 1 + 2))).toBeTruthy();
    await fireEvent.press(screen.getByText('Video tutorials'));
    await settle();
    expect(screen.queryByText('For Child Safety Officers')).toBeNull();
    expect(screen.queryByText(CSO_VIDEO)).toBeNull();
    expect(screen.getByText('For Complaints Managers')).toBeTruthy();
    expect(screen.getByText('For managers')).toBeTruthy();
    await fireEvent.press(screen.getByText(CM_VIDEO));
    expect(openURL).toHaveBeenCalledWith(
      'https://zapheus-runplaywin.github.io/FirstPassHQ/videos/complaints-01-your-role-as-complaints-manager.mp4',
    );
  });
});

describe.each<PersonaName>(['coach', 'admin'])('%s, with a feature off', (who) => {
  it('isn’t offered the video about a feature the club has off, and is once it’s on', async () => {
    await open(who, '/video-tutorials', { kpis: false, injuries: false });
    expect(screen.queryByText('Season KPIs')).toBeNull();
    expect(screen.queryByText(INJURY_VIDEO)).toBeNull();
    expect(screen.queryByText('Injuries')).toBeNull();
    // An admin's coaches' videos are folded to one row: 20 of the 22 left.
    if (who === 'admin') expect(screen.getAllByText('20 videos').length).toBeGreaterThan(0);
    else expect(screen.getAllByText(COACH_VIDEO).length).toBeGreaterThan(0);
    await open(who, '/help', { kpis: false, injuries: false });
    // Coaches lose three of 17; admins those three, the athletes' Season KPIs,
    // the managers' injury and Season KPIs videos, the physios' five injury videos,
    // the Head Physio's clearance backstop
    // and the committee's clearances and Season KPIs videos. None of the videos
    // and the parents' and admins' new injury videos. None of the videos
    // for everyone (six), staff (three), statisticians, guests, the parents' 13th
    // or the admins' 18th and 19th is about either feature.
    expect(screen.getByText(count(who === 'admin' ? 112 + 11 + 34 + 4 + 1 + 1 + 1 + 2 : 14 + 7 + 3 + 7 + 3 + 1 + 1 + 1 + 2))).toBeTruthy();
    await open(who, '/video-tutorials', { kpis: true, injuries: true });
    if (who === 'admin') expect(screen.getAllByText('22 videos').length).toBeGreaterThan(0);
    else expect(screen.getAllByText('Season KPIs').length).toBeGreaterThan(0);
    expect(screen.getByText(INJURY_VIDEO)).toBeTruthy();
  });
});

it('puts Video tutorials first in Help, above the user guides', async () => {
  await open('coachGuardian', '/help');
  const help = screen
    .getAllByText(/^(Video tutorials|Guide for .+|Ask an AI assistant)$/)
    .map((node) => String(node.props.children));
  expect(help).toEqual([
    'Video tutorials',
    'Guide for coaches',
    'Guide for parents and guardians',
    'Ask an AI assistant',
  ]);
});

it('leaves the list standing when the phone can’t open the video', async () => {
  openURL.mockRejectedValue(new Error('no browser'));
  await open('athlete', '/video-tutorials');
  await fireEvent.press(screen.getByText(INJURY_VIDEO));
  await settle();
  expect(screen.getByText(INJURY_VIDEO)).toBeTruthy();
});
