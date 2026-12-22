import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { RowGroup } from '@/components/row-group';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type Figure = {
  label: string;
  value: string | number;
  /** Something to act on: listed first, under Needs action. */
  needsAction?: boolean;
  /** Opens the people or records it counts. Left out for a figure with no list, such as a rate. */
  onPress?: () => void;
};

/** What the report comes to, in one sentence (docs/specs/integrity-and-registers.md, REG-9). */
export function ReportHeadline({ children }: { children: string }) {
  return (
    <ThemedText type="subtitle" accessibilityRole="header" style={styles.headline}>
      {children}
    </ThemedText>
  );
}

/**
 * A report's figures, one row each: what needs action first, then the rest. A
 * figure at zero has nobody behind it, so the zeros share one line at the end.
 */
export function ReportFigures({ figures }: { figures: Figure[] }) {
  const counted = figures.filter((f) => f.value !== 0);
  const action = counted.filter((f) => f.needsAction);
  const rest = counted.filter((f) => !f.needsAction);
  const none = figures.filter((f) => f.value === 0);
  return (
    <>
      {action.length > 0 ? (
        <View style={styles.part}>
          <ThemedText type="section" accessibilityRole="header">
            Needs action
          </ThemedText>
          <RowGroup>{action.map(row)}</RowGroup>
        </View>
      ) : null}
      {rest.length > 0 ? (
        <View style={styles.part}>
          {action.length > 0 ? (
            <ThemedText type="section" accessibilityRole="header">
              Everything else
            </ThemedText>
          ) : null}
          <RowGroup>{rest.map(row)}</RowGroup>
        </View>
      ) : null}
      {none.length > 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          {`At zero: ${none.map((f) => f.label).join(', ')}.`}
        </ThemedText>
      ) : null}
    </>
  );
}

const row = (figure: Figure) => <FigureRow key={figure.label} {...figure} />;

function FigureRow({ label, value, needsAction, onPress }: Figure) {
  const theme = useTheme();
  const words = (
    <>
      <ThemedText type="cardTitle" style={styles.label}>
        {label}
      </ThemedText>
      <ThemedText
        type={needsAction ? 'cardTitle' : 'default'}
        themeColor={needsAction ? undefined : 'textSecondary'}>
        {value}
      </ThemedText>
    </>
  );
  if (!onPress) {
    return (
      <View accessible accessibilityLabel={`${value} ${label}`} style={styles.row}>
        {words}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${value} ${label}. Shows the list`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        pressed && { backgroundColor: theme.backgroundSelected },
      ]}>
      {words}
      <Icon name="chevron-right" size={18} color={theme.textSecondary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // A sentence, not a title: a little smaller, so two figures fit on two lines.
  headline: { fontSize: 26, lineHeight: 32 },
  part: { gap: Spacing.two },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 52,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
  label: { flex: 1, minWidth: 0 },
});
