/**
 * The cards that used to make up the one Home screen, one component for each,
 * drawn the same wherever src/lib/home-layout.ts puts them: a hub, Me, or the
 * top of Today. Each opens the screen it always opened and says what it
 * always said.
 */
import { router } from 'expo-router';
import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { CardGrid } from '@/components/columns';
import { ConcernLights } from '@/components/concern-lights';
import { VerificationCode } from '@/components/home/banners';
import { ChildCard } from '@/components/home/child-links';
import { FeatureCard } from '@/components/home/feature-card';
import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { auditsHomeHref, auditsLabel, roundsLabel, selectionHomeHref, selectionInfoLabel } from '@/lib/assessments';
import { attendanceCountLabel } from '@/lib/attendance';
import { useAuth } from '@/lib/auth';
import { hasRole } from '@/lib/roles';
import { checkInOverviewLabel, checkInSummaryLabel } from '@/lib/check-ins';
import { CHECKED_IN_DAYS, childWeekLines } from '@/lib/children';
import { useClub } from '@/lib/club';
import { communityHoursLabel } from '@/lib/community-hours';
import { toursCardLine } from '@/lib/tours';
import { clubToday } from '@/lib/club-time';
import { guardianOfText } from '@/lib/guardian-links';
import { useHome } from '@/lib/home';
import {
  awardsLabel,
  kpisLabel,
  sortMemberships,
  trainingLabel,
} from '@/lib/home-labels';
import type { HomeCard } from '@/lib/home-layout';
import { injuriesSummary, toDateString } from '@/lib/injuries';
import { teamPositionLabel } from '@/lib/labels';
import { cardLine, useMilestoneWall } from '@/lib/milestones';
import { useAttendanceCount } from '@/lib/use-attendance-count';
import { useChildrenWeek } from '@/lib/use-children-week';
import { useNow } from '@/lib/use-now';
import { pendingRequestsLabel } from '@/lib/use-pending-requests';

/** One of the old Home cards, by name. */
export function HomeCardView({ card }: { card: HomeCard }) {
  const Component = CARDS[card];
  return <Component />;
}

function DailyCheckIn() {
  const { myCheckIn } = useHome();
  return (
    <FeatureCard
      icon="smile"
      title="Daily check-in"
      detail={myCheckIn ? 'Done for today' : 'Not done yet today'}
      detailTone={myCheckIn ? 'done' : 'quiet'}
      onPress={() => router.push('/check-in')}
    />
  );
}

function CheckIns() {
  const { isCheckInCoach, checkInSummary, checkInOverview } = useHome();
  return (
    <FeatureCard
      icon="activity"
      title="Check-ins"
      detail={
        isCheckInCoach && checkInSummary.length > 0
          ? checkInSummaryLabel(checkInSummary)
          : checkInOverviewLabel(checkInOverview)
      }
      onPress={() => router.push('/check-ins')}
    />
  );
}

/**
 * Wellbeing flags for a team head coach, team manager or committee member
 * the club sends them to (Matt, 8 December 2026): the day and lowest score
 * only, on the same page the Child Safety Officer uses.
 */
function WellbeingFlags() {
  const { wellbeingFlagsRepeated } = useHome();
  return (
    <FeatureCard
      icon="heart"
      title="Wellbeing flags"
      detail={
        wellbeingFlagsRepeated > 0
          ? `${wellbeingFlagsRepeated} ${wellbeingFlagsRepeated === 1 ? 'athlete' : 'athletes'} flagged 3 times this week`
          : 'Low check-in scores the club sends you'
      }
      badge={wellbeingFlagsRepeated}
      onPress={() => router.push('/concerns/wellbeing')}
    />
  );
}

function Attendance() {
  const { canTakeAttendance } = useHome();
  return (
    <FeatureCard
      icon="clipboard"
      title="Attendance"
      detail={
        canTakeAttendance ? 'Take attendance and see past sessions' : 'See athletes’ attendance'
      }
      onPress={() => router.push('/attendance')}
    />
  );
}

