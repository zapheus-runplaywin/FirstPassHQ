import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { RowGroup } from '@/components/row-group';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/**
 * What a report covers, on one line that says what's chosen: its period,
 * season, squads and teams. A tap opens the choices under it, and they stay
 * open until the person closes them, so several can be changed at once.
 */
export function ReportFilters({
  showing,
  children,
}: {
  /** What's chosen, such as "This season" and "All squads and teams". */
  showing: (string | null | undefined)[];
  children: ReactNode;
}) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const chosen = showing.filter(Boolean).join(' · ');
  return (
    <RowGroup>
      <View>
        <Pressable
          testID="setting-row"
          accessibilityRole="button"
          accessibilityLabel={`Showing: ${chosen}`}
          accessibilityState={{ expanded: open }}
          onPress={() => setOpen(!open)}
          style={({ pressed }) => [
            styles.row,
            pressed && { backgroundColor: theme.backgroundSelected },
          ]}>
          <Icon name="filter" size={16} color={theme.textSecondary} />
          <ThemedText type="small" style={styles.chosen}>
            {chosen}
          </ThemedText>
          <Icon name={open ? 'chevron-up' : 'chevron-down'} size={18} color={theme.textSecondary} />
        </Pressable>
        {open ? <View style={styles.choices}>{children}</View> : null}
      </View>
    </RowGroup>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 48,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
  chosen: { flex: 1, minWidth: 0 },
  choices: {
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.three,
  },
});
