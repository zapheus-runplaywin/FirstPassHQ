/**
 * Everything the tabs share: what the member has to do, what's coming up and
 * what each card says. It is loaded once, beside the tab bar
 * (src/app/(tabs)/_layout.tsx), so Today, the hubs and Me all read the same
 * answers and none of them loads them twice.
 *
 * The rules for who sees each card are the ones the single Home screen had.
 * Where a card goes is src/lib/home-layout.ts.
 */
import { createContext, use, useState, type ReactNode } from 'react';

import { useAbsencesToReview, useLeadsAGroup } from '@/lib/absences';
import {
  useMySelectionFeedback,
  useMyReleasedAssessments,
  useMySelectionInfo,
  useMySelectionAudits,
  useMySelectionRounds,
  useMySelectionTodos,
} from '@/lib/assessments';
import { useAuth } from '@/lib/auth';
import { useCanTakeAttendance, useCanViewAttendance } from '@/lib/attendance';
import { useAwardSlots } from '@/lib/awards';
import { useChatBlocksWaiting } from '@/lib/chat-blocks';
import {
  checkInTotals,
  today,
  useCanSeeCheckIns,
  useCheckInOverview,
  useCheckInSummary,
  useIsCheckInCoach,
  useMyCheckIn,
} from '@/lib/check-ins';
import { useClub } from '@/lib/club';
import { useConcernTimes } from '@/lib/concern-times';
import { useConcernClocks, useConcernCounts, useNewConcerns } from '@/lib/concerns';
import { useConductTodos } from '@/lib/conduct';
import { type MyChild, useMyChildren } from '@/lib/children';
import { reflectionsToAnswer, useCoachTeamGames, useGoalBoard, useMyGoals } from '@/lib/goals';
import { firstName, ownCheckReason, rolesHeldLabel } from '@/lib/home-labels';
import {
  cardsIn,
  HOME_CARDS,
  hubsFor,
  type HomeCard,
  type HubName,
  type Place,
  type PlacementFacts,
} from '@/lib/home-layout';
import {
  useCanLogInjuries,
  useCanSeeInjuries,
  useLoggedInjuries,
  useOpenInjuries,
} from '@/lib/injuries';
import { useCommunityHoursHome } from '@/lib/community-hours';
import { useRehabHome } from '@/lib/rehab';
import { usePlayUpsHome } from '@/lib/playing-up';
import { useToursHome } from '@/lib/tours';
import { useKpiPeople, useKpiReviewTodos } from '@/lib/kpis';
import { captainTitle } from '@/lib/labels';
import { useCoachLoadFlagCount, useLoadPatternAlerts } from '@/lib/load-monitoring';
import { useMyMedicalReviews } from '@/lib/medical';
import { useMessageAccessTodo } from '@/lib/message-access';
import { useGetsMessages, useUnreadCount } from '@/lib/messages';
import { useDailyActions } from '@/lib/daily-actions';
import { usePersonalTasks } from '@/lib/personal-tasks';
import {
  useCanReadRegisters,
  useMyConflictDeclaration,
  useMyPolicyReviews,
} from '@/lib/registers';
import { useMilestoneSuggestions } from '@/lib/milestones';
import { useCanReadReports, useKeepsWwccRecords } from '@/lib/report-access';
import { hasRole, rolesOf } from '@/lib/roles';
import { safeguardingPostsLabel } from '@/lib/safeguarding-posts';
import { useSessionPlanSummary } from '@/lib/session-plans';
import { surveysToAnswer, useCanSendSurveys, useMySurveys } from '@/lib/surveys';
import { declinedSuggestions, waitingSuggestions } from '@/lib/team-events';
import { buildTodos } from '@/lib/todos';
import { useClubHasTraining, useMyTraining, useTrainingToReview } from '@/lib/training';
import { useEvents } from '@/lib/use-events';
import { usePendingRequests, useSafetyTodos } from '@/lib/use-pending-requests';
import { useWellbeingFlagAlerts } from '@/lib/wellbeing-flags';
import { isGuest } from '@/lib/wwcc-submissions';

