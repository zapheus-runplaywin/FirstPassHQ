import { usePreventRemove } from 'expo-router';
import { useState } from 'react';
import { Platform } from 'react-native';

/**
 * Going back saves what was typed, so nobody loses it (Matt, 27 December
 * 2026, item 2 of the selections review). While `draft` isn't null, going
 * back stores it first, then leaves. When it can't be stored the screen
 * stays, with the reason and the words still there; going back again with the
 * same words leaves without them.
 *
 * `draft` is the unsaved words as text, or null when there are none. `store`
 * saves them and says whether it worked.
 *
 * Not on the web, where holding the page would ask the browser to warn before
 * the tab closes.
 */
export function useDraftKept(draft: string | null, store: () => Promise<boolean>) {
  const [failed, setFailed] = useState<string | null>(null);
  usePreventRemove(draft !== null && draft !== failed && Platform.OS !== 'web', ({ repeat }) => {
    store().then((stored) => {
      if (stored) repeat();
      else setFailed(draft);
    });
  });
}

/** Added to why a draft couldn't be saved when it was going back that saved it. */
export const BACK_AGAIN = 'Go back again to leave without saving.';
