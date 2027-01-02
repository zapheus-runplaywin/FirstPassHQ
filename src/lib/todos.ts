import type { Href } from 'expo-router';

import type { SelectionTodo } from '@/lib/assessments';
import { slotTitle } from '@/lib/awards';
import { clubDay } from '@/lib/club-time';
import { blocksTodoTitle } from '@/lib/chat-blocks';
import { formatHours, type CommunityHoursHome } from '@/lib/community-hours';
import { playUpTodos, type PlayUpsHome } from '@/lib/playing-up';
import { toursTodos, type ToursHome } from '@/lib/tours';
import type { ConcernClock } from '@/lib/concerns';
import { clearanceLateness, type ConcernTimes, DEFAULT_CONCERN_TIMES } from '@/lib/concern-times';
import { formatShortDay } from '@/lib/format';
import { gamePhase, gameTitle } from '@/lib/goals';
import { formatDateString, type LoggedInjury, toDateString } from '@/lib/injuries';
import { leftToday, type RehabHome } from '@/lib/rehab';
import type { KpiReviewTodo } from '@/lib/kpis';
import type { MedicalReview } from '@/lib/medical';
import { memberTodoHref } from '@/lib/member-todos';
import type { MyConflictDeclaration, PolicyReview } from '@/lib/registers';
import { closingDay, surveysToAnswer, type MySurvey } from '@/lib/surveys';
import { WWCC_WARNING_DAYS } from '@/lib/safety';
import { dueLabel, isOutstanding, type MyTraining } from '@/lib/training';
import type {
  AwardNominationSlot,
  AwardSlot,
  CoachTeamGame, GoalGame, Injury, MyWwccSubmission } from '@/lib/types';
import type { SafetyTodos } from '@/lib/use-pending-requests';
import { seasonLabel } from '@/lib/use-teams';

/**
 * A concern the member is chased about, as a to-do: references only, never
 * details. The titles match the push the database sends.
 */
export function concernClockTodo(clock: ConcernClock): Todo {
  const ref = clock.reference;
  const byStage: Record<ConcernClock['stage'], { title: string; alert: TodoAlert }> = {
    refer: { title: `Refer ${ref} or record why not`, alert: URGENT },
    new_late: { title: `Nothing recorded on ${ref} yet`, alert: { level: 'red', label: 'Late' } },
    important: {
      title: `${ref} has had nothing recorded for a while`,
      alert: { level: 'amber', label: 'Important' },
    },
    urgent: { title: `${ref} is urgent: nothing recorded for too long`, alert: URGENT },
  };
  const { title, alert } = byStage[clock.stage];
  return {
    key: `concern-clock-${clock.concern_id}`,
    title,
    detail: clock.escalated ? 'Escalated to you' : 'You lead this concern',
    href: `/concerns/${clock.concern_id}` as Href,
    alert,
  };
}

/** Something the member still has to do, shown at the top of the home screen. */
export type Todo = {
  key: string;
  title: string;
  detail: string;
  href: Href;
  /** Such as "2026-10-17", when it has to be done by a certain day. */
  dueOn?: string;
  /** A red or amber warning: overdue or due soon, or a safety check needing attention. */
  alert?: TodoAlert;
};

/**
 * Red for overdue or missing, amber for due soon or needing a check. An
 * urgent red one (a new concern) goes above every other warning.
 */
export type TodoAlert = { level: 'red' | 'amber'; label: string; urgent?: boolean };

/** A new concern about a child can't wait behind anything else. */
export const URGENT: TodoAlert = { level: 'red', label: 'Urgent', urgent: true };

/** To-dos due within this many days of today get an amber warning. */
export const DUE_SOON_DAYS = 3;

/** Red "Overdue", amber "Due soon" for within three days, or null. */
export function dueAlert(dueOn: string | null | undefined, today = new Date()): TodoAlert | null {
  if (!dueOn) return null;
  if (dueOn < toDateString(today)) return { level: 'red', label: 'Overdue' };
  const soon = new Date(today.getFullYear(), today.getMonth(), today.getDate() + DUE_SOON_DAYS);
  return dueOn <= toDateString(soon) ? { level: 'amber', label: 'Due soon' } : null;
}

/**
 * Urgent warnings first, then red, then amber, then the rest in the order
 * they came. Within red and amber, the earliest due date comes first.
 */
export function sortByAlert<T>(
  items: T[],
  alertOf: (item: T) => TodoAlert | null | undefined,
  dueOf: (item: T) => string | null | undefined,
) {
  const rank = (item: T) => {
    const alert = alertOf(item);
    if (alert?.urgent) return -1;
    return alert?.level === 'red' ? 0 : alert?.level === 'amber' ? 1 : 2;
  };
  return items
    .map((item, index) => ({ item, index, rank: rank(item), due: dueOf(item) ?? '9999' }))
    .sort((a, b) => {
      if (a.rank !== b.rank) return a.rank - b.rank;
      if (a.rank < 2 && a.due !== b.due) return a.due.localeCompare(b.due);
      return a.index - b.index;
    })
    .map(({ item }) => item);
}

/**
 * Everything the member owes, daily items first, built from what the home
 * screen has already loaded. Each item disappears once it's done.
 *
 * `member_todos` in the database works out the same list for push
 * notifications (supabase/migrations/20261112050000_todo_push_notifications.sql).
 * When an item is added or changed here, change it there too, in a new migration.
 */
