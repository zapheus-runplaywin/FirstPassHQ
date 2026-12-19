import { useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { BarePicture, useShownPicture } from '@/components/picture-circle';
import { ThemedText } from '@/components/themed-text';
import { BrandFonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { initials, readShare } from '@/lib/message-list';

/**
 * The pieces the Messages screens share: the circle beside each sender, the
 * search box, the quick filters,
 * the "nothing here" panel, the read bar and the New message button.
 */

/**
 * The circle at the start of a message: the sender's initials, or an icon
 * for a group or the club. A sender who picked a picture (an emoji from the
 * set list, or the club's logo; UI-13) has it instead, bigger and with no
 * circle round it. Never a photo, and tapping it does nothing: there
 * are no profiles to open (AGENTS.md, "No social media features for
 * children"). Screen readers skip it; the name is beside it.
 */
export function Monogram({
  name,
  emoji,
  icon,
  size = 40,
  onPage = false,
  colour,
  inverted = false,
  heavy = false,
}: {
  name?: string | null;
  /** The sender's picture, shown instead of their initials and the circle (src/lib/picture-emoji.ts). */
  emoji?: string | null;
  /** Shown instead of initials, for a group, a role or the whole club. */
  icon?: IconName;
  /** A chat group's own colour, as a hex string: its icon is drawn in it. */
  colour?: string | null;
  /**
   * A chat group's inverted circle: filled with its colour (the text colour
   * without one), with the icon cut out of it, showing what is behind.
   */
  inverted?: boolean;
  /** Thicker icon lines, for a chat group's circle. */
  heavy?: boolean;
  size?: number;
  /** Set when it sits on the page itself and not on a card, so it still shows as a circle. */
  onPage?: boolean;
}) {
  const theme = useTheme();
  const shown = useShownPicture(icon ? null : emoji);
  if (shown) {
    return (
      <BarePicture shown={shown} size={size} testID={'emoji' in shown ? 'monogram-emoji' : 'monogram-logo'} />
    );
  }
  const letters = icon ? '' : initials(name);
  // What the circle sits on: a card, or the page itself.
  const behind = onPage ? theme.background : theme.backgroundElement;
  const fill = inverted ? (colour ?? theme.text) : onPage ? theme.backgroundElement : theme.background;
  return (
    <View
      testID="monogram"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden
      style={[
        styles.monogram,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: fill,
        },
      ]}>
      {letters ? (
        <ThemedText
          allowFontScaling={false}
          style={[styles.monogramText, { fontSize: size * 0.36, lineHeight: size * 0.5 }]}>
          {letters}
        </ThemedText>
      ) : (
        <Icon
          name={icon ?? 'shield'}
          size={size * 0.45}
          color={inverted ? behind : (colour ?? theme.text)}
          heavy={heavy}
        />
      )}
    </View>
  );
}

/**
 * A count in a small pill, such as unread posts beside a group. `quiet` greys
 * it, for a group the member muted.
 */
export function CountBadge({
  count,
  label,
  quiet = false,
}: {
  count: number;
  label: string;
  quiet?: boolean;
}) {
  const theme = useTheme();
  if (count <= 0) return null;
  return (
    <View
      accessible
      accessibilityLabel={label}
      testID={quiet ? 'quiet-badge' : undefined}
      style={[styles.badge, { backgroundColor: quiet ? theme.backgroundSelected : theme.accent }]}>
      <ThemedText
        allowFontScaling={false}
        style={[styles.badgeText, { color: quiet ? theme.text : theme.onAccent }]}>
        {count > 99 ? '99+' : count}
      </ThemedText>
    </View>
  );
}

/**
 * The search box over a list. It is a search box to screen readers and
 * browsers, not a box to write a message in: nothing typed here is sent
 * anywhere.
 */
export function SearchField({
  value,
  onChangeText,
  label,
  placeholder,
}: {
  value: string;
  onChangeText: (text: string) => void;
  /** What it searches, such as "Search messages". Also the placeholder, unless one is given. */
  label: string;
  /** Shorter words to show in the box, where the label wouldn't fit beside a button. */
  placeholder?: string;
}) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View
      style={[
        styles.search,
        // The whole box shows it is being typed in, not just the words inside it.
        { backgroundColor: theme.backgroundElement, borderColor: focused ? theme.text : 'transparent' },
      ]}>
      <Icon name="search" size={18} color={theme.textSecondary} />
      <TextInput
        role="searchbox"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder ?? label}
        placeholderTextColor={theme.textSecondary}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        style={[styles.searchInput, { color: theme.text }]}
      />
      {value ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          hitSlop={10}
          onPress={() => onChangeText('')}>
          <Icon name="x-circle" size={18} color={theme.textSecondary} />
        </Pressable>
      ) : null}
    </View>
  );
}

