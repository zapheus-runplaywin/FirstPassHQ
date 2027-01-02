/**
 * Video tutorials played in the app, as playlists (DOC-11; Matt, 7 December
 * 2026: "can the videos play in the app rather than link to a webpage? ... act
 * like a playlist where the user can start with video one and move through
 * them one by one"). expo-video is replaced by a stand-in player the tests
 * drive: it records what it was given and can say a video ended.
 *
 * The real Video tutorials screens render inside the real root layout.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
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
import { resetVideoProgress } from '@/lib/video-playlist';
import { VIDEO_TUTORIALS, videoUrl } from '@/lib/videos';

type FakePlayer = {
  source: string;
  status: string;
  loop: boolean;
  play: jest.Mock;
  replaceAsync: jest.Mock;
  listeners: Map<string, Set<(...args: unknown[]) => void>>;
  addListener: (name: string, fn: (...args: unknown[]) => void) => { remove: () => void };
  emit: (name: string, payload?: unknown) => void;
};

const mockPlayers: FakePlayer[] = [];

function mockMakePlayer(source: string): FakePlayer {
  const player: FakePlayer = {
    source,
    status: 'readyToPlay',
    loop: true,
    play: jest.fn(),
    replaceAsync: jest.fn(async (next: string) => {
      player.source = next;
    }),
    listeners: new Map(),
    addListener(name, fn) {
      if (!player.listeners.has(name)) player.listeners.set(name, new Set());
      player.listeners.get(name)!.add(fn);
      return { remove: () => player.listeners.get(name)?.delete(fn) };
    },
    emit(name, payload) {
      player.listeners.get(name)?.forEach((fn) => fn(payload));
    },
  };
  mockPlayers.push(player);
  return player;
}

jest.mock('expo-video', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    useVideoPlayer: (source: string, setup?: (player: unknown) => void) => {
      const ref = React.useRef<unknown>(null);
      if (!ref.current) {
        ref.current = mockMakePlayer(source);
        setup?.(ref.current);
      }
      return ref.current;
    },
    VideoView: ({ testID }: { testID?: string }) => React.createElement(View, { testID }),
  };
});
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
// A build with the in-app player.
jest.mock('@/lib/video-support', () => ({ canPlayVideosInApp: () => true }));
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(async () => true) }));
jest.mock('expo-font', () => ({
  ...jest.requireActual('expo-font'),
  useFonts: () => [true, null],
}));


// Today, Me and the Video tutorials screens are real; every other screen is a placeholder.
const overrides = placeholderScreens(
  '(tabs)/index',
  '(tabs)/me',
  'video-tutorials/index',
  'video-tutorials/play',
);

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

const COACH_VIDEOS = VIDEO_TUTORIALS.filter((video) => video.audience === 'coaches');

async function settle() {
  for (let i = 0; i < 8; i++) {
    await act(async () => {
      await Promise.resolve();
    });
  }
}

async function open(who: PersonaName, url: string) {
  jest.useFakeTimers({ now: TODAY });
  setClubFeatures(ALL_ON);
  signInAs(personas[who]);
  await renderRouter({ appDir: 'src/app', overrides }, { initialUrl: url });
  await settle();
}

/** The player on screen now. */
const player = () => mockPlayers[mockPlayers.length - 1];

let openURL: jest.SpyInstance;
beforeEach(async () => {
  mockPlayers.length = 0;
  resetVideoProgress();
  await AsyncStorage.clear();
  openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
});
afterEach(() => {
  openURL.mockRestore();
  setClubFeatures({});
  jest.useRealTimers();
});

