/**
 * The video tutorials under Help (src/lib/videos.ts; docs/specs/docs-and-pdfs.md,
 * DOC-10): admins always see every one, everyone else only once an admin turns
 * on Video tutorials, and then only the groups for a role they hold.
 */
import type { AppRole } from '@/lib/types';
import {
  VIDEO_AUDIENCES,
  VIDEO_FILES,
  VIDEO_TUTORIALS,
  videoCount,
  videosDetail,
  videosFor,
  videoUrl,
  type VideoTutorial,
} from '@/lib/videos';

const sample = (file: string, audience: VideoTutorial['audience']): VideoTutorial => ({
  file,
  title: file,
  detail: `About ${file}.`,
  length: '2 minutes',
  audience,
});

/** One video for everyone and two for coaches, as the coaches' videos will be. */
const SAMPLE = [
  sample('injuries', 'everyone'),
  sample('attendance', 'coaches'),
  sample('session-plans', 'coaches'),
];

const files = (roles: AppRole[], admin: boolean, on: boolean) =>
  videosFor(roles, { admin, on }, SAMPLE).map((group) => [
    group.title,
    group.videos.map((video) => video.file),
  ]);

const EVERYONE: [string, string[]] = ['For everyone', ['injuries']];
const COACHES: [string, string[]] = ['For coaches', ['attendance', 'session-plans']];

describe('videosFor', () => {
  it('always gives an admin every video, switch on or off', () => {
    expect(files(['admin'], true, false)).toEqual([EVERYONE, COACHES]);
    expect(files(['admin'], true, true)).toEqual([EVERYONE, COACHES]);
  });

  const MEMBERS: AppRole[][] = [
    ['athlete'],
    ['guardian'],
    ['coach'],
    ['manager'],
    ['physio'],
    ['statistician'],
    ['committee'],
    ['guest'],
    ['volunteer'],
    ['coach', 'guardian'],
  ];

  it.each(MEMBERS)('gives a member (%s) nothing while the switch is off', (...roles) => {
    expect(videosFor(roles, { admin: false, on: false }, SAMPLE)).toEqual([]);
  });

  it.each(MEMBERS)('gives a member (%s) the videos for their roles once it is on', (...roles) => {
    expect(files(roles, false, true)).toEqual(
      roles.includes('coach') ? [EVERYONE, COACHES] : [EVERYONE],
    );
  });

  it('holds back the coaches’ videos from managers, committee and parents', () => {
    for (const role of ['manager', 'committee', 'guardian', 'athlete'] as AppRole[]) {
      expect(files([role], false, true)).not.toContainEqual(COACHES);
    }
  });

  it('leaves out a group with no videos in it', () => {
    expect(files(['coach'], false, true)).toEqual([EVERYONE, COACHES]);
    expect(
      videosFor(['coach'], { admin: false, on: true }, [sample('injuries', 'everyone')]).map(
        (group) => group.title,
      ),
    ).toEqual(['For everyone']);
  });

  it('counts the videos across the groups', () => {
    expect(videoCount(videosFor(['admin'], { admin: true, on: false }, SAMPLE))).toBe(3);
    expect(videoCount(videosFor(['athlete'], { admin: false, on: true }, SAMPLE))).toBe(1);
  });
});

describe('the published videos', () => {
  it('starts with the injury reporting and clearance video, for everyone', () => {
    expect(VIDEO_TUTORIALS[0]).toMatchObject({
      file: 'injury-process-explainer',
      title: 'Reporting an injury, through to clearance',
      audience: 'everyone',
    });
  });

  it('has the 16 coaches’ videos in order, one job each, for coaches only (Matt, 7 December 2026)', () => {
    const coaches = VIDEO_TUTORIALS.filter((video) => video.audience === 'coaches');
    expect(coaches).toHaveLength(16);
    expect(coaches.map((video) => video.file.slice(0, 9))).toEqual(
      Array.from({ length: 16 }, (_, i) => `coach-${String(i + 1).padStart(2, '0')}-`),
    );
    expect(coaches[0].title).toBe('Your team after selections');
    const groups = videosFor(['coach'], { admin: false, on: true });
    expect(groups.map((group) => [group.title, group.videos.length])).toEqual([
      ['For everyone', 1],
      ['For coaches', 16],
    ]);
    expect(videosFor(['manager'], { admin: false, on: true }).map((group) => group.title)).toEqual([
      'For everyone',
    ]);
  });

  it('offers a video only while the club has its features on, admins included (Matt, 7 December 2026)', () => {
    const titles = (features: Record<string, boolean>, admin = false) =>
      videosFor(['coach'], { admin, on: true, features })
        .flatMap((group) => group.videos)
        .map((video) => video.title);
    const allOn = Object.fromEntries(
      VIDEO_TUTORIALS.flatMap((video) => video.features ?? []).map((key) => [key, true]),
    );
    expect(titles(allOn)).toHaveLength(17);
    const noKpis = titles({ ...allOn, kpis: false });
    expect(noKpis).not.toContain('Season KPIs');
    expect(noKpis).toHaveLength(16);
    expect(titles({ ...allOn, kpis: false }, true)).not.toContain('Season KPIs');
    // Needs both: chat groups is off, messages on.
    expect(titles({ ...allOn, chatGroups: false })).not.toContain('Chat groups');
    expect(titles({ ...allOn, chatGroups: false })).toContain('Messages');
    // A video about no feature always shows.
    expect(titles({})).toEqual(['Your team after selections', 'Choosing captains', 'Match awards and live stats', 'Medical and emergency details']);
  });

  it('only ever links to the published videos, over https', () => {
    for (const video of VIDEO_TUTORIALS) {
      expect(videoUrl(video)).toBe(
        `https://zapheus-runplaywin.github.io/FirstPassHQ/videos/${video.file}.mp4`,
      );
    }
  });

  it('names every video once, in a form the address can carry', () => {
    expect(new Set(VIDEO_FILES).size).toBe(VIDEO_FILES.length);
    for (const file of VIDEO_FILES) expect(file).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it('gives every video an audience the list knows, a title, a line and a length', () => {
    for (const video of VIDEO_TUTORIALS) {
      expect(Object.keys(VIDEO_AUDIENCES)).toContain(video.audience);
      expect(video.title).not.toBe('');
      expect(video.detail).toMatch(/\.$/);
      expect(video.length).toMatch(/minute/);
    }
  });
});

describe('videosDetail', () => {
  it('says how many there are', () => {
    expect(videosDetail(1, true)).toBe(
      'A short video that walks through how something is done, step by step.',
    );
    expect(videosDetail(17, true)).toBe(
      '17 short videos that walk through how things are done, step by step.',
    );
  });

  it('tells an admin only admins see them while the switch is off', () => {
    expect(videosDetail(1, false)).toMatch(/Only admins see them until Video tutorials is turned on\.$/);
  });
});
