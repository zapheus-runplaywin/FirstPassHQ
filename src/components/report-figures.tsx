import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type Figure = {
  label: string;
  value: string | number;
  /** Something to act on: its tile comes first, under Needs action, unless it is at zero. */
  needsAction?: boolean;
  /** Opens the people or records it counts. Left out for a figure with no list, such as a rate. */
  onPress?: () => void;
};

/** Says that nothing needs action, in one sentence (docs/specs/integrity-and-registers.md, REG-9). */
export function ReportHeadline({ children }: { children: string }) {
  return (
    <ThemedText type="subtitle" accessibilityRole="header" style={styles.headline}>
      {children}
    </ThemedText>
  );
}

/**
 * A report's figures, a tile each with the number large (Matt, 23 December
 * 2026): what needs action first, then the rest in the report's own order.
 */
export function ReportFigures({ figures }: { figures: Figure[] }) {
  const needsAction = (f: Figure) => !!f.needsAction && f.value !== 0;
  const action = figures.filter(needsAction);
  const rest = figures.filter((f) => !needsAction(f));
  return (
    <>
      {action.length > 0 ? (
        <View style={styles.part}>
          <ThemedText type="section" accessibilityRole="header">
            Needs action
          </ThemedText>
          <View style={styles.tiles}>{action.map(tile)}</View>
        </View>
      ) : null}
      {rest.length > 0 ? (
        <View style={styles.part}>
          {action.length > 0 ? (
            <ThemedText type="section" accessibilityRole="header">
              Everything else
            </ThemedText>
          ) : null}
          <View style={styles.tiles}>{rest.map(tile)}</View>
        </View>
      ) : null}
      {figures.some((f) => f.onPress) ? (
        <ThemedText type="small" themeColor="textSecondary">
          Tap a figure to see who or what is behind it.
        </ThemedText>
      ) : null}
    </>
  );
}

const tile = (figure: Figure) => <FigureTile key={figure.label} {...figure} />;

function FigureTile({ label, value, onPress }: Figure) {
  const theme = useTheme();
  const words = (
    <>
      <ThemedText type="subtitle">{value}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary" style={styles.centred}>
        {label}
      </ThemedText>
    </>
  );
  if (!onPress) {
    return (
      <Card accessible accessibilityLabel={`${value} ${label}`} style={styles.tile}>
        {words}
      </Card>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${value} ${label}. Shows the list`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.tile,
        styles.tappable,
        { backgroundColor: pressed ? theme.backgroundSelected : theme.backgroundElement },
      ]}>
      {words}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // A sentence, not a title: a little smaller, so it fits on two lines.
  headline: { fontSize: 26, lineHeight: 32 },
  part: { gap: Spacing.two },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  tile: { flexGrow: 1, flexBasis: '30%', alignItems: 'center' },
  // A tappable figure looks like the others (Card in src/components/ui.tsx).
  tappable: { padding: Spacing.three, borderRadius: 12, gap: Spacing.one },
  centred: { textAlign: 'center' },
});
