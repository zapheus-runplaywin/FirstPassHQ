import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Columns } from '@/components/columns';
import { ChildLinks } from '@/components/home/child-links';
import { ChildWeekColumn } from '@/components/home/child-week';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Button, Card } from '@/components/ui';
import { COLUMNS_MIN_WIDTH, useWideLayout } from '@/hooks/use-layout';
import { useAuth } from '@/lib/auth';
import { useMyChildren } from '@/lib/children';
import { useClub } from '@/lib/club';
import { useCommunityHoursHome } from '@/lib/community-hours';
import { useOpenInjuries } from '@/lib/injuries';
import { useMyMedicalReviews } from '@/lib/medical';
import { useRehabHome } from '@/lib/rehab';
import { hasRole } from '@/lib/roles';
import { useAttendanceCount } from '@/lib/use-attendance-count';

/**
 * One child's page, opened from their card in the Family tab: everything
 * their parent or guardian opens for them, in the same order every time.
 *
 * The page shows a child only when the database lists them as the caller's
 * own (my_child_consents), so another member's child, or an id made up in a
 * link, shows nothing. Each row opens a screen with its own access rule. A
 * tablet on its side has the child's week beside the rows.
 */
export default function ChildScreen() {
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>();
  const { profile } = useAuth();
  const { features } = useClub();
  const isGuardian = profile?.status === 'approved' && hasRole(profile, 'guardian');
  const { children, activityNew, loaded, reloadChildren } = useMyChildren(isGuardian);
  const { openInjuries, injuriesLoaded, reloadInjuries } = useOpenInjuries();
  // Verified parents keep their child's medical details, checked yearly.
  const { medicalReviews, reloadMedicalReviews } = useMyMedicalReviews(
    isGuardian && !!profile?.verified_at,
  );
  // Null while the club has Community hours off for the parent.
  const { communityHours, reloadCommunityHours } = useCommunityHoursHome();
  const { rehab, reloadRehab } = useRehabHome();
  const [refreshing, setRefreshing] = useState(false);
  const wide = useWideLayout(COLUMNS_MIN_WIDTH);

  const child = children.find((c) => c.id === id);
  // Asked only for a child the database has listed as theirs.
  const { attendance, reloadAttendance } = useAttendanceCount(
    child?.id,
    !!child && features.attendance,
  );

  async function onRefresh() {
    setRefreshing(true);
    await Promise.all([
      reloadChildren(),
      reloadInjuries(),
      reloadRehab(),
      reloadMedicalReviews(),
      reloadAttendance(),
      reloadCommunityHours(),
    ]);
    setRefreshing(false);
  }

  // Until the list is back the title is the name the card passed; it is never
  // shown for a child who turns out not to be theirs.
  const waiting = isGuardian && !loaded;

  const links = child ? (
    <ChildLinks
      child={child}
      grouped={wide}
      facts={{
        newActivity: activityNew[child.id] ?? 0,
        injuries: features.injuries ? openInjuries : [],
        medicalReviews,
        attendance,
        communityHours: communityHours?.people ?? [],
        rehab: rehab.people,
      }}
    />
  ) : null;

  return (
    <Screen wide refreshing={refreshing} onRefresh={onRefresh}>
      <Stack.Screen options={{ title: child?.name ?? (waiting && name ? name : 'Your child') }} />
      {child && wide ? (
        <Columns
          first={
            <ChildWeekColumn
              child={child}
              family={children}
              injuries={injuriesLoaded ? openInjuries : null}
              refreshing={refreshing}
            />
          }
          second={links}
        />
      ) : child ? (
        links
      ) : waiting ? null : (
        <Card>
          <ThemedText type="cardTitle">This child isn’t linked to you</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Your children are in the Family tab. To add a child, use their link code or ask the club
            to add a child who won’t use the app.
          </ThemedText>
          <Button title="Your children" onPress={() => router.replace('/children')} />
        </Card>
      )}
    </Screen>
  );
}
