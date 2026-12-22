import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { checkInQuestions, isLow } from '@/lib/check-ins';
import type { CheckInScores } from '@/lib/types';

const STEPS = [1, 2, 3, 4, 5];

/**
 * An athlete's four answers, each a short bar (fuller is better) with the
 * word they picked beside it, so nobody has to know which way a number runs.
 * A low one is bold. A screen reader hears the question and the word.
 */
export function CheckInBars({ scores }: { scores: CheckInScores }) {
  const theme = useTheme();
  return (
    <View style={styles.bars}>
      {checkInQuestions.map((q) => {
        const score = scores[q.key];
        const low = isLow(score);
        return (
          <View
            key={q.key}
            accessible
            accessibilityLabel={`${q.label}: ${q.answers[score - 1]}`}
            style={styles.row}>
            <ThemedText type="small" themeColor="textSecondary" style={styles.label}>
              {q.label}
            </ThemedText>
            <View style={styles.bar}>
              {STEPS.map((step) => (
                <View
                  key={step}
                  testID={step <= score ? 'bar-full' : 'bar-empty'}
                  style={[
                    styles.step,
                    step <= score
                      ? { backgroundColor: theme.text, borderColor: theme.text }
                      : { borderColor: theme.outline },
                  ]}
                />
              ))}
            </View>
            <ThemedText
              type={low ? 'smallBold' : 'small'}
              themeColor={low ? 'text' : 'textSecondary'}
              style={styles.answer}>
              {q.answers[score - 1]}
            </ThemedText>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bars: {
    paddingTop: Spacing.one,
    gap: Spacing.one,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  label: {
    width: 52,
  },
  bar: {
    flexDirection: 'row',
    gap: 3,
  },
  step: {
    width: 14,
    height: 6,
    borderRadius: 3,
    borderWidth: 1,
  },
  answer: {
    flex: 1,
    minWidth: 0,
  },
});
