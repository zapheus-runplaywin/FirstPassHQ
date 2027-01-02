import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { dayLetter, dayMarkLabel, type RehabDay } from '@/lib/rehab';

/** An exercise's last two weeks: each day it was for, ticked or empty. Never red. */
export function RehabDays({ days }: { days: RehabDay[] }) {
  const theme = useTheme();
  if (days.length === 0) return null;
  return (
    <View style={styles.days} testID="rehab-days">
      {days.map((day) => (
        <View key={day.day} accessible accessibilityLabel={dayMarkLabel(day)} style={styles.day}>
          <ThemedText type="small" themeColor="textSecondary" style={styles.letter}>
            {dayLetter(day.day)}
          </ThemedText>
          <View
            style={[
              styles.mark,
              { borderColor: day.done ? theme.positive : theme.outline },
            ]}>
            {day.done ? <Icon name="check" size={12} color={theme.positive} /> : null}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  days: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one, paddingTop: Spacing.one },
  day: { alignItems: 'center', width: 18 },
  letter: { fontSize: 11, lineHeight: 14 },
  mark: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
