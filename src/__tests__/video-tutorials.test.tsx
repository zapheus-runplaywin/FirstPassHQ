/**
 * Video tutorials (src/lib/videos.ts; docs/specs/docs-and-pdfs.md, DOC-10): a
 * card under Help in the Me tab opens a list of short videos, each opening in
 * the phone's browser. Admins always see it; everyone else once an admin turns
 * on Video tutorials in Club features.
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
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(async () => true) }));
jest.mock('expo-font', () => ({
  ...jest.requireActual('expo-font'),
  useFonts: () => [true, null],
}));

// Today, Me and Video tutorials are real; every other screen is a placeholder.
const overrides = placeholderScreens('(tabs)/index', '(tabs)/me', 'video-tutorials');

const VIDEO = 'https://zapheus-runplaywin.github.io/FirstPassHQ/videos/injury-process-explainer.mp4';
const INJURY_VIDEO = 'Reporting an injury, through to clearance';
const COACH_VIDEO = 'Taking attendance';
const COACH_VIDEO_URL =
  'https://zapheus-runplaywin.github.io/FirstPassHQ/videos/coach-03-taking-attendance.mp4';
const ONE = 'A short video that walks through how something is done, step by step.';
const ALL = '17 short videos that walk through how things are done, step by step.';
// Coaches see the 16 coaches' videos beside the one for everyone; nobody else does.
const COACHES: PersonaName[] = ['coach', 'coachGuardian'];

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
};

async function open(
  who: PersonaName,
  url: string,
  videoTutorials: boolean,
  features: Partial<Record<string, boolean>> = {},
) {
  jest.useFakeTimers({ now: TODAY });
  setClubFeatures({ ...ALL_ON, ...features, videoTutorials });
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
  it('has no Video tutorials while the switch is off, and can’t open the list', async () => {
    await open(who, '/me', false);
    expect(screen.getByText('Help')).toBeTruthy();
    expect(screen.queryByText('Video tutorials')).toBeNull();
    await open(who, '/video-tutorials', false);
    expect(screen.queryByText(INJURY_VIDEO)).toBeNull();
    expect(screen).not.toHavePathname('/video-tutorials');
  });

  it('opens Video tutorials from Help once it is on, and plays a video in the browser', async () => {
    const coach = COACHES.includes(who);
    await open(who, '/me', true);
    expect(screen.getByText(coach ? ALL : ONE)).toBeTruthy();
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
    await fireEvent.press(screen.getByText(INJURY_VIDEO));
    expect(openURL).toHaveBeenCalledTimes(1);
    expect(openURL).toHaveBeenCalledWith(VIDEO);
  });
});

describe.each<PersonaName>(['admin', 'adminGuardian'])('%s', (who) => {
  it('always has Video tutorials, saying only admins see them while the switch is off', async () => {
    await open(who, '/me', false);
    expect(
      screen.getByText(
        `${ALL} Only admins see them until Video tutorials is turned on.`,
      ),
    ).toBeTruthy();
    await fireEvent.press(screen.getByText('Video tutorials'));
    await settle();
    expect(screen).toHavePathname('/video-tutorials');
    expect(
      screen.getByText('Only admins see these until you turn on Video tutorials in Club features.'),
    ).toBeTruthy();
    await fireEvent.press(screen.getByText(INJURY_VIDEO));
    expect(openURL).toHaveBeenCalledWith(VIDEO);
  });

  it('drops the admins-only note once the switch is on', async () => {
    await open(who, '/me', true);
    expect(screen.getByText(ALL)).toBeTruthy();
    await open(who, '/video-tutorials', true);
    expect(screen.getByText(INJURY_VIDEO)).toBeTruthy();
    expect(screen.getByText(COACH_VIDEO)).toBeTruthy();
    expect(screen.queryByText(/^Only admins see these/)).toBeNull();
  });
});

describe.each<PersonaName>(['coach', 'admin'])('%s, with a feature off', (who) => {
  it('isn’t offered the video about a feature the club has off, and is once it’s on', async () => {
    await open(who, '/video-tutorials', true, { kpis: false, injuries: false });
    expect(screen.queryByText('Season KPIs')).toBeNull();
    expect(screen.queryByText(INJURY_VIDEO)).toBeNull();
    expect(screen.queryByText('Injuries')).toBeNull();
    expect(screen.getByText(COACH_VIDEO)).toBeTruthy();
    await open(who, '/me', true, { kpis: false, injuries: false });
    expect(screen.getByText('14 short videos that walk through how things are done, step by step.')).toBeTruthy();
    await open(who, '/video-tutorials', true, { kpis: true, injuries: true });
    expect(screen.getByText('Season KPIs')).toBeTruthy();
    expect(screen.getByText(INJURY_VIDEO)).toBeTruthy();
  });
});

it('leaves the list standing when the phone can’t open the video', async () => {
  openURL.mockRejectedValue(new Error('no browser'));
  await open('athlete', '/video-tutorials', true);
  await fireEvent.press(screen.getByText(INJURY_VIDEO));
  await settle();
  expect(screen.getByText(INJURY_VIDEO)).toBeTruthy();
});
