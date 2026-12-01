/**
 * The parts of a job done in steps, one short screen each: which step this
 * is, a choice made by tapping one row of several (each row says what it
 * means), and the lines that read back what was entered before it is
 * recorded. Used for checking a Working With Children Check and recording a
 * Screening Unit notice (src/app/admin/wwcc-check.tsx,
 * src/app/admin/screening-notice.tsx).
 */
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** "Step 2 of 4", a bar showing how far along that is, and the step's name. */
export function StepHeader({ step, of, title }: { step: number; of: number; title: string }) {
  const theme = useTheme();
  return (
    <View style={styles.header}>
      <View
        style={styles.bar}
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={`Step ${step} of ${of}`}
        accessibilityValue={{ min: 0, max: of, now: step }}>
        {Array.from({ length: of }, (_, i) => (
          <View
            key={i}
            testID={i < step ? 'step-reached' : 'step-ahead'}
            style={[
              styles.segment,
              { backgroundColor: i < step ? theme.accent : theme.backgroundSelected },
            ]}
          />
        ))}
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        {`Step ${step} of ${of}`}
      </ThemedText>
      <ThemedText type="subtitle" accessibilityRole="header" style={styles.title}>
        {title}
      </ThemedText>
    </View>
  );
}

/**
 * One of several choices, of which one is chosen: its name, and under it
 * what choosing it means. The chosen one has the club's colour around it and
 * a filled dot.
 */
export function ChoiceRow({
  title,
  detail,
  selected,
  onPress,
}: {
  title: string;
  detail?: string;
  selected: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected, checked: selected }}
      accessibilityLabel={detail ? `${title}. ${detail}` : title}
      onPress={onPress}
      style={({ pressed }) => [
        styles.choice,
        {
          backgroundColor: theme.backgroundElement,
          borderColor: selected ? theme.accent : theme.backgroundElement,
          opacity: pressed ? 0.7 : 1,
        },
      ]}>
      <View
        style={[styles.dot, { borderColor: selected ? theme.accent : theme.textSecondary }]}
        testID={selected ? 'choice-chosen' : 'choice-open'}>
        {selected ? <View style={[styles.dotFill, { backgroundColor: theme.accent }]} /> : null}
      </View>
      <View style={styles.grow}>
        <ThemedText type="smallBold">{title}</ThemedText>
        {detail ? (
          <ThemedText type="small" themeColor="textSecondary">
            {detail}
          </ThemedText>
        ) : null}
      </View>
    </Pressable>
  );
}

/** One line of what is about to be recorded: what it is, then the value. */
export function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.summary}>
      <ThemedText type="small" themeColor="textSecondary" style={styles.summaryLabel}>
        {label}
      </ThemedText>
      <ThemedText type="small" style={styles.grow}>
        {value}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { gap: Spacing.one },
  bar: { flexDirection: 'row', gap: Spacing.one, marginBottom: Spacing.one },
  segment: { flex: 1, height: 4, borderRadius: 2 },
  title: { fontSize: 24, lineHeight: 32 },
  choice: {
    flexDirection: 'row',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Spacing.three,
    borderWidth: 1.5,
  },
  dot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotFill: { width: 10, height: 10, borderRadius: 5 },
  grow: { flex: 1 },
  summary: { flexDirection: 'row', gap: Spacing.three },
  summaryLabel: { width: 120 },
});
