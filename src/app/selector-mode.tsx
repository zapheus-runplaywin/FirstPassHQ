import { router } from 'expo-router';

import { Screen } from '@/components/screen';
import { TabletLogOut } from '@/components/tablet-log-out';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui';
import { formatTime } from '@/lib/clock';
import { clubClock } from '@/lib/club-time';
import { useSelectorTablet } from '@/lib/selector-tablet';

/**
 * Where a club tablet in selector mode starts: who it is for, until when, the
 * one round it opens, and Log out, the only way out (SEL-37).
 */
export default function SelectorModeScreen() {
  const { tablet } = useSelectorTablet();
  if (!tablet) return <Screen>{null}</Screen>;
  return (
    <Screen>
      <ThemedText type="subtitle" accessibilityRole="header">{tablet.selectorName}</ThemedText>
      <ThemedText type="small">
        You are a selector for one round, and everything you write on this tablet is in your name.
        Nothing else in the app opens.
      </ThemedText>
      <Button
        title="Open the round"
        onPress={() => router.push({ pathname: '/assessments/round', params: { id: tablet.roundId } })}
      />
      <ThemedText type="small" themeColor="textSecondary">
        Log out before you hand the tablet back. It logs out by itself at{' '}
        {formatTime(clubClock(tablet.endsAt))}.
      </ThemedText>
      <TabletLogOut />
    </Screen>
  );
}