/** A quick filter over a list, such as "2 unread". Tapping it again shows everything. */
export function FilterChip({
  label,
  selected,
  onPress,
  hint,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  hint: string;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityHint={hint}
      hitSlop={6}
      onPress={onPress}
      style={[
        styles.filter,
        { borderColor: selected ? theme.text : theme.backgroundSelected },
        selected && { backgroundColor: theme.backgroundSelected },
      ]}>
      <ThemedText type={selected ? 'smallBold' : 'small'} style={styles.filterText}>
        {label}
      </ThemedText>
      {selected ? <Icon name="x" size={12} color={theme.text} /> : null}
    </Pressable>
  );
}

/** A heading over part of a list, such as "Today". */
export function ListHeading({ children }: { children: string }) {
  return (
    <ThemedText
      type="smallBold"
      themeColor="textSecondary"
      accessibilityRole="header"
      style={styles.heading}>
      {children}
    </ThemedText>
  );
}

/**
 * What a list shows when there is nothing in it: an icon, what belongs here,
 * and how it gets here. `children` is for a button, when there is something
 * the member can do about it.
 */
export function EmptyState({
  icon,
  title,
  text,
  children,
}: {
  icon: IconName;
  title: string;
  text: string;
  children?: ReactNode;
}) {
  const theme = useTheme();
  return (
    <View style={styles.empty}>
      <View style={[styles.emptyIcon, { backgroundColor: theme.backgroundElement }]}>
        <Icon name={icon} size={28} color={theme.textSecondary} />
      </View>
      <ThemedText style={styles.emptyTitle} accessibilityRole="header">
        {title}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary" style={styles.emptyText}>
        {text}
      </ThemedText>
      {children}
    </View>
  );
}

/**
 * How much of a sent message has been read, as a bar. Decoration: the words
 * beside it ("Read by 5 of 8") say the same.
 */
export function ReadBar({
  read,
  of,
  onPage = false,
}: {
  read: number;
  of: number;
  /** Set when it sits on the page itself and not on a card, so its track still shows. */
  onPage?: boolean;
}) {
  const theme = useTheme();
  const share = readShare(read, of);
  return (
    <View
      testID="read-bar"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      aria-hidden
      style={[styles.bar, { backgroundColor: onPage ? theme.backgroundSelected : theme.background }]}>
      <View
        style={[
          styles.barFill,
          {
            width: `${Math.round(share * 100)}%`,
            backgroundColor: share === 1 ? theme.positive : theme.textSecondary,
          },
        ]}
      />
    </View>
  );
}

/**
 * New message, floating over the foot of the list where a thumb reaches it,
 * as in a mail app. Goes in Screen's `floating`.
 */
export function ComposeButton({
  title,
  onPress,
  icon = 'edit-3',
}: {
  title: string;
  onPress: () => void;
  icon?: IconName;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.compose,
        { backgroundColor: theme.accent, opacity: pressed ? 0.85 : 1 },
      ]}>
      <Icon name={icon} size={16} color={theme.onAccent} />
      <ThemedText type="smallBold" style={{ color: theme.onAccent }}>
        {title}
      </ThemedText>
    </Pressable>
  );
}

/** Room at the foot of a list for the floating button, so it never covers the last row. */
export const COMPOSE_BUTTON_ROOM = 64;

const styles = StyleSheet.create({
  monogram: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  monogramText: {
    fontFamily: BrandFonts.bold,
  },
  badge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontFamily: BrandFonts.bold,
    fontSize: 12,
    lineHeight: 16,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  searchInput: {
    flex: 1,
    // So it narrows beside a button, and the clear button stays inside the box.
    minWidth: 0,
    height: 42,
    fontFamily: BrandFonts.regular,
    fontSize: 16,
    // In a browser the box's own border shows the focus, in place of the browser's ring.
    ...Platform.select({ web: { outlineStyle: 'none' } as object }),
  },
  filter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    height: 32,
  },
  filterText: {
    lineHeight: 18,
  },
  heading: {
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginTop: Spacing.two,
  },
  empty: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.five,
    paddingHorizontal: Spacing.three,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.two,
  },
  emptyTitle: {
    fontFamily: BrandFonts.bold,
    fontSize: 18,
    lineHeight: 24,
    textAlign: 'center',
  },
  emptyText: {
    textAlign: 'center',
    maxWidth: 320,
  },
  bar: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  barFill: {
    height: 4,
    borderRadius: 2,
  },
  compose: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    // Kept slim (Matt, 10 December 2026): 44 is still a full touch target.
    height: 44,
    borderRadius: 22,
    paddingHorizontal: 16,
    // A soft shadow lifts it off the list on both platforms and the web.
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
  },
});
