import { useEffect, useRef } from 'react';

import type { Profile } from '@/lib/types';

/**
 * A member's page stays open underneath a job done on its own screen, such as
 * checking their card in steps. When that job records something, it says
 * what changed here, and the page underneath shows it at once without
 * loading again, so what an admin had typed on the page stays as it was and a
 * later Save sends the new card, not the one the page first loaded.
 */
type Listener = (id: string, changes: Partial<Profile>) => void;

const listeners = new Set<Listener>();

/** Says what was just recorded about a member. */
export function tellMemberChanged(id: string, changes: Partial<Profile>) {
  for (const listener of [...listeners]) listener(id, changes);
}

/** Hears what another screen recorded about this member, while this one is open. */
export function useMemberChanged(id: string | undefined, apply: (changes: Partial<Profile>) => void) {
  const latest = useRef(apply);
  useEffect(() => {
    latest.current = apply;
  });
  useEffect(() => {
    if (!id) return;
    const listener: Listener = (changed, changes) => {
      if (changed === id) latest.current(changes);
    };
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, [id]);
}

const screeningListeners = new Set<(id: string) => void>();

/**
 * Says a member's volunteer exemption was just recorded, changed or ended.
 * Exemptions aren't on the member's own row, so the page underneath reads
 * them again.
 */
export function tellScreeningChanged(id: string) {
  for (const listener of [...screeningListeners]) listener(id);
}

/** Hears that another screen changed this member's volunteer exemption, while this one is open. */
export function useScreeningChanged(id: string | undefined, reload: () => void) {
  const latest = useRef(reload);
  useEffect(() => {
    latest.current = reload;
  });
  useEffect(() => {
    if (!id) return;
    const listener = (changed: string) => {
      if (changed === id) latest.current();
    };
    screeningListeners.add(listener);
    return () => {
      screeningListeners.delete(listener);
    };
  }, [id]);
}