export function buildTodos({
  userId,
  injuries,
  loggedInjuries = [],
  rehab = null,
  pendingCount,
  needsCheckIn,
  flaggedAthletes,
  awardSlots = [],
  nominationSlots = [],
  safety = null,
  goals = null,
  goalReflectionsToAnswer = 0,
  goalCommentsTeamId,
  teamGames = [],
  training = [],
  certificatesToCheck = 0,
  declarationWaiting = false,
  applicationDeclarationWaiting = false,
  ownCheck = null,
  wwccSubmission = null,
  newConcerns = 0,
  concernClocks = [],
  messageAccess = null,
  chatBlocksWaiting = 0,
  eventSuggestions = 0,
  milestonesToApprove = 0,
  declinedEvents = [],
  wellbeingFlagAlerts = 0,
  loadPatternAlerts = 0,
  loadFlags = 0,
  absencesToReview = 0,
  consentsNeeded = [],
  conduct = [],
  kpiReviews = [],
  communityHours = null,
  tours = null,
  playUps = null,
  surveys = [],
  medicalReviews = [],
  policyReviews = [],
  selectionTodos = [],
  conflictDeclaration = null,
  concernTimes = DEFAULT_CONCERN_TIMES,
  today = new Date(),
}: {
  userId: string | undefined;
  injuries: Injury[];
  /** Injuries a coach, manager or physio logged for the member or their child, not yet opened. */
  loggedInjuries?: LoggedInjury[];
  /** Rehab exercises: today's for the member or a child with no sign-in, and plans to review. */
  rehab?: RehabHome | null;
  pendingCount: number;
  /** An athlete who hasn't done today's check-in. */
  needsCheckIn: boolean;
  /** Athletes the member coaches who flagged a low score today. */
  flaggedAthletes: number;
  /** Award votes open to the member. */
  awardSlots?: AwardSlot[];
  /** Award nominations open to the member. */
  nominationSlots?: AwardNominationSlot[];
  /** Child-safety follow-ups, for admins. */
  safety?: SafetyTodos | null;
  /** The athlete's next game and last played game, for game goals. */
  goals?: { next: GoalGame | null; recent: GoalGame[] } | null;
  /** Reflections from athletes the member coaches that no coach has answered. */
  goalReflectionsToAnswer?: number;
  /** A squad or team with reflections waiting, whose page the to-do opens. */
  goalCommentsTeamId?: string;
  /** Next and last games of the groups the member coaches, for team goals. */
  teamGames?: CoachTeamGame[];
  /** Integrity training for the member and the athletes they are a guardian of. */
  training?: MyTraining[];
  /** Training certificates waiting for the committee that the member can check. */
  certificatesToCheck?: number;
  /** An admin recorded a volunteer exemption the member hasn't accepted yet. */
  declarationWaiting?: boolean;
  /** An admin recorded the member's check application, and they haven't accepted its declaration. */
  applicationDeclarationWaiting?: boolean;
  /**
   * Why the member should send in their own Working With Children Check: a
   * role paused for want of one, or their card expiring soon. Null when they
   * needn't, or can't (stood down, or no role that needs one).
   */
  ownCheck?: 'paused' | 'admin-missing' | 'expiring' | null;
  /** The card the member sent in themselves, waiting for an admin or sent back. */
  wwccSubmission?: MyWwccSubmission | null;
  /** Concerns nobody has acted on yet, for the people who handle them. */
  newConcerns?: number;
  /** Concerns late, to refer, Important or Urgent, or escalated to the member. */
  concernClocks?: ConcernClock[];
  /**
   * Message access requests waiting for the member's answer, the member's own
   * approved access still open, and (for admins) whether the club has only one
   * admin, who couldn't answer a request about themselves.
   */
  messageAccess?: {
    to_decide: number;
    open_access: number;
    only_one_admin: boolean;
    late?: 'important' | 'urgent' | null;
  } | null;
  /**
   * Blocks in chat groups no admin, Child Safety Officer or Complaints Manager
   * has followed up yet, leaving out any the member is part of.
   */
  chatBlocksWaiting?: number;
  /** Events suggested for a calendar kept in the app, waiting for an admin's answer. */
  eventSuggestions?: number;
  /** Milestones HQ suggests, waiting for an admin to approve or leave. */
  milestonesToApprove?: number;
  /** The member's own suggested events an admin declined, until they clear them away. */
  declinedEvents?: { id: string; title: string }[];
  /** Athletes flagged on 3 or more days in the last 7, for the Child Safety Officer. */
  wellbeingFlagAlerts?: number;
  /** Children whose training load shows a pattern, for the Child Safety Officer. */
  loadPatternAlerts?: number;
  /** Athletes the member coaches with a training load flag nobody has talked about. */
  loadFlags?: number;
  /** Absences reported or withdrawn for the member's squads and teams since they last looked. */
  absencesToReview?: number;
  /** A guardian's children under 18 still waiting for their consent. */
  consentsNeeded?: { id: string; name: string; detail?: string }[];
  /** Code of conduct acceptances still owed this season, for the member and their children. */
  conduct?: { id: string; name: string; forChild: boolean }[];
  /** Season KPI reviews to write, and the member's own to confirm. */
  kpiReviews?: KpiReviewTodo[];
  /** Community hours: logs waiting for the member to approve, and logs sent back to them or their child. */
  communityHours?: Pick<CommunityHoursHome, 'to_approve' | 'people'> | null;
  /** Tours: tasks to accept, today's tasks (the member's and their child's), and days handed back. */
  tours?: ToursHome | null;
  /** Playing up: asks to answer, the member's athletes playing up, games to confirm (PLAY-*). */
  playUps?: PlayUpsHome | null;
  /** Surveys sent to the member, including ones already answered. */
  surveys?: MySurvey[];
  /** Medical details the member keeps that need adding or their yearly check. */
  medicalReviews?: MedicalReview[];
  /** Policies the member owns whose review is due within 30 days or overdue. */
  policyReviews?: PolicyReview[];
  /** Selection dates close or overdue, and athletes with nothing written near a round's end. */
  selectionTodos?: SelectionTodo[];
  /** The member's conflict-of-interest declaration this season, if they make one. */
  conflictDeclaration?: MyConflictDeclaration | null;
  /** The club's times, for how long a clearance can wait for sign-off. */
  concernTimes?: Pick<ConcernTimes, 'clearance_important_days' | 'clearance_urgent_days'>;
  today?: Date;
}): Todo[] {
  const todos: Todo[] = [];

  // A concern about a child can't wait, so it comes first, marked urgent.
  if (newConcerns > 0) {
    todos.push({
      key: 'concerns',
      title: `Look at ${newConcerns} new ${newConcerns === 1 ? 'concern' : 'concerns'}`,
      detail: 'Refer child abuse and serious crimes to Police straight away',
      href: '/concerns',
      alert: URGENT,
    });
  }

  // Concerns past the club's times, or escalated to the member.
  for (const clock of concernClocks) todos.push(concernClockTodo(clock));

  // A safeguarding officer is waiting to look into a concern.
  if (messageAccess && messageAccess.to_decide > 0) {
    const n = messageAccess.to_decide;
    todos.push({
      key: 'message-access-decide',
      title: `Answer ${n} ${n === 1 ? 'request' : 'requests'} to read messages`,
      detail: 'From the Child Safety Officer or Complaints Manager, for a concern',
      href: '/concerns/message-access',
      alert:
        messageAccess.late === 'urgent'
          ? URGENT
          : messageAccess.late === 'important'
            ? { level: 'red', label: 'Important' }
            : { level: 'red', label: 'Waiting' },
    });
  }
  if (messageAccess && messageAccess.open_access > 0) {
    todos.push({
      key: 'message-access-open',
      title: 'Read the messages you were approved to read',
      detail: 'Your access lasts 24 hours from approval',
      href: '/concerns/message-access',
      alert: { level: 'amber', label: 'Within 24 hours' },
    });
  }
  if (messageAccess?.only_one_admin) {
    todos.push({
      key: 'second-admin',
      title: 'Add a second admin',
      detail: "A backup when you're away, and someone to verify your own check",
      href: '/admin',
      alert: { level: 'amber', label: 'Needs checking' },
    });
  }

  // A member blocked someone in a chat group: check in with them.
  if (chatBlocksWaiting > 0) {
    todos.push({
      key: 'chat-blocks',
      title: blocksTodoTitle(chatBlocksWaiting),
      detail: 'A member blocked someone. Check in with them',
      href: '/concerns/blocks',
      alert: { level: 'amber', label: 'Needs checking' },
    });
  }

  // A run of low check-ins can be the first sign something is wrong.
  if (wellbeingFlagAlerts > 0) {
    todos.push({
      key: 'wellbeing-flags',
      title: `Look at ${wellbeingFlagAlerts} ${wellbeingFlagAlerts === 1 ? 'athlete' : 'athletes'} flagged 3 times this week`,
      detail: 'Low check-in scores on 3 of the last 7 days',
      href: '/concerns/wellbeing',
    });
  }

  if (loadPatternAlerts > 0) {
    todos.push({
      key: 'load-patterns',
      title: `Look at ${loadPatternAlerts} ${loadPatternAlerts === 1 ? 'child’s' : 'children’s'} training load`,
      detail: 'Patterns in what they log, to look into with their coach or parent',
      href: '/concerns/load',
    });
  }

  // Their club role stays paused until they accept, so it comes first.
  if (declarationWaiting) {
    todos.push({
      key: 'volunteer-declaration',
      title: 'Accept the exemption declaration',
      detail: 'Your club role starts once you do',
      href: '/declaration',
    });
  }
  if (applicationDeclarationWaiting) {
    todos.push({
      key: 'wwcc-application-declaration',
      title: 'Confirm your Working With Children Check application',
      detail: 'It counts as your check once you accept the declaration',
      href: '/wwcc-application',
    });
  }

  // A card the member sent in that an admin sent back, or a paused role that
  // waits on their card. Nothing while a card they sent is waiting.
  if (wwccSubmission?.status === 'returned') {
    todos.push({
      key: 'wwcc-send-again',
      title: 'Send your Working With Children Check again',
      detail: wwccSubmission.return_note
        ? `Sent back: ${wwccSubmission.return_note}`
        : 'A club admin sent it back',
      href: '/wwcc',
      alert: ownCheck === 'paused' ? { level: 'red', label: 'Paused' } : undefined,
    });
  } else if (!wwccSubmission && ownCheck === 'paused') {
    todos.push({
      key: 'wwcc-send',
      title: 'Add your Working With Children Check',
      detail: 'Your role is paused until a club admin checks it',
      href: '/wwcc',
      alert: { level: 'red', label: 'Paused' },
    });
  } else if (!wwccSubmission && ownCheck === 'admin-missing') {
    // An admin keeps every admin power without a card, so only this asks.
    todos.push({
      key: 'wwcc-send',
      title: 'Add your Working With Children Check',
      detail: 'Admins need a current check. Another admin checks your card.',
      href: '/wwcc',
      alert: { level: 'red', label: 'Missing' },
    });
  } else if (!wwccSubmission && ownCheck === 'expiring') {
    todos.push({
      key: 'wwcc-send',
      title: 'Add your renewed Working With Children Check',
      detail: 'Your card expires soon. Once you’ve renewed it, send the new card.',
      href: '/wwcc',
      alert: { level: 'amber', label: 'Expiring' },
    });
  }

  for (const child of consentsNeeded) {
    todos.push({
      key: `consent-${child.id}`,
      title: `Give consent for ${child.name}`,
      detail: child.detail ?? 'Choose who sees their check-ins and injury details',
      href: `/consent/${child.id}`,
    });
  }

  for (const person of conduct) {
    todos.push({
      key: `conduct-${person.id}`,
      title: person.forChild
        ? `Accept the code of conduct for ${person.name}`
        : 'Accept the code of conduct',
      detail: person.forChild
        ? 'Go through it with them. Every member accepts it each season.'
        : 'Every member accepts it each season',
      href: { pathname: '/conduct/[id]', params: { id: person.id } },
    });
  }

  if (needsCheckIn) {
    todos.push({
      key: 'check-in',
      title: 'Do your daily check-in',
      detail: 'Sleep, soreness, stress and mood. It takes 30 seconds.',
      href: '/check-in',
    });
  }

  if (flaggedAthletes > 0) {
    todos.push({
      key: 'check-in-flags',
      title: `Check in with ${flaggedAthletes} ${flaggedAthletes === 1 ? 'athlete' : 'athletes'}`,
      detail: 'They scored low on today’s check-in',
      href: '/check-ins',
    });
  }

  if (loadFlags > 0) {
    todos.push({
      key: 'load-flags',
      title: `Talk with ${loadFlags} ${loadFlags === 1 ? 'athlete' : 'athletes'} about their training load`,
      detail: 'A conversation starter from the sessions they log, not a diagnosis',
      href: '/check-ins/load',
    });
  }

  if (absencesToReview > 0) {
    todos.push({
      key: 'absences-to-review',
      title: `Review ${absencesToReview} new or changed ${absencesToReview === 1 ? 'absence' : 'absences'}`,
      detail: 'Athletes in your squads and teams reported or withdrew an absence',
      href: '/attendance',
    });
  }

  // A coach, manager or physio logged an injury at training or a game.
  for (const logged of loggedInjuries) {
    const whose =
      logged.athlete_id === userId ? 'you' : (logged.athlete_name ?? 'your athlete');
    todos.push({
      key: `injury-logged-${logged.injury_id}`,
      title: `Look at the injury ${logged.logged_by_name ?? 'a club member'} logged for ${whose}`,
      detail: `${logged.body_area} · logged by their ${logged.logged_by_role}. Add the physio’s updates from there.`,
      href: { pathname: '/injuries/[id]', params: { id: logged.injury_id } },
    });
  }

  // One a day for all of a person's rehab exercises, never with a warning and
  // never naming the injury (INJ-21).
  for (const person of rehab?.people ?? []) {
    const left = leftToday(person);
    if (!person.acts || left === 0) continue;
    const whose =
      person.athlete_id === userId ? 'today’s' : `${person.athlete_name ?? 'your child'}’s`;
    todos.push({
      key: `rehab-${person.athlete_id}`,
      title: `Do ${whose} rehab exercises`,
      detail: left === person.today.length ? `${left} to tick off` : `${left} of ${person.today.length} left`,
      href: { pathname: '/rehab/[athlete]', params: { athlete: person.athlete_id } },
    });
  }

  // Nobody keeping a plan by its review date stops it.
  for (const review of rehab?.reviews ?? []) {
    const whose =
      review.athlete_id === userId ? 'your' : `${review.athlete_name ?? 'an athlete'}’s`;
    todos.push({
      key: `rehab-review-${review.injury_id}-${review.source}`,
      title:
        review.source === 'club'
          ? `Review ${whose} rehab exercises`
          : `Check ${whose} rehab exercises are up to date`,
      detail: `Keep, change or end them. They stop after ${formatDateString(review.review_on)}.`,
      href: { pathname: '/injuries/rehab', params: { id: review.injury_id } },
      dueOn: review.review_on,
    });
  }

  // Return-to-play sign-offs hold an athlete out of training until they are done.
  // One waiting longer than the club's times is Important, then Urgent.
  const toSignOff = injuries.filter((i) => i.waiting_for_me);
  const lateness = toSignOff.map((i) =>
    clearanceLateness(i.last_update_at ?? i.created_at, concernTimes, today),
  );
  const signOffAlert: TodoAlert | undefined = lateness.includes('urgent')
    ? { level: 'red', label: 'Urgent' }
    : lateness.includes('important')
      ? { level: 'amber', label: 'Important' }
      : undefined;
  if (toSignOff.length === 1) {
    const injury = toSignOff[0];
    todos.push({
      key: 'injury-sign-off',
      title: `Review ${injury.athlete_name ?? 'an athlete'}’s clearance`,
      detail: `${injury.body_area} · waiting for your sign-off`,
      href: { pathname: '/injuries/[id]', params: { id: injury.id } },
      ...(signOffAlert ? { alert: signOffAlert } : {}),
    });
  } else if (toSignOff.length > 1) {
    todos.push({
      key: 'injury-sign-off',
      title: `Review ${toSignOff.length} injury clearances`,
      detail: waitingLabel(uniqueNames(toSignOff.map((i) => i.athlete_name ?? 'An athlete'))),
      href: '/injuries',
      ...(signOffAlert ? { alert: signOffAlert } : {}),
    });
  }

  // A physio confirms each new injury of their athletes, from their own assessment.
  const toAcknowledge = injuries.filter((i) => i.can_acknowledge && i.status === 'injured');
  if (toAcknowledge.length === 1) {
    const injury = toAcknowledge[0];
    todos.push({
      key: 'injury-acknowledge',
      title: `Confirm ${injury.athlete_name ?? 'an athlete'}’s injury`,
      detail: `${injury.body_area} · new injury`,
      href: { pathname: '/injuries/[id]', params: { id: injury.id } },
    });
  } else if (toAcknowledge.length > 1) {
    todos.push({
      key: 'injury-acknowledge',
      title: `Confirm ${toAcknowledge.length} injuries`,
      detail: `New injuries for ${joinNames(uniqueNames(toAcknowledge.map((i) => i.athlete_name ?? 'an athlete')))}`,
      href: '/injuries',
    });
  }

  // An athlete's own injury that has gone past the day they expected to be back.
  const todayString = toDateString(today);
  for (const injury of injuries) {
    if (
      !injury.can_report ||
      injury.status !== 'injured' ||
      !injury.expected_return ||
      injury.expected_return > todayString
    ) {
      continue;
    }
    const whose =
      injury.athlete_id === userId ? 'your' : `${injury.athlete_name ?? 'your athlete'}’s`;
    todos.push({
      key: `injury-update-${injury.id}`,
      title: `Update ${whose} ${injury.body_area.toLowerCase()} injury`,
      detail: `Expected back ${formatDateString(injury.expected_return)}. Ask for clearance or change the date.`,
      href: { pathname: '/injuries/[id]', params: { id: injury.id } },
      dueOn: injury.expected_return,
    });
  }

  // Goals close when the game starts, so they come before anything that can wait.
  const next = goals?.next;
  if (next && next.goal_count === 0 && gamePhase(next, today) === 'open') {
    todos.push({
      key: 'game-goals',
      title: `Set your goals for ${gameTitle(next)}`,
      detail: `${formatShortDay(new Date(next.starts_at))} · goals close when the game starts`,
      href: goalHref(next, userId),
      dueOn: clubDay(next.starts_at),
    });
  }

  // Every game played in the last week whose goals the athlete hasn't reflected on,
  // oldest first, so two games in one week each get their own reminder.
  const toReflect = (goals?.recent ?? [])
    .filter(
      (game) =>
        game.reflected_count < game.goal_count &&
        today.getTime() - new Date(game.played_at).getTime() < REFLECT_WITHIN_MS,
    )
    .reverse();
  for (const game of toReflect) {
    todos.push({
      key: `game-reflection-${game.fixture_id}`,
      title: `Reflect on ${gameTitle(game)}`,
      detail: 'How did your goals go?',
      href: goalHref(game, userId),
    });
  }

  for (const game of teamGames) {
    if (!game.is_next || game.goal_count > 0 || gamePhase(game, today) !== 'open') continue;
    todos.push({
      key: `team-goals-${game.fixture_id}`,
      title: `Set team goals for ${game.team_name}`,
      detail: `${gameTitle(game)} · ${formatShortDay(new Date(game.starts_at))}`,
      href: { pathname: '/goals/team', params: { fixture: game.fixture_id } },
      dueOn: clubDay(game.starts_at),
    });
  }

  if (goalReflectionsToAnswer > 0 && goalCommentsTeamId) {
    todos.push({
      key: 'goal-comments',
      title: `Comment on ${goalReflectionsToAnswer} goal ${goalReflectionsToAnswer === 1 ? 'reflection' : 'reflections'}`,
      detail: 'Your athletes have said how their game went',
      href: { pathname: '/team/[id]', params: { id: goalCommentsTeamId } },
    });
  }

  // Match votes close a couple of days after the game, so they come before join requests.
  const toVote = awardSlots.filter((s) => !s.voted);
  if (toVote.length === 1) {
    const slot = toVote[0];
    todos.push({
      key: 'award-vote',
      title: `Vote for ${slot.award_name}`,
      detail: slotTitle(slot) || 'Voting is open',
      href: {
        pathname: '/awards/vote',
        params: {
          award: slot.award_id,
          team: slot.team_id ?? '',
          fixture: slot.fixture_id ?? '',
          preseason: slot.preseason ? '1' : '',
        },
      },
    });
  } else if (toVote.length > 1) {
    todos.push({
      key: 'award-vote',
      title: `Vote in ${toVote.length} awards`,
      detail: 'Voting is open',
      href: '/awards',
    });
  }

  // Nominations come before the vote, and only the ones not made yet wait.
  const toNominate = nominationSlots.filter((s) => s.nominated === 0);
  if (toNominate.length === 1) {
    const slot = toNominate[0];
    todos.push({
      key: 'award-nominate',
      title: `Nominate for ${slot.award_name}`,
      detail: slot.team_name ?? 'Nominations are open',
      href: {
        pathname: '/awards/nominate',
        params: { award: slot.award_id, team: slot.team_id ?? '' },
      },
    });
  } else if (toNominate.length > 1) {
    todos.push({
      key: 'award-nominate',
      title: `Nominate in ${toNominate.length} awards`,
      detail: 'Nominations are open',
      href: '/awards',
    });
  }

  // Integrity training, soonest due first. A long list is one item.
  const toComplete = training.filter(isOutstanding).sort((a, b) => a.due_on.localeCompare(b.due_on));
  if (toComplete.length > 2) {
    // Name whose courses they are, so a parent of several children can tell.
    const whose = uniqueNames(
      toComplete.map((row) => (row.is_me ? 'you' : (row.profile_name ?? 'your athlete'))),
    );
    todos.push({
      key: 'training',
      title: `Complete ${toComplete.length} integrity training courses${
        whose.length === 1 && whose[0] === 'you' ? '' : ` for ${joinNames(whose)}`
      }`,
      detail: `${dueLabel(toComplete[0].due_on, today)} · upload each certificate when done`,
      href: '/training',
      dueOn: toComplete[0].due_on,
    });
  } else {
    for (const row of toComplete) {
      const name = row.profile_name ?? 'your athlete';
      todos.push({
        key: `training-${row.requirement_id}-${row.profile_id}`,
        title:
          row.status === 'sent_back'
            ? `Upload ${row.is_me ? 'your' : `${name}’s`} ${row.name} certificate again`
            : `Complete ${row.name}${row.is_me ? '' : ` for ${name}`}`,
        detail:
          row.status === 'sent_back' && row.review_note
            ? `Sent back: ${row.review_note}`
            : `${dueLabel(row.due_on, today)} · then upload the certificate`,
        href: {
          pathname: '/training/submit',
          params: { profile: row.profile_id, requirement: row.requirement_id },
        },
        dueOn: row.due_on,
      });
    }
  }

  if (certificatesToCheck > 0) {
    todos.push({
      key: 'training-certificates',
      title: `Check ${certificatesToCheck} training ${certificatesToCheck === 1 ? 'certificate' : 'certificates'}`,
      detail: 'Approve them, or send them back with a note',
      href: '/training/review',
    });
  }

  // Events coaches, managers and committee members suggested for the club's calendar.
  if (eventSuggestions > 0) {
    todos.push({
      key: 'event-suggestions',
      title: `Answer ${eventSuggestions} suggested ${eventSuggestions === 1 ? 'event' : 'events'}`,
      detail: 'Add them to the calendar, or decline with a reason',
      href: '/admin/event-suggestions',
    });
  }
  // Milestones HQ suggests: nothing shows on the wall until an admin approves it.
  if (milestonesToApprove > 0) {
    todos.push({
      key: 'milestones-to-approve',
      title: `Approve ${milestonesToApprove} ${milestonesToApprove === 1 ? 'milestone' : 'milestones'}`,
      detail: 'Check how each was counted, then approve it or leave it',
      href: '/milestones/approve',
    });
  }
  // A suggestion of the member's own that an admin declined: read why.
  for (const declined of declinedEvents) {
    todos.push({
      key: `event-declined-${declined.id}`,
      title: `“${declined.title}” wasn’t added to the calendar`,
      detail: 'See why, then clear it away',
      href: { pathname: '/event/[id]', params: { id: declined.id } },
    });
  }

  if (pendingCount > 0) {
    todos.push({
      key: 'join-requests',
      title: `Approve ${pendingCount} join ${pendingCount === 1 ? 'request' : 'requests'}`,
      detail: 'New members are waiting for you to approve them',
      href: memberTodoHref('join'),
    });
  }

  if (safety) {
    const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
    if (safety.minors_without_guardian > 0) {
      todos.push({
        key: 'minors-without-guardian',
        title: `${plural(safety.minors_without_guardian, 'athlete', 'athletes')} under 18 locked out`,
        detail: 'Their app is locked until a verified parent or guardian is linked',
        href: memberTodoHref('locked'),
      });
    }
    if (safety.athletes_without_date_of_birth > 0) {
      todos.push({
        key: 'no-date-of-birth',
        title: `Add a date of birth for ${plural(safety.athletes_without_date_of_birth, 'athlete', 'athletes')}`,
        detail: 'Check it against PlayHQ or ID. It decides whether the under 18 rules apply.',
        href: memberTodoHref('dob'),
      });
    }
    // One tile for every card problem. wwcc_people counts each member once;
    // an older database without it falls back to adding up the counts.
    const wwccParts = [
      [safety.wwcc_missing ?? 0, 'missing or expired'],
      [safety.wwcc_expiring ?? 0, 'expiring'],
      [safety.wwcc_to_validate ?? 0, 'to validate'],
      [safety.wwcc_to_link ?? 0, 'to register'],
    ] as const;
    const wwcc =
      safety.wwcc_people ?? wwccParts.reduce((total, [count]) => total + count, 0);
    if (wwcc > 0) {
      todos.push({
        key: 'wwcc',
        title: `Sort out ${plural(wwcc, 'Working With Children Check', 'Working With Children Checks')}`,
        detail: wwccParts
          .filter(([count]) => count > 0)
          .map(([count, label]) => `${count} ${label}`)
          .join(', '),
        href: memberTodoHref('wwcc'),
        // Red when anyone's check is missing or expired, otherwise amber.
        alert:
          (safety.wwcc_missing ?? 0) > 0
            ? { level: 'red', label: 'Missing' }
            : {
                level: 'amber',
                label:
                  (safety.wwcc_expiring ?? 0) > 0
                    ? 'Expiring'
                    : (safety.wwcc_to_validate ?? 0) > 0
                      ? 'Validate'
                      : 'Register',
              },
      });
    }
    // Cards members sent in themselves. Their roles stay paused until checked.
    const submitted = safety.wwcc_submitted ?? 0;
    if (submitted > 0) {
      todos.push({
        key: 'wwcc-sent',
        title: `Check ${plural(submitted, 'Working With Children Check', 'Working With Children Checks')} members sent in`,
        detail: 'Check each card with the Screening Unit, then accept it or send it back',
        href: memberTodoHref('wwcc-sent'),
        alert: { level: 'amber', label: 'Check' },
      });
    }
    const applicationsDue = safety.wwcc_applications_due ?? 0;
    const applicationsLapsed = safety.wwcc_applications_lapsed ?? 0;
    if (applicationsDue + applicationsLapsed > 0) {
      const count = applicationsDue + applicationsLapsed;
      todos.push({
        key: 'wwcc-applications',
        title: `Confirm ${plural(count, 'check application is', 'check applications are')} still being assessed`,
        detail:
          applicationsLapsed > 0
            ? `${applicationsLapsed} lapsed. Check online, then confirm on the member’s page.`
            : 'Check online, then confirm on the member’s page',
        href: memberTodoHref('wwcc-application'),
        alert:
          applicationsLapsed > 0
            ? { level: 'red', label: 'Lapsed' }
            : { level: 'amber', label: 'Confirm' },
      });
    }
    if (safety.notices_to_report > 0) {
      todos.push({
        key: 'notices-to-report',
        title: `Tell the governing body about ${plural(safety.notices_to_report, 'Screening Unit notice', 'Screening Unit notices')}`,
        detail: 'In writing, then record the date on the member’s page',
        href: memberTodoHref('notice'),
      });
    }
    if (safety.wwc_officer_missing > 0) {
      todos.push({
        key: 'wwc-officer',
        title: 'Choose a WWC Registration Officer',
        detail: 'Under Safeguarding',
        href: '/admin/safeguarding',
      });
    }
    if ((safety.child_safety_officer_missing ?? 0) > 0) {
      todos.push({
        key: 'child-safety-officer',
        title: 'Name a Child Safety Officer',
        detail: 'Nobody with a current check holds it, so admins act in it. Under Safeguarding',
        href: '/admin/safeguarding',
      });
    }
    if ((safety.complaints_manager_missing ?? 0) > 0) {
      todos.push({
        key: 'complaints-manager',
        title: 'Name a Complaints Manager',
        detail: 'Nobody with a current check holds it, so admins act in it. Under Safeguarding',
        href: '/admin/safeguarding',
      });
    }
    const unendorsable = safety.unendorsable_clearances ?? [];
    if (unendorsable.length > 0) {
      todos.push({
        key: 'unendorsable-clearances',
        title:
          unendorsable.length === 1
            ? `Nobody can endorse ${unendorsable[0]}’s clearance`
            : `Nobody can endorse ${unendorsable.length} clearances`,
        detail: 'Make a physio Head Physio, or place a physio in their squad or team',
        href: memberTodoHref('unendorsable'),
        alert: { level: 'amber', label: 'Stuck' },
      });
    }
    if (safety.exemptions_ending > 0) {
      todos.push({
        key: 'exemptions-ending',
        title: `${plural(safety.exemptions_ending, 'volunteer exemption ends', 'volunteer exemptions end')} soon`,
        detail: `Within ${WWCC_WARNING_DAYS} days. They’ll need a Working With Children Check to keep their role.`,
        href: memberTodoHref('exemption-ending'),
      });
    }
    if (safety.turning_18 > 0) {
      todos.push({
        key: 'turning-18',
        title: `${plural(safety.turning_18, 'athlete turns', 'athletes turn')} 18 this month`,
        detail: 'Their guardian links end when you next save them',
        href: memberTodoHref('turning-18'),
      });
    }
    if (safety.records_removal_off) {
      todos.push({
        key: 'records-removal-off',
        title: 'Old records are kept forever',
        detail: 'Switch on Remove old records in the Club tab, under Club setup, Record keeping',
        href: '/admin/club/records',
      });
    }
    if (safety.records_removal_stalled) {
      const since = safety.records_removal_stalled.last_ok_at;
      todos.push({
        key: 'records-removal-stalled',
        title: since
          ? `Old records haven’t been removed since ${formatShortDay(new Date(since))}`
          : 'Old records haven’t been removed yet',
        detail: 'The nightly removal hasn’t finished for 2 days. Ask FirstPass to check it.',
        href: '/admin/club/records',
        alert: { level: 'red', label: 'Stopped' },
      });
    }
    if ((safety.inactive_members ?? 0) > 0) {
      todos.push({
        key: 'inactive-members',
        title: `${plural(safety.inactive_members ?? 0, 'member has', 'members have')} had no team or role for 2 years`,
        detail: 'Delete them if they’ve left the club. Their safeguarding records stay.',
        href: memberTodoHref('inactive'),
      });
    }
  }

  todos.push(...kpiReviewTodos(kpiReviews, toDateString(today)));

  todos.push(...communityHoursTodos(communityHours));

  todos.push(...toursTodos(tours));

  todos.push(...playUpTodos(playUps));

  for (const survey of surveysToAnswer(surveys)) {
    const closes = closingDay(survey.closes_at);
    todos.push({
      key: `survey-${survey.id}`,
      title: `Answer the survey “${survey.title}”`,
      detail: `${survey.everyone_answers ? 'Everyone must answer. ' : ''}Open until ${formatDateString(closes)}`,
      href: { pathname: '/surveys/[id]', params: { id: survey.id } },
      dueOn: closes,
    });
  }

  for (const review of medicalReviews) {
    const own = review.athlete_id === userId;
    const whose = own ? 'your' : `${review.athlete_name}’s`;
    const href: Href = { pathname: '/medical/[id]', params: { id: review.athlete_id } };
    if (review.status === 'missing' || !review.due_on) {
      todos.push({
        key: `medical-${review.athlete_id}`,
        title: `Add ${whose} medical and emergency details`,
        detail: 'Emergency contacts, allergies, conditions and medications, for training and games',
        href,
      });
    } else {
      todos.push({
        key: `medical-${review.athlete_id}`,
        title: `Check ${whose} medical details are still right`,
        detail: `Once a year. Due ${formatDateString(review.due_on)}`,
        href,
        dueOn: review.due_on,
      });
    }
  }

  // Policy owners review each policy by its review date.
  for (const policy of policyReviews) {
    todos.push({
      key: `policy-${policy.id}`,
      title: `Review the ${policy.title}`,
      detail: `${policy.review_on < toDateString(today) ? 'Was due' : 'Due'} ${formatDateString(policy.review_on)}`,
      href: { pathname: '/registers/review', params: { id: policy.id } },
      dueOn: policy.review_on,
    });
  }

  // Selection rounds: a date that is close or overdue, for the panel and for
  // admins (who mark it done), athletes nobody has written about as the
  // round's last two weeks run out, and summaries still to sign from a week
  // before it ends. A kind this version doesn't know is left out.
  for (const todo of selectionTodos) {
    if (todo.kind === 'date') {
      todos.push({
        key: `selection-date-${todo.milestone_id}`,
        title: `${todo.title ?? 'Selection date'}: ${todo.round_name}`,
        detail: `${todo.due_on < toDateString(today) ? 'Was due' : 'Due'} ${formatDateString(todo.due_on)}${
          todo.for_admin ? '. Mark it done when it is' : ''
        }`,
        href: todo.for_admin
          ? { pathname: '/admin/assessments/round', params: { id: todo.round_id } }
          : { pathname: '/assessments/round', params: { id: todo.round_id } },
        dueOn: todo.due_on,
      });
    } else if (todo.kind === 'summaries') {
      const n = todo.athletes ?? 0;
      todos.push({
        key: `selection-summaries-${todo.round_id}`,
        title: `Sign your ${n === 1 ? 'summary' : `${n} summaries`}: ${todo.round_name}`,
        detail: `${todo.due_on < toDateString(today) ? 'The round ended' : 'The round ends'} ${formatDateString(todo.due_on)}`,
        href: { pathname: '/assessments/round', params: { id: todo.round_id, filter: 'unsigned' } },
        dueOn: todo.due_on,
      });
    } else if (todo.kind === 'thin') {
      const n = todo.athletes ?? 0;
      todos.push({
        key: `selection-thin-${todo.round_id}`,
        title: `${n} ${n === 1 ? 'athlete has' : 'athletes have'} nothing written yet: ${todo.round_name}`,
        detail: `The round ends ${formatDateString(todo.due_on)}`,
        href: { pathname: '/assessments/round', params: { id: todo.round_id, filter: 'nothing' } },
        dueOn: todo.due_on,
      });
    } else if (todo.kind === 'proposal' && todo.team_id) {
      todos.push({
        key: `team-proposal-${todo.milestone_id}`,
        title: `Check a proposed team: ${todo.title}`,
        detail: 'The head coach sent it. It goes live when you confirm it',
        href: { pathname: '/admin/team/[id]', params: { id: todo.team_id } },
      });
    } else if (todo.kind === 'proposal_cut' && todo.team_id) {
      todos.push({
        key: `squad-proposal-${todo.milestone_id}`,
        title: `Check who stays in ${todo.title}`,
        detail: 'The head coach sent it. Nobody leaves until you confirm it',
        href: { pathname: '/admin/cut/[id]', params: { id: todo.team_id } },
      });
    } else if (todo.kind === 'proposal_back' && todo.team_id) {
      todos.push({
        key: `team-proposal-back-${todo.milestone_id}`,
        title: `What you proposed came back: ${todo.title}`,
        detail: 'Talk to the admin, then send it again',
        href: { pathname: '/assessments/propose', params: { round: todo.round_id, team: todo.team_id } },
      });
    } else if (todo.kind === 'proposal_agree' && todo.team_id) {
      todos.push({
        key: `selector-agree-${todo.milestone_id}`,
        title: `Say whether you agree: ${todo.title}`,
        detail: 'The head coach proposed it. Each selector answers',
        href: { pathname: '/assessments/agree', params: { round: todo.round_id, team: todo.team_id } },
      });
    } else if (todo.kind === 'audit_sign') {
      todos.push({
        key: `selection-sign-off-${todo.round_id}`,
        title: `Sign off your audit: ${todo.round_name}`,
        detail: 'Check it, and any squad or team proposed, before an admin confirms',
        href: { pathname: '/audits/round', params: { id: todo.round_id, tab: 'sign' } },
      });
    } else if (todo.kind === 'audit_follow_up') {
      todos.push({
        key: `selection-follow-up-${todo.milestone_id}`,
        title: `An auditor raised something: ${todo.round_name}`,
        detail: 'Read it, then say how it was followed up',
        href: { pathname: '/admin/assessments/round', params: { id: todo.round_id, tab: 'auditors' } },
      });
    }
  }

  if (conflictDeclaration?.required && !conflictDeclaration.declared_at) {
    todos.push({
      key: 'conflicts',
      title: 'Declare any conflicts of interest',
      detail: `Once a season, for the ${seasonLabel(conflictDeclaration.season)} season, even if you have none`,
      href: '/declare-conflicts',
    });
  }

  return todos.map((todo) =>
    todo.alert || !todo.dueOn ? todo : { ...todo, alert: dueAlert(todo.dueOn, today) ?? undefined },
  );
}

