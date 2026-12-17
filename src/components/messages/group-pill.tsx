import { type ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { Monogram } from '@/components/messages/parts';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { groupCircle, type GroupLook } from '@/lib/chat-group-icons';
import { useTheme } from '@/hooks/use-theme';

/**
 * The pill floating at the top of a chat group: the group's name and how
 * many people are in it, with posts passing behind it. Tapping it opens it
 * out, over the posts, into everything about the group (who is in it, mute,
 * archive, blocked people, raising a concern); tapping it again, or the
 * dimmed posts behind, closes it.
 *
 * On a screen of its own it has Back beside it; beside the Inbox on a tablet
 * it sits in the middle with Close at the right.
 */
export function GroupPill({
  name,
  summary,
  look,
  open,
  onToggle,
  onBack,
  onClose,
  children,
}: {
  name: string;
  /** Under the name, such as "4 people". */
  summary: string;
  /** The icon and colour an admin gave the group; the default group icon without. */
  look?: GroupLook;
  open: boolean;
  onToggle: () => void;
  /** On a screen of its own. */
  onBack?: () => void;
  /** Beside a list. */
  onClose?: () => void;
  /** What it opens out to. */
  children: ReactNode;
}) {
  const theme = useTheme();
  const { height } = useWindowDimensions();
  const circle = groupCircle(look);
  const edge = { backgroundColor: theme.backgroundElement, borderColor: theme.backgroundSelected };
  return (
    <>
      {open ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close the group’s details"
          onPress={onToggle}
          style={[StyleSheet.absoluteFill, styles.scrim, { backgroundColor: theme.background }]}
        />
      ) : null}
      <View
        pointerEvents="box-none"
        style={[styles.row, onClose ? styles.rowBeside : undefined]}>
        {onBack ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            onPress={onBack}
            style={({ pressed }) => [styles.round, edge, pressed && styles.pressed]}>
            <Icon name="chevron-left" size={22} color={theme.tint} />
          </Pressable>
        ) : null}
        <View style={[styles.pill, edge, onClose ? styles.pillBeside : undefined]}>
          <Pressable
            accessibilityRole="button"
            // Its words are read out with what it does; the name is the screen's heading.
            accessibilityLabel={`${name}, ${summary}. About this group`}
            accessibilityState={{ expanded: open }}
            onPress={onToggle}
            style={({ pressed }) => [styles.head, pressed && styles.pressed]}>
            <Monogram
              icon={circle.icon}
              colour={circle.hex}
              inverted={circle.inverted}
              heavy
              size={36}
            />
            <View style={styles.words}>
              <ThemedText type="smallBold" numberOfLines={1} accessibilityRole="header">
                {name}
              </ThemedText>
              <ThemedText
                type="small"
                themeColor="textSecondary"
                numberOfLines={1}
                style={styles.summary}>
                {summary}
              </ThemedText>
            </View>
            <Icon
              name={open ? 'chevron-up' : 'chevron-down'}
              size={18}
              color={theme.textSecondary}
            />
          </Pressable>
          {open ? (
            <ScrollView
              style={{ maxHeight: Math.max(240, height * 0.6) }}
              contentContainerStyle={styles.details}
              keyboardShouldPersistTaps="handled">
              {children}
            </ScrollView>
          ) : null}
        </View>
        {onClose ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Close ${name}`}
            onPress={onClose}
            style={({ pressed }) => [
              styles.round,
              styles.close,
              edge,
              pressed && styles.pressed,
            ]}>
            <Icon name="x" size={20} color={theme.text} />
          </Pressable>
        ) : null}
      </View>
    </>
  );
}

/** Room the closed pill takes at the top of the screen, for the posts to clear it. */
export const GROUP_PILL_ROOM = 68;

/**
 * One thing to do in the opened pill: an icon, what it does in bold, and a
 * line on what that means. `link` marks one that opens another screen.
 */
export function PillAction({
  icon,
  title,
  text,
  onPress,
  busy = false,
  link = false,
}: {
  icon: IconName;
  title: string;
  text?: string;
  onPress: () => void;
  busy?: boolean;
  link?: boolean;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      disabled={busy}
      onPress={onPress}
      style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
      <View style={styles.actionIcon}>
        {busy ? <ActivityIndicator /> : <Icon name={icon} size={18} color={theme.text} />}
      </View>
      <View style={styles.words}>
        <ThemedText type="smallBold">{title}</ThemedText>
        {text ? (
          <ThemedText type="small" themeColor="textSecondary" style={styles.actionText}>
            {text}
          </ThemedText>
        ) : null}
      </View>
      {link ? <Icon name="chevron-right" size={18} color={theme.textSecondary} /> : null}
    </Pressable>
  );
}

/** A thin line between the parts of the opened pill. */
export function PillDivider() {
  const theme = useTheme();
  return <View style={[styles.divider, { backgroundColor: theme.backgroundSelected }]} />;
}

const styles = StyleSheet.create({
  scrim: {
    opacity: 0.72,
    zIndex: 2,
  },
  row: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 3,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
    paddingHorizontal: 12,
    paddingTop: 10,
  },
  rowBeside: {
    justifyContent: 'center',
    // Clear of Close, which sits at the right.
    paddingHorizontal: 68,
  },
  round: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 4px 14px rgba(0, 0, 0, 0.25)',
  },
  close: {
    position: 'absolute',
    top: 10,
    right: 12,
  },
  pill: {
    flex: 1,
    minWidth: 0,
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
    // A soft shadow lifts it off the posts behind it.
    boxShadow: '0 4px 14px rgba(0, 0, 0, 0.25)',
  },
  pillBeside: {
    maxWidth: 440,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 46,
    paddingLeft: 5,
    paddingRight: 14,
  },
  words: {
    flex: 1,
    minWidth: 0,
  },
  summary: {
    fontSize: 12,
    lineHeight: 16,
  },
  details: {
    gap: Spacing.two,
    paddingHorizontal: 14,
    paddingTop: Spacing.one,
    paddingBottom: Spacing.three,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 44,
  },
  actionIcon: {
    width: 22,
    alignItems: 'center',
  },
  actionText: {
    fontSize: 12,
    lineHeight: 16,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: Spacing.one,
  },
  pressed: {
    opacity: 0.6,
  },
});
