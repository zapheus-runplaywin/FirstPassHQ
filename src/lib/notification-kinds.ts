import { useAuth } from '@/lib/auth';
import { useClub } from '@/lib/club';
import { useIsGoalAthlete, useIsGoalCoach } from '@/lib/goals';
import { useGetsMessages } from '@/lib/messages';
import { hasRole, rolesOf } from '@/lib/roles';
import { useRouteAccess } from '@/lib/route-access';

/** A kind of notification with its own switch, named as `my_notification_kinds` names it. */
export type NotificationKind =
  | 'messages'
  | 'chat'
  | 'events'
  | 'check_ins'
  | 'goals'
  | 'awards_surveys'
  | 'selections'
  | 'community_hours'
  | 'tours'
  | 'club_jobs'
  | 'birthdays';

/** One switch on the Notifications screen. */
export type NotificationChoice = { kind: NotificationKind; title: string; detail: string };

/** Joins what a switch covers, leaving out what the club or member doesn't have. */
const list = (...parts: (string | false)[]) => {
  const said = parts.filter((part): part is string => !!part);
  const all =
    said.length > 1 ? `${said.slice(0, -1).join(', ')} and ${said[said.length - 1]}` : (said[0] ?? '');
  return all.charAt(0).toUpperCase() + all.slice(1);
};

/**
 * The switches this member has, in order (PUSH-5): only the kinds they can
 * get, from their roles and the features the club uses. The database decides
 * what is sent; this only leaves out switches that would do nothing.
 */
export function useNotificationKinds(): NotificationChoice[] {
  const { profile, isAdmin } = useAuth();
  const { features } = useClub();
  const can = useRouteAccess();
  const getsMessages = useGetsMessages();
  const isGoalAthlete = useIsGoalAthlete();
  const isGoalCoach = useIsGoalCoach();
  if (profile?.status !== 'approved') return [];

  const isGuardian = hasRole(profile, 'guardian');
  const onlyGuardian = rolesOf(profile).every((role) => role === 'guardian');
  const goals = features.goals && (isGoalAthlete || isGoalCoach);
  // KPI reviews are written and confirmed by the people they're for and their
  // setters; a child's parents only read them.
  const kpis = can.kpis && !onlyGuardian;
  const checkIns = features.checkIns && can.checkIn;
  const awards = features.awards && can.awards;
  const surveys = features.surveys && can.answerSurveys;
  const selections = can.assessments || can.selectionAudits || can.selectionInfo || (features.selectionAssessments && isAdmin);
  const plans = features.sessionPlans && can.readSessionPlans;
  const training = features.integrity && can.training;
  const registers = can.reviewPolicy || can.declareConflicts;

  const choices: (NotificationChoice | false)[] = [
    getsMessages &&
      features.messages && {
        kind: 'messages',
        title: 'Messages',
        detail: 'Messages sent to you. It says who from, never what it says.',
      },
    getsMessages &&
      features.messages &&
      features.chatGroups && {
        kind: 'chat',
        title: 'Chat group posts',
        detail: 'Posts in your groups. You can also mute one group in Messages.',
      },
    features.calendar && {
      kind: 'events',
      title: 'Event changes',
      detail: 'Events you see that are cancelled, put back on or moved',
    },
    (checkIns || features.dailyStreaks) && {
      kind: 'check_ins',
      title:
        checkIns && features.dailyStreaks ? 'Check-ins and streaks' : checkIns ? 'Check-ins' : 'Streaks',
      detail: `${list(checkIns && 'your daily check-in', features.dailyStreaks && 'your daily actions')}, only if still to do`,
    },
    (goals || kpis) && {
      kind: 'goals',
      title: goals && kpis ? 'Goals and KPIs' : goals ? 'Goals' : 'KPIs',
      detail: list(goals && 'game goals', goals && 'reflections', kpis && 'KPI reviews'),
    },
    (awards || surveys) && {
      kind: 'awards_surveys',
      title: awards && surveys ? 'Awards and surveys' : awards ? 'Awards' : 'Surveys',
      detail: list(awards && 'votes', awards && 'nominations', surveys && 'surveys to answer'),
    },
    (selections || plans) && {
      kind: 'selections',
      title:
        selections && plans ? 'Selections and session plans' : selections ? 'Selections' : 'Session plans',
      detail: list(selections && 'selection dates and feedback', plans && 'plans shared with you'),
    },
    can.communityHours && {
      kind: 'community_hours',
      title: 'Community hours',
      detail: 'Opportunities, places and hours to sort out',
    },
    can.tours && {
      kind: 'tours',
      title: 'Tours',
      detail: isGuardian ? 'Tour tasks, yours and your child’s' : 'Tour tasks to accept or do',
    },
    (isAdmin || getsMessages) && {
      kind: 'club_jobs',
      title: 'Club jobs',
      detail: list(
        isAdmin && 'join requests',
        features.attendance && can.takeAttendance && 'absences to review',
        training && 'integrity training',
        registers && 'policies',
        'the code of conduct',
        isAdmin && 'record keeping',
      ),
    },
    features.celebrations && {
      kind: 'birthdays',
      title: 'Birthdays',
      detail: isGuardian ? 'A happy birthday at 9 am, yours or your child’s' : 'A happy birthday at 9 am on the day',
    },
  ];
  return choices.filter((choice): choice is NotificationChoice => !!choice);
}