/** Reflection reminders stop a week after the game. */
const REFLECT_WITHIN_MS = 7 * 24 * 60 * 60 * 1000;

function waitingLabel(names: string[]) {
  return `${joinNames(names)} ${names.length === 1 ? 'is' : 'are'} waiting for your sign-off to return`;
}

/** Each name once, in the order first seen. */
function uniqueNames(names: string[]) {
  return [...new Set(names)];
}

function joinNames(names: string[]) {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

function goalHref(game: GoalGame, athleteId: string | undefined): Href {
  return {
    pathname: '/goals/game',
    params: { athlete: athleteId ?? '', fixture: game.fixture_id },
  };
}

/**
 * Season KPI reviews: one item per review date and group to write (straight
 * to the person when there's only one), and one for each of the member's own
 * reviews to confirm.
 */
function kpiReviewTodos(rows: KpiReviewTodo[], today: string): Todo[] {
  const todos: Todo[] = [];
  const toWrite = new Map<string, KpiReviewTodo[]>();
  for (const row of rows.filter((r) => r.kind === 'write')) {
    const key = `${row.point_id}:${row.team_id}`;
    toWrite.set(key, [...(toWrite.get(key) ?? []), row]);
  }
  for (const [key, people] of toWrite) {
    const first = people[0];
    const due = `${first.due_on < today ? 'Was due' : 'Due'} ${formatDateString(first.due_on)}`;
    todos.push(
      people.length === 1
        ? {
            key: `kpi-review-${key}`,
            title: `Write ${first.full_name}’s KPI review`,
            detail: `${first.point_name} · ${first.team_name} · ${due}`,
            href: {
              pathname: '/kpis/person',
              params: { profile: first.profile_id, team: first.team_id },
            },
            dueOn: first.due_on,
          }
        : {
            key: `kpi-review-${key}`,
            title: `Write ${people.length} KPI reviews`,
            detail: `${first.point_name} · ${first.team_name} · ${due}`,
            href: '/kpis',
            dueOn: first.due_on,
          },
    );
  }
  for (const row of rows.filter((r) => r.kind === 'confirm')) {
    todos.push({
      key: `kpi-confirm-${row.point_id}:${row.team_id}`,
      title: 'Confirm your KPI review was done',
      detail: `${row.point_name} · ${row.team_name}`,
      href: { pathname: '/kpis/person', params: { profile: row.profile_id, team: row.team_id } },
    });
  }
  return todos;
}

/**
 * Community hours: the committee's logs to approve, and logs the committee
 * sent back to the member or their child. The titles match the push the
 * database sends, which never carries the reason.
 */
export function communityHoursTodos(
  hours: Pick<CommunityHoursHome, 'to_approve' | 'people' | 'opportunities' | 'reminders'> | null | undefined,
): Todo[] {
  if (!hours) return [];
  const todos: Todo[] = [];
  // Opportunities: a child's sign-up to answer, who came to confirm, a place
  // that opened from a waiting list, and what's new since the member last
  // looked. None names the opportunity.
  const waiting = hours.opportunities;
  for (const ask of waiting?.asks ?? []) {
    todos.push({
      key: `community-opportunity-parent-${ask.signup_id}`,
      title: `Say yes or no to ${ask.full_name}’s sign-up`,
      detail: 'They asked to help at a community hours opportunity',
      href: { pathname: '/community-hours/opportunity', params: { id: ask.opportunity_id } },
    });
  }
  for (const id of waiting?.came ?? []) {
    todos.push({
      key: `community-opportunity-came-${id}`,
      title: 'Confirm who came',
      detail: 'A community hours opportunity has finished',
      href: { pathname: '/community-hours/signups', params: { id } },
    });
  }
  for (const place of waiting?.places ?? []) {
    todos.push({
      key: `community-opportunity-place-${place.signup_id}`,
      title: place.full_name ? `A place opened up for ${place.full_name}` : 'A place opened up for you',
      detail: 'From the waiting list for a community hours opportunity',
      href: { pathname: '/community-hours', params: { tab: 'opportunities' } },
    });
  }
  if (waiting && waiting.new_count > 0) {
    const n = waiting.new_count;
    todos.push({
      key: `community-opportunity-new-${waiting.newest_id ?? ''}`,
      title: n === 1 ? 'New community hours opportunity' : `${n} new community hours opportunities`,
      detail: 'See what’s on and sign up',
      href: { pathname: '/community-hours', params: { tab: 'opportunities' } },
    });
  }
  if (hours.to_approve > 0) {
    const n = hours.to_approve;
    todos.push({
      key: 'community-hours-approve',
      title: `Approve ${n} ${n === 1 ? 'log' : 'logs'} of community hours`,
      detail: 'Athletes are waiting to have their hours counted',
      href: '/community-hours/approve',
    });
  }
  for (const person of hours.people) {
    if (person.returned_count <= 0) continue;
    const n = person.returned_count;
    todos.push({
      key: `community-hours-returned-${person.profile_id}`,
      title:
        person.relation === 'self'
          ? 'Fix your community hours'
          : `Fix ${person.full_name}’s community hours`,
      detail: n === 1 ? 'The committee sent a log back' : `The committee sent ${n} logs back`,
      href: { pathname: '/community-hours/person', params: { profile: person.profile_id } },
    });
  }
  // The reminder an admin sent, while this person has hours left to log.
  for (const reminded of hours.reminders ?? []) {
    const left = Number(reminded.hours);
    todos.push({
      key: `community-hours-reminder-${reminded.reminder_id}-${reminded.profile_id}`,
      title: reminded.full_name
        ? `Log ${reminded.full_name}’s community hours`
        : 'Log your community hours',
      detail: `${formatHours(left)} ${left === 1 ? 'hour' : 'hours'} left to reach this season’s target`,
      href: { pathname: '/community-hours/person', params: { profile: reminded.profile_id } },
    });
  }
  return todos;
}
