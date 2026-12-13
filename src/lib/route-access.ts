import { isMinor } from '@/lib/age';
import { useCanTakeAttendance, useCanViewAttendance } from '@/lib/attendance';
import { useCanBeSelector, useCanSeeSelectionInfo } from '@/lib/assessments';
import { useAuth } from '@/lib/auth';
import { useCanSeeCheckIns, useIsCheckInAthlete, useIsCheckInCoach } from '@/lib/check-ins';
import { useIsGoalAthlete, useIsGoalCoach } from '@/lib/goals';
import { useCanLogInjuries, useCanSeeInjuries } from '@/lib/injuries';
import { useClub, useFeature } from '@/lib/club';
import { useCommunityHoursOn } from '@/lib/community-hours';
import { useToursOn } from '@/lib/tours';
import { useKpisOn } from '@/lib/kpis';
import { useCaptainedGroupIds, useCanSendMessages, useGetsMessages } from '@/lib/messages';
import { useCanReadReports, useKeepsWwccRecords } from '@/lib/report-access';
import { hasRole, rolesOf } from '@/lib/roles';
import { useCanSendSurveys } from '@/lib/surveys';
import { useCanCheckTraining } from '@/lib/training';
import type { AppRole, TeamRole } from '@/lib/types';

/**
 * Who can open each member screen, for the root layout's `<Stack.Protected>`
 * guards (src/app/_layout.tsx). Defence in depth: the database's row level
 * security already decides what each screen shows, and these keep members
 * off screens that aren't for them, even from a link.
 *
 * Every rule is worked out from the member's usable roles, so a role paused
 * by a lapsed check or a stand-down opens none of its screens, and a member
 * waiting for approval opens none of them. Feature switches are applied
 * separately in the layout. Each rule matches the Home card or link that
 * leads to the screen, and the user guide's role tables.
 */
