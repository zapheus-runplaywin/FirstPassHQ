import { useState, type ReactNode } from 'react';
import { View } from 'react-native';

/**
 * Holds the space its content has taken, so content that gets shorter (a day
 * with fewer events chosen after a busy one) never pulls the screen's scroll
 * position out from under the person (UI-12, no snatching). The space is
 * only kept while it stays mounted: give it a new `key` when the person asks
 * to start afresh, such as pressing Today.
 */
export function KeepHeight({ children, gap = 0 }: { children: ReactNode; gap?: number }) {
  const [tallest, setTallest] = useState(0);
  return (
    <View
      testID="keep-height"
      style={{ minHeight: tallest, gap }}
      onLayout={(event) => {
        const { height } = event.nativeEvent.layout;
        if (height > tallest) setTallest(height);
      }}>
      {children}
    </View>
  );
}
