import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';

import { ClubDefaults, DefaultLogo } from '@/constants/club';
import { Colors, contrastRatio, isHexColour, makeColors, type Palette } from '@/constants/theme';
import { useClubChoice } from '@/lib/club-choice';
import { clubProfileCacheKey } from '@/lib/club-logos';
import { DEFAULT_CLUB_TIME_ZONE, setClubTimeZone } from '@/lib/club-time';
import { supabase } from '@/lib/supabase';

/** Features an admin can turn on and off for the club. */
export const FEATURES = [
  { key: 'messages', label: 'Messages', detail: 'Group messages with read receipts' },
  {
    key: 'chatGroups',
    label: 'Chat groups',
    detail:
      'Groups in Messages where adults talk back and forth: automatic ones for each squad’s and team’s coaches, managers, captains and physios, whole squad and team groups admins turn on, and groups admins set up. Members under 18 post only in their own squad’s or team’s groups while a coach is in them, with parents copied.',
    offByDefault: true,
  },
  {
    key: 'pictureEmojiUnder18',
    label: 'Emoji pictures for under 18s',
    detail:
      'Members 18 and over can always pick an emoji from a set list as their picture, shown beside their name on Today and in Messages. Turn this on to let members under 18 pick one too. No photos, and tapping a picture opens nothing. Parents and guardians count as adults.',
    offByDefault: true,
  },
  { key: 'calendar', label: 'Calendar', detail: 'Club, squad and team calendars and fixtures' },
  {
    key: 'teamEvents',
    label: 'Squad and team events',
    detail:
      'Coaches and managers add events for their own squads and teams in the app, beside the calendars admins add (needs Calendar)',
    offByDefault: true,
  },
  {
    key: 'dailyStreaks',
    label: 'Daily streaks',
    detail:
      'Members can make one of their own tasks come back on the days they choose, and see the streak they build by ticking it off. Only the member sees it, a child’s included: no leaderboards, sharing or notifications.',
    offByDefault: true,
  },
  { key: 'checkIns', label: 'Daily check-ins', detail: 'Athletes’ wellbeing check-ins and trends' },
  {
    key: 'trainingLoad',
    label: 'Training load flags',
    detail:
      'Prompts for coaches from the sessions athletes log, each with its published source (needs Daily check-ins)',
    offByDefault: true,
  },
  { key: 'injuries', label: 'Injuries', detail: 'Injury reports, medical documents and clearances' },
  {
    key: 'rehabExercises',
    label: 'Rehab exercises',
    detail:
      'Physios set exercises on an injury for the athlete to tick off each day, and families can add an outside physio’s. Only the athlete, a child’s parents and their physios see them (needs Injuries)',
    offByDefault: true,
  },
  { key: 'attendance', label: 'Attendance', detail: 'Coaches take attendance at sessions' },
  {
    key: 'sessionPlans',
    label: 'Session plans',
    detail: 'Coaches keep and share a plan for each training session',
  },
  {
    key: 'surveys',
    label: 'Surveys',
    detail: 'Anonymous or named surveys from the committee, coaches and managers, and polls from captains',
  },
  {
    key: 'captainPolls',
    label: 'Captains’ polls',
    detail: 'Captains and vice captains send polls with choices to their own team (needs Surveys)',
  },
  { key: 'awards', label: 'Awards', detail: 'Award votes and results' },
  {
    key: 'milestones',
    label: 'Milestones',
    detail:
      'A wall celebrating members’ milestones, such as 50 games, years with the club, and adults’ club records and goals reached. HQ suggests them and an admin approves each one. A child’s shows only with a parent’s yes, by first name and last initial.',
    offByDefault: true,
  },
  {
    key: 'fitnessTests',
    label: 'Tests and records',
    detail:
      'Fitness and strength tests, such as the yo-yo, Bronco, time trials and lifts. Coaches record results and set each athlete goals; athletes and a child’s parents see their own goals and personal bests. Nothing is ranked. Lifts take a ratio for body weight, never a body weight, and under 18s have no lifts.',
    offByDefault: true,
  },
  {
    key: 'clubRecords',
    label: 'Club records',
    detail:
      'One open club record for each test, kept like an honour board: the best result a coach recorded for an adult, by initial and surname. Lifts have the heaviest and the best for body weight, never showing a body weight. Under 18s are never on the records and never see them (needs Tests and records).',
    offByDefault: true,
  },
  {
    key: 'liveStreams',
    label: 'Live streams',
    detail:
      'Games streamed with FirstPass Studio. Parents of athletes under 18 choose whether streams name their child with their own stats.',
  },
  { key: 'goals', label: 'Game goals', detail: 'Athletes’ goals and reflections for PlayHQ games' },
  {
    key: 'gameDayCard',
    label: 'Game day card',
    detail:
      'On the day of a PlayHQ game, Today leads with it for the team, its athletes’ parents and its staff: a countdown, where to be, what to wear and a line from a coach, then the score and the team goal outcomes (needs Calendar)',
    offByDefault: true,
  },
  {
    key: 'celebrations',
    label: 'Celebration cards',
    detail:
      'Christmas, New Year and birthday cards at the top of Today, swiped through with the game day card. Members see their own birthday, and verified parents their own child’s, with a notification at 9 am. Nobody is told anyone else’s birthday or age.',
    offByDefault: true,
  },
  {
    key: 'integrity',
    label: 'Integrity training',
    detail: 'Sports Integrity Australia courses and certificates',
  },
  {
    key: 'kpis',
    label: 'Season KPIs',
    detail: 'KPIs and OKRs for coaches, managers and athletes, with season reviews',
    offByDefault: true,
  },
  {
    key: 'communityHours',
    label: 'Community hours',
    detail:
      'A target of community hours for each athlete each season, with extra hours for chosen athletes. Athletes log their hours, a parent logs for a child under 18, and the committee approves them.',
    offByDefault: true,
  },
  {
    key: 'tours',
    label: 'Tours',
    detail:
      'Rosters for touring teams. An admin sets up a tour from the Club tab; each team’s managers add tasks such as meals, give each day to someone in the team, and skip a day when plans change. The person accepts it and marks it done. Parents of under 18s see their child’s tasks.',
    offByDefault: true,
  },
  {
    key: 'playingUp',
    label: 'Playing up',
    detail:
      'Bring an athlete into a higher team for one PlayHQ game. Each competition lists the moves it allows and how many games before the athlete must move up; HQ counts games played and warns at the limit.',
    offByDefault: true,
  },
  {
    key: 'registers',
    label: 'Policy and conflict registers',
    detail: 'Policy review dates and owners, and conflict-of-interest declarations each season',
    offByDefault: true,
  },
  {
    key: 'selectionAssessments',
    label: 'Selections',
    detail:
      'Selectors build each athlete’s assessment over a selection round, against the club’s own criteria. Admins get an audit report, not the assessments.',
    offByDefault: true,
  },
] as const;