export function useRouteAccess() {
  const {
    profile,
    memberships,
    isAdmin,
    isSafeguardingOfficer,
    hasEscalatedConcerns,
    waitingForGuardian,
    isLocked,
  } = useAuth();
  const approved = profile?.status === 'approved';
  const inGroupAs = (...roles: TeamRole[]) =>
    approved && memberships.some((m) => roles.includes(m.team_role));
  const holds = (...roles: AppRole[]) => approved && hasRole(profile, ...roles);

  const getsMessages = useGetsMessages();
  const canSendMessages = useCanSendMessages();
  const canSendSurveys = useCanSendSurveys();
  const captained = useCaptainedGroupIds();
  const canSeeInjuries = useCanSeeInjuries();
  const canLogInjuries = useCanLogInjuries();
  const canTakeAttendance = useCanTakeAttendance();
  const canViewAttendance = useCanViewAttendance();
  const isCheckInAthlete = useIsCheckInAthlete();
  const isCheckInCoach = useIsCheckInCoach();
  const canSeeCheckIns = useCanSeeCheckIns();
  const isGoalAthlete = useIsGoalAthlete();
  const isGoalCoach = useIsGoalCoach();
  const kpisOn = useKpisOn();
  const communityHoursOn = useCommunityHoursOn();
  // Athletes only until an admin chooses (CH-22), and on a database from before it.
  const communityHoursRoles = useClub().communityHoursRoles ?? ['athlete'];
  const hoursFor = (role: 'athlete' | 'coach' | 'manager') => communityHoursRoles.includes(role);
  const toursOn = useToursOn();
  const playingUpOn = useFeature('playingUp');
  const canCheckTraining = useCanCheckTraining();
  const canReadReports = useCanReadReports();
  const keepsWwccRecords = useKeepsWwccRecords();
  const registersOn = useFeature('registers');
  const assessmentsOn = useFeature('selectionAssessments');
  const milestonesOn = useFeature('milestones');
  const fitnessOn = useFeature('fitnessTests');
  const recordsOn = useFeature('clubRecords');
  const canBeSelector = useCanBeSelector();
  const canSeeSelectionInfo = useCanSeeSelectionInfo();

  const isGuardian = holds('guardian');
  const isAthlete = holds('athlete') || inGroupAs('athlete');
  /**
   * Approved, with a role other than guest or temporary helper: the members
   * who get messages and surveys and can be set integrity training.
   */
  const isClubMember = getsMessages;
  // Guests, physios, temporary helpers and Studio only look
  // (is_view_only_member), and parents and guardians don't vote: award_voters
  // in the database.
  const roles = approved && profile ? rolesOf(profile) : [];
  const viewOnly = roles.every(
    (r) => r === 'guest' || r === 'physio' || r === 'volunteer' || r === 'studio',
  );
  const canVote = !viewOnly && roles.some((r) => r !== 'guardian');

  return {
    // Messages: everyone who gets them reads them; coaches, managers, the
    // committee, admins and captains send them.
    readMessages: isClubMember || canSendMessages,
    sendMessages: canSendMessages,

    // Surveys: answered by every member but guests and temporary helpers;
    // sent by the committee, admins, coaches, managers and captains.
    answerSurveys: isClubMember || canSendSurveys,
    sendSurveys: canSendSurveys,
    // Results: whoever sent the survey (a captain keeps their poll's results
    // even once captains' polls are switched off), and the committee and admins.
    surveyResults: canSendSurveys || captained.size > 0,

    // Injuries: athletes, guardians, coaches, physios, the committee and admins
    // see them; managers only log them.
    injuries: canSeeInjuries || canLogInjuries,
    // Athletes report their own, and guardians their child's.
    reportInjury: holds('athlete', 'guardian'),
    // Coaches, managers and physios log one for an athlete when it happens.
    logInjury: canLogInjuries,

    // Attendance: those who take it or see athletes' records.
    attendance: canTakeAttendance || canViewAttendance,
    takeAttendance: canTakeAttendance,
    athleteAttendance: canViewAttendance,
    // An athlete's own sessions and absences, and a guardian's child's.
    familyAttendance: isAthlete || isGuardian,

    // Session plans: added by coaches and admins, read by those they're
    // shared with (coaches, athletes and parents and guardians).
    readSessionPlans: isAdmin || holds('coach', 'athlete', 'guardian') || inGroupAs('coach', 'athlete'),
    addSessionPlans: isAdmin || inGroupAs('coach'),
    // Squad and team events: a squad's or team's coaches and managers, and admins.
    addTeamEvents: isAdmin || inGroupAs('coach', 'manager'),
    // A game's game day card: its coaches write the line, coaches and
    // managers choose the kit, and they or admins add the score (GAME-10,
    // GAME-11). The database decides which games.
    gameDay: isAdmin || inGroupAs('coach', 'manager'),
    // Events on a calendar kept in the app: admins add them; coaches, managers
    // and committee members suggest one where an admin lets them (the
    // database decides which calendars, if any).
    addCalendarEvents: isAdmin || holds('coach', 'manager', 'committee'),

    // Daily check-ins: athletes do their own; coaches see their athletes', the
    // committee, physios and admins the averages, guardians their child's.
    checkIn: isCheckInAthlete,
    checkIns: canSeeCheckIns,
    athleteCheckIns: isCheckInCoach || isGuardian,
    // Training load prompts: coaches, for their own athletes.
    trainingLoad: isCheckInCoach,

    // Club awards: whoever an award can name as a voter.
    awards: canVote,

    // Game goals: the athlete's own, their coaches and their guardians.
    gameGoals: isGoalAthlete || isGoalCoach || isGuardian,
    // An athlete opens the list of their own played games from the Team tab.
    athleteGoals: isGoalAthlete || isGoalCoach || isGuardian,
    // Team goals stay with the team (Matt, 27 November 2026): its coaches set
    // them here; admins no longer read them.
    teamGoals: isGoalCoach,

    // Season KPIs: the people they're set for (coaches, managers and
    // athletes), athletes' guardians, the committee and admins; set by
    // coaches, the committee and admins.
    kpis:
      kpisOn &&
      (holds('athlete', 'coach', 'manager', 'guardian', 'committee', 'admin') ||
        inGroupAs('athlete', 'coach', 'manager')),
    setKpis: kpisOn && (holds('committee', 'admin') || inGroupAs('coach')),

    // Community hours: athletes and their parents and guardians log them and
    // follow their own (coaches and managers too, when an admin chooses them,
    // CH-22: the database decides); coaches and managers see their athletes'
    // totals; the committee and admins approve them; admins set the target,
    // extra hours and who they apply to.
    communityHours:
      communityHoursOn &&
      (holds('athlete', 'guardian', 'coach', 'manager', 'committee', 'admin') ||
        inGroupAs('athlete', 'coach', 'manager')),
    logCommunityHours:
      communityHoursOn &&
      ((hoursFor('athlete') && (isAthlete || isGuardian)) ||
        (hoursFor('coach') && (holds('coach') || inGroupAs('coach'))) ||
        (hoursFor('manager') && (holds('manager') || inGroupAs('manager')))),
    approveCommunityHours: communityHoursOn && holds('committee', 'admin'),
    communityHoursAthletes:
      communityHoursOn && (holds('committee', 'admin') || inGroupAs('coach', 'manager')),
    setCommunityHours: communityHoursOn && isAdmin,
    // Opportunities: everyone with Community hours reads them; the committee and
    // admins post them, and they or the club adult named on one read who signed up.
    postCommunityOpportunities: communityHoursOn && holds('committee', 'admin'),
    communityOpportunitySignups:
      communityHoursOn && holds('coach', 'manager', 'committee', 'admin'),

    // Tours: the touring teams' people and parents read their team's roster,
    // the team's managers run it, and admins set up tours (TOUR-1, TOUR-2).
    tours:
      toursOn &&
      (holds('athlete', 'guardian', 'coach', 'manager', 'physio', 'admin') ||
        inGroupAs('athlete', 'coach', 'manager', 'physio')),
    runTours: toursOn && (holds('manager') || inGroupAs('manager')),
    setUpTours: toursOn && isAdmin,
    // Playing up: a game's head coach brings athletes in and an athlete's own
    // head coach answers; admins do both (PLAY-3). The database decides which
    // games and athletes.
    playUp: playingUpOn && (isAdmin || holds('coach') || inGroupAs('coach')),

    // Integrity training: every member it can be set for; the committee and
    // admins check certificates and follow everyone's progress.
    training: isClubMember,
    checkTraining: canCheckTraining,

    // Governance reports, read only: admins, and committee members with a
    // current check, volunteer exemption or application (report-access.ts).
    reports: canReadReports,
    // The Working With Children Checks report and the card steps: admins and
    // the WWC Registration Officer, whoever holds it (Matt, 7 December 2026);
    // the report for checked committee members too.
    checksReport: canReadReports || keepsWwccRecords,
    wwccRecords: keepsWwccRecords,

    // The concerns register: admins, the Child Safety Officer and the
    // Complaints Manager, and anyone a concern was escalated to by name (who
    // sees only that concern).
    concerns: isAdmin || isSafeguardingOfficer || hasEscalatedConcerns,
    // Wellbeing flags: the Child Safety Officer, and whoever else the club
    // sends flags to in Club options: physios, team head coaches and
    // managers, the Complaints Manager, a named committee member, admins
    // (Matt, 8 December 2026). The database decides whose flags each one
    // sees, and refuses anyone it sends none to.
    wellbeingFlags:
      isAdmin ||
      isSafeguardingOfficer ||
      hasEscalatedConcerns ||
      holds('physio', 'committee') ||
      inGroupAs('coach', 'manager'),

    // A child's consents, what's changed around them and who has viewed their
    // records: their parents and guardians, and admins.
    family: isGuardian || isAdmin,

    // Medical and emergency details: an athlete's own, a guardian's child's,
    // and the athletes of a squad or team's coaches, managers and physios.
    // Not admins or the committee.
    medical: isAthlete || isGuardian || inGroupAs('coach', 'manager', 'physio'),
    teamMedical: inGroupAs('coach', 'manager', 'physio'),

    // Choosing a squad or team's captains: admins and its coaches.
    chooseCaptains: isAdmin || inGroupAs('coach'),

    // Screens every signed-in member can open, except a child waiting for a
    // parent or guardian: they only see their link code on Home, Raise a
    // concern and Delete account (Matt, 20 October 2026).
    open: !waitingForGuardian,
    // Asking to join, or changing the request: not once approved and locked.
    join: !isLocked,
    // Policy and conflict registers, when the club turns them on: read by the
    // committee and admins and changed by admins; a policy's owner (a club
    // official) records its review; committee members and coaches declare
    // their conflicts of interest each season.
    registers: registersOn && holds('committee', 'admin'),
    editRegisters: registersOn && isAdmin,
    reviewPolicy: registersOn && holds('admin', 'committee', 'coach', 'manager', 'physio', 'statistician'),
    declareConflicts: registersOn && (holds('committee', 'coach') || inGroupAs('coach')),

    // Selection assessments, when the club turns them on: the people who can
    // sit on a round's panel (coaches, and admins and guests with a current
    // check that an admin adds).
    // The database decides who is on which panel; admins set rounds up and
    // read an audit report, never an assessment.
    assessments: assessmentsOn && canBeSelector,
    // A committee member an admin makes auditor of a round reads everything
    // in it and changes nothing. The database decides which rounds.
    selectionAudits: assessmentsOn && holds('committee'),
    // Athletes, and parents and guardians, read a round's criteria and the
    // dates the club shares; the database shows a parent only their own
    // verified children's rounds, and never an assessment.
    selectionInfo: canSeeSelectionInfo,

    // The milestones wall, when the club turns it on: every approved member
    // with a role, not guests, temporary helpers or Studio on its own, members
    // under 18 included (the database decides what each sees:
    // may_see_milestones_of). Admins approve each milestone and enter what HQ
    // counts from.
    milestones:
      milestonesOn && roles.some((r) => r !== 'guest' && r !== 'volunteer' && r !== 'studio'),
    approveMilestones: milestonesOn && isAdmin,

    // Tests and records, when the club turns them on: athletes see their own
    // goals and personal bests, parents their child's, and coaches and admins
    // record results and set goals (the database decides whose:
    // may_see_fitness_of). Admins choose the club's tests.
    fitnessTests: fitnessOn && (isAthlete || isGuardian || inGroupAs('coach') || isAdmin),
    recordFitnessTests: fitnessOn && (inGroupAs('coach') || isAdmin),
    fitnessTestSetup: fitnessOn && isAdmin,
    // Open club records, when the club turns them on with tests: approved
    // members 18 or over with a role, not guests, temporary helpers or Studio
    // on its own. Never a member under 18 (may_see_club_records).
    clubRecords:
      recordsOn &&
      fitnessOn &&
      !!profile &&
      !isMinor(profile.date_of_birth, profile.under_17) &&
      roles.some((r) => r !== 'guest' && r !== 'volunteer' && r !== 'studio'),
  };
}

export type RouteAccess = ReturnType<typeof useRouteAccess>;
