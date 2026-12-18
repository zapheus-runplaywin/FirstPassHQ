/**
 * A load that runs one at a time (Matt, 18 December 2026: changing the icons
 * and colours of eight chat groups "started experiencing delays to the page
 * loads"; docs/specs/messages-and-chat.md, MSG-22).
 *
 * Beside the Inbox on a tablet, every change in the open item asks the Inbox
 * to load again, and each load is eight calls to the database. Tapping
 * through icons and colours started a new load for every tap while the last
 * ones were still running, so they queued up behind each other.
 *
 * Asked while a load runs, this starts no second one alongside it: it waits
 * for the running one and then loads once more, so what shows is never older
 * than the ask. Every ask made while a load runs shares that one load.
 */
export function oneAtATime<T>(run: () => Promise<T>): () => Promise<T> {
  let running: Promise<T> | null = null;
  let next: Promise<T> | null = null;
  const start = (): Promise<T> => {
    const current = run().finally(() => {
      if (running === current) running = null;
    });
    running = current;
    return current;
  };
  return () => {
    if (!running) return start();
    if (!next) {
      next = running
        .then(
          () => undefined,
          () => undefined,
        )
        .then(() => {
          next = null;
          return start();
        });
    }
    return next;
  };
}
