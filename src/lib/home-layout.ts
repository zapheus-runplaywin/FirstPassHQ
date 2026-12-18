/**
 * The shape of the app once someone is in: which tabs they have, which hub
 * (Team, Family or Club) each of their jobs gives them, and where each thing
 * that used to be a card on the one Home screen now lives.
 *
 * Nothing here decides who may see a card. Each card keeps the rule it always
 * had (src/lib/home.tsx works those out); this only decides where a card that
 * is shown goes. A card that fits none of the member's hubs goes to Me, so
 * nothing a member could reach before can go missing.
 */
import type { KpiRelation } from '@/lib/kpis';

/** A hub: a tab named for what the member looks after. */
export type HubName = 'team' | 'family' | 'club';

export const HUBS: HubName[] = ['team', 'family', 'club'];

export const HUB_TITLES: Record<HubName, string> = {
  team: 'Team',
  family: 'Family',
  club: 'Club',
};

/** Where a card can live: a hub, Me, or the top of Today. */
export type Place = HubName | 'me' | 'today';

export type TabName = 'index' | 'calendar' | 'messages' | HubName | 'me';

/**
 * What the member does at the club, worked out from their usable roles and
 * their places in squads and teams (so a paused role counts for nothing).
 */
export type Jobs = {
  /** Plays: holds the athlete role, or is in a squad or team as an athlete. */
  athlete: boolean;
  /** Coaches, manages or is a physio, by role or by a place in a squad or team. */
  staff: boolean;
  /** An approved parent or guardian. */
  guardian: boolean;
  /** On the committee, or an admin. */
  clubOfficer: boolean;
};

/** The hubs a member has, in the order the tab bar shows them. */
export function hubsFor(jobs: Jobs): HubName[] {
  const hubs: HubName[] = [];
  if (jobs.athlete || jobs.staff) hubs.push('team');
  if (jobs.guardian) hubs.push('family');
  if (jobs.clubOfficer) hubs.push('club');
  return hubs;
}

/**
 * The tabs in the bar, left to right: Today, Calendar, Messages, then a
 * button for each hub the member has (Matt, 17 December 2026). Me has no
 * button: the member's name on Today opens it, so
 * even someone with all three hubs has six buttons, which fit the narrowest
 * phone. People with one job to do (waiting for approval, a child waiting for
 * a parent, temporary helpers, Studio on its own) keep a single screen and no
 * bar.
 */
export function tabsFor({
  single,
  calendar,
  messages,
  hubs,
}: {
  /** One focused screen, no tab bar. */
  single: boolean;
  /** The calendar is switched on. */
  calendar: boolean;
  /** Messages are switched on and this member gets them. */
  messages: boolean;
  /** The hubs the member has, in order. */
  hubs: HubName[];
}): TabName[] {
  if (single) return ['index'];
  const tabs: TabName[] = ['index'];
  if (calendar) tabs.push('calendar');
  if (messages) tabs.push('messages');
  tabs.push(...HUBS.filter((hub) => hubs.includes(hub)));
  return tabs;
}

/**
 * How far a label may reach into the padding the bar keeps inside each button
 * (5pt a side), in points: it keeps 1pt clear at each edge.
 */
export const TAB_LABEL_REACH = 4;

/**
 * The size of the bar's labels: 11pt wherever the longest ("Messages", about
 * 5.1 times the font size in Montserrat Bold) fits whole in its button, else
 * down in half points until it does, so six buttons on the narrowest phone
 * (320pt) still show every label whole, at 10pt. Never below 9pt.
 */
export function tabLabelSize(buttons: number, width: number): number {
  const room = width / Math.max(buttons, 1) - 2 * (5 - TAB_LABEL_REACH);
  return Math.max(9, Math.min(11, Math.floor((room / 5.1) * 2) / 2));
}

/** Everything that used to be a card or section on the one Home screen. */
export const HOME_CARDS = [
  'verification',
  'concerns',
  'wwccChecks',
  'dailyCheckIn',
  'checkIns',
  'wellbeingFlags',
  'attendance',
  'myAttendance',
  'injuries',
  'sessionPlans',
  'reports',
  'administration',
  'surveys',
  'awards',
  'milestones',
  'tests',
  'integrity',
  'kpis',
  'communityHours',
  'tours',
  'selectionAssessments',
  'selectionAudits',
  'selection',
  'registers',
  'guardianOf',
  'children',
  'groups',
] as const;

export type HomeCard = (typeof HOME_CARDS)[number];

/** What placing a card depends on, beyond the member's jobs. */
export type PlacementFacts = Jobs & {
  /** May send surveys to a squad, team or the club. */
  canSendSurveys: boolean;
  /** Has surveys of their own to answer, or answered. */
  hasSurveys: boolean;
  /** Has integrity training of their own to complete. */
  hasOwnTraining: boolean;
  /** Whose Season KPIs they can see: their own, a child's, people they set them for. */
  kpiRelations: KpiRelation[];
  /**
   * Community hours: their own to do, a child's, and whether they see
   * athletes' totals (coaches, managers, the committee and admins).
   */
  communityHours?: { own: boolean; child: boolean; athletes: boolean };
};

type Wanted = (Place | false)[];

/** The first place that applies. */
const first = (...places: Wanted): Wanted => [places.find((p) => p !== false) ?? false];

/**
 * Where each card would like to go. Hubs are only ever named for a job the
 * member holds, so a place listed here always exists for them.
 */