function MyAttendance() {
  const { session } = useAuth();
  const { attendance } = useAttendanceCount(session?.user.id, !!session);
  if (!session) return null;
  return (
    <FeatureCard
      icon="check-square"
      title="My attendance"
      detail={attendanceCountLabel(attendance) ?? 'Your sessions and absences'}
      onPress={() =>
        router.push({ pathname: '/attendance/family/[id]', params: { id: session.user.id } })
      }
    />
  );
}

function Injuries() {
  const { canSeeInjuries, openInjuries, injuriesWaiting } = useHome();
  return (
    <FeatureCard
      icon="plus-circle"
      title="Injuries"
      detail={
        canSeeInjuries ? injuriesSummary(openInjuries) : 'Log an injury at training or a game'
      }
      badge={injuriesWaiting}
      onPress={() => router.push('/injuries')}
    />
  );
}

function SessionPlans() {
  const { plans } = useHome();
  return (
    <FeatureCard
      icon="file-text"
      title="Session plans"
      detail={
        plans.newShared > 0
          ? `${plans.newShared} new ${plans.newShared === 1 ? 'plan' : 'plans'} shared with you`
          : plans.canAdd
            ? 'Add a plan before or after a session'
            : 'Plans your coaches have shared'
      }
      badge={plans.newShared}
      onPress={() => router.push('/session-plans')}
    />
  );
}

function Concerns() {
  const { newConcerns, concernCounts } = useHome();
  return (
    <FeatureCard
      icon="shield"
      title="Concerns"
      detail={
        newConcerns > 0
          ? `${newConcerns} new ${newConcerns === 1 ? 'concern' : 'concerns'} to look at`
          : 'The concerns register'
      }
      onPress={() => router.push('/concerns')}>
      <ConcernLights counts={concernCounts} />
    </FeatureCard>
  );
}

/**
 * The WWC Registration Officer's way in when they read no other reports: the
 * checks report, where tapping a person opens their card steps (SG-1).
 */
function WwccChecks() {
  return (
    <FeatureCard
      icon="shield"
      title="Working With Children Checks"
      detail="Who needs a check, cards to record, check and register"
      onPress={() => router.push('/admin/reports/wwcc')}
    />
  );
}

function Reports() {
  return (
    <FeatureCard
      icon="bar-chart-2"
      title="Reports"
      detail="Checks, medical details, training, attendance and awards"
      onPress={() => router.push('/admin/reports')}
    />
  );
}

/**
 * The admin's menu as one card. The Club tab shows the menu itself, in its
 * areas (src/components/home/club-hub.tsx), so this only shows if the card is
 * ever placed anywhere else.
 */
function Administration() {
  const { pendingCount } = useHome();
  return (
    <FeatureCard
      icon="settings"
      title="Administration"
      detail={pendingRequestsLabel(pendingCount)}
      onPress={() => router.push('/administration')}
    />
  );
}

function Surveys() {
  const { surveysWaiting, canSendSurveys } = useHome();
  return (
    <FeatureCard
      icon="list"
      title="Surveys"
      detail={
        surveysWaiting > 0
          ? `${surveysWaiting} to answer`
          : canSendSurveys
            ? 'Send a survey and see results'
            : 'Nothing to answer'
      }
      badge={surveysWaiting}
      onPress={() => router.push('/surveys')}
    />
  );
}

function Awards() {
  const { awardSlots, nominationSlots } = useHome();
  return (
    <FeatureCard
      icon="award"
      title="Awards"
      detail={awardsLabel(
        awardSlots.length + nominationSlots.length,
        awardSlots.filter((s) => !s.voted).length,
        nominationSlots.filter((s) => s.nominated === 0).length,
      )}
      onPress={() => router.push('/awards')}
    />
  );
}

