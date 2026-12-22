/**
 * Setting up a new club, as a list in the order it's best done
 * (src/app/admin/setup.tsx): what each step is, why it matters, the screen
 * that does it, and whether the club has done it yet, worked out from what
 * the club already holds. Nothing here changes anything or decides who may
 * do what: each step opens a screen an admin already has.
 */
import type { Href } from 'expo-router';

/** What the list reads about the club to tick its steps. */
export type SetupFacts = {
  /** The club's own name has been saved. */
  hasName: boolean;
  /** The club's own logo has been uploaded. */
  hasLogo: boolean;
  /** A time zone has been saved for the club. */
  hasTimeZone: boolean;
  /** An admin has chosen the month the season starts: until then it's May. */
  hasSeasonStart: boolean;
  /** The club's settings have been saved at least once, features included. */
  settingsSaved: boolean;
  /** New members need the club password to ask to join. */
  hasPassword: boolean;
  /** Squads and teams in the current season. */
  groups: number;
  hasChildSafetyOfficer: boolean;
  hasComplaintsManager: boolean;
  hasGoverningBody: boolean;
  /** Approved admins. */
  admins: number;
  /** Approved members who aren't admins, and people waiting to be approved. */
  others: number;
};

export type SetupStepKey =
  | 'brand'
  | 'options'
  | 'features'
  | 'password'
  | 'groups'
  | 'safeguarding'
  | 'second-admin'
  | 'invite';

export type SetupStep = {
  key: SetupStepKey;
  title: string;
  /** What it is and why it's worth doing now, in a line or two. */
  detail: string;
  href: Href;
  done: boolean;
  /** What is still missing, when part of it is done; shown in place of "To do". */
  missing: string | null;
};

const list = (items: string[]) =>
  items.length <= 1 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;

/**
 * The steps, in order: how the club looks and works, who can ask to join,
 * where members go, who looks after children's safety, then letting people
 * in. `squads` is whether the club uses squads, which names one step.
 */
export function clubSetupSteps(facts: SetupFacts, squads: boolean): SetupStep[] {
  const look = [!facts.hasName && 'the club’s name', !facts.hasLogo && 'its logo'].filter(
    (x): x is string => !!x,
  );
  const posts = [
    !facts.hasChildSafetyOfficer && 'a Child Safety Officer',
    !facts.hasComplaintsManager && 'a Complaints Manager',
    !facts.hasGoverningBody && 'the governing body',
  ].filter((x): x is string => !!x);
  const groupWord = squads ? 'squads and teams' : 'teams';
  return [
    {
      key: 'brand',
      title: 'Name, logo and colours',
      detail: 'What members see on every screen, so they know they’re in the right club.',
      href: '/admin/club/brand',
      done: look.length === 0,
      missing: look.length > 0 && look.length < 2 ? `Still to add: ${list(look)}` : null,
    },
    {
      key: 'options',
      title: 'Time zone and season start',
      detail:
        'The club’s “today” goes by its time zone, which starts as Perth. Reports on “this season” count from the month it starts.',
      href: '/admin/club/options',
      done: facts.hasTimeZone && facts.hasSeasonStart,
      missing: null,
    },
    {
      key: 'features',
      title: 'Features to start with',
      detail: 'Turn off what you won’t use yet, so members see a simpler app. You can turn each on later.',
      href: '/admin/club/features',
      done: facts.settingsSaved,
      missing: null,
    },
    {
      key: 'password',
      title: 'Club password',
      detail: 'A password new members type when they ask to join, so only people you’ve told can ask.',
      href: '/admin/club-password',
      done: facts.hasPassword,
      missing: null,
    },
    {
      key: 'groups',
      title: squads ? 'Squads and teams' : 'Teams',
      detail: `Add this season’s ${groupWord} first: people choose one when they ask to join, and coaches only see their own.`,
      href: '/admin/squads',
      done: facts.groups > 0,
      missing: null,
    },
    {
      key: 'safeguarding',
      title: 'Safeguarding contacts',
      detail:
        'Who members go to about a child’s safety, and the governing body the club reports to. Every member sees them.',
      href: '/admin/safeguarding',
      done: posts.length === 0,
      missing: posts.length > 0 && posts.length < 3 ? `Still to name: ${list(posts)}` : null,
    },
    {
      key: 'second-admin',
      title: 'A second admin',
      detail:
        'Nobody checks their own Working With Children Check or approves their own requests, so a club needs two admins. Approve them as a member, then add Admin on their page.',
      href: '/admin',
      done: facts.admins >= 2,
      missing: null,
    },
    {
      key: 'invite',
      title: 'Invite members',
      detail: 'Share the QR code or link with coaches and managers first, then athletes and parents.',
      href: '/admin/invite',
      done: facts.others > 0,
      missing: null,
    },
  ];
}

/** How far along the list is, and the first step still to do (null when all are done). */
export function setupProgress(steps: SetupStep[]) {
  const done = steps.filter((s) => s.done).length;
  return { done, total: steps.length, next: steps.find((s) => !s.done) ?? null };
}

/** The list's progress in a line, such as "3 of 8 done. Next: Club password". */
export function setupSummary(steps: SetupStep[]) {
  const { done, total, next } = setupProgress(steps);
  return next ? `${done} of ${total} done. Next: ${next.title}` : `All ${total} done`;
}
