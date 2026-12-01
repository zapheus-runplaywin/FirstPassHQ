import { isHexColour } from '@/constants/theme';

/**
 * Reactions in chat groups: a member reacts to a post with one of seven set
 * reactions, or the club's own one when an admin has chosen it, one per post. The database decides where they work and who may
 * react (supabase/migrations/20261201200000_chat_reactions.sql); these are the
 * words and sums the screens use.
 *
 * Two club switches, in Club setup > Chat groups: reactions on (off
 * until an admin turns it on), and whether to leave them out of groups with a
 * member under 18 (left out until an admin chooses otherwise). Parents and
 * guardians are adults and never count as a child in a group. Members under
 * 18 react only where they may post, see counts but never who reacted, and
 * their parents see the child's reactions on their own copy of the post.
 */

export type ReactionKey =
  | 'thumbs_up'
  | 'thumbs_down'
  | 'heart'
  | 'laugh'
  | 'wow'
  | 'clap'
  | 'fire'
  | 'club';

type Reaction = { key: ReactionKey; emoji: string; label: string };

/** The heart: red, or the coloured heart emoji nearest the club's colour (clubHeart). */
export const HEART = '❤️';

/** The seven set reactions, in the order the bar shows them after the club's own. */
export const REACTIONS: Reaction[] = [
  { key: 'thumbs_up', emoji: '👍', label: 'Thumbs up' },
  { key: 'thumbs_down', emoji: '👎', label: 'Thumbs down' },
  { key: 'heart', emoji: HEART, label: 'Heart' },
  { key: 'laugh', emoji: '😂', label: 'Laugh' },
  { key: 'wow', emoji: '😮', label: 'Wow' },
  { key: 'clap', emoji: '👏', label: 'Clap' },
  { key: 'fire', emoji: '🔥', label: 'Fire' },
];

/**
 * The emoji an admin can choose as the club's own reaction, such as a lightning
 * bolt for Thunder. A set list, so nothing the club hasn't vetted can appear;
 * the database checks the same list (20261201200000_chat_reactions.sql).
 */
export const CLUB_REACTION_CHOICES = [
  '⚡', '🏆', '🥇', '⭐', '🌟', '💪', '🙌', '🎉', '🎯', '🚀', '🏀', '🏐',
  '⚽', '🏉', '🏏', '🏑', '🦅', '🐯', '🦁', '🐺', '🦈', '🐝', '🐊', '🌊',
] as const;

/** The club's own reaction, from `chat_club_reaction`, or null when it has none. */
export type ClubReaction = string | null;

const BY_KEY = new Map(REACTIONS.map((r) => [r.key, r]));

/**
 * A reaction's emoji and name, or undefined for one this version doesn't
 * know, or the club's own while the club has none.
 */
export function reactionOf(key: string, club: ClubReaction = null): Reaction | undefined {
  if (key === 'club') return club ? { key: 'club', emoji: club, label: 'Club reaction' } : undefined;
  return BY_KEY.get(key as ReactionKey);
}

/** The reactions on the bar: the club's own first, when it has one, then the set seven. */
export function reactionChoices(club: ClubReaction): Reaction[] {
  return club ? [reactionOf('club', club)!, ...REACTIONS] : REACTIONS;
}

/**
 * The built-in coloured hearts, each with the hue range of club colours it
 * stands for (Matt, 1 December 2026: "use the built in emoji heart colours and
 * match if it can, otherwise use red"). Pink, light blue and grey hearts are
 * left out: phones from before 2023 show them as an empty box. The black
 * heart is left out too, as it vanishes on a dark chip.
 */
export const CLUB_HEARTS = {
  red: '❤️',
  orange: '🧡',
  yellow: '💛',
  green: '💚',
  blue: '💙',
  purple: '💜',
  white: '🤍',
  brown: '🤎',
} as const;

/** Hue (0 to 360), saturation and lightness (0 to 1) of a colour like #FFCD00. */
function hsl(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  const h =
    max === r ? 60 * (((g - b) / d + 6) % 6) : max === g ? 60 * ((b - r) / d + 2) : 60 * ((r - g) / d + 4);
  return { h, s, l };
}

/**
 * The heart for a club: the built-in coloured heart nearest its brand colour
 * (its Hero colour), or red when it has none or none is near, such as a grey
 * or near-black colour.
 */
export function clubHeart(brand: string | null | undefined): string {
  if (!brand || !isHexColour(brand)) return CLUB_HEARTS.red;
  const { h, s, l } = hsl(brand);
  if (s < 0.15 || l < 0.08) return l >= 0.8 ? CLUB_HEARTS.white : CLUB_HEARTS.red;
  if (l > 0.92) return CLUB_HEARTS.white;
  if (h >= 15 && h < 45 && l < 0.35) return CLUB_HEARTS.brown;
  if (h < 15 || h >= 315) return CLUB_HEARTS.red;
  if (h < 40) return CLUB_HEARTS.orange;
  if (h < 70) return CLUB_HEARTS.yellow;
  if (h < 180) return CLUB_HEARTS.green;
  if (h < 250) return CLUB_HEARTS.blue;
  return CLUB_HEARTS.purple;
}

