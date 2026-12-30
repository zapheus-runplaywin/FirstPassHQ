import type { ReactNode } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { useInCardGrid } from '@/components/columns';
import { Icon, type IconName } from '@/components/icon';
import { StatusLine, type StatusTone } from '@/components/status-line';
import { useInRowGroup } from '@/components/row-group';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** A count in the club's hero colour, such as new messages or votes waiting. */
export function CountBadge({ count }: { count: number }) {
  const theme = useTheme();
  if (count <= 0) return null;
  return (
    <View style={[styles.badge, { backgroundColor: theme.accent }]}>
      <ThemedText type="smallBold" style={{ color: theme.onAccent }}>
        {count}
      </ThemedText>
    </View>
  );
}

/** The rounded square an icon sits in at the start of a row. */
export function IconSquare({ name }: { name: IconName }) {
  const theme = useTheme();
  return (
    <View style={[styles.square, { backgroundColor: theme.backgroundSelected }]}>
      <Icon name={name} size={18} color={theme.tint} />
    </View>
  );
}

/** A detail this short sits beside the name in a RowGroup, such as "Not done yet". */
const SHORT_DETAIL = 18;

/** Under this width a detail beside the name leaves the name no room ("Help" broke a letter a line at 320). */
const BESIDE_FROM = 360;

/**
 * One feature in a hub or in Me: an icon, its name, a line saying where it's
 * up to, a count when something is waiting, and the whole row opens it. In a
 * RowGroup it's a plain row, with a short detail beside the name, or under it on
 * the narrowest phones.
 */
export function FeatureCard({
  icon,
  title,
  detail,
  detailTone = 'quiet',
  badge = 0,
  opens = true,
  onPress,
  children,
}: {
  icon: IconName;
  title: string;
  detail?: string;
  detailTone?: StatusTone;
  badge?: number;
  /** False for a row that does something straight away, such as Sign out: it has no arrow (UI-22). */
  opens?: boolean;
  onPress: () => void;
  /** More under the detail line, such as the concern traffic lights. */
  children?: ReactNode;
}) {
  const theme = useTheme();
  // In a CardGrid row, every card is as tall as the tallest.
  const inGrid = useInCardGrid();
  const inRows = useInRowGroup();
  const { width } = useWindowDimensions();
  const beside = width >= BESIDE_FROM && inRows && !!detail && !children && detail.length <= SHORT_DETAIL;
  const status = detail ? <StatusLine text={detail} tone={detailTone} /> : null;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        inGrid && styles.fill,
        inRows && styles.inRows,
        { backgroundColor: pressed ? theme.backgroundSelected : theme.backgroundElement },
      ]}>
      <IconSquare name={icon} />
      <View style={styles.text}>
        <ThemedText type="smallBold">{title}</ThemedText>
        {beside ? null : status}
        {children}
      </View>
      {beside ? <View testID="detail-beside" style={styles.beside}>{status}</View> : null}
      <CountBadge count={badge} />
      {opens ? <Icon name="chevron-right" size={18} color={theme.textSecondary} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: 12,
  },
  inRows: {
    borderRadius: 0,
    paddingVertical: Spacing.two,
    minHeight: 56,
  },
  beside: { flexShrink: 0 },
  fill: {
    flexGrow: 1,
  },
  square: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    gap: Spacing.half,
    minWidth: 0,
  },
  badge: {
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    paddingHorizontal: Spacing.two,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export { StatusLine, type StatusTone };
