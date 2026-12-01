import { type ReactNode, useEffect, useState } from 'react';
import { Animated, PanResponder, Pressable, StyleSheet, View } from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { StatusGreens } from '@/constants/theme';
import { SWIPE_BUTTON_WIDTH, swipeSettle } from '@/lib/inbox';

/** One button behind a row, such as More or Archive. */
export type SwipeRowAction = {
  label: string;
  icon: IconName;
  /** `more` is grey; `archive` is green, as in Mail and WhatsApp. */
  tone: 'more' | 'archive';
  onPress: () => void;
};

const TONES = {
  more: { background: '#6E6E73', text: '#FFFFFF' },
  archive: { background: StatusGreens[0], text: '#FFFFFF' },
} as const;

/**
 * A row in Messages that swipes left to show its buttons, as in WhatsApp and
 * Mail: let go past half of them and they stay showing, tap one, or swipe
 * further and let go to do the last one (Archive) straight away. Swiping back,
 * or tapping the row, closes it.
 *
 * Nothing depends on swiping: screen readers get the same buttons from the
 * row's actions menu (`children` passes them to PressableCard's `actions`).
 *
 * Built on React Native's own PanResponder, so it needs no gesture root and
 * works the same on iPhone, Android and the web.
 */
export function SwipeRow({
  actions,
  children,
}: {
  actions: SwipeRowAction[];
  /**
   * The row. Its tap should first ask `swallowTap()`: true means the tap
   * closed the open row, or was the release of a swipe (the web reports that
   * as a click), and shouldn't open anything.
   */
  children: (swallowTap: () => boolean) => ReactNode;
}) {
  const [x] = useState(() => new Animated.Value(0));
  // Whether the buttons can be tapped: only while the row is swiped open.
  const [shown, setShown] = useState(false);
  const width = actions.length * SWIPE_BUTTON_WIDTH;
  const last = actions[actions.length - 1];

  const [{ responder, settle, swallowTap, update }] = useState(() => {
    // Kept across drags, and read only when the row is touched.
    const live = { current: { open: false, moved: false, width, full: () => {} } };
    const letGo = () => setTimeout(() => (live.current.moved = false), 300);
    const settleTo = (to: 'full' | 'open' | 'closed') => {
      live.current.open = to === 'open';
      setShown(to === 'open');
      if (to === 'full') {
        Animated.timing(x, { toValue: -600, duration: 150, useNativeDriver: false }).start(() => {
          live.current.full();
          x.setValue(0);
        });
        return;
      }
      Animated.spring(x, {
        toValue: to === 'open' ? -live.current.width : 0,
        useNativeDriver: false,
        bounciness: 0,
      }).start();
    };
    const from = () => (live.current.open ? -live.current.width : 0);
    return {
      settle: settleTo,
      update: (nextWidth: number, full: () => void) => {
        live.current.width = nextWidth;
        live.current.full = full;
      },
      // True when a tap closed the open row or was the release of a swipe.
      swallowTap: () => {
        if (live.current.moved) return true;
        if (live.current.open) {
          settleTo('closed');
          return true;
        }
        return false;
      },
      responder: PanResponder.create({
        // Only a sideways drag swipes; an up-and-down one scrolls the list.
        // Taken in the capture phase, so the row under the finger isn't
        // opened as well, as a tap would.
        onMoveShouldSetPanResponderCapture: (_e, g) =>
          Math.abs(g.dx) > 10 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          live.current.moved = true;
        },
        onPanResponderMove: (_e, g) => {
          x.setValue(Math.min(0, from() + g.dx));
        },
        onPanResponderRelease: (_e, g) => {
          settleTo(swipeSettle(from() + g.dx, g.vx, live.current.width / SWIPE_BUTTON_WIDTH));
          letGo();
        },
        onPanResponderTerminate: () => {
          settleTo(live.current.open ? 'open' : 'closed');
          letGo();
        },
      }),
    };
  });

  // The row's width and last button can change between renders.
  useEffect(() => {
    update(width, () => last?.onPress());
  });

  // The buttons show only as the row slides away from them.
  const buttonsOpacity = x.interpolate({
    inputRange: [-SWIPE_BUTTON_WIDTH, -12, 0],
    outputRange: [1, 0, 0],
    extrapolate: 'clamp',
  });
  // Past its buttons, the last one's colour fills the gap, to say letting go does it.
  const fillOpacity = x.interpolate({
    inputRange: [-(width + 1), -width, 0],
    outputRange: [1, 0, 0],
    extrapolate: 'clamp',
  });

  return (
    <View style={styles.wrap}>
      <Animated.View
        pointerEvents={shown ? 'box-none' : 'none'}
        style={[styles.behind, { opacity: buttonsOpacity }]}>
        {last ? (
          <Animated.View
            style={[
              styles.fill,
              { backgroundColor: TONES[last.tone].background, opacity: fillOpacity },
            ]}
          />
        ) : null}
        {actions.map((action, i) => (
          <Pressable
            key={action.label}
            accessibilityRole="button"
            onPress={() => {
              settle('closed');
              action.onPress();
            }}
            style={[
              styles.button,
              { backgroundColor: TONES[action.tone].background },
              i === actions.length - 1 ? styles.lastButton : undefined,
            ]}>
            <Icon name={action.icon} size={20} color={TONES[action.tone].text} />
            <ThemedText type="small" style={{ color: TONES[action.tone].text }}>
              {action.label}
            </ThemedText>
          </Pressable>
        ))}
      </Animated.View>
      <Animated.View style={{ transform: [{ translateX: x }] }} {...responder.panHandlers}>
        {children(swallowTap)}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignSelf: 'stretch',
    position: 'relative',
  },
  behind: {
    ...StyleSheet.absoluteFill,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    borderRadius: 12,
    overflow: 'hidden',
  },
  fill: {
    flex: 1,
  },
  button: {
    width: SWIPE_BUTTON_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  lastButton: {
    borderTopRightRadius: 12,
    borderBottomRightRadius: 12,
  },
});
