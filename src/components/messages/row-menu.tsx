import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { BrandFonts, Spacing } from '@/constants/theme';
import { useWideLayout } from '@/hooks/use-layout';
import { useTheme } from '@/hooks/use-theme';

/** One choice in the More menu, such as "Mute notifications". */
export type RowMenuItem = { label: string; icon: IconName; onPress: () => void };

/** As wide as a phone, when it sits in the middle of a tablet. */
const CARD_WIDTH = 420;

/**
 * What More (behind a swiped row in Messages) opens: a short list of things
 * to do with that message or group, rising from the foot of the screen, with
 * Cancel. Tapping outside it closes it too.
 */
export function RowMenu({
  title,
  items,
  onClose,
}: {
  /** The message's sender or the group's name. */
  title: string;
  items: RowMenuItem[];
  onClose: () => void;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const wide = useWideLayout();
  return (
    <Modal
      transparent
      visible
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent>
      <View style={[styles.fill, wide && styles.fillWide]}>
        <Pressable
          accessible={false}
          importantForAccessibility="no"
          testID="row-menu-backdrop"
          onPress={onClose}
          style={[StyleSheet.absoluteFill, styles.dim]}
        />
        <View
          testID="row-menu"
          accessibilityViewIsModal
          style={[
            styles.sheet,
            wide ? styles.card : { paddingBottom: Math.max(insets.bottom, Spacing.three) },
            { backgroundColor: theme.background, borderColor: theme.backgroundSelected },
          ]}>
          <ThemedText
            accessibilityRole="header"
            numberOfLines={1}
            themeColor="textSecondary"
            type="small"
            style={styles.title}>
            {title}
          </ThemedText>
          {items.map((item) => (
            <Pressable
              key={item.label}
              accessibilityRole="button"
              onPress={() => {
                onClose();
                item.onPress();
              }}
              style={({ pressed }) => [
                styles.item,
                { backgroundColor: pressed ? theme.backgroundSelected : theme.backgroundElement },
              ]}>
              <Icon name={item.icon} size={20} />
              <ThemedText style={styles.itemText}>{item.label}</ThemedText>
            </Pressable>
          ))}
          <Pressable
            accessibilityRole="button"
            onPress={onClose}
            style={({ pressed }) => [
              styles.item,
              styles.cancel,
              { backgroundColor: pressed ? theme.backgroundSelected : theme.backgroundElement },
            ]}>
            <ThemedText style={[styles.itemText, styles.cancelText]}>Cancel</ThemedText>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  // On a tablet the menu is a card in the middle.
  fillWide: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  dim: {
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  sheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  card: {
    width: CARD_WIDTH,
    borderRadius: 20,
    borderWidth: 1,
  },
  title: {
    textAlign: 'center',
    paddingBottom: Spacing.one,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    minHeight: 52,
    paddingHorizontal: Spacing.three,
    borderRadius: 12,
  },
  itemText: {
    flex: 1,
  },
  cancel: {
    justifyContent: 'center',
    marginTop: Spacing.one,
  },
  cancelText: {
    textAlign: 'center',
    fontFamily: BrandFonts.bold,
  },
});
