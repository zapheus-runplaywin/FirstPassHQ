import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { BrandFonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/**
 * Raise a concern, at the top of every tab: a shield and the words, so a
 * child never has to hunt for it or guess what an icon means.
 */
export function ConcernButton() {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Tell the club safely about a worry"
      hitSlop={8}
      onPress={() => router.push('/concern/new')}
      style={({ pressed }) => [
        styles.concern,
        { borderColor: theme.backgroundSelected },
        pressed && { backgroundColor: theme.backgroundSelected },
      ]}>
      <Icon name="shield" size={16} color={theme.tint} />
      <ThemedText type="smallBold" style={styles.concernText}>
        Raise a concern
      </ThemedText>
    </Pressable>
  );
}

/**
 * The bar at the top of a tab: its name (or whatever `children` puts there
 * instead) on the left, Raise a concern on the right.
 */
export function TabHeader({ title, children }: { title?: string; children?: ReactNode }) {
  return (
    <View style={styles.bar}>
      <View style={styles.left}>
        {title ? (
          <ThemedText style={styles.title} numberOfLines={1} accessibilityRole="header">
            {title}
          </ThemedText>
        ) : null}
        {children}
      </View>
      <ConcernButton />
    </View>
  );
}

/**
 * Back to Today, at the top of Me. Me opens from the button beside the
 * member's name on Today rather than from the tab bar, so it leads back there.
 */
export function BackToToday() {
  const theme = useTheme();
  return (
    <Pressable
      testID="back-to-today"
      accessibilityRole="link"
      accessibilityLabel="Back to Today"
      hitSlop={8}
      onPress={() => router.navigate('/')}
      style={({ pressed }) => [styles.back, pressed && { opacity: 0.7 }]}>
      <Icon name="chevron-left" size={20} color={theme.tint} />
      <ThemedText type="smallBold" style={[styles.backText, { color: theme.tint }]}>
        Today
      </ThemedText>
    </Pressable>
  );
}

/** A small heading over a group of rows, such as "Safety" in Me. */
export function SectionTitle({ children }: { children: string }) {
  return (
    <ThemedText
      type="smallBold"
      themeColor="textSecondary"
      accessibilityRole="header"
      style={styles.sectionTitle}>
      {children}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
    minHeight: 40,
  },
  left: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minWidth: 0,
  },
  title: {
    fontFamily: BrandFonts.extraBold,
    fontSize: 26,
    lineHeight: 32,
    flexShrink: 1,
  },
  concern: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    height: 36,
  },
  concernText: {
    fontSize: 13,
    lineHeight: 18,
  },
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    minHeight: 36,
  },
  backText: {
    fontSize: 15,
    lineHeight: 20,
  },
  sectionTitle: {
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
});