/** Whether a feature starts off until an admin turns it on. */
export function offByDefault(feature: (typeof FEATURES)[number]) {
  return 'offByDefault' in feature && feature.offByDefault;
}

export type FeatureKey = (typeof FEATURES)[number]['key'];
export type Features = Record<FeatureKey, boolean>;

/**
 * Reactions in chat groups, a part of Chat groups with its own two switches
 * (stored with the features, like squads, and never pilot-only): reactions
 * on, and whether they also work in groups with a member under 18 in them.
 * Both start off, so a group with a child in it has no reactions until an
 * admin chooses otherwise.
 */
export type ChatReactionSettings = {
  on: boolean;
  under18: boolean;
};

export const NO_CHAT_REACTIONS: ChatReactionSettings = { on: false, under18: false };

/** The roles an admin can give community hours to (docs/specs/community-hours.md, CH-22). */
export type CommunityHoursRole = 'athlete' | 'coach' | 'manager';

/**
 * Who community hours apply to, as the club's settings carry them: athletes
 * only until an admin chooses, and on a database from before CH-22.
 */
export function communityHoursRolesOf(features: unknown): CommunityHoursRole[] {
  const saved = (features as { communityHoursRoles?: unknown } | null | undefined)
    ?.communityHoursRoles;
  const roles = Array.isArray(saved)
    ? (['athlete', 'coach', 'manager'] as const).filter((r) => saved.includes(r))
    : [];
  return roles.length > 0 ? [...roles] : ['athlete'];
}

/** The club's settings as saved by an admin. Empty values use the build's defaults. */
export type ClubProfile = {
  club_name: string | null;
  short_name: string | null;
  background_colour: string | null;
  text_colour: string | null;
  hero_colour: string | null;
  logo_path: string | null;
  features: Partial<Record<string, boolean>>;
  updated_at: string | null;
  /** The club's time zone, such as "Australia/Perth". Missing from settings saved by older versions. */
  timezone?: string | null;
};

type ClubState = {
  /** False until the settings saved on this device have loaded. */
  ready: boolean;
  profile: ClubProfile | null;
  name: string;
  shortName: string;
  colors: Palette;
  logo: number | { uri: string };
  /** True once an admin has uploaded the club's own logo. */
  hasLogo: boolean;
  features: Features;
  /** Whether members join a squad before teams are named from it. */
  squads: boolean;
  /** Reactions in chat groups, and whether they work in groups with under 18s. */
  chatReactions: ChatReactionSettings;
  /** Who community hours apply to: athletes only until an admin chooses (CH-22). */
  communityHoursRoles: CommunityHoursRole[];
  /** The club's time zone, such as "Australia/Perth": the zone "today" is worked out in. */
  timeZone: string;
  /**
   * Reads the club's settings again. True when they were read (a club still on
   * the built-in look reads as no settings); false when the read failed, so
   * what's on screen may be out of date or the build's defaults.
   */
  reload: () => Promise<boolean>;
};

const ClubContext = createContext<ClubState | null>(null);

// AsyncStorage is unavailable during static web rendering.
const canCache = Platform.OS !== 'web' || typeof window !== 'undefined';

