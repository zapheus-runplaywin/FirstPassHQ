import { router } from 'expo-router';

import { AiReportsCard } from '@/components/ai-reports-card';
import { RowGroup } from '@/components/row-group';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { PressableCard } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useClub } from '@/lib/club';

/**
 * Governance and compliance reports, each saved as a PDF. Committee members
 * with a current check read the ones without children's health or
 * development records; admins read them all.
 */
export default function ReportsScreen() {
  const { features } = useClub();
  const { isAdmin } = useAuth();
  return (
    <Screen>
      <ThemedText type="small" themeColor="textSecondary">
        {isAdmin
          ? 'Each report shows on screen and saves as a PDF for the committee or an audit.'
          : 'Each report shows on screen and saves as a PDF. You can read them; admins make the changes.'}
      </ThemedText>

      <RowGroup>
        <PressableCard onPress={() => router.push('/admin/reports/wwcc')}>
          <ThemedText type="cardTitle">Working With Children Checks</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Every coach, manager and physio’s check, and which are missing or expiring
          </ThemedText>
        </PressableCard>
        {isAdmin ? (
          <PressableCard onPress={() => router.push('/admin/reports/under-18s')}>
            <ThemedText type="cardTitle">Under 18s and their guardians</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Athletes under 18 with their parents and guardians
            </ThemedText>
          </PressableCard>
        ) : null}
        {isAdmin ? (
          <PressableCard onPress={() => router.push('/admin/reports/conduct')}>
            <ThemedText type="cardTitle">Code of conduct</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Which members have accepted the club’s code of conduct each season, adults included
            </ThemedText>
          </PressableCard>
        ) : null}
        <PressableCard onPress={() => router.push('/admin/reports/medical')}>
          <ThemedText type="cardTitle">Medical details checks</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Which athletes and parents have checked their medical details in the last year
          </ThemedText>
        </PressableCard>
        {features.integrity ? (
          <PressableCard onPress={() => router.push('/admin/reports/integrity')}>
            <ThemedText type="cardTitle">Integrity training</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Sports Integrity Australia courses: who has finished and who hasn’t
            </ThemedText>
          </PressableCard>
        ) : null}
        {isAdmin && features.injuries ? (
          <PressableCard onPress={() => router.push('/admin/injuries')}>
            <ThemedText type="cardTitle">Injuries</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Injuries still open and those cleared recently, with who signed them off
            </ThemedText>
          </PressableCard>
        ) : null}
        {features.attendance ? (
          <PressableCard onPress={() => router.push('/admin/reports/attendance')}>
            <ThemedText type="cardTitle">Attendance</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Each athlete’s attendance for a period and the squads and teams you choose
            </ThemedText>
          </PressableCard>
        ) : null}
        {isAdmin && features.sessionPlans ? (
          <PressableCard onPress={() => router.push('/admin/reports/session-plans')}>
            <ThemedText type="cardTitle">Session plans</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Which squads and teams have a session plan for which days, and who added it
            </ThemedText>
          </PressableCard>
        ) : null}
        {features.awards ? (
          <PressableCard onPress={() => router.push('/admin/reports/awards')}>
            <ThemedText type="cardTitle">Award results</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Full voting results for awards that have closed
            </ThemedText>
          </PressableCard>
        ) : null}
        {features.communityHours ? (
          <PressableCard onPress={() => router.push('/community-hours/report')}>
            <ThemedText type="cardTitle">Community hours</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Each athlete’s hours against their target, and the season’s opportunities
            </ThemedText>
          </PressableCard>
        ) : null}
        {features.playingUp ? (
          <PressableCard onPress={() => router.push('/admin/reports/playing-up')}>
            <ThemedText type="cardTitle">Playing up</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Asks to bring athletes in for a game, who released them and which went to the admins
            </ThemedText>
          </PressableCard>
        ) : null}
        {isAdmin && features.kpis ? (
          <PressableCard onPress={() => router.push('/admin/reports/kpis')}>
            <ThemedText type="cardTitle">Season KPIs</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Coaches’ and managers’ KPIs and OKRs for a season, with progress, results and reviews
            </ThemedText>
          </PressableCard>
        ) : null}
      </RowGroup>

      <AiReportsCard />
    </Screen>
  );
}
