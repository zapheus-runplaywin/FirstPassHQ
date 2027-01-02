import { Montserrat_400Regular } from '@expo-google-fonts/montserrat/400Regular';
import { Montserrat_700Bold } from '@expo-google-fonts/montserrat/700Bold';
import { Montserrat_800ExtraBold } from '@expo-google-fonts/montserrat/800ExtraBold';
import { useFonts } from 'expo-font';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';

import { BrandIntro } from '@/components/brand-intro';
import { iconFonts } from '@/components/icon';
import { SelectorTabletFrame } from '@/components/selector-tablet-frame';
import { rootStackOptions } from '@/constants/navigation';
import { BrandFonts, contrastRatio } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { readAppVersion } from '@/lib/app-version';
import { AuthProvider, useAuth } from '@/lib/auth';
import { ClubProvider, useClub } from '@/lib/club';
import { ClubChoiceProvider, useClubChoice } from '@/lib/club-choice';
import { startAppLog } from '@/lib/log';
import { usePushNotifications } from '@/lib/push';
import { useRouteAccess } from '@/lib/route-access';
import { useSelectorMode } from '@/lib/use-selector-mode';

SplashScreen.preventAutoHideAsync();
{
  // Which copy of the app wrote the log: the same details as the opening screen shows.
  const { version, nativeBuild, build, commit, updateId } = readAppVersion();
  startAppLog({ version, nativeBuild, build, commit, updateId });
}

export default function RootLayout() {
  return (
    <ClubChoiceProvider>
      <ChosenClub />
    </ClubChoiceProvider>
  );
}

// Everything below is mounted again when the club changes, so no screen, sign-in
// or saved look from one club carries over to another.
function ChosenClub() {
  const { ready, club } = useClubChoice();
  if (!ready) return null;
  return (
    <AuthProvider key={club?.code ?? ''}>
      <Club>
        <ClubTheme>
          <RootStack />
        </ClubTheme>
      </Club>
    </AuthProvider>
  );
}

