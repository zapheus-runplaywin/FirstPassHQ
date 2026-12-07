import type { AppRole } from '@/lib/types';

/**
 * Where the video tutorials are published: the "Publish guides" workflow puts
 * every video in docs/videos/ here, beside the user guides, under the same
 * name (scripts/build-guides-site.py; docs/specs/docs-and-pdfs.md, DOC-10).
 * Each is an MP4 the phone's browser plays as it downloads.
 */
export const VIDEOS_URL = 'https://zapheus-runplaywin.github.io/FirstPassHQ/videos';

/**
 * Who a video is for, in the order the list shows them. A member sees an
 * audience's videos when they hold one of its roles; `roles` left out is
 * everyone. Admins see every audience.
 */
export type VideoAudience = 'everyone' | 'coaches';

export const VIDEO_AUDIENCES: Record<VideoAudience, { title: string; roles?: AppRole[] }> = {
  everyone: { title: 'For everyone' },
  coaches: { title: 'For coaches', roles: ['coach'] },
};

export type VideoTutorial = {
  /** Its file in docs/videos/, without ".mp4". Never renamed: the app links to it. */
  file: string;
  /** The card's name. */
  title: string;
  /** One line on what it walks through. */
  detail: string;
  /** How long it runs, as the card says it, such as "6½ minutes". */
  length: string;
  audience: VideoAudience;
};

/**
 * The video tutorials, each walking through one process from start to finish
 * with made-up people only, listed in this order within their audience. To
 * add one, put its MP4 in docs/videos/ and add a line here;
 * scripts/test-build-guides-site.py checks the two match.
 */
export const VIDEO_TUTORIALS: VideoTutorial[] = [
  {
    file: 'injury-process-explainer',
    title: 'Reporting an injury, through to clearance',
    detail:
      'How an injury is reported, confirmed by the physio, followed by the coach and cleared to play.',
    length: '6½ minutes',
    audience: 'everyone',
  },
];

/** The address of a video: the MP4 itself, which the phone's browser plays. */
export function videoUrl(video: VideoTutorial): string {
  return `${VIDEOS_URL}/${video.file}.mp4`;
}

export type VideoGroup = { audience: VideoAudience; title: string; videos: VideoTutorial[] };

/**
 * The videos a member is offered, grouped by who they're for. Admins always
 * see every one, so they can watch them before the club does. Anyone else
 * sees them only once an admin turns on Video tutorials in Club features, and
 * then only the groups for a role they hold. Empty groups are left out.
 */
export function videosFor(
  roles: AppRole[],
  { admin, on }: { admin: boolean; on: boolean },
  videos: VideoTutorial[] = VIDEO_TUTORIALS,
): VideoGroup[] {
  if (!admin && !on) return [];
  return (Object.keys(VIDEO_AUDIENCES) as VideoAudience[])
    .filter((audience) => {
      const who = VIDEO_AUDIENCES[audience];
      return admin || !who.roles || who.roles.some((role) => roles.includes(role));
    })
    .map((audience) => ({
      audience,
      title: VIDEO_AUDIENCES[audience].title,
      videos: videos.filter((video) => video.audience === audience),
    }))
    .filter((group) => group.videos.length > 0);
}

/** How many videos a member is offered. */
export function videoCount(groups: VideoGroup[]): number {
  return groups.reduce((count, group) => count + group.videos.length, 0);
}

/** What the Video tutorials card says: how many, and who sees them while they're off. */
export function videosDetail(count: number, on: boolean): string {
  const what =
    count === 1
      ? 'A short video that walks through how something is done, step by step.'
      : `${count} short videos that walk through how things are done, step by step.`;
  return on ? what : `${what} Only admins see them until Video tutorials is turned on.`;
}

/** Every video's file name, for the test that keeps them in step with docs/videos. */
export const VIDEO_FILES = VIDEO_TUTORIALS.map((video) => video.file);
