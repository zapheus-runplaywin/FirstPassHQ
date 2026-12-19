import { usePreventRemove } from 'expo-router';
import { Platform } from 'react-native';

/**
 * Back closes what a tap opened inside a screen, one step at a time.
 *
 * Some screens open a list in place: a report's figure shows the people behind
 * it, and the screen's own "Back to …" line closes it. Without this, the
 * header's back arrow, Android's back button or a swipe from the edge left the
 * whole screen instead, two steps back from where the person was (Matt, 19
 * December 2026). While `open` is true, going back runs `close` and the
 * screen stays.
 *
 * Not on the web, where holding the page would ask the browser to warn before
 * the tab closes.
 */
export function useBackCloses(open: boolean, close: () => void) {
  usePreventRemove(open && Platform.OS !== 'web', () => close());
}