describe('a coach', () => {
  it('plays a video in the app, not the browser, starting it straight away', async () => {
    await open('coach', '/video-tutorials');
    await fireEvent.press(screen.getByText(COACH_VIDEOS[2].title));
    await settle();
    expect(screen).toHavePathname('/video-tutorials/play');
    expect(screen.getByTestId('video-player')).toBeTruthy();
    expect(player().source).toBe(videoUrl(COACH_VIDEOS[2]));
    expect(player().play).toHaveBeenCalled();
    expect(player().loop).toBe(false);
    expect(openURL).not.toHaveBeenCalled();
    expect(screen.getByText(`Video 3 of ${COACH_VIDEOS.length} · ${COACH_VIDEOS[2].length}`)).toBeTruthy();
  });

  it('starts the playlist from video 1 with Play all', async () => {
    await open('coach', '/video-tutorials');
    // Each of a coach's groups is a playlist; the coaches' one is listed last.
    await fireEvent.press(screen.getAllByText('Play all, from video 1').at(-1)!);
    await settle();
    expect(player().source).toBe(videoUrl(COACH_VIDEOS[0]));
    expect(screen.getByText(`Video 1 of ${COACH_VIDEOS.length} · ${COACH_VIDEOS[0].length}`)).toBeTruthy();
  });

  it('moves through the playlist one by one with Next and Previous', async () => {
    await open('coach', `/video-tutorials/play?group=coaches&file=${COACH_VIDEOS[0].file}`);
    await fireEvent.press(screen.getByText('Next'));
    await settle();
    expect(player().replaceAsync).toHaveBeenLastCalledWith(videoUrl(COACH_VIDEOS[1]));
    expect(screen.getByText(`Video 2 of ${COACH_VIDEOS.length} · ${COACH_VIDEOS[1].length}`)).toBeTruthy();
    await fireEvent.press(screen.getByText('Previous'));
    await settle();
    expect(player().replaceAsync).toHaveBeenLastCalledWith(videoUrl(COACH_VIDEOS[0]));
    expect(screen.getByText(`Video 1 of ${COACH_VIDEOS.length} · ${COACH_VIDEOS[0].length}`)).toBeTruthy();
  });

  it('plays the next video on its own when one ends, and counts it as watched', async () => {
    await open('coach', `/video-tutorials/play?group=coaches&file=${COACH_VIDEOS[0].file}`);
    expect(screen.getByText(`Up next: ${COACH_VIDEOS[1].title}. It starts when this one ends.`)).toBeTruthy();
    const plays = player().play.mock.calls.length;
    await act(async () => player().emit('playToEnd'));
    await settle();
    expect(player().replaceAsync).toHaveBeenLastCalledWith(videoUrl(COACH_VIDEOS[1]));
    expect(player().play.mock.calls.length).toBeGreaterThan(plays);
    expect(screen.getByLabelText(`1. ${COACH_VIDEOS[0].title}, watched`)).toBeTruthy();
    expect(screen.getByLabelText(`2. ${COACH_VIDEOS[1].title}, playing now`)).toBeTruthy();
  });

  it('stops at the end of the playlist, with Next off', async () => {
    const last = COACH_VIDEOS[COACH_VIDEOS.length - 1];
    await open('coach', `/video-tutorials/play?group=coaches&file=${last.file}`);
    expect(screen.queryByText(/^Up next/)).toBeNull();
    await act(async () => player().emit('playToEnd'));
    await settle();
    expect(player().replaceAsync).not.toHaveBeenCalled();
    expect(screen.getByLabelText(`${COACH_VIDEOS.length}. ${last.title}, playing now`)).toBeTruthy();
  });

  it('jumps to any video in the playlist', async () => {
    await open('coach', `/video-tutorials/play?group=coaches&file=${COACH_VIDEOS[0].file}`);
    await fireEvent.press(screen.getByLabelText(`5. ${COACH_VIDEOS[4].title}`));
    await settle();
    expect(player().replaceAsync).toHaveBeenLastCalledWith(videoUrl(COACH_VIDEOS[4]));
  });

  it('remembers where they got to, and picks up there with Continue', async () => {
    await open('coach', `/video-tutorials/play?group=coaches&file=${COACH_VIDEOS[0].file}`);
    await act(async () => player().emit('playToEnd'));
    await settle();
    // Back on the list, opened afresh: one watched, and Continue goes to video 2.
    await open('coach', '/video-tutorials');
    expect(screen.getByText(`Continue: ${COACH_VIDEOS[1].title}`)).toBeTruthy();
    expect(screen.getByText(`${COACH_VIDEOS.length} videos, 1 watched`)).toBeTruthy();
    await fireEvent.press(screen.getByText(`Continue: ${COACH_VIDEOS[1].title}`));
    await settle();
    expect(player().source).toBe(videoUrl(COACH_VIDEOS[1]));
  });

  it('keeps one member’s place apart from another’s on the same phone', async () => {
    await open('coach', `/video-tutorials/play?group=coaches&file=${COACH_VIDEOS[0].file}`);
    await act(async () => player().emit('playToEnd'));
    await settle();
    resetVideoProgress();
    await open('coachGuardian', '/video-tutorials');
    expect(screen.getAllByText('Play all, from video 1').length).toBeGreaterThan(0);
    expect(screen.queryByText(/Continue: /)).toBeNull();
  });

  it('offers the browser when a video won’t play', async () => {
    await open('coach', `/video-tutorials/play?group=coaches&file=${COACH_VIDEOS[0].file}`);
    await act(async () => player().emit('statusChange', { status: 'error' }));
    await settle();
    expect(screen.getByText('Couldn’t play this video. Check your connection and try again.')).toBeTruthy();
    await fireEvent.press(screen.getByText('Open it in your browser instead'));
    expect(openURL).toHaveBeenCalledWith(videoUrl(COACH_VIDEOS[0]));
  });

  it('can’t open a group that isn’t theirs from a link', async () => {
    await open('coach', '/video-tutorials/play?group=physios');
    expect(screen.queryByTestId('video-player')).toBeNull();
    expect(screen.getByText('This video isn’t available. Go back to Video tutorials to choose another.')).toBeTruthy();
  });
});

it('plays a single video with no playlist around it', async () => {
  // The one group with a single video: the short injury video for athletes and parents.
  const short = VIDEO_TUTORIALS.find((video) => video.audience === 'athletesAndParents')!;
  await open('athlete', `/video-tutorials/play?group=athletesAndParents&file=${short.file}`);
  expect(player().source).toBe(videoUrl(short));
  expect(screen.queryByText('Next')).toBeNull();
  expect(screen.queryByText('In this playlist')).toBeNull();
});

it('opens an admin’s folded group as a playlist, at video 1', async () => {
  await open('admin', '/video-tutorials');
  await fireEvent.press(screen.getByText('For physios'));
  await settle();
  expect(screen).toHavePathname('/video-tutorials/play');
  const physio = VIDEO_TUTORIALS.filter((video) => video.audience === 'physios');
  expect(player().source).toBe(videoUrl(physio[0]));
  expect(screen.getByText('In this playlist')).toBeTruthy();
});
