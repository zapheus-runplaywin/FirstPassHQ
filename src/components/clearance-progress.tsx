import { StyleSheet, View } from 'react-native';

import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { formatDateString } from '@/lib/injuries';
import {
  awaitsAcceptance,
  clearanceSteps,
  clearanceSummary,
  type ClearanceFacts,
} from '@/lib/clearance-steps';

/**
 * The four steps to being cleared to play, with the ones done ticked and a
 * line under the next one saying whose turn it is. A cleared injury shows
 * nothing, as its status and history already say so, unless a physio cleared
 * it and the committee hasn't accepted it for the record yet.
 */
export function ClearanceProgress({
  injury,
  sentBack,
}: {
  injury: ClearanceFacts;
  /** The last clearance was sent back and hasn't been asked for again. */
  sentBack: boolean;
}) {
  // A physio's clearance stays on show until the committee accepts it for the record.
  if (injury.status === 'cleared' && !awaitsAcceptance(injury)) return null;
  const steps = clearanceSteps(injury, sentBack, formatDateString);
  return (
    <Card>
      <View style={styles.row}>
        <ThemedText type="smallBold" style={styles.grow}>
          Getting cleared to play
        </ThemedText>
        <View testID="clearance-summary">
          <StatusLine inline text={clearanceSummary(injury)} />
        </View>
      </View>
      {steps.map((step, i) => (
        <View key={step.key} style={styles.step}>
          <View style={styles.row}>
            <ThemedText
              type={step.state === 'next' ? 'smallBold' : 'small'}
              themeColor={step.state === 'later' ? 'textSecondary' : undefined}
              style={styles.grow}>
              {`${i + 1}. ${step.title}`}
            </ThemedText>
            {step.state === 'later' ? null : (
              <View testID={`clearance-${step.key}`}>
                <StatusLine
                  inline
                  tone={step.state === 'done' ? 'done' : step.yours ? 'attention' : 'quiet'}
                  text={step.state === 'done' ? 'Done' : step.yours ? 'Your turn' : 'Next'}
                />
              </View>
            )}
          </View>
          {step.detail ? (
            <ThemedText type="small" themeColor="textSecondary">
              {step.detail}
            </ThemedText>
          ) : null}
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  grow: { flex: 1 },
  step: { gap: 2 },
});