function IntegrityTraining() {
  const { myTraining, certificatesToCheck } = useHome();
  return (
    <FeatureCard
      icon="book-open"
      title="Integrity training"
      detail={trainingLabel(myTraining, certificatesToCheck)}
      badge={certificatesToCheck}
      onPress={() => router.push('/training')}
    />
  );
}

function SeasonKpis() {
  const { kpiPeople } = useHome();
  return (
    <FeatureCard
      icon="target"
      title="Season KPIs"
      detail={kpisLabel(kpiPeople)}
      onPress={() => router.push('/kpis')}
    />
  );
}

function CommunityHours() {
  const { communityHours } = useHome();
  return (
    <FeatureCard
      icon="clock"
      title="Community hours"
      detail={communityHoursLabel(communityHours)}
      badge={communityHours?.to_approve ?? 0}
      onPress={() => router.push('/community-hours')}
    />
  );
}

/** Tours: what waits for the member, else where to see the roster. */
function Tours() {
  const { tours } = useHome();
  return (
    <FeatureCard
      icon="map-pin"
      title="Tours"
      detail={toursCardLine(tours)}
      badge={(tours?.to_accept ?? []).reduce((n, t) => n + t.count, 0)}
      onPress={() => router.push('/tours')}
    />
  );
}

function SelectionAssessments() {
  const { selectionRounds } = useHome();
  return (
    <FeatureCard
      icon="eye"
      title="Selection assessments"
      detail={roundsLabel(selectionRounds)}
      onPress={() => router.push(selectionHomeHref(selectionRounds))}
    />
  );
}

function SelectionAudits() {
  const { selectionAudits } = useHome();
  return (
    <FeatureCard
      icon="eye"
      title="Selection audits"
      detail={auditsLabel(selectionAudits)}
      onPress={() => router.push(auditsHomeHref(selectionAudits))}
    />
  );
}

function Selection() {
  const { selectionInfo, selectionFeedback, selectionReleases } = useHome();
  return (
    <FeatureCard
      icon="flag"
      title="Selection"
      detail={selectionInfoLabel(selectionInfo, clubToday(), selectionFeedback, selectionReleases)}
      onPress={() => router.push('/selection')}
    />
  );
}

/** The milestones wall: its newest milestone, and how many wait for an admin. */
function Milestones() {
  const { milestonesToApprove } = useHome();
  const { milestones } = useMilestoneWall();
  return (
    <FeatureCard
      icon="star"
      title="Milestones"
      detail={
        milestonesToApprove > 0
          ? `${milestonesToApprove} to approve`
          : milestones === null
            ? ''
            : cardLine(milestones)
      }
      onPress={() => router.push('/milestones')}
    />
  );
}

/** Tests: an athlete's goals and bests, a child's, and the squads and teams a coach records. */
function Tests() {
  const { profile } = useAuth();
  const athlete = !!profile && hasRole(profile, 'athlete');
  return (
    <FeatureCard
      icon="trending-up"
      title="Tests"
      detail={athlete ? 'Your goals and personal bests' : 'Goals, personal bests and results'}
      onPress={() => router.push('/tests')}
    />
  );
}

function Registers() {
  return (
    <FeatureCard
      icon="folder"
      title="Registers"
      detail="Policies and conflicts of interest"
      onPress={() => router.push('/registers')}
    />
  );
}

/** An admin can still verify an approved guardian in person with this code. */
function Verification() {
  return (
    <Card>
      <ThemedText type="cardTitle">Confirm who you are</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        A club admin verifies you before linking you to your child, against PlayHQ, by sighting
        your ID, or with this code in person or over a channel they already trust. Never share it
        with anyone else.
      </ThemedText>
      <VerificationCode />
    </Card>
  );
}

/**
 * Adding a child (a link code, or a child who won't use the app) and the list
 * of a parent's children, behind one card. With a child linked, each child has
 * their own card above, so this one says what it is for.
 */
