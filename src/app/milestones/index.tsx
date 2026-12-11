import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { MilestoneRow } from '@/components/milestones';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Card, ChipGroup, PressableCard } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { clubToday } from '@/lib/club-time';
import {
  splitByYear,
  useApprovesMilestones,
  useMilestonesForChild,
  useMilestoneSuggestions,
  useMilestoneWall,
} from '@/lib/milestones';

type Tab = 'recent' | 'earlier';

/**
 * The club's milestones wall, newest first: the last 12 months, and earlier
 * on a second tab so the screen stays short. Nothing to like, share or
 * answer. A member under 18 sees only their own squads' and teams' newest
 * five (the database sends no more). Admins see how many wait for them.
 */
export default function MilestonesScreen() {
  const { milestones, reloadMilestones } = useMilestoneWall();
  const child = useMilestonesForChild();
  const approves = useApprovesMilestones();
  const { suggestions, reloadSuggestions } = useMilestoneSuggestions();
  const [tab, setTab] = useState<Tab>('recent');
  const [refreshing, setRefreshing] = useState(false);

  async function onRefresh() {
    setRefreshing(true);
    await Promise.all([reloadMilestones(), reloadSuggestions()]);
    setRefreshing(false);
  }

  const { recent, earlier } = splitByYear(milestones ?? [], clubToday());
  const hasEarlier = !child && earlier.length > 0;
  const shown = child ? (milestones ?? []) : tab === 'recent' || !hasEarlier ? recent : earlier;

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <ThemedText type="small" themeColor="textSecondary">
        {child
          ? 'The newest milestones in your own squads and teams.'
          : 'Milestones the club celebrates, newest first. An admin approves each one. A child’s shows only to their own squads and teams, with their first name and a parent’s yes.'}
      </ThemedText>

      {approves ? (
        <PressableCard onPress={() => router.push('/milestones/approve')}>
          <ThemedText type="smallBold">
            {suggestions.length > 0
              ? `${suggestions.length} to approve`
              : 'Approve and add milestones'}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Suggestions from games, years and debuts, add your own, or take one down
          </ThemedText>
        </PressableCard>
      ) : null}

      {hasEarlier ? (
        <ChipGroup
          oneLine
          options={[
            { value: 'recent', label: 'Last 12 months' },
            { value: 'earlier', label: 'Earlier' },
          ]}
          selected={[tab]}
          onToggle={setTab}
        />
      ) : null}

      {milestones === null ? null : shown.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary" style={styles.empty}>
          {milestones.length === 0
            ? 'Nothing to celebrate yet. Milestones show here once an admin approves them.'
            : 'Nothing in the last 12 months.'}
        </ThemedText>
      ) : (
        <Card>
          <View style={styles.list}>
            {shown.map((m) => (
              <MilestoneRow key={m.id} milestone={m} />
            ))}
          </View>
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: Spacing.three },
  empty: { textAlign: 'center', paddingVertical: Spacing.four },
});
