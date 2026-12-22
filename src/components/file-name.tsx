import { StyleSheet, View } from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** A file's name with the app's own icon before it, never an emoji (UI-22). */
export function FileName({
  name,
  icon = 'paperclip',
  link = false,
}: {
  name: string;
  icon?: IconName;
  /** It opens the file, so it's in the club's colour like every link. */
  link?: boolean;
}) {
  const theme = useTheme();
  const color = link ? theme.tint : theme.textSecondary;
  return (
    <View style={styles.row}>
      <Icon name={icon} size={16} color={color} />
      <ThemedText type="small" numberOfLines={1} style={[styles.name, link && { color }]}>
        {name}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexShrink: 1, minWidth: 0 },
  name: { flexShrink: 1, minWidth: 0 },
});
