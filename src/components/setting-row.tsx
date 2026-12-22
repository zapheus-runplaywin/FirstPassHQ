import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/**
 * One setting as a row of a RowGroup (docs/specs/app-design.md, UI-20): its
 * name, what it's set to now and, when it needs a look, why. A tap opens what
 * it does and its choices under it, and only the person opens or closes it.
 * With `onPress` the row opens a screen of its own instead.
 */
export function SettingRow({
  label,
  value,
  mark,
  onPress,
  children,
}: {
  label: string;
  /** What it's set to now, in a few words. Left out until it's known, or for a row that only opens a page. */
  value?: string;
  /** Said under the name when the setting needs a look, such as a period shorter than recommended. */
  mark?: string | null;
  onPress?: () => void;
  children?: ReactNode;
}) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <View>
      <Pressable
        testID="setting-row"
        accessibilityRole="button"
        accessibilityLabel={`${value ? `${label}, ${value}` : label}${mark ? `. ${mark}` : ''}`}
        {...(onPress ? {} : { accessibilityState: { expanded: open } })}
        onPress={onPress ?? (() => setOpen(!open))}
        style={({ pressed }) => [
          styles.row,
          pressed && { backgroundColor: theme.backgroundSelected },
        ]}>
        <View style={styles.name}>
          <ThemedText type="cardTitle">{label}</ThemedText>
          {mark ? <StatusLine text={mark} tone="attention" /> : null}
        </View>
        {value ? (
          <ThemedText type="small" themeColor="textSecondary" style={styles.value}>
            {value}
          </ThemedText>
        ) : null}
        <Icon
          name={onPress ? 'chevron-right' : open ? 'chevron-up' : 'chevron-down'}
          size={18}
          color={theme.textSecondary}
        />
      </Pressable>
      {open && !onPress ? <View style={styles.body}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 52,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
  name: { flex: 1, minWidth: 0, gap: Spacing.half },
  value: { flexShrink: 1, maxWidth: '45%', textAlign: 'right' },
  body: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.three,
  },
});
