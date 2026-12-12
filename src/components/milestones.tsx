import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { PressableCard } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useFeature } from '@/lib/club';
import { formatDateString } from '@/lib/injuries';
import { badgeLabel, type Milestone, type MilestoneDetails } from '@/lib/milestones';
import { supabase } from '@/lib/supabase';

/**
 * One milestone: a badge with its number, then who and what. A child's
 * shows their first name and last initial (the database sends no more). Nothing to like,
 * share or answer.
 */
export function MilestoneRow({
  milestone,
  detail,
}: {
  milestone: Pick<Milestone, 'kind' | 'value' | 'member_name' | 'title' | 'team_name' | 'achieved_on'>;
  /** A line under it instead of the team and day, such as how HQ counted it. */
  detail?: string;
}) {
  const theme = useTheme();
  return (
    <View style={styles.row}>
      <View
        style={[styles.badge, { backgroundColor: theme.backgroundSelected }]}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants">
        <ThemedText type="smallBold" style={styles.badgeText} numberOfLines={1}>
          {badgeLabel(milestone)}
        </ThemedText>
      </View>
      <View style={styles.words}>
        <ThemedText type="smallBold">{milestone.member_name}</ThemedText>
        <ThemedText type="small">{milestone.title}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {detail ??
            [milestone.team_name, formatDateString(milestone.achieved_on)].filter(Boolean).join(' · ')}
        </ThemedText>
      </View>
    </View>
  );
}

/**
 * On an admin's view of a member: what they entered for the member's
 * milestones, opening the screen to change it. Only while Milestones is on.
 */
export function MilestoneDetailsLink({ memberId }: { memberId: string }) {
  const on = useFeature('milestones');
  const [details, setDetails] = useState<MilestoneDetails | null>(null);
  useFocusEffect(
    useCallback(() => {
      if (!on) return;
      supabase
        .rpc('admin_milestone_details', { p_profile_id: memberId })
        .maybeSingle()
        .then(({ data }) => setDetails((data as MilestoneDetails | null) ?? null));
    }, [on, memberId]),
  );
  if (!on) return null;
  const parts = [
    details?.club_since_year ? `With the club since ${details.club_since_year}` : 'Year they started not entered',
    `${details?.games_before_hq ?? 0} games before HQ`,
  ];
  if (details?.milestones_off) parts.push('they left the wall');
  return (
    <PressableCard onPress={() => router.push(`/milestones/details/${memberId}`)}>
      <ThemedText type="smallBold">Milestones</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {parts.join(' · ')}
      </ThemedText>
    </PressableCard>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.three, alignItems: 'flex-start' },
  badge: {
    width: 64,
    minHeight: 52,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.one,
  },
  badgeText: { textAlign: 'center' },
  words: { flex: 1, gap: 2 },
});