/** A child a parent or guardian looks after, with the consents in force for them. */
export type HomeChild = MyChild;

/**
 * People with one job to do keep one screen and no tab bar: a temporary
 * helper, a child locked until a parent is linked, someone waiting for
 * approval (or turned down), and someone whose only role is Studio.
 */
export type SingleScreen = 'helper' | 'locked' | 'join' | 'studio';

function useHomeData() {
  const {
    session,
    profile,
    paused,
    exemption,
    wwccApplication,
    wwccSubmission,
    memberships,
    captaincies,
    isClubCaptain,
    isAdmin,
    isSafeguardingOfficer,
    safeguardingPosts,
    actingSafeguardingPosts,
    hasEscalatedConcerns,
    isLocked,
    refresh,
  } = useAuth();
  // Admins reach Reports from their menu in the Club tab; checked committee members from its Reports card.
  const canReadReports = useCanReadReports();
  // A WWC Registration Officer keeps the checks records; one who reads no other
  // reports opens the checks report from a card on Today.
  const keepsWwccRecords = useKeepsWwccRecords();
  // Admins and the two safeguarding officers handle concerns members raise,
  // and so does anyone a concern was escalated to by name (that one only).
  const handlesConcerns = isAdmin || isSafeguardingOfficer || hasEscalatedConcerns;
  const newConcerns = useNewConcerns(handlesConcerns);
  const concernClocks = useConcernClocks(handlesConcerns);
  // How long a clearance can wait for sign-off before it's Important, then Urgent.
  const concernTimes = useConcernTimes(!!session);
  const concernCounts = useConcernCounts(handlesConcerns);
  const messageAccess = useMessageAccessTodo(handlesConcerns);
  const club = useClub();
  const { features } = club;
  // Blocks in chat groups, for admins and the two safeguarding officers.
  const chatBlocksWaiting = useChatBlocksWaiting(
    (isAdmin || isSafeguardingOfficer) && features.chatGroups,
  );
  // The Child Safety Officer sees athletes flagged again and again, and so does
  // anyone else the club sends flags to: physios, team head coaches and
  // managers, the Complaints Manager, a named committee member or admins
  // (Matt, 8 December 2026). The database decides whose.
  const mayGetFlags =
    handlesConcerns ||
    hasRole(profile, 'physio', 'committee') ||
    memberships.some((m) => m.team_role === 'coach' || m.team_role === 'manager');
  const wellbeingFlags = useWellbeingFlagAlerts(mayGetFlags && features.checkIns);
  // The Child Safety Officer also sees children whose training load shows a pattern.
  const loadPatterns = useLoadPatternAlerts(
    handlesConcerns && wellbeingFlags.getsFlags && features.trainingLoad,
  );
  const [refreshing, setRefreshing] = useState(false);
  const approved = profile?.status === 'approved';
  const isGuardian = approved && hasRole(profile, 'guardian');
  // The athletes a parent or guardian looks after, and how many changes each
  // has had since their guardian last looked.
  const { children, activityNew, reloadChildren } = useMyChildren(isGuardian);
  const { events: everyEvent, eventsOn: events, reload: reloadEvents } = useEvents();
  const { unreadCount, reloadUnread } = useUnreadCount();
  const { pendingCount, reloadPending } = usePendingRequests();
  const { safetyTodos, reloadSafetyTodos } = useSafetyTodos();
  const { conductTodos, reloadConductTodos } = useConductTodos();
  const { personalTasks, reloadPersonalTasks, setTaskDone } = usePersonalTasks();
  const { dailyActions, reloadDailyActions, setActionDone, setActionSkipped } = useDailyActions();
  const plans = useSessionPlanSummary();
  const { kpiPeople, reloadKpiPeople } = useKpiPeople();
  const { kpiReviewTodos, reloadKpiReviewTodos } = useKpiReviewTodos();
  const { communityHours, reloadCommunityHours } = useCommunityHoursHome();
  const { tours, reloadTours } = useToursHome();
  const { playUps, reloadPlayUps } = usePlayUpsHome();
  // Athletes 18 or over and verified parents keep medical details, checked yearly.
  const { medicalReviews, reloadMedicalReviews } = useMyMedicalReviews(
    profile?.status === 'approved' &&
      (hasRole(profile, 'athlete') || (hasRole(profile, 'guardian') && !!profile.verified_at)),
  );
  const { mySurveys, reloadMySurveys } = useMySurveys();
  const { policyReviews, reloadPolicyReviews } = useMyPolicyReviews();
  const { conflictDeclaration, reloadConflictDeclaration } = useMyConflictDeclaration();
  const { selectionRounds, reloadSelectionRounds } = useMySelectionRounds();
  const { selectionAudits, reloadSelectionAudits } = useMySelectionAudits();
  const { selectionTodos, reloadSelectionTodos } = useMySelectionTodos(selectionAudits.length > 0);
  const { selectionInfo, reloadSelectionInfo } = useMySelectionInfo();
  const { selectionFeedback, reloadSelectionFeedback } = useMySelectionFeedback();
  const { selectionReleases, reloadSelectionReleases } = useMyReleasedAssessments();
  const canReadRegisters = useCanReadRegisters() && features.registers;
  const canSendSurveys = useCanSendSurveys();
  const surveysWaiting = surveysToAnswer(mySurveys).length;
  // Milestones HQ suggests, for an admin to approve (empty for everyone else).
  const { suggestions: milestoneSuggestions, reloadSuggestions: reloadMilestoneSuggestions } =
    useMilestoneSuggestions();
  const { absencesToReview, reloadAbsencesToReview } = useAbsencesToReview(useLeadsAGroup());
  const canSeeInjuries = useCanSeeInjuries();
  const canLogInjuries = useCanLogInjuries();
  const { loggedInjuries, reloadLoggedInjuries } = useLoggedInjuries();
  const canTakeAttendance = useCanTakeAttendance();
  const canViewAttendance = useCanViewAttendance();
  const { rehab, reloadRehab } = useRehabHome();
  const { openInjuries, injuriesLoaded, reloadInjuries } = useOpenInjuries();
  const injuriesWaiting = openInjuries.filter((i) => i.waiting_for_me).length;
  const { myCheckIn, reloadMyCheckIn } = useMyCheckIn();
  const canSeeCheckIns = useCanSeeCheckIns();
  const { checkInSummary, reloadCheckInSummary } = useCheckInSummary();
  const isCheckInCoach = useIsCheckInCoach();
  const loadFlags = useCoachLoadFlagCount(
    isCheckInCoach && features.checkIns && features.trainingLoad,
  );
  const { checkInOverview, reloadCheckInOverview } = useCheckInOverview(today());
  const { awardSlots, nominationSlots, reloadAwardSlots } = useAwardSlots();
  const { myGoals, reloadMyGoals } = useMyGoals();
  const { goalBoard, reloadGoalBoard } = useGoalBoard();
  const { teamGames, reloadTeamGames } = useCoachTeamGames();
  const { myTraining, reloadMyTraining } = useMyTraining();
  const { toReview, reloadToReview } = useTrainingToReview();
  const { clubHasTraining, reloadClubHasTraining } = useClubHasTraining();
  const certificatesToCheck = (toReview ?? []).filter((c) => c.can_review).length;
  const goalComments = reflectionsToAnswer(goalBoard);
  // Game goals live on each squad or team's page; the to-do list links straight there.
  const goalCommentsTeamId = goalBoard?.find((row) => row.reflections_to_answer > 0)?.team_id;
  // Turned-off features add nothing to the to-do list.
  const todos = buildTodos({
    userId: session?.user.id,
    injuries: features.injuries ? openInjuries : [],
    loggedInjuries: features.injuries ? loggedInjuries : [],
    rehab,
    pendingCount,
    needsCheckIn: features.checkIns && myCheckIn === null,
    flaggedAthletes: features.checkIns ? checkInTotals(checkInSummary).flagged : 0,
    awardSlots: features.awards ? awardSlots : [],
    nominationSlots: features.awards ? nominationSlots : [],
    safety: safetyTodos,
    goals: myGoals ?? null,
    goalReflectionsToAnswer: goalComments,
    goalCommentsTeamId,
    teamGames: teamGames ?? [],
    training: features.integrity ? (myTraining ?? []) : [],
    certificatesToCheck: features.integrity ? certificatesToCheck : 0,
    declarationWaiting: !!exemption && !exemption.declared_at,
    applicationDeclarationWaiting:
      !!wwccApplication &&
      !wwccApplication.declared_at &&
      wwccApplication.status === 'waiting_for_declaration',
    ownCheck: ownCheckReason(profile, paused, exemption, wwccApplication),
    // A guest's card is optional: one sent back shows in Your details, not as a to-do.
    wwccSubmission: isGuest(profile, paused?.roles) ? null : wwccSubmission,
    newConcerns,
    concernClocks,
    concernTimes,
    messageAccess,
    chatBlocksWaiting,
    // Suggested events: an admin answers them; the person who suggested one reads why it was declined.
    eventSuggestions: features.calendar && isAdmin ? waitingSuggestions(everyEvent ?? []).length : 0,
    milestonesToApprove: milestoneSuggestions.length,
    declinedEvents: features.calendar
      ? declinedSuggestions(everyEvent ?? []).map((e) => ({ id: e.id, title: e.title }))
      : [],
    wellbeingFlagAlerts: wellbeingFlags.repeated,
    loadPatternAlerts: loadPatterns,
    loadFlags,
    absencesToReview: absencesToReview.length,
    consentsNeeded: children
      .filter((a) => a.needsConsent)
      .map((a) => ({ id: a.id, name: a.name, detail: a.consentDetail })),
    conduct: conductTodos.map((t) => ({
      id: t.profile_id,
      name: t.full_name ?? 'your child',
      forChild: t.for_child,
    })),
    kpiReviews: kpiReviewTodos,
    communityHours: communityHours ?? null,
    tours: tours ?? null,
    playUps,
    surveys: features.surveys ? mySurveys : [],
    medicalReviews,
    policyReviews,
    selectionTodos,
    conflictDeclaration,
  });

  async function onRefresh() {
    setRefreshing(true);
    await Promise.all([
      refresh(),
      reloadPending(),
      reloadSafetyTodos(),
      reloadConductTodos(),
      reloadPersonalTasks(),
      reloadDailyActions(),
      plans.reloadSummary(),
      reloadKpiPeople(),
      reloadKpiReviewTodos(),
      reloadCommunityHours(),
      reloadTours(),
      reloadPlayUps(),
      reloadMedicalReviews(),
      reloadPolicyReviews(),
      reloadConflictDeclaration(),
      reloadSelectionRounds(),
      reloadSelectionAudits(),
      reloadSelectionTodos(),
      reloadSelectionInfo(),
      reloadSelectionFeedback(),
      reloadSelectionReleases(),
      reloadMySurveys(),
      reloadAbsencesToReview(),
      reloadChildren(),
      reloadEvents(),
      reloadUnread(),
      reloadInjuries(),
      reloadRehab(),
      reloadLoggedInjuries(),
      reloadMyCheckIn(),
      reloadCheckInSummary(),
      reloadCheckInOverview(),
      reloadAwardSlots(),
      reloadMyGoals(),
      reloadGoalBoard(),
      reloadTeamGames(),
      reloadMyTraining(),
      reloadToReview(),
      reloadClubHasTraining(),
      reloadMilestoneSuggestions(),
    ]);
    setRefreshing(false);
  }

  const name = profile?.preferred_name || firstName(profile?.full_name) || session?.user.email || 'there';
  // Athletes see their own attendance and report absences.
  const isAthlete =
    approved &&
    (hasRole(profile, 'athlete') || memberships.some((m) => m.team_role === 'athlete'));
  // Committee members and admins aren't in squads, so they only see their
  // squads and teams when they are in one, for example as a coach too. Nor is
  // a parent who is only a parent: they follow their children into them.
  const parentOnly =
    hasRole(profile, 'guardian') && !hasRole(profile, 'athlete', 'coach', 'manager', 'physio');
  const showGroups =
    approved &&
    (memberships.length > 0 || !(isAdmin || parentOnly || hasRole(profile, 'committee')));
  const getsMessages = useGetsMessages();
  // Temporary helpers only see the steps to be cleared, and Raise a concern.
  // Checked on the roles held, so a stood-down helper still only sees these.
  const volunteer =
    profile?.status !== 'rejected' &&
    (approved
      ? hasRole(profile, 'volunteer') || !!paused?.roles.includes('volunteer')
      : !!profile?.join_requested_at && profile.requested_role === 'volunteer');
  // Studio on its own (someone who runs the club's live streams) isn't a club
  // member: they only see what the role is for, and Raise a concern. Checked
  // on the roles held, so a stood-down operator (shown as a guest) still only
  // sees this.
  const heldRoles =
    approved && profile
      ? paused?.roles.length
        ? [...rolesOf(profile).filter((r) => r !== 'guest'), ...paused.roles]
        : rolesOf(profile)
      : [];
  const studioOnly = heldRoles.length > 0 && heldRoles.every((r) => r === 'studio');
  const single: SingleScreen | null = volunteer
    ? 'helper'
    : isLocked
      ? 'locked'
      : !approved
        ? 'join'
        : studioOnly
          ? 'studio'
          : null;

  // Each card shows by the rule it had on the one Home screen.
  const shows: Record<HomeCard, boolean> = {
    verification: isGuardian && !profile?.verified_at,
    concerns: handlesConcerns,
    wwccChecks: keepsWwccRecords && !canReadReports,
    dailyCheckIn: features.checkIns && myCheckIn !== undefined,
    checkIns: features.checkIns && canSeeCheckIns,
    // For people the flags reach who have no other way in: the concerns
    // register's people open them from Concerns, physios from Injuries.
    wellbeingFlags:
      features.checkIns &&
      wellbeingFlags.getsFlags &&
      !handlesConcerns &&
      !hasRole(profile, 'physio'),
    attendance: features.attendance && (canTakeAttendance || canViewAttendance),
    myAttendance: features.attendance && isAthlete && !!session,
    injuries: features.injuries && (canSeeInjuries || canLogInjuries),
    sessionPlans: features.sessionPlans && (plans.canAdd || plans.shared > 0),
    reports: canReadReports && !isAdmin,
    administration: isAdmin,
    surveys: features.surveys && (canSendSurveys || mySurveys.length > 0),
    awards:
      features.awards && approved && awardSlots.length + nominationSlots.length > 0,
    integrity: features.integrity && ((myTraining ?? []).length > 0 || clubHasTraining),
    kpis: features.kpis && (kpiPeople ?? []).some((p) => !p.archived),
    communityHours:
      features.communityHours &&
      !!communityHours &&
      (communityHours.people.length > 0 || communityHours.sees_athletes),
    // A tour that hasn't finished, that the member's team is on (admins see every tour).
    tours: features.tours && !!tours?.has_tours,
    selectionAssessments: selectionRounds.length > 0,
    selectionAudits: selectionAudits.length > 0,
    selection: selectionInfo.length > 0 || selectionFeedback.length > 0 || selectionReleases.length > 0,
    registers: canReadRegisters,
    // Every approved member with a role: not guests, temporary helpers or
    // Studio on its own (the same as the route guard).
    milestones:
      features.milestones &&
      approved &&
      !!profile &&
      rolesOf(profile).some((r) => r !== 'guest' && r !== 'volunteer' && r !== 'studio'),
    // Athletes, parents, coaches and admins (the same as the route guard).
    tests:
      features.fitnessTests &&
      (isAthlete || isGuardian || isAdmin || memberships.some((m) => m.team_role === 'coach')),
    guardianOf: isGuardian,
    children: isGuardian && children.length > 0,
    groups: showGroups,
  };
  const shown = single ? [] : HOME_CARDS.filter((card) => shows[card]);

  const facts: PlacementFacts = {
    athlete: isAthlete,
    staff:
      approved &&
      (hasRole(profile, 'coach', 'manager', 'physio') ||
        memberships.some(
          (m) => m.team_role === 'coach' || m.team_role === 'manager' || m.team_role === 'physio',
        )),
    guardian: isGuardian,
    clubOfficer: approved && (isAdmin || hasRole(profile, 'committee')),
    canSendSurveys,
    hasSurveys: mySurveys.length > 0,
    hasOwnTraining: (myTraining ?? []).length > 0,
    kpiRelations: [...new Set((kpiPeople ?? []).filter((p) => !p.archived).map((p) => p.relation))],
    communityHours: {
      own: !!communityHours?.people.some((p) => p.relation === 'self'),
      child: !!communityHours?.people.some((p) => p.relation === 'guardian'),
      athletes: !!communityHours?.sees_athletes,
    },
  };
  const hubs: HubName[] = single ? [] : hubsFor(facts);

  return {
    /** One focused screen instead of the tabs, and which. */
    single,
    approved,
    name,
    roles:
      approved && profile ? rolesHeldLabel(profile, memberships, paused?.roles ?? []) : undefined,
    titles:
      approved && profile
        ? [
            captainTitle(captaincies, memberships, isClubCaptain),
            safeguardingPostsLabel(safeguardingPosts, actingSafeguardingPosts),
          ]
            .filter(Boolean)
            .join(' · ')
        : undefined,
    hubs,
    /** The cards that live in one place, in order. */
    cards: (place: Place) => cardsIn(place, shown, facts),
    getsMessages: getsMessages && features.messages,
    /** Athletes whose flags reach the member, flagged on 3 days in the last 7. */
    wellbeingFlagsRepeated: wellbeingFlags.repeated,
    refreshing,
    onRefresh,
    todos,
    personalTasks,
    setTaskDone,
    dailyActions,
    setActionDone,
    setActionSkipped,
    events,
    unreadCount,
    reloadUnread,
    // What the cards say.
    myCheckIn,
    reloadMyCheckIn,
    isCheckInCoach,
    checkInSummary,
    checkInOverview,
    canTakeAttendance,
    canViewAttendance,
    /** Absences reported or withdrawn since a coach or manager last looked. */
    absencesToReview: absencesToReview.length,
    canSeeInjuries,
    openInjuries,
    injuriesLoaded,
    injuriesWaiting,
    plans,
    newConcerns,
    concernCounts,
    pendingCount,
    canSendSurveys,
    surveysWaiting,
    /** Milestones HQ suggests that wait for an admin. */
    milestonesToApprove: milestoneSuggestions.length,
    awardSlots,
    nominationSlots,
    myTraining: myTraining ?? [],
    certificatesToCheck,
    kpiPeople: kpiPeople ?? [],
    communityHours: communityHours ?? null,
    tours: tours ?? null,
    selectionRounds,
    selectionAudits,
    selectionInfo,
    selectionFeedback,
    selectionReleases,
    children,
    activityNew,
    medicalReviews,
  };
}

export type Home = ReturnType<typeof useHomeData>;

const HomeContext = createContext<Home | null>(null);

/** Loads what the tabs share. Mounted once, around the tab bar. */
export function HomeProvider({ children }: { children: ReactNode }) {
  const home = useHomeData();
  return <HomeContext value={home}>{children}</HomeContext>;
}

const nothing = () => {};

/**
 * Counts the Messages tab's unread messages again, after a message is read or
 * marked without leaving the tab. Does nothing on a screen outside the tabs.
 */
export function useReloadUnread(): () => void {
  return use(HomeContext)?.reloadUnread ?? nothing;
}

/** What the member has to do, what's coming up, and what each card says. */
export function useHome(): Home {
  const home = use(HomeContext);
  if (!home) throw new Error('useHome is only for screens inside the tabs');
  return home;
}