function Club({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  return <ClubProvider signedIn={!!session}>{children}</ClubProvider>;
}

// Headers and back buttons in the club colours.
function ClubTheme({ children }: { children: ReactNode }) {
  const colors = useTheme();
  const navTheme = useMemo(
    () => ({
      ...DarkTheme,
      dark: contrastRatio(colors.text, '#000000') >= contrastRatio(colors.text, '#FFFFFF'),
      colors: {
        ...DarkTheme.colors,
        primary: colors.tint,
        background: colors.background,
        card: colors.background,
        text: colors.text,
      },
      fonts: {
        regular: { fontFamily: BrandFonts.regular, fontWeight: '400' as const },
        medium: { fontFamily: BrandFonts.bold, fontWeight: '400' as const },
        bold: { fontFamily: BrandFonts.bold, fontWeight: '400' as const },
        heavy: { fontFamily: BrandFonts.extraBold, fontWeight: '400' as const },
      },
    }),
    [colors],
  );
  // Dark status bar icons when the club picked dark text on a light background.
  const darkText = contrastRatio(colors.text, '#000000') < contrastRatio(colors.text, '#FFFFFF');
  return (
    <ThemeProvider value={navTheme}>
      <StatusBar style={darkText ? 'dark' : 'light'} />
      {children}
    </ThemeProvider>
  );
}

/**
 * Where a screen the member can't use sends them: Today (ACC-6). Without it,
 * Expo Router leaves them where they are and the link looks broken. A link, not
 * the name of a screen here, because a name can only say "the tabs", which
 * stays on whichever tab was open; Expo Router warns about that in development.
 * The signed-in guard has none, so someone signed out stays at sign-in.
 */
const HOME = '/';

function RootStack() {
  const { loading: authLoading, session: signedIn, isAdmin } = useAuth();
  const { tablet, ready: tabletReady } = useSelectorMode();
  // In selector mode the tablet opens nothing of a member's, whoever was signed in before.
  const session = tablet ? null : signedIn;
  const { ready, features } = useClub();
  const { club } = useClubChoice();
  // Who can open each member screen: see src/lib/route-access.ts.
  const can = useRouteAccess();
  // Montserrat and the icons; if they fail to load the app carries on in the system font.
  const [fontsLoaded, fontError] = useFonts({
    Montserrat_400Regular,
    Montserrat_700Bold,
    Montserrat_800ExtraBold,
    ...iconFonts,
  });
  const loading = authLoading || !tabletReady || !ready || !(fontsLoaded || fontError);
  const [introDone, setIntroDone] = useState(false);
  const finishIntro = useCallback(() => setIntroDone(true), []);
  usePushNotifications(!loading && !tablet);

  useEffect(() => {
    if (!loading) SplashScreen.hideAsync();
  }, [loading]);

  if (loading) return null;

  return (
    <SelectorTabletFrame>
      <Stack screenOptions={rootStackOptions}>
        <Stack.Protected guard={!!session}>
          {/* Today, Calendar, Messages, the hubs and Me: src/app/(tabs)/_layout.tsx. */}
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Protected redirectTo={HOME} guard={can.join}>
            <Stack.Screen name="join" options={{ title: 'Request to join' }} />
          </Stack.Protected>
          <Stack.Protected redirectTo={HOME} guard={can.open}>
            <Stack.Screen name="team/[id]" options={{ title: 'Team' }} />
          </Stack.Protected>
          <Stack.Protected redirectTo={HOME} guard={can.chooseCaptains}>
            <Stack.Screen name="team/captains/[id]" options={{ title: 'Captains' }} />
          </Stack.Protected>
          <Stack.Protected redirectTo={HOME} guard={features.calendar && can.open}>
            <Stack.Screen name="event/[id]" options={{ title: 'Event' }} />
            <Stack.Protected
              redirectTo={HOME}
              guard={(features.teamEvents && can.addTeamEvents) || can.addCalendarEvents}>
              <Stack.Screen name="event/edit" options={{ title: 'Event' }} />
              <Stack.Screen name="event/copy" options={{ title: 'Copy or move' }} />
            </Stack.Protected>
            <Stack.Protected redirectTo={HOME} guard={features.gameDayCard && can.gameDay}>
              <Stack.Screen name="game-day/[id]" options={{ title: 'Game day card' }} />
            </Stack.Protected>
          </Stack.Protected>
          <Stack.Protected redirectTo={HOME} guard={features.messages && can.readMessages}>
            <Stack.Screen name="messages/[id]" options={{ title: 'Message' }} />
            <Stack.Protected redirectTo={HOME} guard={features.chatGroups}>
              <Stack.Screen name="messages/group/[id]" options={{ title: 'Group' }} />
              <Stack.Screen name="messages/blocked" options={{ title: 'Blocked people' }} />
            </Stack.Protected>
            <Stack.Protected redirectTo={HOME} guard={can.sendMessages}>
              <Stack.Screen name="messages/new" options={{ title: 'New message' }} />
            </Stack.Protected>
          </Stack.Protected>
          <Stack.Protected redirectTo={HOME} guard={features.surveys && can.answerSurveys}>
            <Stack.Screen name="surveys/index" options={{ title: 'Surveys' }} />
            <Stack.Screen name="surveys/[id]" options={{ title: 'Survey' }} />
            <Stack.Protected redirectTo={HOME} guard={can.sendSurveys}>
              <Stack.Screen name="surveys/new" options={{ title: 'New survey' }} />
            </Stack.Protected>
            <Stack.Protected redirectTo={HOME} guard={can.surveyResults}>
              <Stack.Screen name="surveys/results" options={{ title: 'Survey results' }} />
            </Stack.Protected>
          </Stack.Protected>
          <Stack.Protected redirectTo={HOME} guard={features.injuries && can.injuries}>
            <Stack.Screen name="injuries/index" options={{ title: 'Injuries' }} />
            <Stack.Screen name="injuries/[id]" options={{ title: 'Injury' }} />
            <Stack.Screen name="injuries/document" options={{ title: 'Document' }} />
            <Stack.Protected redirectTo={HOME} guard={features.rehabExercises}>
              <Stack.Screen name="injuries/rehab" options={{ title: 'Rehab exercises' }} />
              <Stack.Screen name="injuries/rehab-exercise" options={{ title: 'Add an exercise' }} />
              <Stack.Screen name="rehab/[athlete]" options={{ title: 'Rehab exercises' }} />
            </Stack.Protected>
            <Stack.Protected redirectTo={HOME} guard={can.reportInjury}>
              <Stack.Screen name="injuries/new" options={{ title: 'Report an injury' }} />
            </Stack.Protected>
            <Stack.Protected redirectTo={HOME} guard={can.logInjury}>
              <Stack.Screen name="injuries/log" options={{ title: 'Log an injury' }} />
            </Stack.Protected>
          </Stack.Protected>
          <Stack.Protected redirectTo={HOME} guard={features.attendance}>
            <Stack.Protected redirectTo={HOME} guard={can.attendance}>
              <Stack.Screen name="attendance/index" options={{ title: 'Attendance' }} />
              <Stack.Screen name="attendance/[id]" options={{ title: 'Attendance' }} />
            </Stack.Protected>
            <Stack.Protected redirectTo={HOME} guard={can.takeAttendance}>
              <Stack.Screen name="attendance/new" options={{ title: 'Take attendance' }} />
            </Stack.Protected>
            <Stack.Protected redirectTo={HOME} guard={can.athleteAttendance}>
              <Stack.Screen
                name="attendance/athlete/[id]"
                options={{ title: 'Athlete attendance' }}
              />
            </Stack.Protected>
            <Stack.Protected redirectTo={HOME} guard={can.familyAttendance}>
              <Stack.Screen name="attendance/family/[id]" options={{ title: 'Attendance' }} />
              <Stack.Screen name="attendance/absence" options={{ title: 'Report an absence' }} />
            </Stack.Protected>
          </Stack.Protected>
          <Stack.Protected redirectTo={HOME} guard={features.sessionPlans && can.readSessionPlans}>
            <Stack.Screen name="session-plans/index" options={{ title: 'Session plans' }} />
            <Stack.Screen name="session-plans/[id]" options={{ title: 'Session plan' }} />
            <Stack.Screen name="session-plans/file" options={{ title: 'File' }} />
            <Stack.Protected redirectTo={HOME} guard={can.addSessionPlans}>
              <Stack.Screen name="session-plans/edit" options={{ title: 'Session plan' }} />
            </Stack.Protected>
          </Stack.Protected>
          <Stack.Protected redirectTo={HOME} guard={features.checkIns}>
            <Stack.Protected redirectTo={HOME} guard={can.checkIn}>
              <Stack.Screen name="check-in" options={{ title: 'Daily check-in' }} />
            </Stack.Protected>
            <Stack.Protected redirectTo={HOME} guard={can.checkIns}>
              <Stack.Screen name="check-ins/index" options={{ title: 'Check-ins' }} />
            </Stack.Protected>
            <Stack.Protected redirectTo={HOME} guard={can.athleteCheckIns}>
              <Stack.Screen name="check-ins/athlete/[id]" options={{ title: 'Check-ins' }} />
            </Stack.Protected>
            <Stack.Protected redirectTo={HOME} guard={features.trainingLoad && can.trainingLoad}>
              <Stack.Screen name="check-ins/load" options={{ title: 'Training load' }} />
            </Stack.Protected>
          </Stack.Protected>
          <Stack.Protected redirectTo={HOME} guard={features.awards && can.awards}>
            <Stack.Screen name="awards/index" options={{ title: 'Awards' }} />
            <Stack.Screen name="awards/vote" options={{ title: 'Vote' }} />
            <Stack.Screen name="awards/nominate" options={{ title: 'Nominate' }} />
          </Stack.Protected>
          <Stack.Protected redirectTo={HOME} guard={features.goals}>
            <Stack.Protected redirectTo={HOME} guard={can.gameGoals}>
              <Stack.Screen name="goals/game" options={{ title: 'Game goals' }} />
            </Stack.Protected>
            <Stack.Protected redirectTo={HOME} guard={can.athleteGoals}>
              <Stack.Screen name="goals/athlete/[id]" options={{ title: 'Game goals' }} />
            </Stack.Protected>
            <Stack.Protected redirectTo={HOME} guard={can.teamGoals}>
              <Stack.Screen name="goals/team" options={{ title: 'Team goals' }} />
            </Stack.Protected>
          </Stack.Protected>
          <Stack.Protected redirectTo={HOME} guard={features.kpis && can.kpis}>
            <Stack.Screen name="kpis/index" options={{ title: 'Season KPIs' }} />
            <Stack.Screen name="kpis/person" options={{ title: 'Season KPIs' }} />
            <Stack.Protected redirectTo={HOME} guard={can.setKpis}>
              <Stack.Screen name="kpis/edit" options={{ title: 'Add a KPI or OKR' }} />
            </Stack.Protected>
          </Stack.Protected>
          <Stack.Protected redirectTo={HOME} guard={features.tours && can.tours}>
            <Stack.Screen name="tours/index" options={{ title: 'Tours' }} />
            <Stack.Screen name="tours/roster" options={{ title: 'Tour roster' }} />
            {/* The database decides who may bring anyone in (TOUR-10). */}
            <Stack.Screen name="tours/bring-in" options={{ title: 'Bring in athletes' }} />
            <Stack.Protected redirectTo={HOME} guard={can.runTours}>
              <Stack.Screen name="tours/task" options={{ title: 'Tour task' }} />
              <Stack.Screen name="tours/day" options={{ title: 'Give out a task' }} />
            </Stack.Protected>
            <Stack.Protected redirectTo={HOME} guard={can.setUpTours}>
              <Stack.Screen name="tours/edit" options={{ title: 'Tour' }} />
            </Stack.Protected>
          </Stack.Protected>
          <Stack.Protected redirectTo={HOME} guard={features.playingUp && can.playUp}>
            <Stack.Screen name="playing-up/[id]" options={{ title: 'Playing up' }} />
          </Stack.Protected>
          <Stack.Protected redirectTo={HOME} guard={features.communityHours && can.communityHours}>
            <Stack.Screen name="community-hours/index" options={{ title: 'Community hours' }} />
            <Stack.Protected redirectTo={HOME} guard={can.logCommunityHours || can.approveCommunityHours}>
              <Stack.Screen name="community-hours/person" options={{ title: 'Community hours' }} />
            </Stack.Protected>
            <Stack.Protected redirectTo={HOME} guard={can.logCommunityHours}>
              <Stack.Screen name="community-hours/log" options={{ title: 'Log hours' }} />
            </Stack.Protected>
            <Stack.Protected redirectTo={HOME} guard={can.approveCommunityHours}>
              <Stack.Screen name="community-hours/approve" options={{ title: 'Approve hours' }} />
              <Stack.Screen name="community-hours/report" options={{ title: 'Community hours report' }} />
            </Stack.Protected>
            <Stack.Protected redirectTo={HOME} guard={can.communityHoursAthletes}>
              <Stack.Screen name="community-hours/athletes" options={{ title: 'Athletes’ hours' }} />
            </Stack.Protected>
            <Stack.Protected redirectTo={HOME} guard={can.setCommunityHours}>
              <Stack.Screen name="community-hours/settings" options={{ title: 'Target and extra hours' }} />
              <Stack.Screen name="community-hours/adjust" options={{ title: 'Adjust hours' }} />
            </Stack.Protected>
            <Stack.Screen name="community-hours/opportunity" options={{ title: 'Opportunity' }} />
            <Stack.Protected redirectTo={HOME} guard={can.postCommunityOpportunities}>
              <Stack.Screen name="community-hours/post" options={{ title: 'Post an opportunity' }} />
            </Stack.Protected>
            <Stack.Protected redirectTo={HOME} guard={can.communityOpportunitySignups}>
              <Stack.Screen name="community-hours/signups" options={{ title: 'Who signed up' }} />
            </Stack.Protected>
          </Stack.Protected>
          <Stack.Protected redirectTo={HOME} guard={features.integrity && can.training}>
            <Stack.Screen name="training/index" options={{ title: 'Integrity training' }} />
            <Stack.Screen name="training/submit" options={{ title: 'Add a certificate' }} />
            <Stack.Screen name="training/document" options={{ title: 'Certificate' }} />
            <Stack.Protected redirectTo={HOME} guard={can.checkTraining}>
              <Stack.Screen name="training/review" options={{ title: 'Check certificates' }} />
              <Stack.Screen name="training/progress" options={{ title: 'Training progress' }} />
              <Stack.Screen name="training/requirement/[id]" options={{ title: 'Training' }} />
            </Stack.Protected>
          </Stack.Protected>
          <Stack.Protected redirectTo={HOME} guard={can.milestones}>
            <Stack.Screen name="milestones/index" options={{ title: 'Milestones' }} />
          </Stack.Protected>
          <Stack.Protected redirectTo={HOME} guard={can.approveMilestones}>
            <Stack.Screen name="milestones/approve" options={{ title: 'Approve milestones' }} />
            <Stack.Screen name="milestones/details/[id]" options={{ title: 'Milestone details' }} />
          </Stack.Protected>
          <Stack.Protected redirectTo={HOME} guard={can.fitnessTests}>
            <Stack.Screen name="tests/index" options={{ title: 'Tests' }} />
            <Stack.Screen name="tests/athlete/[id]" options={{ title: 'Tests' }} />
          </Stack.Protected>
          <Stack.Protected redirectTo={HOME} guard={can.recordFitnessTests}>
            <Stack.Screen name="tests/team/[id]" options={{ title: 'Record a test' }} />
          </Stack.Protected>
          <Stack.Protected redirectTo={HOME} guard={can.fitnessTestSetup}>
            <Stack.Screen name="tests/setup" options={{ title: 'The club’s tests' }} />
          </Stack.Protected>
          <Stack.Protected redirectTo={HOME} guard={can.clubRecords}>
            <Stack.Screen name="tests/records" options={{ title: 'Club records' }} />
          </Stack.Protected>
          <Stack.Protected redirectTo={HOME} guard={can.registers}>
            <Stack.Screen name="registers/index" options={{ title: 'Registers' }} />
            <Stack.Screen name="registers/conflicts" options={{ title: 'Conflicts of interest' }} />
          </Stack.Protected>
          <Stack.Protected redirectTo={HOME} guard={can.registers || can.reviewPolicy}>
            <Stack.Screen name="registers/policies" options={{ title: 'Policies' }} />
          </Stack.Protected>
          <Stack.Protected redirectTo={HOME} guard={can.reviewPolicy}>
            <Stack.Screen name="registers/review" options={{ title: 'Review a policy' }} />
          </Stack.Protected>
          <Stack.Protected redirectTo={HOME} guard={can.editRegisters}>
            <Stack.Screen name="registers/policy" options={{ title: 'Policy' }} />
            <Stack.Screen name="registers/conflict" options={{ title: 'Conflict of interest' }} />
          </Stack.Protected>
          <Stack.Protected redirectTo={HOME} guard={can.declareConflicts}>
            <Stack.Screen name="declare-conflicts" options={{ title: 'Conflicts of interest' }} />
          </Stack.Protected>
          <Stack.Protected redirectTo={HOME} guard={can.selectionAudits}>
            <Stack.Screen name="audits/index" options={{ title: 'Selection audits' }} />
            <Stack.Screen name="audits/round" options={{ title: 'Selection audit' }} />
            <Stack.Screen name="audits/athlete" options={{ title: 'Assessment' }} />
          </Stack.Protected>
          <Stack.Protected redirectTo={HOME} guard={can.selectionInfo}>
            <Stack.Screen name="selection" options={{ title: 'Selection' }} />
            <Stack.Screen name="selection-assessment" options={{ title: 'Assessment' }} />
          </Stack.Protected>
          <Stack.Protected redirectTo={HOME} guard={can.open}>
            <Stack.Screen name="declaration" options={{ title: 'Exemption declaration' }} />
            <Stack.Screen name="wwcc-application" options={{ title: 'Check application' }} />
            <Stack.Screen name="wwcc" options={{ title: 'Your Working With Children Check' }} />
            <Stack.Screen name="conduct/[id]" options={{ title: 'Code of conduct' }} />
          </Stack.Protected>
          <Stack.Screen name="concern/new" options={{ title: 'Raise a concern' }} />
          <Stack.Protected redirectTo={HOME} guard={can.family}>
            <Stack.Screen name="children" options={{ title: 'Your children' }} />
            <Stack.Screen name="child/[id]" options={{ title: 'Your child' }} />
            <Stack.Screen name="consent/[id]" options={{ title: 'Consent' }} />
            <Stack.Screen name="records/[id]" options={{ title: 'Who has viewed their records' }} />
            <Stack.Screen name="activity/[id]" options={{ title: 'What’s changed' }} />
          </Stack.Protected>
          <Stack.Protected redirectTo={HOME} guard={can.medical}>
            <Stack.Screen name="medical/[id]" options={{ title: 'Medical and emergency' }} />
          </Stack.Protected>
          <Stack.Protected redirectTo={HOME} guard={can.teamMedical}>
            <Stack.Screen name="medical/team/[id]" options={{ title: 'Medical and emergency' }} />
          </Stack.Protected>
          <Stack.Protected redirectTo={HOME} guard={can.wellbeingFlags}>
            <Stack.Screen name="concerns/wellbeing" options={{ title: 'Wellbeing flags' }} />
          </Stack.Protected>
          <Stack.Protected redirectTo={HOME} guard={can.concerns}>
            <Stack.Screen name="concerns/index" options={{ title: 'Concerns' }} />
            <Stack.Screen name="concerns/[id]" options={{ title: 'Concern' }} />
            <Stack.Screen name="concerns/report" options={{ title: 'Concerns register' }} />
            <Stack.Screen name="concerns/load" options={{ title: 'Training load patterns' }} />
            <Stack.Protected redirectTo={HOME} guard={features.chatGroups}>
              <Stack.Screen name="concerns/blocks" options={{ title: 'Blocks in chat groups' }} />
            </Stack.Protected>
            <Stack.Screen
              name="concerns/message-access/index"
              options={{ title: 'Message access' }}
            />
            <Stack.Screen
              name="concerns/message-access/new"
              options={{ title: 'Ask to read messages' }}
            />
            <Stack.Screen
              name="concerns/message-access/[id]"
              options={{ title: 'Message access request' }}
            />
            <Stack.Screen name="concerns/message-access/file" options={{ title: 'File' }} />
          </Stack.Protected>
          <Stack.Protected redirectTo={HOME} guard={can.open}>
            <Stack.Screen name="tasks/index" options={{ title: 'Your tasks' }} />
            <Stack.Screen name="tasks/new" options={{ title: 'Add a task' }} />
            <Stack.Screen name="tasks/[id]" options={{ title: 'Task' }} />
            <Stack.Protected redirectTo={HOME} guard={features.dailyStreaks}>
              <Stack.Screen name="tasks/daily/[id]" options={{ title: 'Daily action' }} />
            </Stack.Protected>
            <Stack.Screen name="my-details" options={{ title: 'Your details' }} />
            <Stack.Screen name="notifications" options={{ title: 'Notifications' }} />
            <Stack.Screen name="my-account" options={{ title: 'My account' }} />
            <Stack.Screen name="my-picture" options={{ title: 'Your picture' }} />
            <Stack.Screen name="help" options={{ title: 'Help' }} />
            {/* Every member, each seeing the videos for their own roles and titles (DOC-10). */}
            <Stack.Screen name="video-tutorials/index" options={{ title: 'Video tutorials' }} />
            <Stack.Screen name="video-tutorials/play" options={{ title: 'Video tutorials' }} />
          </Stack.Protected>
          <Stack.Screen name="delete-account" options={{ title: 'Delete account' }} />
          {/* Reports admins share with committee members who have a current check, read only. */}
          {/* The checks report, for them and the WWC Registration Officer, whoever holds it. */}
          <Stack.Protected redirectTo={HOME} guard={can.checksReport}>
            <Stack.Screen
              name="admin/reports/wwcc"
              options={{ title: 'Working With Children Checks' }}
            />
          </Stack.Protected>
          {/* The card steps: admins and the WWC Registration Officer. */}
          <Stack.Protected redirectTo={HOME} guard={can.wwccRecords}>
            <Stack.Screen name="admin/wwcc-check" options={{ title: 'Check a card' }} />
          </Stack.Protected>
          <Stack.Protected redirectTo={HOME} guard={can.reports}>
            <Stack.Screen name="admin/reports/index" options={{ title: 'Reports' }} />
            <Stack.Screen name="admin/reports/medical" options={{ title: 'Medical details checks' }} />
            <Stack.Protected redirectTo={HOME} guard={features.attendance}>
              <Stack.Screen name="admin/reports/attendance" options={{ title: 'Attendance report' }} />
            </Stack.Protected>
            <Stack.Protected redirectTo={HOME} guard={features.awards}>
              <Stack.Screen name="admin/reports/awards" options={{ title: 'Award results' }} />
              <Stack.Screen name="admin/reports/award" options={{ title: 'Award results' }} />
            </Stack.Protected>
            <Stack.Protected redirectTo={HOME} guard={features.playingUp}>
              <Stack.Screen name="admin/reports/playing-up" options={{ title: 'Playing up report' }} />
            </Stack.Protected>
            <Stack.Protected redirectTo={HOME} guard={features.integrity}>
              <Stack.Screen
                name="admin/reports/integrity"
                options={{ title: 'Integrity training report' }}
              />
            </Stack.Protected>
          </Stack.Protected>
          <Stack.Protected redirectTo={HOME} guard={isAdmin}>
            <Stack.Screen name="administration" options={{ title: 'Everything, A to Z' }} />
            <Stack.Screen name="admin/index" options={{ title: 'Members' }} />
            <Stack.Screen name="admin/[id]" options={{ title: 'Member' }} />
            <Stack.Screen name="admin/wwcc-receipt" options={{ title: 'Application receipt' }} />
            <Stack.Screen name="admin/screening" options={{ title: 'Which check applies' }} />
            <Stack.Screen
              name="admin/screening-notice"
              options={{ title: 'Screening Unit notice' }}
            />
            <Stack.Screen name="admin/club/brand" options={{ title: 'Club brand' }} />
            <Stack.Screen name="admin/club/features" options={{ title: 'Club features' }} />
            <Stack.Screen name="admin/club/options" options={{ title: 'Club options' }} />
            <Stack.Screen name="admin/club/records" options={{ title: 'Record keeping' }} />
            <Stack.Screen name="admin/club/ai-connector" options={{ title: 'AI connector' }} />
            <Stack.Screen name="admin/safeguarding" options={{ title: 'Safeguarding' }} />
            <Stack.Screen name="admin/concern-times" options={{ title: 'Concern times' }} />
            <Stack.Screen name="admin/conduct" options={{ title: 'Code of conduct' }} />
            <Stack.Screen name="admin/setup" options={{ title: 'Set up your club' }} />
            <Stack.Screen name="admin/club-password" options={{ title: 'Club password' }} />
            <Stack.Screen name="admin/invite" options={{ title: 'Invite members' }} />
            <Stack.Screen name="admin/squads" options={{ title: 'Squads and teams' }} />
            <Stack.Screen name="admin/cut/[id]" options={{ title: 'Cut the squad' }} />
            <Stack.Screen name="admin/team/[id]" options={{ title: 'Name team' }} />
            <Stack.Screen name="admin/seasons" options={{ title: 'Seasons' }} />
            <Stack.Screen name="admin/games" options={{ title: 'Games' }} />
            <Stack.Screen name="admin/place/[id]" options={{ title: 'Place members' }} />
            <Stack.Protected redirectTo={HOME} guard={features.messages}>
              <Stack.Screen name="admin/captains" options={{ title: 'Club captains' }} />
            </Stack.Protected>
            <Stack.Protected redirectTo={HOME} guard={features.messages}>
              {/* Where Chat groups is turned on, so it opens while they're off. */}
              <Stack.Screen name="admin/chat-groups/index" options={{ title: 'Chat groups' }} />
              <Stack.Protected redirectTo={HOME} guard={features.chatGroups}>
                <Stack.Screen name="admin/chat-groups/edit" options={{ title: 'Chat group' }} />
                <Stack.Screen
                  name="admin/chat-groups/teams"
                  options={{ title: 'Squad and team groups' }}
                />
              </Stack.Protected>
            </Stack.Protected>
            <Stack.Screen name="admin/reports/under-18s" options={{ title: 'Under 18s' }} />
            <Stack.Screen name="admin/reports/conduct" options={{ title: 'Code of conduct report' }} />
            <Stack.Protected redirectTo={HOME} guard={features.calendar}>
              <Stack.Screen name="admin/calendars" options={{ title: 'Calendars' }} />
              <Stack.Screen name="admin/event-suggestions" options={{ title: 'Suggested events' }} />
            </Stack.Protected>
            <Stack.Protected redirectTo={HOME} guard={features.injuries}>
              <Stack.Screen name="admin/injuries" options={{ title: 'Injury report' }} />
            </Stack.Protected>
            <Stack.Protected redirectTo={HOME} guard={features.attendance}>
              <Stack.Screen name="admin/absence-reasons" options={{ title: 'Absence reasons' }} />
            </Stack.Protected>
            <Stack.Protected redirectTo={HOME} guard={features.sessionPlans}>
              <Stack.Screen
                name="admin/reports/session-plans"
                options={{ title: 'Session plans report' }}
              />
            </Stack.Protected>
            <Stack.Protected redirectTo={HOME} guard={features.awards}>
              <Stack.Screen name="admin/awards/index" options={{ title: 'Awards' }} />
              <Stack.Screen name="admin/awards/edit" options={{ title: 'Award' }} />
              <Stack.Screen name="admin/awards/[id]" options={{ title: 'Award' }} />
            </Stack.Protected>
            <Stack.Protected redirectTo={HOME} guard={features.integrity}>
              <Stack.Screen name="admin/training/index" options={{ title: 'Integrity training' }} />
              <Stack.Screen name="admin/training/edit" options={{ title: 'Training' }} />
            </Stack.Protected>
            <Stack.Protected redirectTo={HOME} guard={features.selectionAssessments}>
              <Stack.Screen name="admin/assessments/index" options={{ title: 'Selections' }} />
              <Stack.Screen name="admin/assessments/criteria" options={{ title: 'Criteria set' }} />
              <Stack.Screen name="admin/assessments/round" options={{ title: 'Selection round' }} />
              <Stack.Screen name="admin/assessments/open" options={{ title: 'Open a round' }} />
              <Stack.Screen name="admin/assessments/usual-dates" options={{ title: 'Usual dates' }} />
              <Stack.Screen name="admin/assessments/milestone" options={{ title: 'Selection date' }} />
              <Stack.Screen name="admin/assessments/audit" options={{ title: 'Selection audit report' }} />
              <Stack.Screen name="admin/assessments/register" options={{ title: 'Selection register' }} />
              <Stack.Screen name="admin/assessments/committee" options={{ title: 'Report for the committee' }} />
              <Stack.Screen name="admin/assessments/summaries" options={{ title: 'Summaries signed' }} />
            </Stack.Protected>
            <Stack.Protected redirectTo={HOME} guard={features.kpis}>
              <Stack.Screen name="admin/reports/kpis" options={{ title: 'Season KPIs report' }} />
              <Stack.Screen name="admin/kpi-reviews" options={{ title: 'Season KPI reviews' }} />
            </Stack.Protected>
            <Stack.Protected redirectTo={HOME} guard={features.calendar || features.awards || features.goals}>
              <Stack.Screen name="admin/fixtures" options={{ title: 'Fixtures' }} />
              <Stack.Screen name="admin/competition" options={{ title: 'Competition' }} />
            </Stack.Protected>
          </Stack.Protected>
        </Stack.Protected>
        {/* A selector's screens: in the member's own app, or on a club tablet in
            selector mode, where nothing else opens (SEL-37). */}
        <Stack.Protected redirectTo={session ? HOME : undefined} guard={!!tablet}>
          <Stack.Screen name="selector-mode" options={{ title: 'Selector mode' }} />
        </Stack.Protected>
        <Stack.Protected redirectTo={session ? HOME : undefined} guard={!!session && can.assessments}>
          <Stack.Screen name="assessments/index" options={{ title: 'Selections' }} />
          <Stack.Screen name="assessments/feedback" options={{ title: 'Share with athlete' }} />
          <Stack.Screen name="assessments/release" options={{ title: 'Share with everyone signed' }} />
          <Stack.Screen name="assessments/propose" options={{ title: 'Propose a squad or team' }} />
        </Stack.Protected>
        <Stack.Protected
          redirectTo={session ? HOME : undefined}
          guard={!!tablet || (!!session && can.assessments)}>
          <Stack.Screen name="assessments/round" options={{ title: 'Selection round' }} />
          <Stack.Screen name="assessments/athlete" options={{ title: 'Assessment' }} />
          <Stack.Screen name="assessments/observe" options={{ title: 'Observation' }} />
          <Stack.Screen name="assessments/summary" options={{ title: 'Summary' }} />
          <Stack.Screen name="assessments/signed" options={{ title: 'What everyone signed' }} />
          <Stack.Screen name="assessments/agree" options={{ title: 'Proposed squad or team' }} />
        </Stack.Protected>
        {/* Signed in, they lead home; signed out, to whichever of the two is open. */}
        <Stack.Protected redirectTo={session ? HOME : undefined} guard={!club && !tablet}>
          <Stack.Screen name="choose-club" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected redirectTo={session ? HOME : undefined} guard={!session && !!club && !tablet}>
          <Stack.Screen name="sign-in" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected redirectTo={tablet ? 'selector-mode' : undefined} guard={!tablet}>
          <Stack.Screen name="club/[code]" options={{ headerShown: false }} />
          <Stack.Screen name="auth-callback" options={{ headerShown: false }} />
        </Stack.Protected>
      </Stack>
      {introDone ? null : <BrandIntro onDone={finishIntro} />}
    </SelectorTabletFrame>
  );
}
