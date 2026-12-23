/**
 * Cards side by side, swiped one at a time, with the edge of the next one
 * showing and a dot for each (UI-21). One card on its own is just the card.
 *
 * It moves only when the person swipes or taps a dot, never on a timer
 * (UI-12), and is as tall as its tallest card, so nothing under it moves as
 * they swipe.
 */
import { useRef, useState, type ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type ScrollViewInstance,
} from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type SwipeCard = {
  key: string;
  /** What the card is, for the dot's screen reader label, such as "Christmas". */
  name: string;
  card: ReactNode;
};

/** How much of the next card shows at the edge. */
const PEEK = 24;
const GAP = Spacing.two;

export function SwipeCards({ cards, testID }: { cards: SwipeCard[]; testID?: string }) {
  const theme = useTheme();
  const window = useWindowDimensions();
  const scroller = useRef<ScrollViewInstance>(null);
  const [measured, setMeasured] = useState<number | null>(null);
  const [at, setAt] = useState(0);

  if (cards.length === 0) return null;
  if (cards.length === 1) return <>{cards[0].card}</>;

  // Until the space is measured, the width of a phone screen inside its margins.
  const width = measured ?? window.width - Spacing.three * 2;
  const cardWidth = width - PEEK - GAP;
  const furthest = cards.length * cardWidth + (cards.length - 1) * GAP - width;
  // Where each card rests: at the left edge, or as far as the last one goes.
  const stops = cards.map((_, i) => Math.min(i * (cardWidth + GAP), furthest));
  const current = Math.min(at, cards.length - 1);

  function onScroll(x: number) {
    let nearest = 0;
    stops.forEach((stop, i) => {
      if (Math.abs(stop - x) < Math.abs(stops[nearest] - x)) nearest = i;
    });
    setAt(nearest);
  }

  return (
    <View testID={testID} onLayout={(e) => setMeasured(e.nativeEvent.layout.width)} style={styles.wrap}>
      <ScrollView
        ref={scroller}
        testID="swipe-cards"
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        disableIntervalMomentum
        snapToOffsets={stops}
        scrollEventThrottle={16}
        onScroll={(e) => onScroll(e.nativeEvent.contentOffset.x)}
        contentContainerStyle={styles.cards}>
        {cards.map(({ key, card }) => (
          <View key={key} style={{ width: cardWidth }}>
            {card}
          </View>
        ))}
      </ScrollView>
      <View style={styles.dots}>
        {cards.map(({ key, name }, i) => (
          <Pressable
            key={key}
            accessibilityRole="button"
            accessibilityLabel={`${name}, card ${i + 1} of ${cards.length}`}
            accessibilityState={{ selected: i === current }}
            // The web reads the chosen one from this, not from accessibilityState.
            aria-selected={i === current}
            hitSlop={{ top: 8, bottom: 8 }}
            onPress={() => scroller.current?.scrollTo({ x: stops[i], animated: true })}
            style={styles.dotSpace}>
            <View
              style={[
                styles.dot,
                { borderColor: theme.text, backgroundColor: i === current ? theme.text : 'transparent' },
              ]}
            />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: Spacing.one,
  },
  cards: {
    gap: GAP,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  dotSpace: {
    width: 32,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1,
  },
});