/**
 * Reactions in a group for the signed-in member, from
 * `chat_group_reaction_status`: 'on' (they can react), 'read_only' (they see
 * reactions but can't react), 'under_18' (off here, because a member under 18
 * is in the group) or 'off'.
 */
export type ReactionStatus = 'on' | 'read_only' | 'under_18' | 'off';

/** One reaction's count on one post, from `chat_group_reactions`. */
export type ReactionCountRow = {
  message_id: string;
  reaction: string;
  reaction_count: number;
  mine: boolean;
};

/** One person's reaction to a post, from `chat_post_reactions`. */
export type ReactionPerson = {
  reaction: string;
  full_name: string;
  mine: boolean;
  /** One of the signed-in parent's own children. */
  child: boolean;
};

/** A post's reactions, most first, as chips under it. */
export type PostReactions = { key: ReactionKey; emoji: string; count: number; mine: boolean }[];

/** Groups the counts by post, leaving out any reaction this version doesn't know. */
export function reactionsByPost(
  rows: ReactionCountRow[],
  club: ClubReaction = null,
): Map<string, PostReactions> {
  const order = reactionChoices(club).map((r) => r.key);
  const byPost = new Map<string, PostReactions>();
  for (const row of rows) {
    const known = reactionOf(row.reaction, club);
    if (!known || row.reaction_count < 1) continue;
    const list = byPost.get(row.message_id) ?? [];
    list.push({ key: known.key, emoji: known.emoji, count: row.reaction_count, mine: row.mine });
    byPost.set(row.message_id, list);
  }
  for (const list of byPost.values()) {
    list.sort(
      (a, b) =>
        b.count - a.count || order.indexOf(a.key) - order.indexOf(b.key),
    );
  }
  return byPost;
}

/** The member's own reaction to a post, if any. */
export function myReaction(list: PostReactions | undefined): ReactionKey | null {
  return list?.find((r) => r.mine)?.key ?? null;
}

/** What picking a reaction saves: the same one again takes it away. */
export function nextReaction(current: ReactionKey | null, picked: ReactionKey): ReactionKey | null {
  return current === picked ? null : picked;
}

/**
 * The counts as they'll be once a reaction is saved, so the chip moves at
 * once: the member's old reaction drops by one, their new one rises by one.
 */
export function withMyReaction(
  list: PostReactions | undefined,
  next: ReactionKey | null,
  club: ClubReaction = null,
): PostReactions {
  const current = myReaction(list);
  const out = (list ?? [])
    .map((r) => (r.key === current ? { ...r, count: r.count - 1, mine: false } : { ...r }))
    .filter((r) => r.count > 0);
  if (next) {
    const found = out.find((r) => r.key === next);
    if (found) {
      found.count += 1;
      found.mine = true;
    } else {
      const known = reactionOf(next, club);
      if (known) out.push({ key: next, emoji: known.emoji, count: 1, mine: true });
    }
  }
  return out;
}

/** A chip's name for screen readers, such as "Heart, 3, including yours". */
export function chipLabel(r: { key: ReactionKey; count: number; mine: boolean }) {
  const name = r.key === 'club' ? 'Club reaction' : (reactionOf(r.key)?.label ?? r.key);
  return `${name}, ${r.count}${r.mine ? ', including yours' : ''}`;
}

/** The note in "About this group" when reactions don't work for the member here. */
export function reactionStatusNote(status: ReactionStatus | null): string | null {
  switch (status) {
    case 'under_18':
      return 'Reactions are off in this group because a member under 18 is in it.';
    case 'read_only':
      return 'You can see reactions here but not add your own.';
    default:
      return null;
  }
}

/** How to react, under "About this group". */
export const HOW_TO_REACT = 'To react to a post, press and hold it.';

/** The Reactions switch in Club setup > Chat groups. */
export const REACTIONS_DETAIL =
  'Members react to posts with one of seven emoji: 👍 👎 ❤️ 😂 😮 👏 🔥, plus the club’s own if you choose one. The heart is the coloured heart nearest the club’s Hero colour, or red. One each per post, no written replies. Turning it off hides reactions and deletes none.';

/** The club reaction picker in Club setup > Chat groups. */
export const CLUB_REACTION_DETAIL =
  'An extra reaction of the club’s own, shown first, such as a lightning bolt for a club called Thunder.';

/** The switch that leaves reactions out of groups with under 18s. */
export const REACTIONS_UNDER_18_DETAIL =
  'No reactions at all in a group with a member under 18 in it. Parents and guardians don’t count as under 18. Turned off, members under 18 react only in their own squad’s or team’s groups while a coach is in them, see counts but never who reacted, and their parents see their reactions.';

/** Who reacted with what, for a post's own page: "You", or a name, with the reaction. */
export function reactionPeopleLines(
  people: ReactionPerson[],
  club: ClubReaction = null,
): { who: string; key: ReactionKey; emoji: string }[] {
  return people.flatMap((p) => {
    const known = reactionOf(p.reaction, club);
    if (!known) return [];
    const who = p.mine ? 'You' : `${p.full_name}${p.child ? ' (your child)' : ''}`;
    return [{ who, key: known.key, emoji: known.emoji }];
  });
}
