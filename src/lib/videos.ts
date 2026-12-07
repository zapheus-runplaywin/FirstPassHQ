import type { FeatureKey } from '@/lib/club';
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
  /**
   * The club features the video shows. It's offered only while every one of
   * them is on, to admins too (Matt, 7 December 2026: "Only show these videos
   * where the club has turned on the feature").
   */
  features?: FeatureKey[];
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
    features: ['injuries'],
  },
  {
    file: 'coach-01-your-team-after-selections',
    title: 'Your team after selections',
    detail: 'What changes once your final team is named, and how Today and the Team tab help you run it.',
    length: '2 minutes',
    audience: 'coaches',
  },
  {
    file: 'coach-02-adding-team-events',
    title: 'Adding team events',
    detail: 'Adding training and games to the calendar, repeating them every week, and changing or cancelling them.',
    length: '2½ minutes',
    audience: 'coaches',
    features: ['calendar', 'teamEvents'],
  },
  {
    file: 'coach-03-taking-attendance',
    title: 'Taking attendance',
    detail: 'Marking who came, with reported absences and injured athletes already shown.',
    length: '2 minutes',
    audience: 'coaches',
    features: ['attendance'],
  },
  {
    file: 'coach-04-absences-and-attendance-records',
    title: 'Absences and attendance records',
    detail: 'Reviewing new or changed absences, seeing who is away soon, and each athlete’s attendance.',
    length: '1½ minutes',
    audience: 'coaches',
    features: ['attendance'],
  },
  {
    file: 'coach-05-session-plans',
    title: 'Session plans',
    detail: 'Writing a plan for a session, adding a photo of the whiteboard, and sharing it.',
    length: '2 minutes',
    audience: 'coaches',
    features: ['sessionPlans'],
  },
  {
    file: 'coach-06-check-ins',
    title: 'Athletes’ check-ins',
    detail: 'Seeing who needs a chat after their daily check-in, and how the team is tracking.',
    length: '1½ minutes',
    audience: 'coaches',
    features: ['checkIns'],
  },
  {
    file: 'coach-07-training-load',
    title: 'Training load',
    detail: 'What a training load flag means, why it shows, and closing it once you’ve talked.',
    length: '2 minutes',
    audience: 'coaches',
    features: ['checkIns', 'trainingLoad'],
  },
  {
    file: 'coach-08-messages',
    title: 'Messages',
    detail: 'Sending a message to your team, seeing who has read it, and asking a quick question.',
    length: '2 minutes',
    audience: 'coaches',
    features: ['messages'],
  },
  {
    file: 'coach-09-chat-groups',
    title: 'Chat groups',
    detail: 'Your team’s chat groups, hiding a post, and the rules for members under 18.',
    length: '2 minutes',
    audience: 'coaches',
    features: ['messages', 'chatGroups'],
  },
  {
    file: 'coach-10-surveys-and-polls',
    title: 'Surveys and polls',
    detail: 'Sending your team a survey or quick poll, and reading the results.',
    length: '1½ minutes',
    audience: 'coaches',
    features: ['surveys'],
  },
  {
    file: 'coach-11-choosing-captains',
    title: 'Choosing captains',
    detail: 'Choosing your team’s captains and vice captains, and what they can then do.',
    length: '1½ minutes',
    audience: 'coaches',
  },
  {
    file: 'coach-12-game-goals',
    title: 'Game goals',
    detail: 'Setting goals with each athlete and the whole team, and reviewing them after the game.',
    length: '1½ minutes',
    audience: 'coaches',
    features: ['goals'],
  },
  {
    file: 'coach-13-match-awards-and-live-stats',
    title: 'Match awards and live stats',
    detail: 'Voting in match awards, and following your team’s games live in FirstPass Vision.',
    length: '1½ minutes',
    audience: 'coaches',
  },
  {
    file: 'coach-14-injuries',
    title: 'Injuries',
    detail: 'Your team’s injuries, logging one at training, and endorsing or sending back a clearance.',
    length: '2 minutes',
    audience: 'coaches',
    features: ['injuries'],
  },
  {
    file: 'coach-15-medical-and-emergency-details',
    title: 'Medical and emergency details',
    detail: 'Finding an athlete’s emergency contacts, allergies and action plan when it matters.',
    length: '1½ minutes',
    audience: 'coaches',
  },
  {
    file: 'coach-16-season-kpis',
    title: 'Season KPIs',
    detail: 'Setting KPIs for athletes and, as head coach, development plans for your assistant coaches.',
    length: '2 minutes',
    audience: 'coaches',
    features: ['kpis'],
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
 * then only the groups for a role they hold, and only the videos whose
 * features the club has on. Empty groups are left out.
 */
export function videosFor(
  roles: AppRole[],
  {
    admin,
    on,
    features,
  }: { admin: boolean; on: boolean; features?: Partial<Record<FeatureKey, boolean>> },
  videos: VideoTutorial[] = VIDEO_TUTORIALS,
): VideoGroup[] {
  if (!admin && !on) return [];
  // A video about a feature the club has off isn't offered, to anyone.
  if (features) videos = videos.filter((video) => (video.features ?? []).every((key) => features[key]));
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