const WANTED: Record<HomeCard, (f: PlacementFacts) => Wanted> = {
  // A parent confirming who they are: a job to do, so it leads Today.
  verification: () => ['today'],
  // Safeguarding work is never behind a hub: the top of Today, and the Club hub.
  concerns: (f) => ['today', f.clubOfficer && 'club'],
  // The WWC Registration Officer's card work, for one who reads no other reports
  // (any adult member with a check can hold the post): one tap from Today.
  wwccChecks: () => ['today'],
  // Their own things.
  dailyCheckIn: () => ['me'],
  // Your own attendance, with your squad or team (Matt, 18 December 2026); Me
  // only for someone with no Team hub.
  myAttendance: (f) => [f.athlete && 'team'],
  // Award votes, with your squad or team (Matt, 18 December 2026); Me for
  // someone who votes and has no Team tab, such as a committee member.
  awards: (f) => [f.athlete || f.staff ? 'team' : 'me'],
  // Other people's check-ins and attendance: the people who coach them, and the club.
  checkIns: (f) => [f.staff && 'team', f.clubOfficer && 'club'],
  // Wellbeing flags the club sends a head coach, manager or committee member:
  // with their team, or with the club's work. (The 3-in-7 to-do is on Today.)
  wellbeingFlags: (f) => first(f.staff && 'team', f.clubOfficer && 'club'),
  attendance: (f) => [f.staff && 'team', f.clubOfficer && 'club'],
  // Injuries: your own and your athletes' with your squad or team (Matt, 18
  // December 2026), your child's, the club's clearances.
  injuries: (f) => [
    f.athlete && 'team',
    f.guardian && 'family',
    f.staff && 'team',
    f.clubOfficer && 'club',
  ],
  sessionPlans: (f) =>
    first((f.athlete || f.staff) && 'team', f.guardian && 'family', f.clubOfficer && 'club'),
  reports: (f) => [f.clubOfficer && 'club'],
  administration: (f) => [f.clubOfficer && 'club'],
  registers: (f) => [f.clubOfficer && 'club'],
  // Answering is your own; sending and results sit with the squad, team or club.
  surveys: (f) => [
    f.hasSurveys && 'me',
    f.canSendSurveys && (f.athlete || f.staff) && 'team',
    f.canSendSurveys && f.clubOfficer && 'club',
  ],
  integrity: (f) => [f.hasOwnTraining && 'me', f.clubOfficer && 'club'],
  // The milestones wall, once: with the squads and teams for people who play
  // or work in one, else with the family for a parent, else with the club.
  milestones: (f) => [
    f.athlete || f.staff ? 'team' : f.guardian ? 'family' : f.clubOfficer && 'club',
  ],
  // Tests, once: with the squads and teams for athletes and coaches, else with
  // the family for a parent, else with the club for an admin.
  tests: (f) => first((f.athlete || f.staff) && 'team', f.guardian && 'family', f.clubOfficer && 'club'),
  kpis: (f) => [
    // Your own, with your squad or team (Matt, 18 December 2026), else Me.
    f.kpiRelations.includes('self') && (f.athlete || f.staff ? 'team' : 'me'),
    f.kpiRelations.includes('guardian') && f.guardian && 'family',
    f.kpiRelations.includes('setter') && f.staff && 'team',
    (f.kpiRelations.includes('viewer') || f.kpiRelations.includes('setter')) &&
      f.clubOfficer &&
      'club',
  ],
  // Community hours: your own (an athlete's, or a coach's or manager's where
  // the club gives them hours) and your athletes' totals with your squad or
  // team (Matt, 18 December 2026), your child's, and the committee's approving.
  // Me only for someone with hours and no Team hub.
  communityHours: (f) => [
    !!f.communityHours?.own && ((f.athlete || f.staff) ? 'team' : 'me'),
    !!f.communityHours?.child && f.guardian && 'family',
    !!f.communityHours?.athletes && f.staff && 'team',
    !!f.communityHours?.athletes && f.clubOfficer && 'club',
  ],
  // Tours: with the squads and teams for the people who tour, else with the
  // family for a parent, else with the club for an admin.
  tours: (f) =>
    first((f.athlete || f.staff) && 'team', f.guardian && 'family', f.clubOfficer && 'club'),
  // A selection round only shows while it runs, and it is the work of those
  // weeks: one tap from Today for the panel (a guest selector has no hub), and
  // with the coach's squads or the club's work too.
  selectionAssessments: (f) => ['today', ...first(f.staff && 'team', f.clubOfficer && 'club')],
  // A committee member's rounds to audit: on Today and with the club's work.
  selectionAudits: () => ['today', 'club'],
  // Selection dates and the coach's feedback, while there are any: on Today,
  // and with your own things or your child's.
  selection: (f) => ['today', (f.athlete || !f.guardian) && 'me', f.guardian && 'family'],
  guardianOf: (f) => [f.guardian && 'family'],
  children: (f) => [f.guardian && 'family'],
  groups: (f) => first((f.athlete || f.staff) && 'team', f.guardian && 'family'),
};

/**
 * Where a card lives for this member: every place that applies, or Me when
 * none does, so a card that is shown is always somewhere.
 */
export function placesFor(card: HomeCard, facts: PlacementFacts): Place[] {
  const hubs = hubsFor(facts);
  const places = WANTED[card](facts).filter(
    (p): p is Place => p !== false && (p === 'me' || p === 'today' || hubs.includes(p)),
  );
  return places.length > 0 ? [...new Set(places)] : ['me'];
}

/** The cards in one place, in the order the old Home screen had them. */
export function cardsIn(place: Place, shown: HomeCard[], facts: PlacementFacts): HomeCard[] {
  return HOME_CARDS.filter(
    (card) => shown.includes(card) && placesFor(card, facts).includes(place),
  );
}
