import { useEffect, useMemo, useState } from 'react';

import { isMinor } from '@/lib/age';
import { supabase } from '@/lib/supabase';

/**
 * An emoji as a member's picture (Matt, 17 December 2026). A member picks one
 * from a set list, or the club's own logo; it shows in place of the circle
 * with their initials before their name on Today and Me, and beside their
 * name in Messages and chat groups, drawn bigger and with no circle round it
 * (Matt, 19 December 2026). No photos, no uploads, and tapping someone's picture opens nothing.
 *
 * Members 18 and over always may pick one. Members under 18 only while the
 * club's "Emoji pictures for under 18s" switch is on (off until an admin turns
 * it on); turning it off hides a child's emoji and deletes nothing. The
 * database has the final say (supabase/migrations/20261217300000_picture_emoji.sql,
 * `picture_emoji_allowed`); docs/specs/app-design.md, UI-13.
 */

/**
 * The set list, the same for every club: animals, sport, nature and a few
 * things, never a face, a flag, a skin tone or a hand sign. In step with
 * `public.picture_emoji_choices()` (src/lib/__tests__/picture-emoji.test.ts).
 */
export const PICTURE_EMOJI = [
  '🐶', '🐱', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐸', '🐧', '🦉', '🦅', '🐬', '🐢', '🦘', '🐝',
  '🏀', '🏐', '⚽', '🏈', '🏉', '🎾', '🏏', '🏑', '🏆', '🥇',
  '⭐', '🌈', '🔥', '⚡', '🌊', '🌻', '🍀', '🌙', '🌟',
  '🚀', '🎸', '🎯', '🍕', '🎨',
] as const;

/**
 * The club's own logo as a member's picture (Matt, 19 December 2026: "Include
 * the club logo as an option also"). Stored as this word in place of an
 * emoji, and offered and shown only while the club has uploaded its own logo:
 * without one the member's initials show, never the FirstPass mark.
 */
export const CLUB_LOGO_PICTURE = 'club';

/** Every picture a member may pick: the set list, then the club's logo. */
export const PICTURE_CHOICES: readonly string[] = [...PICTURE_EMOJI, CLUB_LOGO_PICTURE];

/** The club switch that lets members under 18 pick one. */
export const UNDER_18_SWITCH = 'pictureEmojiUnder18';

export function isPictureEmoji(value: string | null | undefined): value is string {
  return !!value && (PICTURE_EMOJI as readonly string[]).includes(value);
}

/** An emoji from the set list or the club's logo: anything a member may pick. */
export function isPicture(value: string | null | undefined): value is string {
  return !!value && PICTURE_CHOICES.includes(value);
}

type Person = {
  date_of_birth: string | null;
  under_17: boolean;
  picture_emoji?: string | null;
};

/**
 * Whether this member may pick an emoji: always at 18 or over, and under 18
 * only with the club's switch on. Same rule as `public.picture_emoji_allowed`.
 */
export function canPickPictureEmoji(
  person: Person | null | undefined,
  under18SwitchOn: boolean,
): boolean {
  if (!person) return false;
  return !isMinor(person.date_of_birth, person.under_17) || under18SwitchOn;
}

/** The member's own picture as it shows now, or null for their initials. */
export function shownPictureEmoji(
  person: Person | null | undefined,
  under18SwitchOn: boolean,
): string | null {
  const emoji = person?.picture_emoji;
  return isPicture(emoji) && canPickPictureEmoji(person, under18SwitchOn) ? emoji : null;
}

/** Saves the member's pick (an emoji or the club's logo), or none (null). Returns the refusal, if any. */
export async function savePictureEmoji(emoji: string | null): Promise<string | null> {
  const { error } = await supabase.rpc('set_my_picture_emoji', { p_emoji: emoji });
  if (error) return error.message;
  forgetPictureEmojis();
  return null;
}

// Pictures the app has already asked for on this phone, by member id: an
// emoji, or null for none. Cleared when the member changes theirs, and the
// screens showing pictures then ask again.
const known = new Map<string, string | null>();
const listeners = new Set<() => void>();

/** Forgets every picture asked for, so screens on show ask again. */
export function forgetPictureEmojis() {
  known.clear();
  for (const listener of listeners) listener();
}

/** The most the app asks for at once; the database gives no more. */
export const PICTURE_BATCH = 500;

/**
 * The pictures of these members, for the circles beside their names: id to
 * emoji, with no entry for someone with none. Asks the database only for ids
 * it hasn't asked about yet, and shows none while it waits (initials). An
 * entry may be CLUB_LOGO_PICTURE for the club's logo. The
 * member's own picture comes this way too, so an app on a database from
 * before emoji pictures just shows none.
 */
export function usePictureEmojis(ids: readonly (string | null | undefined)[]): Map<string, string> {
  const key = [...new Set(ids.filter((id): id is string => !!id))].sort().join(',');
  const wanted = useMemo(() => (key ? key.split(',') : []), [key]);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const listener = () => setVersion((v) => v + 1);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  useEffect(() => {
    const missing = wanted.filter((id) => !known.has(id)).slice(0, PICTURE_BATCH);
    if (missing.length === 0) return;
    let live = true;
    Promise.resolve(supabase.rpc('member_picture_emojis', { p_ids: missing }))
      .then(({ data, error }) => {
        if (error) return;
        for (const id of missing) known.set(id, null);
        for (const row of (data ?? []) as { id: string; emoji: string }[]) {
          if (isPicture(row.emoji)) known.set(row.id, row.emoji);
        }
        if (live) setVersion((v) => v + 1);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
    // `version` changes when the pictures were forgotten: ask again.
  }, [wanted, version]);

  return useMemo(() => {
    const found = new Map<string, string>();
    for (const id of wanted) {
      const emoji = known.get(id);
      if (emoji) found.set(id, emoji);
    }
    return found;
    // `version` changes when an answer arrives, which is when to look again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wanted, version]);
}