function GuardianOf() {
  const { children } = useHome();
  if (children.length > 0) {
    return (
      <FeatureCard
        icon="user-plus"
        title="Add another child"
        detail="With their link code, or a child who won’t use the app"
        onPress={() => router.push('/children')}
      />
    );
  }
  return (
    <FeatureCard
      icon="users"
      title="Guardian of"
      detail={guardianOfText([])}
      onPress={() => router.push('/children')}>
      <ThemedText type="small" themeColor="tint">
        Add your child
      </ThemedText>
    </FeatureCard>
  );
}

/**
 * A parent or guardian's children, one card each. A card says how that child
 * is going and what needs the parent, and opens their page, where everything
 * for them is.
 */
function Children() {
  const { features } = useClub();
  const home = useHome();
  const { children, activityNew, openInjuries, medicalReviews, refreshing } = home;
  const now = useNow();
  const { weeks, reloadWeeks } = useChildrenWeek(
    children.map((child) => child.id),
    features,
  );
  // Pulling down on Family reloads how they're going with everything else.
  useEffect(() => {
    if (refreshing) reloadWeeks();
  }, [refreshing, reloadWeeks]);
  const since = new Date(now);
  since.setDate(since.getDate() - (CHECKED_IN_DAYS - 1));
  return (
    <CardGrid gap={Spacing.two}>
      {children.map((child) => (
        <ChildCard
          key={child.id}
          child={child}
          week={childWeekLines(child, weeks[child.id], {
            features,
            events: home.events,
            injuries:
              features.injuries && home.canSeeInjuries && home.injuriesLoaded ? openInjuries : null,
            now,
            since: toDateString(since),
          })}
          facts={{
            newActivity: activityNew[child.id] ?? 0,
            injuries: features.injuries ? openInjuries : [],
            medicalReviews,
          }}
        />
      ))}
    </CardGrid>
  );
}

/** The squads and teams the member is in, each opening its page. */
function Groups() {
  const { memberships } = useAuth();
  const club = useClub();
  return (
    <View style={styles.section}>
      <ThemedText type="section">{club.squads ? 'My squads and teams' : 'My teams'}</ThemedText>
      {memberships.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          You are not in a {club.squads ? 'squad' : 'team'} yet.
        </ThemedText>
      ) : (
        sortMemberships(memberships).map((m) => (
          <FeatureCard
            key={m.team.id}
            icon="users"
            title={m.team.name}
            detail={`${m.team.kind === 'squad' ? 'Squad' : 'Team'} · ${teamPositionLabel(
              m.team_role,
              m.coach_title,
              m.selection,
            )}`}
            onPress={() => router.push({ pathname: '/team/[id]', params: { id: m.team.id } })}
          />
        ))
      )}
    </View>
  );
}

const CARDS: Record<HomeCard, () => ReactNode> = {
  verification: Verification,
  concerns: Concerns,
  wwccChecks: WwccChecks,
  dailyCheckIn: DailyCheckIn,
  checkIns: CheckIns,
  wellbeingFlags: WellbeingFlags,
  attendance: Attendance,
  myAttendance: MyAttendance,
  injuries: Injuries,
  sessionPlans: SessionPlans,
  reports: Reports,
  administration: Administration,
  surveys: Surveys,
  awards: Awards,
  integrity: IntegrityTraining,
  kpis: SeasonKpis,
  communityHours: CommunityHours,
  tours: Tours,
  selectionAssessments: SelectionAssessments,
  selectionAudits: SelectionAudits,
  selection: Selection,
  registers: Registers,
  milestones: Milestones,
  tests: Tests,
  guardianOf: GuardianOf,
  children: Children,
  groups: Groups,
};

/** The cards that are sections of their own, not tiles for a grid. */
export const SECTION_CARDS: HomeCard[] = ['children', 'groups'];

const styles = StyleSheet.create({
  section: {
    gap: Spacing.two,
  },
});
