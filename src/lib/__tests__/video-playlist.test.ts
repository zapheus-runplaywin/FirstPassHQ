/**
 * Video tutorials as playlists (src/lib/video-playlist.ts; DOC-11): which
 * groups a member sees open, where a playlist picks up, and what a group row
 * says about where they're up to.
 */
import {
  isOwnAudience,
  nextIndex,
  NO_PROGRESS,
  progressLine,
  resumeIndex,
  splitGroups,
  type VideoProgress,
} from '@/lib/video-playlist';
import type { VideoGroup, VideoTutorial } from '@/lib/videos';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const video = (file: string): VideoTutorial => ({
  file,
  title: file,
  detail: `About ${file}.`,
  length: '2 minutes',
  audience: 'coaches',
});
const VIDEOS = ['one', 'two', 'three', 'four'].map(video);
const group = (audience: VideoGroup['audience'], videos = VIDEOS): VideoGroup => ({
  audience,
  title: audience,
  videos,
});
const progress = (watched: string[], last?: string): VideoProgress => ({
  watched,
  last: last ? { coaches: last } : {},
});

describe('isOwnAudience', () => {
  it('counts For everyone as everyone’s own', () => {
    expect(isOwnAudience('everyone', [], [])).toBe(true);
  });

  it('counts a role’s group as the member’s own only when they hold the role', () => {
    expect(isOwnAudience('coaches', ['coach'], [])).toBe(true);
    expect(isOwnAudience('coaches', ['admin'], [])).toBe(false);
    expect(isOwnAudience('guardians', ['admin', 'guardian'], [])).toBe(true);
  });

  it('counts a title’s group as the member’s own only when they hold the title', () => {
    expect(isOwnAudience('captains', ['athlete'], ['captain'])).toBe(true);
    expect(isOwnAudience('captains', ['athlete'], [])).toBe(false);
    expect(isOwnAudience('childSafetyOfficers', ['admin'], ['child_safety_officer'])).toBe(true);
  });
});

describe('splitGroups', () => {
  it('keeps an admin’s own groups open and folds the rest, in order', () => {
    const groups = [group('everyone'), group('coaches'), group('athletes'), group('guardians')];
    const { open, folded } = splitGroups(groups, ['admin', 'guardian'], []);
    expect(open.map((g) => g.audience)).toEqual(['everyone', 'guardians']);
    expect(folded.map((g) => g.audience)).toEqual(['coaches', 'athletes']);
  });

  it('folds nothing for a member, whose groups are all their own', () => {
    const { folded } = splitGroups([group('everyone'), group('coaches')], ['coach'], []);
    expect(folded).toEqual([]);
  });
});

describe('resumeIndex', () => {
  it('starts at video 1 when nothing has been played', () => {
    expect(resumeIndex(VIDEOS, NO_PROGRESS, 'coaches')).toBe(0);
  });

  it('goes back to the video they were on, if they didn’t finish it', () => {
    expect(resumeIndex(VIDEOS, progress(['one'], 'three'), 'coaches')).toBe(2);
  });

  it('goes on to the next one not watched, once the last one played was finished', () => {
    expect(resumeIndex(VIDEOS, progress(['one', 'two', 'three'], 'two'), 'coaches')).toBe(3);
  });

  it('wraps round to the first one not watched', () => {
    expect(resumeIndex(VIDEOS, progress(['two', 'three', 'four'], 'four'), 'coaches')).toBe(0);
  });

  it('starts again from video 1 once everything is watched', () => {
    expect(resumeIndex(VIDEOS, progress(['one', 'two', 'three', 'four'], 'four'), 'coaches')).toBe(0);
  });

  it('ignores a place in a video that’s no longer in the group', () => {
    expect(resumeIndex(VIDEOS, progress([], 'gone'), 'coaches')).toBe(0);
  });
});

describe('progressLine', () => {
  it('says how many videos, and how many are watched', () => {
    expect(progressLine(group('coaches'), NO_PROGRESS)).toBe('4 videos');
    expect(progressLine(group('coaches'), progress(['one']))).toBe('4 videos, 1 watched');
    expect(progressLine(group('coaches'), progress(['one', 'two', 'three', 'four']))).toBe(
      '4 videos, all watched',
    );
    expect(progressLine(group('coaches', [video('one')]), NO_PROGRESS)).toBe('1 video');
  });
});

describe('nextIndex', () => {
  it('moves on one, and stops at the end', () => {
    expect(nextIndex(0, VIDEOS)).toBe(1);
    expect(nextIndex(3, VIDEOS)).toBeNull();
  });
});