export function logoUrl(path: string) {
  return supabase.storage.from('club-branding').getPublicUrl(path).data.publicUrl;
}

function isDark(background: string) {
  return contrastRatio(background, '#FFFFFF') >= contrastRatio(background, '#000000');
}

/** The FirstPass mark that stands in for a club logo on this background. */
export function defaultLogo(background: string) {
  return isDark(background) ? DefaultLogo.onDark : DefaultLogo.onLight;
}

/** Turns saved settings into what screens use, falling back to the defaults. */
export function resolveClub(profile: ClubProfile | null) {
  const colour = (value: string | null | undefined, fallback: string) =>
    value && isHexColour(value) ? value.toUpperCase() : fallback;
  const colors = makeColors({
    background: colour(profile?.background_colour, ClubDefaults.background),
    text: colour(profile?.text_colour, ClubDefaults.text),
    hero: colour(profile?.hero_colour, ClubDefaults.hero),
  });
  return {
    name: profile?.club_name || ClubDefaults.name,
    shortName: profile?.short_name || ClubDefaults.shortName,
    colors,
    logo: profile?.logo_path ? { uri: logoUrl(profile.logo_path) } : defaultLogo(colors.background),
    hasLogo: !!profile?.logo_path,
    // Newer features that change how the club works start off; the rest start on.
    features: Object.fromEntries(
      FEATURES.map((f) => [
        f.key,
        offByDefault(f) ? profile?.features?.[f.key] === true : profile?.features?.[f.key] !== false,
      ]),
    ) as Features,
    // Stored with the features, but it shapes the club rather than adding a screen.
    squads: profile?.features?.squads !== false,
    chatReactions: {
      on: profile?.features?.chatReactions === true,
      under18: profile?.features?.chatReactionsUnder18 === true,
    },
    communityHoursRoles: communityHoursRolesOf(profile?.features),
    timeZone: profile?.timezone || DEFAULT_CLUB_TIME_ZONE,
  };
}

/** The club's settings, or `ok: false` when they couldn't be read. */
async function fetchClubProfile(): Promise<{ ok: boolean; row: ClubProfile | null }> {
  try {
    const { data, error } = await supabase.rpc('club_profile');
    if (error || !Array.isArray(data)) return { ok: false, row: null };
    return { ok: true, row: ((data as ClubProfile[])[0] ?? null) as ClubProfile | null };
  } catch {
    return { ok: false, row: null };
  }
}

/**
 * The club's name, colours, logo and features. Signed-out screens use what
 * this device saw last time (or the build's defaults); once a member signs
 * in, the latest settings load and are saved for next time.
 */
export function ClubProvider({ signedIn, children }: { signedIn: boolean; children: ReactNode }) {
  const { club } = useClubChoice();
  // Before a club is picked there's nothing saved to show: the build's defaults.
  const cacheKey = club ? clubProfileCacheKey(club.code) : null;
  const [ready, setReady] = useState(!canCache || !cacheKey);
  const [profile, setProfile] = useState<ClubProfile | null>(null);

  useEffect(() => {
    if (!canCache || !cacheKey) return;
    AsyncStorage.getItem(cacheKey)
      .then((saved) => {
        if (!saved) return;
        setProfile((current) => {
          if (current) return current;
          const row = JSON.parse(saved) as ClubProfile;
          setClubTimeZone(row.timezone);
          return row;
        });
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, [cacheKey]);

  const save = useCallback(
    (row: ClubProfile | null) => {
      if (!row) return;
      // Before the screens render with it, so "today" is the club's day.
      setClubTimeZone(row.timezone);
      setProfile(row);
      if (canCache && cacheKey) {
        AsyncStorage.setItem(cacheKey, JSON.stringify(row)).catch(() => {});
      }
    },
    [cacheKey],
  );

  const reload = useCallback(
    () =>
      fetchClubProfile().then(({ ok, row }) => {
        save(row);
        return ok;
      }),
    [save],
  );

  useEffect(() => {
    if (signedIn) fetchClubProfile().then(({ row }) => save(row));
  }, [signedIn, save]);

  const value = useMemo(
    () => ({ ready, profile, reload, ...resolveClub(profile) }),
    [ready, profile, reload],
  );

  return <ClubContext value={value}>{children}</ClubContext>;
}

export function useClub() {
  const club = use(ClubContext);
  if (!club) throw new Error('useClub must be used inside ClubProvider');
  return club;
}

/** Whether the club has a feature turned on. */
export function useFeature(key: FeatureKey) {
  return useClub().features[key];
}

/** Whether the club uses squads, or selects straight into teams. */
export function useSquads() {
  return useClub().squads;
}

/**
 * Whether reactions are on in chat groups (Messages and Chat groups on too).
 * Each group still says whether they work in it: chat_group_reaction_status.
 */
export function useChatReactionsOn() {
  const club = useClub();
  return club.features.messages && club.features.chatGroups && club.chatReactions.on;
}

/** The club's palette, or the build's default outside ClubProvider. */
export function useClubColors(): Palette {
  return use(ClubContext)?.colors ?? Colors;
}
