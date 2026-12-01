import { useCallback, useRef, useState } from 'react';

import type { SaveState } from '@/lib/feature-settings';

/**
 * Settings that save the moment they change, with no Save button (Matt,
 * 1 December 2026: "look for other areas where the user would expect to be
 * able to do an action and not have to go an extra step to save").
 *
 * The page shows each change at once and hands its save here with a way to
 * put it back. Saves run one after another in the order they were made, so a
 * switch flipped twice quickly ends as the member left it. A refused save
 * puts that change back and says why; the line then stays on the refusal
 * until the next change, so it isn't hidden by a later save.
 */
export function useSaveOnChange() {
  const [state, setState] = useState<SaveState>({ kind: 'idle' });
  const queue = useRef<Promise<void>>(Promise.resolve());
  const waiting = useRef(0);

  const save = useCallback(
    (
      /** Saves the change: null when it saved, or why it didn't. */
      task: () => Promise<string | null>,
      /** Puts the change back on the page, when it didn't save. */
      undo: () => void,
    ): Promise<void> => {
      setState({ kind: 'saving' });
      waiting.current += 1;
      queue.current = queue.current.then(async () => {
        let failure: string | null;
        try {
          failure = await task();
        } catch (e) {
          failure = e instanceof Error ? e.message : 'That didn’t save. Try again.';
        }
        waiting.current -= 1;
        if (failure) {
          undo();
          setState({ kind: 'failed', message: failure });
        } else if (waiting.current === 0) {
          setState((s) => (s.kind === 'failed' ? s : { kind: 'saved' }));
        }
      });
      return queue.current;
    },
    [],
  );

  return { state, save, saving: state.kind === 'saving' };
}

/** A Supabase call's error as the text a save gives back: null when it worked. */
export async function errorText(call: PromiseLike<{ error: { message: string } | null }>) {
  const { error } = await call;
  return error ? error.message : null;
}
