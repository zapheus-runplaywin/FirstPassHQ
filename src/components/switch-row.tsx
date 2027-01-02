import { Platform, StyleSheet, Switch, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** One on or off choice with what it covers, in a card or a row of a RowGroup. */
export function SwitchRow({
  title,
  detail,
  value,
  onChange,
}: {
  title: string;
  detail: string;
  /** Null while loading. */
  value: boolean | null;
  onChange: (next: boolean) => void;
}) {
  const theme = useTheme();
  return (
    <Card style={styles.row}>
      <View style={styles.rowText}>
        <ThemedText type="cardTitle">{title}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {detail}
        </ThemedText>
      </View>
      <Switch
        accessibilityLabel={title}
        value={value ?? true}
        disabled={value === null}
        onValueChange={onChange}
        trackColor={{ true: theme.accent, false: theme.backgroundSelected }}
        thumbColor={theme.text}
        {...(Platform.OS === 'web' ? { activeThumbColor: theme.onAccent } : {})}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  rowText: {
    flex: 1,
    gap: Spacing.one,
  },
});
