import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/**
 * Words most people don't need every time, one tap away under a line that says
 * what they are. Starts closed, and only the person opens or closes it.
 */
export function Fold({
  title,
  about,
  children,
}: {
  title: string;
  /** What it's about, for a screen reader when several on a screen share a title. */
  about?: string;
  children: ReactNode;
}) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={about ? `${title}: ${about}` : title}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={styles.row}>
        <ThemedText type="smallBold" themeColor="tint" style={styles.title}>
          {title}
        </ThemedText>
        <Icon
          name={open ? 'chevron-up' : 'chevron-down'}
          size={20}
          color={theme.textSecondary}
        />
      </Pressable>
      {open ? <View style={styles.content}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, minHeight: 44 },
  title: { flex: 1, minWidth: 0 },
  content: { gap: Spacing.two },
});
