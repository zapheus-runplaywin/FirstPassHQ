import { useEffect } from 'react';

import { useAuth } from '@/lib/auth';
import { useClubChoice } from '@/lib/club-choice';
import { loadSelectorTablet, useSelectorTablet } from '@/lib/selector-tablet';
import { supabase } from '@/lib/supabase';

/**
 * Whether this device is in selector mode for the chosen club. `ready` is
 * false until that is known, so a member's screens never show first.
 */
export function useSelectorMode() {
  const { club } = useClubChoice();
  const { session } = useAuth();
  const { tablet, loadedClub } = useSelectorTablet();
  const code = club?.code ?? null;

  useEffect(() => {
    if (code) loadSelectorTablet(code);
  }, [code]);

  // The app was closed between the two halves of starting: whoever started it
  // is signed out now, so logging out can't lead back to them.
  const left = !!tablet && !!session;
  useEffect(() => {
    if (left) supabase.auth.signOut({ scope: 'local' }).catch(() => {});
  }, [left]);

  return { tablet, ready: !code || loadedClub === code };
}
