import { useEffect, useState } from 'react';

import {
  FEATURES,
  NO_CHAT_REACTIONS,
  offByDefault,
  type ChatReactionSettings,
  type ClubProfile,
  type Features,
} from '@/lib/club';
import { supabase } from '@/lib/supabase';

/**
 * Saving the club's settings from the admin pages Club brand, Club features
 * and Club options. The database saves the name, colours, logo, feature
 * switches and the squads switch together and replaces all of them on each
 * save, so a page that changes only some of them sends the rest as saved.
 */

/** The club's name, colours and logo as the database takes them: empty means the build's default. */
export type ClubLook = {
  clubName: string;
  shortName: string;
  background: string;
  text: string;
  hero: string;
  logoPath: string;
};

/** The look as saved, for a page that doesn't change it. */
export function savedLook(saved: ClubProfile | null | undefined): ClubLook {
  return {
    clubName: saved?.club_name ?? '',
    shortName: saved?.short_name ?? '',
    background: saved?.background_colour ?? '',
    text: saved?.text_colour ?? '',
    hero: saved?.hero_colour ?? '',
    logoPath: saved?.logo_path ?? '',
  };
}

/**
 * The feature switches to store. Only switches away from a feature's default
 * are stored, so most new features start on and the few marked off by default
 * start off. Squads are stored with them, and only when they're off; the
 * chat reaction switches only when they're on.
 */
export function featuresToSave(
  features: Features,
  squads: boolean,
  chatReactions: ChatReactionSettings = NO_CHAT_REACTIONS,
): Record<string, boolean> {
  return Object.fromEntries([
    ...FEATURES.filter((f) => !offByDefault(f) && !features[f.key]).map((f) => [f.key, false]),
    ...FEATURES.filter((f) => offByDefault(f) && features[f.key]).map((f) => [f.key, true]),
    ...(squads ? [] : [['squads', false]]),
    ...(chatReactions.on ? [['chatReactions', true]] : []),
    ...(chatReactions.under18 ? [['chatReactionsUnder18', true]] : []),
  ]);
}

/**
 * Saves the look, feature switches, squads switch and chat reaction switches.
 * Every page that saves passes the club's current reaction switches, so
 * saving another page never turns them off. Returns the refusal, if any.
 */
export async function saveClubProfile(
  look: ClubLook,
  features: Features,
  squads: boolean,
  chatReactions: ChatReactionSettings = NO_CHAT_REACTIONS,
): Promise<string | null> {
  const { error } = await supabase.rpc('admin_update_club_profile', {
    p_club_name: look.clubName,
    p_short_name: look.shortName,
    p_background_colour: look.background,
    p_text_colour: look.text,
    p_hero_colour: look.hero,
    p_logo_path: look.logoPath,
    p_features: featuresToSave(features, squads, chatReactions),
  });
  return error ? error.message : null;
}

export const SAVED_NOTICE = 'Saved. Members see the changes next time they open the app.';

/** Shown in place of Save when the club's settings couldn't be read. */
export const NOT_LOADED_ERROR =
  'The club’s settings didn’t load, so this page can’t save. Check your connection, then go back and open it again.';

/**
 * Reads the club's settings again as a settings page opens. Each save sends
 * the name, colours and logo too, so a page may only save once it has the
 * latest of them: before then (`loading`), or when the read failed
 * (`failed`), saving would send whatever the phone last saw, or the build's
 * defaults, and could wipe the club's logo.
 */
export function useLatestClubSettings(reload: () => Promise<boolean>) {
  const [state, setState] = useState<'loading' | 'loaded' | 'failed'>('loading');
  useEffect(() => {
    let live = true;
    reload()
      .then(
        (ok) => ok !== false,
        () => false,
      )
      .then((ok) => {
        if (live) setState(ok ? 'loaded' : 'failed');
      });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return state;
}
