import type { FeatureKey } from '@/lib/club';
import type { SafeguardingPost } from '@/lib/safeguarding-posts';
import type { AppRole } from '@/lib/types';

/**
 * Where the video tutorials are published: the "Publish guides" workflow puts
 * every video in docs/videos/ here, beside the user guides, under the same
 * name (scripts/build-guides-site.py; docs/specs/docs-and-pdfs.md, DOC-10).
 * Each is an MP4 the phone's browser plays as it downloads.
 */
export const VIDEOS_URL = 'https://zapheus-runplaywin.github.io/FirstPassHQ/videos';

/**
 * A title a member holds on top of their roles, which some videos are for: a
 * captain or vice captain of a team they play in, or a club captain
 * (`captain`), a safeguarding post they hold or act in, or Head Physio.
 */
export type VideoTitle = 'captain' | SafeguardingPost | 'head_physio';

/**
 * Who a video is for, in the order the list shows them. A member sees an
 * audience's videos when they hold one of its roles or one of its titles;
 * neither given is everyone. Admins see every audience (Matt, 7 December 2026:
 * "Each user should just see the videos relevant to their role(s)/title(s)").
 */
export type VideoAudience = 'everyone' | 'athletesAndParents' | 'staff' | 'coaches' | 'athletes' | 'captains' | 'managers' | 'guardians' | 'physios' | 'headPhysios' | 'childSafetyOfficers'
  | 'complaintsManagers'
  | 'wwcOfficers'
  | 'statisticians'
  | 'guests'
  | 'committee'
  | 'admins';

export const VIDEO_AUDIENCES: Record<
  VideoAudience,
  { title: string; roles?: AppRole[]; titles?: VideoTitle[] }
> = {
  everyone: { title: 'For everyone' },
  athletesAndParents: { title: 'For athletes and parents', roles: ['athlete', 'guardian'] },
  // Everyone whose role needs a Working With Children Check.
  staff: { title: 'For staff and volunteers', roles: ['coach', 'manager', 'physio', 'committee', 'statistician'] },
  coaches: { title: 'For coaches', roles: ['coach'] },
  athletes: { title: 'For athletes', roles: ['athlete'] },
  captains: { title: 'For captains', titles: ['captain'] },
  managers: { title: 'For managers', roles: ['manager'] },
  guardians: { title: 'For parents and guardians', roles: ['guardian'] },
  physios: { title: 'For physios', roles: ['physio'] },
  headPhysios: { title: 'For the Head Physio', titles: ['head_physio'] },
  childSafetyOfficers: { title: 'For Child Safety Officers', titles: ['child_safety_officer'] },
  complaintsManagers: { title: 'For Complaints Managers', titles: ['complaints_manager'] },
  wwcOfficers: { title: 'For WWC Registration Officers', titles: ['wwc_registration_officer'] },
  statisticians: { title: 'For statisticians', roles: ['statistician'] },
  guests: { title: 'For guests', roles: ['guest'] },
  committee: { title: 'For the committee', roles: ['committee'] },
  admins: { title: 'For admins', roles: ['admin'] },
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
  /**
   * Roles the video has nothing for. A member who holds only these roles
   * isn't offered it: a guest gets no messages, so no video on the Inbox.
   * Admins still see it.
   */
  notFor?: AppRole[];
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
    length: '7 minutes',
    audience: 'everyone',
    features: ['injuries'],
  },
  {
    file: 'everyone-01-your-to-do-list',
    title: 'Your to-do list',
    detail: 'What Needs you shows, what amber and red mean, and adding private tasks of your own.',
    length: '2½ minutes',
    audience: 'everyone',
  },
  {
    file: 'everyone-02-your-inbox',
    title: 'Your Inbox',
    detail: 'Finding a message, archiving it, pinning or muting a group, and blocking someone in a chat group.',
    length: '3 minutes',
    audience: 'everyone',
    features: ['messages'],
    notFor: ['guest'],
  },
  {
    file: 'everyone-03-notifications-and-your-details',
    title: 'Notifications and your details',
    detail: 'What HQ sends to your phone, its quiet hours, turning each kind off, and your preferred name.',
    length: '2½ minutes',
    audience: 'everyone',
  },
  {
    file: 'everyone-04-raising-a-concern',
    title: 'Raising a concern',
    detail: 'Where Raise a concern is, what to say, who sees it and how to follow it by its reference.',
    length: '3 minutes',
    audience: 'everyone',
  },
  {
    file: 'everyone-05-more-than-one-club-and-deleting-your-account',
    title: 'More than one club, and deleting your account',
    detail: 'Switching between clubs, and what deleting your account removes and what the club keeps.',
    length: '2½ minutes',
    audience: 'everyone',
  },
  {
    file: 'help-01-help-the-guides-and-these-videos',
    title: 'Help, the guides and these videos',
    detail: 'Opening, searching and printing your role guides, asking an AI assistant, and the video playlists.',
    length: '3 minutes',
    audience: 'everyone',
  },
  {
    file: 'injuries-01-how-injuries-work',
    title: 'How injuries work',
    detail:
      'A process guide, from the report to being cleared to play: who does each step, who can see it and what is kept.',
    length: '12 minutes',
    audience: 'everyone',
    features: ['injuries'],
    notFor: ['statistician', 'guest', 'volunteer', 'studio'],
  },
  {
    file: 'tours-01-running-a-team-tour',
    title: 'Running a team tour',
    detail:
      'A process guide to one team’s five days away: who’s going, who does each job, and what happens when the plan changes.',
    length: '9 minutes',
    audience: 'everyone',
    features: ['tours'],
    notFor: ['committee', 'statistician', 'guest', 'volunteer', 'studio'],
  },
  {
    file: 'session-plans-01-how-session-plans-work',
    title: 'How session plans work',
    detail:
      'A process guide, from writing a plan and choosing who sees it to updating it afterwards and the club’s record.',
    length: '9½ minutes',
    audience: 'everyone',
    features: ['sessionPlans'],
    notFor: ['manager', 'physio', 'committee', 'statistician', 'guest', 'volunteer', 'studio'],
  },
  {
    file: 'kpis-01-how-season-kpis-work',
    title: 'How season KPIs work',
    detail:
      'A process guide, from the first talk to the result: how athletes, coaches and managers each grow over a season.',
    length: '14 minutes',
    audience: 'everyone',
    features: ['kpis'],
    notFor: ['physio', 'statistician', 'guest', 'volunteer', 'studio'],
  },
  {
    file: 'game-goals-01-how-game-goals-work',
    title: 'How game goals work',
    detail:
      'A process guide to one team’s week: goals for the team and each athlete, the game, how it went, and the next game.',
    length: '11 minutes',
    audience: 'everyone',
    features: ['goals'],
    notFor: ['manager', 'physio', 'committee', 'statistician', 'guest', 'volunteer', 'studio'],
  },
  {
    file: 'safeguarding-01-working-with-children-checks',
    title: 'Working With Children Checks',
    detail:
      'A process guide, part 1 of 2: who needs a check, how the club looks at each card, reminders, notices and the report.',
    length: '12 minutes',
    audience: 'everyone',
    // Guests and parents too: they can hold a safeguarding post or volunteer.
    notFor: ['athlete', 'volunteer', 'studio'],
  },
  {
    file: 'safeguarding-02-keeping-children-safe',
    title: 'Keeping children safe',
    detail:
      'A process guide, part 2 of 2: from the people in charge and checked parents to raising a concern and following it up.',
    length: '12½ minutes',
    audience: 'everyone',
    notFor: ['volunteer', 'studio'],
  },
  {
    file: 'selections-01-how-selections-work',
    title: 'How selections work',
    detail:
      'A process guide, from the first trial date to named teams: who does each step, who can see it and what is kept.',
    length: '15½ minutes',
    audience: 'everyone',
    features: ['selectionAssessments'],
    notFor: ['physio', 'statistician', 'guest', 'volunteer', 'studio'],
  },
  {
    file: 'selections-02-after-your-trials',
    title: 'Selections after your trials',
    detail:
      'The same guide for a club that runs its trials outside HQ, and starts in HQ once the squad is chosen.',
    length: '13½ minutes',
    audience: 'everyone',
    features: ['selectionAssessments'],
    notFor: ['physio', 'statistician', 'guest', 'volunteer', 'studio'],
  },
  {
    file: 'selections-03-from-expressions-of-interest',
    title: 'Selections from expressions of interest',
    detail:
      'The same guide for athletes who register their interest and are assessed in the games they already play, then join a squad.',
    length: '16½ minutes',
    audience: 'everyone',
    features: ['selectionAssessments'],
    notFor: ['physio', 'statistician', 'guest', 'volunteer', 'studio'],
  },
  {
    file: 'injury-short-athletes-parents',
    title: 'Injured? How it works',
    detail: 'The short version for athletes and parents: reporting it, consent, while injured and getting cleared.',
    length: '2 minutes',
    audience: 'athletesAndParents',
    features: ['injuries'],
  },
  {
    file: 'staff-01-your-working-with-children-check',
    title: 'Your Working With Children Check',
    detail: 'Sending in your own card, renewing it, and what counts while you wait: an application or an exemption.',
    length: '3 minutes',
    audience: 'staff',
  },
  {
    file: 'staff-02-integrity-training-code-of-conduct-and-conflicts',
    title: 'Integrity training, the code of conduct and conflicts',
    detail: 'Sending in a training certificate, accepting the code of conduct, and declaring conflicts of interest.',
    length: '2½ minutes',
    audience: 'staff',
  },
  {
    file: 'safe-staff-01-keeping-children-safe-as-staff',
    title: 'Keeping children safe as staff',
    detail: 'Your check, leading chat groups with children in them, children’s records and raising worries.',
    length: '2½ minutes',
    audience: 'staff',
  },
  {
    file: 'coach-01-your-team-after-selections',
    title: 'Your team after selections',
    detail: 'What changes once your final team is named, and how Today and the Team tab help you run it.',
    length: '2½ minutes',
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
    length: '2 minutes',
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
    length: '2½ minutes',
    audience: 'coaches',
    features: ['messages', 'chatGroups'],
  },
  {
    file: 'coach-10-surveys-and-polls',
    title: 'Surveys and polls',
    detail: 'Sending your team a survey or quick poll, and reading the results.',
    length: '2 minutes',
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
  {
    file: 'athlete-01-getting-started',
    title: 'Getting started',
    detail: 'Installing the app, signing in, asking to join, and what happens next.',
    length: '2 minutes',
    audience: 'athletes',
  },
  {
    file: 'athlete-02-today-and-your-tabs',
    title: 'Today and your tabs',
    detail: 'What Today shows you, where everything lives in the tabs, and raising a concern.',
    length: '1½ minutes',
    audience: 'athletes',
  },
  {
    file: 'athlete-03-daily-check-in',
    title: 'Your daily check-in',
    detail: 'Telling your coaches how you’re going in four taps, and who sees it.',
    length: '1½ minutes',
    audience: 'athletes',
    features: ['checkIns'],
  },
  {
    file: 'athlete-04-logging-training',
    title: 'Logging training',
    detail: 'Logging the minutes and effort of each session, and what your weekly load tells you.',
    length: '1½ minutes',
    audience: 'athletes',
    features: ['checkIns', 'trainingLoad'],
  },
  {
    file: 'athlete-05-absences-and-your-attendance',
    title: 'Absences and your attendance',
    detail: 'Telling your coach you can’t make it, and seeing your attendance.',
    length: '1½ minutes',
    audience: 'athletes',
    features: ['attendance'],
  },
  {
    file: 'athlete-06-the-calendar',
    title: 'The calendar',
    detail: 'Finding training, games and club events, and saying you can’t make one.',
    length: '1½ minutes',
    audience: 'athletes',
    features: ['calendar'],
  },
  {
    file: 'athlete-07-messages-and-chat-groups',
    title: 'Messages and chat groups',
    detail: 'Reading messages from your coaches, answering questions, and your team’s chat groups.',
    length: '2 minutes',
    audience: 'athletes',
    features: ['messages'],
  },
  {
    file: 'athlete-08-surveys-and-polls',
    title: 'Surveys and polls',
    detail: 'Answering a survey or poll from your club, coach or captain.',
    length: '1½ minutes',
    audience: 'athletes',
    features: ['surveys'],
  },
  {
    file: 'athlete-09-game-goals',
    title: 'Game goals',
    detail: 'Setting your goals before a game and reflecting on them after.',
    length: '1½ minutes',
    audience: 'athletes',
    features: ['goals'],
  },
  {
    file: 'athlete-10-session-plans',
    title: 'Session plans',
    detail: 'Finding and reading the session plans your coaches share with you.',
    length: '1 minute',
    audience: 'athletes',
    features: ['sessionPlans'],
  },
  {
    file: 'athlete-11-season-kpis',
    title: 'Season KPIs',
    detail: 'Tracking the KPIs your coach sets you, and confirming your reviews.',
    length: '1 minute',
    audience: 'athletes',
    features: ['kpis'],
  },
  {
    file: 'athlete-12-medical-and-emergency-details',
    title: 'Medical and emergency details',
    detail: 'Keeping your medical and emergency details up to date, and who sees them.',
    length: '1½ minutes',
    audience: 'athletes',
  },
  {
    file: 'athlete-13-club-awards',
    title: 'Club awards',
    detail: 'Voting in club awards, such as your team’s Players’ player.',
    length: '1 minute',
    audience: 'athletes',
    features: ['awards'],
  },
  {
    file: 'athlete-14-integrity-training-and-code-of-conduct',
    title: 'Integrity training and the code of conduct',
    detail: 'Doing the integrity courses and accepting the club’s code of conduct in the app.',
    length: '1½ minutes',
    audience: 'athletes',
    features: ['integrity'],
  },
  {
    file: 'athlete-15-getting-help',
    title: 'Getting help',
    detail: 'Raising a concern if something is worrying you, and other ways to get help.',
    length: '2 minutes',
    audience: 'athletes',
  },
  {
    file: 'safe-athletes-01-how-hq-keeps-you-safe',
    title: 'How HQ keeps you safe',
    detail: 'For athletes under 18: messages, what stays private, and telling the club safely.',
    length: '2 minutes',
    audience: 'athletes',
  },
  {
    file: 'athlete-16-being-a-captain',
    title: 'Being a captain',
    detail: 'Messaging your team, sending polls, and what captains and vice captains can do.',
    length: '1½ minutes',
    audience: 'captains',
    features: ['messages'],
  },
  {
    file: 'manager-01-your-role-as-manager',
    title: 'Your role as manager',
    detail: 'What Today and the Team tab give you as a manager, and what stays with the coaches.',
    length: '2 minutes',
    audience: 'managers',
  },
  {
    file: 'manager-02-adding-team-events',
    title: 'Adding team events',
    detail: 'Adding, repeating, changing and cancelling your team’s events, and suggesting one for a club calendar.',
    length: '3 minutes',
    audience: 'managers',
    features: ['calendar', 'teamEvents'],
  },
  {
    file: 'manager-03-taking-attendance',
    title: 'Taking attendance',
    detail: 'Taking attendance for your team, a whole squad or the whole club.',
    length: '2 minutes',
    audience: 'managers',
    features: ['attendance'],
  },
  {
    file: 'manager-04-absences-and-past-sessions',
    title: 'Absences and past sessions',
    detail: 'Reviewing new or changed absences, seeing who is away soon, and correcting a past session.',
    length: '1½ minutes',
    audience: 'managers',
    features: ['attendance'],
  },
  {
    file: 'manager-05-messages-and-chat-groups',
    title: 'Messages and chat groups',
    detail: 'Messaging your team, seeing who has read it, asking a quick question, and your chat groups.',
    length: '2½ minutes',
    audience: 'managers',
    features: ['messages'],
  },
  {
    file: 'manager-06-surveys-and-polls',
    title: 'Surveys and polls',
    detail: 'Sending your team a survey or quick poll, and reading the results.',
    length: '2 minutes',
    audience: 'managers',
    features: ['surveys'],
  },
  {
    file: 'manager-07-logging-an-injury',
    title: 'Logging an injury',
    detail: 'Logging an injury at training or a game, and what Injured and Cleared mean.',
    length: '1½ minutes',
    audience: 'managers',
    features: ['injuries'],
  },
  {
    file: 'manager-08-medical-and-emergency-details',
    title: 'Medical and emergency details',
    detail: 'Finding an athlete’s emergency contacts, allergies and action plan when it matters.',
    length: '1½ minutes',
    audience: 'managers',
  },
  {
    file: 'manager-09-your-season-kpis',
    title: 'Your season KPIs',
    detail: 'Tracking the KPIs the committee sets you, and confirming your reviews.',
    length: '1½ minutes',
    audience: 'managers',
    features: ['kpis'],
  },
  {
    file: 'manager-10-awards-and-live-stats',
    title: 'Awards and live stats',
    detail: 'Voting in club awards, and following your team’s games live in FirstPass Vision.',
    length: '1½ minutes',
    audience: 'managers',
  },
  {
    file: 'parent-01-getting-started',
    title: 'Getting started as a parent',
    detail: 'Joining as a parent or guardian, linking your child with their code, and getting verified.',
    length: '2 minutes',
    audience: 'guardians',
  },
  {
    file: 'parent-02-the-family-tab',
    title: 'The Family tab',
    detail: 'Your children’s cards, and everything on your child’s page.',
    length: '1½ minutes',
    audience: 'guardians',
  },
  {
    file: 'parent-03-giving-consent',
    title: 'Giving consent',
    detail: 'Choosing who sees your child’s check-ins, injuries and stats, and changing your mind.',
    length: '1½ minutes',
    audience: 'guardians',
  },
  {
    file: 'parent-04-absences-and-attendance',
    title: 'Absences and attendance',
    detail: 'Telling the coaches your child will be away, and seeing their sessions.',
    length: '1½ minutes',
    audience: 'guardians',
    features: ['attendance'],
  },
  {
    file: 'parent-05-messages',
    title: 'Messages',
    detail: 'Your copies of your child’s messages and group posts, and answering a question for them.',
    length: '1½ minutes',
    audience: 'guardians',
    features: ['messages'],
  },
  {
    file: 'parent-06-the-calendar',
    title: 'The calendar',
    detail: 'Your child’s training, games and club events, and a session’s page.',
    length: '1½ minutes',
    audience: 'guardians',
    features: ['calendar'],
  },
  {
    file: 'parent-07-check-ins-and-training-load',
    title: 'Check-ins and training load',
    detail: 'Your child’s daily check-ins and logged training, and what a training load card means.',
    length: '1½ minutes',
    audience: 'guardians',
    features: ['checkIns'],
  },
  {
    file: 'parent-08-medical-and-emergency-details',
    title: 'Your child’s medical details',
    detail: 'Keeping your child’s emergency contacts and medical details up to date, and who sees them.',
    length: '1 minute',
    audience: 'guardians',
  },
  {
    file: 'parent-09-who-has-viewed-and-whats-changed',
    title: 'Who has viewed, and What’s changed',
    detail: 'Seeing who opened your child’s records, and what has changed around them.',
    length: '1 minute',
    audience: 'guardians',
  },
  {
    file: 'parent-10-game-goals-plans-and-kpis',
    title: 'Game goals, plans and KPIs',
    detail: 'Following your child’s game goals, session plans and season KPIs.',
    length: '1½ minutes',
    audience: 'guardians',
    features: ['goals'],
  },
  {
    file: 'parent-11-a-child-who-wont-use-the-app',
    title: 'A child who won’t use the app',
    detail: 'Asking the club to add a child with no phone, and doing everything for them.',
    length: '2 minutes',
    audience: 'guardians',
  },
  {
    file: 'parent-12-raising-a-concern',
    title: 'Raising a concern',
    detail: 'Telling the club if something worries you about a child or an adult at the club.',
    length: '1½ minutes',
    audience: 'guardians',
  },
  {
    file: 'parent-13-code-of-conduct-training-and-surveys',
    title: 'Code of conduct, training and surveys',
    detail: 'Accepting the code of conduct for your child, sending in their training certificates, and their surveys.',
    length: '2½ minutes',
    audience: 'guardians',
  },
  {
    file: 'safe-parents-01-how-hq-keeps-your-child-safe',
    title: 'How HQ keeps your child safe',
    detail: 'Nobody under 13 signs in, being verified and linked, your copies of messages, and who has viewed.',
    length: '2½ minutes',
    audience: 'guardians',
  },
  {
    file: 'safe-parents-02-injury-photos-and-documents',
    title: 'Injury photos and documents',
    detail: 'Proof is the letter, when a photo of the injury is allowed, and who opened a document.',
    length: '2 minutes',
    audience: 'guardians',
    features: ['injuries'],
  },
  {
    file: 'physio-01-your-role-as-physio',
    title: 'Your role as physio',
    detail: 'Which athletes you look after, as Head Physio or a squad’s physio, and where to start.',
    length: '1½ minutes',
    audience: 'physios',
  },
  {
    file: 'physio-02-confirming-a-new-injury',
    title: 'Confirming a new injury',
    detail: 'Confirming an injury from your own assessment, and setting when they’re expected back.',
    length: '1½ minutes',
    audience: 'physios',
    features: ['injuries'],
  },
  {
    file: 'physio-03-adding-a-physio-update',
    title: 'Adding a physio update',
    detail: 'Your update, restrictions, expected return and report on an injury.',
    length: '1½ minutes',
    audience: 'physios',
    features: ['injuries'],
  },
  {
    file: 'physio-04-logging-an-injury',
    title: 'Logging an injury',
    detail: 'Logging an injury at training or a game for an athlete you look after.',
    length: '1½ minutes',
    audience: 'physios',
    features: ['injuries'],
  },
  {
    file: 'physio-05-clear-to-play',
    title: 'Clear to play',
    detail: 'Clearing an athlete yourself, and reviewing a clearance they asked for.',
    length: '2 minutes',
    audience: 'physios',
    features: ['injuries'],
  },
  {
    file: 'physio-06-concussion',
    title: 'Concussion',
    detail: 'How a possible concussion works, and what only a physio can do.',
    length: '1½ minutes',
    audience: 'physios',
    features: ['injuries'],
  },
  {
    file: 'physio-07-wellbeing-flags',
    title: 'Wellbeing flags',
    detail: 'Which low check-in scores come to you, and what to do about them.',
    length: '1½ minutes',
    audience: 'physios',
    features: ['checkIns'],
  },
  {
    file: 'physio-08-check-in-averages',
    title: 'Check-in averages',
    detail: 'Reading the check-in averages for every squad and team.',
    length: '1 minute',
    audience: 'physios',
    features: ['checkIns'],
  },
  {
    file: 'physio-09-medical-and-emergency-details',
    title: 'Medical and emergency details',
    detail: 'Finding an athlete’s emergency contacts, allergies and action plan when it matters.',
    length: '1½ minutes',
    audience: 'physios',
  },
  {
    file: 'physio-10-messages-and-chat-groups',
    title: 'Messages and chat groups',
    detail: 'The messages that reach you, and your coaches and physios groups.',
    length: '1½ minutes',
    audience: 'physios',
    features: ['messages'],
  },
  {
    file: 'headphysio-01-being-head-physio',
    title: 'Being Head Physio',
    detail: 'How the Head Physio differs from other physios: every athlete, and how an admin gives the title.',
    length: '2 minutes',
    audience: 'headPhysios',
  },
  {
    file: 'headphysio-02-the-clearance-backstop',
    title: 'The clearance backstop',
    detail: 'Why an athlete left only in the squad after selections needs you, or their squad’s physio, to sign off.',
    length: '1½ minutes',
    audience: 'headPhysios',
    features: ['injuries'],
  },
  {
    file: 'headphysio-03-every-athlete-every-group',
    title: 'Every athlete, every group',
    detail: 'Wellbeing flags, medical details and coaches and physios groups for every squad and team.',
    length: '1½ minutes',
    audience: 'headPhysios',
  },
  {
    file: 'cso-01-your-role-as-child-safety-officer',
    title: 'Your role as Child Safety Officer',
    detail: 'The Safeguarding panel on Today, its three traffic lights, and what the post gives you.',
    length: '2½ minutes',
    audience: 'childSafetyOfficers',
  },
  {
    file: 'cso-02-opening-a-concern',
    title: 'Opening a concern',
    detail: 'How concerns reach you, what one shows, and recording referrals, notes and status.',
    length: '2½ minutes',
    audience: 'childSafetyOfficers',
  },
  {
    file: 'cso-03-who-a-concern-is-about',
    title: 'Who a concern is about',
    detail: 'Naming up to 10 people it’s about, and seeing a child’s verified parents.',
    length: '2 minutes',
    audience: 'childSafetyOfficers',
  },
  {
    file: 'cso-04-concern-clocks-and-escalation',
    title: 'Concern clocks and escalation',
    detail: 'Who leads a concern, its clock, and how an urgent one climbs the escalation chain.',
    length: '2 minutes',
    audience: 'childSafetyOfficers',
  },
  {
    file: 'cso-05-wellbeing-flags',
    title: 'Wellbeing flags',
    detail: 'Every under 18’s low check-in scores: what you see and what to do.',
    length: '1½ minutes',
    audience: 'childSafetyOfficers',
    features: ['checkIns'],
  },
  {
    file: 'cso-06-training-load-patterns',
    title: 'Training load patterns',
    detail: 'The three patterns that show a child may be doing too much.',
    length: '1½ minutes',
    audience: 'childSafetyOfficers',
    features: ['checkIns', 'trainingLoad'],
  },
  {
    file: 'cso-07-reading-messages-for-a-concern',
    title: 'Reading messages for a concern',
    detail: 'Asking an admin to read one member’s messages, reading them for 24 hours, and who knows.',
    length: '2 minutes',
    audience: 'childSafetyOfficers',
    features: ['messages'],
  },
  {
    file: 'cso-08-following-up-a-block',
    title: 'Following up a block',
    detail: 'When someone blocks in a chat group: checking in and marking it followed up.',
    length: '1½ minutes',
    audience: 'childSafetyOfficers',
    features: ['messages', 'chatGroups'],
  },
  {
    file: 'cso-09-sharing-the-post',
    title: 'Sharing the post',
    detail: 'Up to 5 people in the post, a lapsed check, and when an admin acts in it.',
    length: '2 minutes',
    audience: 'childSafetyOfficers',
  },
  {
    file: 'cso-10-child-safety-protections',
    title: 'The child safety protections in HQ',
    detail: 'What HQ does for every child, to explain to parents, the committee and the governing body.',
    length: '2 minutes',
    audience: 'childSafetyOfficers',
  },
  {
    file: 'complaints-01-your-role-as-complaints-manager',
    title: 'Your role as Complaints Manager',
    detail: 'The Safeguarding panel on Today, its three traffic lights, and the concerns you lead.',
    length: '2½ minutes',
    audience: 'complaintsManagers',
  },
  {
    file: 'complaints-02-opening-a-concern',
    title: 'Opening a concern',
    detail: 'How concerns reach you, what one shows, and recording notes, referrals and status.',
    length: '2½ minutes',
    audience: 'complaintsManagers',
  },
  {
    file: 'complaints-03-who-a-concern-is-about',
    title: 'Who a concern is about',
    detail: 'Naming up to 10 people it’s about, and seeing a child’s verified parents.',
    length: '2 minutes',
    audience: 'complaintsManagers',
  },
  {
    file: 'complaints-04-concern-clocks-and-escalation',
    title: 'Concern clocks and escalation',
    detail: 'The concerns you lead, their clock, and how an urgent one climbs the escalation chain.',
    length: '2 minutes',
    audience: 'complaintsManagers',
  },
  {
    file: 'complaints-05-reading-messages-for-a-concern',
    title: 'Reading messages for a concern',
    detail: 'Asking to read one member’s messages, reading them for 24 hours, and answering when no admin can.',
    length: '2½ minutes',
    audience: 'complaintsManagers',
    features: ['messages'],
  },
  {
    file: 'complaints-06-following-up-a-block',
    title: 'Following up a block',
    detail: 'When someone blocks in a chat group: checking in and marking it followed up.',
    length: '1½ minutes',
    audience: 'complaintsManagers',
    features: ['messages', 'chatGroups'],
  },
  {
    file: 'complaints-07-sharing-the-post',
    title: 'Sharing the post',
    detail: 'Up to 5 people in the post, a lapsed check, and when an admin acts in it.',
    length: '2 minutes',
    audience: 'complaintsManagers',
  },
  {
    file: 'wwc-officer-01-your-role-as-wwc-registration-officer',
    title: 'Your role as WWC Registration Officer',
    detail: 'Any adult member with a check can hold it: your title and checks card on Today, and what you do.',
    length: '2 minutes',
    audience: 'wwcOfficers',
  },
  {
    file: 'wwc-officer-02-the-checks-report',
    title: 'The Working With Children Checks report',
    detail: 'Opening it from Today, totals, Needs attention, exemptions, notices and stand-downs, and the PDF.',
    length: '2½ minutes',
    audience: 'wwcOfficers',
  },
  {
    file: 'wwc-officer-03-checking-and-registering-a-card',
    title: 'Checking and registering a card',
    detail: 'Tap a person, then four steps: the card, checking it, registering with the Screening Unit, confirming.',
    length: '2½ minutes',
    audience: 'wwcOfficers',
  },
  {
    file: 'wwc-officer-04-screening-unit-notices-and-stand-downs',
    title: 'Screening Unit notices and stand-downs',
    detail: 'Recording a notice the day it arrives, telling the governing body, and standing someone down.',
    length: '2½ minutes',
    audience: 'wwcOfficers',
  },
  {
    file: 'wwc-officer-05-helping-members-with-their-checks',
    title: 'Helping members with their checks',
    detail: 'Who needs a check, sending in a card, applications in progress and volunteer exemptions.',
    length: '2 minutes',
    audience: 'wwcOfficers',
  },
  {
    file: 'statistician-01-your-role-as-statistician',
    title: 'Your role as statistician',
    detail: 'What a statistician sees in HQ, the check the role needs, and where the stats go.',
    length: '3 minutes',
    audience: 'statisticians',
  },
  {
    file: 'vantage-01-recording-a-game-in-vantage',
    title: 'Recording a game in Vantage',
    detail: 'Setting up a game, three taps per event, breaks and signal, and Stream Deck, video markers and the venue link.',
    length: '4½ minutes',
    audience: 'statisticians',
  },
  {
    file: 'guest-01-hq-as-a-guest',
    title: 'HQ as a guest',
    detail: 'What a guest of the club sees and can do: the club calendar, your own tasks and Raise a concern.',
    length: '2 minutes',
    audience: 'guests',
  },
  {
    file: 'committee-01-your-role-on-the-committee',
    title: 'Your role on the committee',
    detail: 'Your check, your title, the Club tab, and what stays private.',
    length: '1½ minutes',
    audience: 'committee',
  },
  {
    file: 'committee-02-messages-to-the-club',
    title: 'Messages to the club',
    detail: 'Sending a message to everyone in the club, and seeing who has read it.',
    length: '1 minute',
    audience: 'committee',
    features: ['messages'],
  },
  {
    file: 'committee-03-surveys-for-the-club',
    title: 'Surveys for the club',
    detail: 'Making a club survey, and reading and downloading its results.',
    length: '1½ minutes',
    audience: 'committee',
    features: ['surveys'],
  },
  {
    file: 'committee-04-check-in-averages',
    title: 'Check-in averages',
    detail: 'Squad and team averages and trends, never anyone’s answers.',
    length: '1 minute',
    audience: 'committee',
    features: ['checkIns'],
  },
  {
    file: 'committee-05-accepting-clearances',
    title: 'Accepting clearances',
    detail: 'Checking the proof, then accepting a clearance or sending it back.',
    length: '2½ minutes',
    audience: 'committee',
    features: ['injuries'],
  },
  {
    file: 'committee-06-checking-training-certificates',
    title: 'Checking training certificates',
    detail: 'Approving integrity training certificates, and everyone’s progress.',
    length: '1 minute',
    audience: 'committee',
    features: ['integrity'],
  },
  {
    file: 'committee-07-attendance',
    title: 'Attendance',
    detail: 'Whole-club and whole-squad attendance, and everyone’s records.',
    length: '1 minute',
    audience: 'committee',
    features: ['attendance'],
  },
  {
    file: 'committee-08-season-kpis-for-coaches-and-managers',
    title: 'Season KPIs for coaches and managers',
    detail: 'Setting and reviewing coaches’ and managers’ KPIs, and assistant coaches’ plans.',
    length: '1 minute',
    audience: 'committee',
    features: ['kpis'],
  },
  {
    file: 'committee-09-reports-and-registers',
    title: 'Reports and registers',
    detail: 'The reports to read and save as PDFs, the registers, and reviewing a policy you own.',
    length: '1½ minutes',
    audience: 'committee',
  },
  {
    file: 'committee-10-committee-calendar',
    title: 'Committee calendar',
    detail: 'The committee’s own calendar, and suggesting an event for a club calendar.',
    length: '1 minute',
    audience: 'committee',
    features: ['calendar'],
  },
  {
    file: 'board-01-child-safety-for-the-committee',
    title: 'Child safety for the committee',
    detail: 'Screened readers, what nobody browses, and the trail the app keeps for auditors.',
    length: '2½ minutes',
    audience: 'committee',
  },
  {
    file: 'board-02-who-sees-what-and-your-clubs-data',
    title: 'Who sees what, and your club’s data',
    detail: 'The Who can see what table, where the club’s data is kept, and getting a full copy.',
    length: '2 minutes',
    audience: 'committee',
  },
  {
    file: 'admin-01-your-role-as-admin',
    title: 'Your role as admin',
    detail: 'The Club tab’s five areas, what’s waiting, search, and what stays with others.',
    length: '2 minutes',
    audience: 'admins',
  },
  {
    file: 'admin-02-setting-up-your-club',
    title: 'Setting up your club',
    detail: 'Set up your club, the club password and inviting members.',
    length: '1½ minutes',
    audience: 'admins',
  },
  {
    file: 'admin-03-club-features-and-options',
    title: 'Club features and options',
    detail: 'Switching features on and off, pilot teams, and the club’s options.',
    length: '2 minutes',
    audience: 'admins',
  },
  {
    file: 'admin-04-approving-members',
    title: 'Approving members',
    detail: 'Checking a join request on one screen, then approving or turning it down.',
    length: '2 minutes',
    audience: 'admins',
  },
  {
    file: 'admin-05-verifying-parents',
    title: 'Verifying parents',
    detail: 'Verifying a parent, linking them to their child, and a child who won’t use the app.',
    length: '2 minutes',
    audience: 'admins',
  },
  {
    file: 'admin-06-working-with-children-checks',
    title: 'Working With Children Checks',
    detail: 'Checking a card in four steps, cards sent in, applications and exemptions.',
    length: '2½ minutes',
    audience: 'admins',
  },
  {
    file: 'admin-07-stand-downs-and-notices',
    title: 'Stand-downs and Screening Unit notices',
    detail: 'Keeping someone away from children at once, and recording a notice.',
    length: '1½ minutes',
    audience: 'admins',
  },
  {
    file: 'admin-08-a-members-page',
    title: 'A member’s page',
    detail: 'Changing roles, squads and titles, and removing someone who has left.',
    length: '1½ minutes',
    audience: 'admins',
  },
  {
    file: 'admin-09-squads-teams-and-seasons',
    title: 'Squads, teams and seasons',
    detail: 'Naming teams, marking the squad phase complete, and starting a new season.',
    length: '1½ minutes',
    audience: 'admins',
  },
  {
    file: 'admin-10-calendars-and-fixtures',
    title: 'Calendars, fixtures and absence reasons',
    detail: 'The club’s calendars and who sees them, PlayHQ fixtures, and absence reasons.',
    length: '2½ minutes',
    audience: 'admins',
  },
  {
    file: 'admin-11-messages-and-chat-groups',
    title: 'Messages, captains and chat groups',
    detail: 'Messaging the club or a role, club captains, and setting up chat groups.',
    length: '2½ minutes',
    audience: 'admins',
    features: ['messages'],
  },
  {
    file: 'admin-12-awards',
    title: 'Awards',
    detail: 'Setting up an award in six steps, and its standings and results.',
    length: '1½ minutes',
    audience: 'admins',
    features: ['awards'],
  },
  {
    file: 'admin-13-integrity-training-and-kpi-reviews',
    title: 'Integrity training and KPI reviews',
    detail: 'The courses members must complete, and when season KPIs are reviewed.',
    length: '1½ minutes',
    audience: 'admins',
  },
  {
    file: 'admin-14-safeguarding-settings',
    title: 'Safeguarding settings',
    detail: 'Naming the safeguarding posts, acting in an empty one, concern times and escalation chains.',
    length: '2 minutes',
    audience: 'admins',
  },
  {
    file: 'admin-15-answering-requests-to-read-messages',
    title: 'Answering requests to read messages',
    detail: 'Approving or refusing a safeguarding officer’s request, and the rules around it.',
    length: '1½ minutes',
    audience: 'admins',
    features: ['messages'],
  },
  {
    file: 'admin-16-reports-and-registers',
    title: 'Reports and registers',
    detail: 'Reading and saving the club’s reports, and the policy and conflict registers.',
    length: '1½ minutes',
    audience: 'admins',
  },
  {
    file: 'admin-17-record-keeping',
    title: 'Record keeping',
    detail: 'How long the club keeps each kind of record, and removing old ones.',
    length: '1½ minutes',
    audience: 'admins',
  },
  {
    file: 'admin-18-guests-temporary-helpers-and-statisticians',
    title: 'Guests, temporary helpers and statisticians',
    detail: 'Approving a guest, setting up a temporary helper, and the check a statistician needs.',
    length: '3 minutes',
    audience: 'admins',
  },
  {
    file: 'admin-19-injury-and-conduct-settings',
    title: 'Injury and conduct settings',
    detail: 'Club policies, the code of conduct each season, injury photos, who endorses clearances and who sees injuries.',
    length: '3 minutes',
    audience: 'admins',
  },
  {
    file: 'admins-more-01-session-plans-for-admins',
    title: 'Session plans for admins',
    detail: 'Adding a plan for any squad or team with Run by, finding every plan, and deleting one.',
    length: '1 minute',
    audience: 'admins',
    features: ['sessionPlans'],
  },
  {
    file: 'admins-more-02-the-injury-report',
    title: 'The injury report',
    detail: 'The totals, opening each injury, and saving the report as a PDF or CSV.',
    length: '1½ minutes',
    audience: 'admins',
    features: ['injuries'],
  },
  {
    file: 'milestones-01-the-club-milestones-wall',
    title: 'The club milestones wall',
    detail:
      'Where the wall is, what’s on it, what under 18s see, and leaving it if you’re an adult.',
    length: '2½ minutes',
    audience: 'everyone',
    features: ['milestones'],
    notFor: ['guest', 'volunteer', 'studio'],
  },
  {
    file: 'more-athletes-01-the-game-day-card',
    title: 'The game day card',
    detail:
      'The countdown, Arrive by, where and what to wear, the coach’s line, then the score.',
    length: '2 minutes',
    audience: 'athletes',
    features: ['gameDayCard'],
  },
  {
    file: 'more-athletes-02-your-tests-and-personal-bests',
    title: 'Your tests and personal bests',
    detail:
      'Your goals, personal bests and results, adding your own 1 km or 2 km time, and who sees them.',
    length: '3 minutes',
    audience: 'athletes',
    features: ['fitnessTests'],
  },
  {
    file: 'more-athletes-03-logging-community-hours',
    title: 'Logging community hours',
    detail:
      'Where you stand against your target, logging hours, and fixing a log that’s sent back.',
    length: '1½ minutes',
    audience: 'athletes',
    features: ['communityHours'],
  },
  {
    file: 'more-athletes-04-community-opportunities',
    title: 'Community opportunities',
    detail:
      'Signing up to help, asking a parent first if you’re under 18, and the hours logging themselves.',
    length: '2½ minutes',
    audience: 'athletes',
    features: ['communityHours'],
  },
  {
    file: 'more-parents-01-game-day-for-parents',
    title: 'Game day, for parents',
    detail:
      'The game day card you share with your child, before and after the game.',
    length: '1½ minutes',
    audience: 'guardians',
    features: ['gameDayCard'],
  },
  {
    file: 'more-parents-02-your-childs-milestones',
    title: 'Your child’s milestones',
    detail:
      'The Milestones question on your child’s consent screen, and who sees their milestones.',
    length: '1½ minutes',
    audience: 'guardians',
    features: ['milestones'],
  },
  {
    file: 'more-parents-03-your-childs-tests',
    title: 'Your child’s tests',
    detail:
      'Your child’s goals and personal bests, set by their coaches and never ranked.',
    length: '1 minute',
    audience: 'guardians',
    features: ['fitnessTests'],
  },
  {
    file: 'more-parents-04-your-childs-community-hours',
    title: 'Your child’s community hours',
    detail:
      'Logging hours for your child, and saying yes or no when they ask to sign up.',
    length: '2 minutes',
    audience: 'guardians',
    features: ['communityHours'],
  },
  {
    file: 'more-coaches-01-your-teams-game-day-card',
    title: 'Your team’s game day card',
    detail:
      'Your line to the team, what to wear, and adding the score when PlayHQ has none.',
    length: '2 minutes',
    audience: 'coaches',
    features: ['gameDayCard'],
  },
  {
    file: 'more-coaches-02-recording-tests-and-setting-goals',
    title: 'Recording tests and setting goals',
    detail:
      'Recording a test for a whole squad, setting each athlete’s goals, and confirming their own times.',
    length: '2 minutes',
    audience: 'coaches',
    features: ['fitnessTests'],
  },
  {
    file: 'more-coaches-03-your-athletes-community-hours',
    title: 'Your athletes’ community hours',
    detail:
      'The totals you see for the athletes you coach.',
    length: '1½ minutes',
    audience: 'coaches',
    features: ['communityHours'],
  },
  {
    file: 'more-managers-01-game-day-kit-and-the-score',
    title: 'Game day: kit and the score',
    detail:
      'Setting what the team wears, and adding the score when PlayHQ has none.',
    length: '1½ minutes',
    audience: 'managers',
    features: ['gameDayCard'],
  },
  {
    file: 'more-managers-02-your-athletes-community-hours',
    title: 'Your athletes’ community hours',
    detail:
      'The totals you see for the athletes you manage.',
    length: '1½ minutes',
    audience: 'managers',
    features: ['communityHours'],
  },
  {
    file: 'more-committee-01-approving-community-hours',
    title: 'Approving community hours',
    detail:
      'Approving logs, sending one back with a reason, and why your own aren’t in your list.',
    length: '1½ minutes',
    audience: 'committee',
    features: ['communityHours'],
  },
  {
    file: 'more-committee-02-posting-community-opportunities',
    title: 'Posting community opportunities',
    detail:
      'Posting an opportunity, naming a club adult for under 18s, and confirming who came.',
    length: '2½ minutes',
    audience: 'committee',
    features: ['communityHours'],
  },
  {
    file: 'more-committee-03-the-community-hours-season-report',
    title: 'The community hours season report',
    detail: 'Every athlete’s hours and this season’s opportunities, in numbers, and as a PDF.',
    length: '1½ minutes',
    audience: 'committee',
    features: ['communityHours'],
  },
  {
    file: 'more-admins-01-turning-on-the-new-features',
    title: 'Turning on the new features',
    detail:
      'Milestones, Tests and records, Club records, Game day card and Community hours in Club features.',
    length: '2 minutes',
    audience: 'admins',
  },
  {
    file: 'more-admins-02-approving-milestones',
    title: 'Approving milestones',
    detail:
      'Checking what HQ suggests, adding your own, taking one down, and entering earlier counts.',
    length: '2 minutes',
    audience: 'admins',
    features: ['milestones'],
  },
  {
    file: 'more-admins-03-the-clubs-tests',
    title: 'The club’s tests',
    detail:
      'Choosing the tests the club uses, switching one off, and adding the club’s own.',
    length: '1½ minutes',
    audience: 'admins',
    features: ['fitnessTests'],
  },
  {
    file: 'more-admins-04-community-hours-target-and-extra-hours',
    title: 'Community hours target and extra hours',
    detail:
      'The season’s target, the name for extra hours, an athlete’s extra hours, and adjusting their hours by hand.',
    length: '2½ minutes',
    audience: 'admins',
    features: ['communityHours'],
  },
  {
    file: 'more-admins-05-reminding-athletes-to-log-hours',
    title: 'Reminding athletes to log hours',
    detail: 'Sending athletes with hours left to log a reminder, and stopping it.',
    length: '1½ minutes',
    audience: 'admins',
    features: ['communityHours'],
  },
  {
    file: 'more-admins-06-club-records',
    title: 'Club records',
    detail: 'Turning on club records, what they show, who sees them and how they are kept.',
    length: '2 minutes',
    audience: 'admins',
    features: ['fitnessTests', 'clubRecords'],
  },
  {
    file: 'newer-everyone-01-nominating-for-an-award',
    title: 'Nominating for an award',
    detail:
      'Nominating people for an award before the vote, and who sees your nominations.',
    length: '1½ minutes',
    audience: 'everyone',
    features: ['awards'],
    notFor: ['guest', 'volunteer', 'studio', 'guardian', 'physio', 'statistician'],
  },
  {
    file: 'newer-athletes-01-your-tour-roster',
    title: 'Your tour roster',
    detail:
      'Finding your tour, accepting and finishing your jobs, handing one back, and who does what each day.',
    length: '2½ minutes',
    audience: 'athletes',
    features: ['tours'],
  },
  {
    file: 'newer-parents-01-your-childs-tour-jobs',
    title: 'Your child’s tour jobs',
    detail:
      'Seeing your child’s tour jobs and the to-dos you get.',
    length: '1½ minutes',
    audience: 'guardians',
    features: ['tours'],
  },
  {
    file: 'newer-managers-01-running-a-tour-roster',
    title: 'Running a tour roster',
    detail:
      'Adding meals and tasks, giving days out evenly, skipping a day, and handed-back jobs.',
    length: '2 minutes',
    audience: 'managers',
    features: ['tours'],
  },
  {
    file: 'newer-coaches-01-bringing-athletes-in-for-a-tour',
    title: 'Bringing athletes in for a tour',
    detail:
      'Adding athletes to your team for a tour, taking them off, and marking an athlete not touring.',
    length: '2 minutes',
    audience: 'coaches',
    features: ['tours'],
  },
  {
    file: 'newer-coaches-02-bringing-an-athlete-in-for-a-game',
    title: 'Bringing an athlete in for a game',
    detail:
      'Playing up for one game, asking their head coach, and releasing or keeping your own athlete.',
    length: '2 minutes',
    audience: 'coaches',
    features: ['playingUp'],
  },
  {
    file: 'newer-coaches-03-score-cards-after-each-match',
    title: 'Score cards after each match',
    detail:
      'Scoring each athlete from 0 to 10 after a match, and skipping anyone who didn’t play.',
    length: '1½ minutes',
    audience: 'coaches',
    features: ['awards'],
  },
  {
    file: 'newer-committee-01-the-playing-up-report',
    title: 'The playing up report',
    detail:
      'Every ask to bring an athlete in, the answers and how long they took, and saving it as a PDF.',
    length: '1½ minutes',
    audience: 'committee',
    features: ['playingUp'],
  },
  {
    file: 'newer-admins-01-setting-up-a-tour',
    title: 'Setting up a tour',
    detail:
      'A tour’s name, days and touring teams, bringing athletes in, and changing it later.',
    length: '2 minutes',
    audience: 'admins',
    features: ['tours'],
  },
  {
    file: 'newer-admins-02-competitions-and-playing-up',
    title: 'Competitions and playing up',
    detail:
      'What each competition is for, the moves it allows, and confirming games played.',
    length: '2 minutes',
    audience: 'admins',
    features: ['playingUp'],
  },
  {
    file: 'newer-admins-03-nominations-and-score-cards',
    title: 'Nominations and score cards',
    detail:
      'Setting up nominations first or a score card, and looking after the shortlist.',
    length: '2 minutes',
    audience: 'admins',
    features: ['awards'],
  },
  {
    file: 'selections-admins-01-setting-up-a-tablet-for-a-guest-selector',
    title: 'Setting up a tablet for a guest selector',
    detail:
      'Selector mode from start to finish: adding the guest, their check, starting it on the club’s tablet and logging out.',
    length: '4 minutes',
    audience: 'admins',
    features: ['selectionAssessments'],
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
 * always sees the groups for a role or title they hold (Matt, 7 December
 * 2026: "We should always show the appropriate video guides"). Either way,
 * only the videos whose features the club has on. Empty groups are left out.
 */
export function videosFor(
  roles: AppRole[],
  {
    admin,
    features,
    titles = [],
  }: {
    admin: boolean;
    features?: Partial<Record<FeatureKey, boolean>>;
    titles?: VideoTitle[];
  },
  videos: VideoTutorial[] = VIDEO_TUTORIALS,
): VideoGroup[] {
  // A video about a feature the club has off isn't offered, to anyone.
  if (features) videos = videos.filter((video) => (video.features ?? []).every((key) => features[key]));
  // Nor is a video with nothing in it for any role the member holds.
  if (!admin) {
    videos = videos.filter(
      (video) => !video.notFor || roles.length === 0 || roles.some((role) => !video.notFor?.includes(role)),
    );
  }
  return (Object.keys(VIDEO_AUDIENCES) as VideoAudience[])
    .filter((audience) => {
      const who = VIDEO_AUDIENCES[audience];
      if (admin || (!who.roles && !who.titles)) return true;
      return (
        (who.roles ?? []).some((role) => roles.includes(role)) ||
        (who.titles ?? []).some((title) => titles.includes(title))
      );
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

/** What the Video tutorials card says: how many. */
export function videosDetail(count: number): string {
  return count === 1
    ? 'A short video that walks through how something is done, step by step.'
    : `${count} short videos that walk through how things are done, step by step.`;
}

/** Every video's file name, for the test that keeps them in step with docs/videos. */
export const VIDEO_FILES = VIDEO_TUTORIALS.map((video) => video.file);
