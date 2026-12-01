/**
 * Reactions in chat groups: a member reacts to a post with one of six set
 * reactions, one per post. The database decides where they work and who may
 * react (supabase/migrations/20261201200000_chat_reactions.sql); these are the
 * words and sums the screens use.
 *
 * Two club switches, under Chat groups in Club features: reactions on (off
 * until an admin turns it on), and whether to leave them out of groups with a
 * member under 18 (left out until an admin chooses otherwise). Parents and
 * guardians are adults and never count as a child in a group. Members under
 * 18 react only where they may post, see counts but never who reacted, and
 * their parents see the child's reactions on their own copy of the post.
 */

export type ReactionKey = 'thumbs_up' | 'heart' | 'laugh' | 'wow' | 'clap' | 'fire';

/** The six reactions, in the order the bar shows them. */
export const REACTIONS: { key: ReactionKey; emoji: string; label: string }[] = [
  { key: 'thumbs_up', emoji: '👍', label: 'Thumbs up' },
  { key: 'heart', emoji: '❤️', label: 'Heart' },
  { key: 'laugh', emoji: '😂', label: 'Laugh' },
  { key: 'wow', emoji: '😮', label: 'Wow' },
  { key: 'clap', emoji: '👏', label: 'Clap' },
  { key: 'fire', emoji: '🔥', label: 'Fire' },
];

const BY_KEY = new Map(REACTIONS.map((r) => [r.key, r]));

/** A reaction's emoji and name, or undefined for one this version doesn't know. */
export function reactionOf(key: string) {
  return BY_KEY.get(key as ReactionKey);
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
export function reactionsByPost(rows: ReactionCountRow[]): Map<string, PostReactions> {
  const byPost = new Map<string, PostReactions>();
  for (const row of rows) {
    const known = reactionOf(row.reaction);
    if (!known || row.reaction_count < 1) continue;
    const list = byPost.get(row.message_id) ?? [];
    list.push({ key: known.key, emoji: known.emoji, count: row.reaction_count, mine: row.mine });
    byPost.set(row.message_id, list);
  }
  for (const list of byPost.values()) {
    list.sort(
      (a, b) =>
        b.count - a.count ||
        REACTIONS.findIndex((r) => r.key === a.key) - REACTIONS.findIndex((r) => r.key === b.key),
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
export function withMyReaction(list: PostReactions | undefined, next: ReactionKey | null): PostReactions {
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
      out.push({ key: next, emoji: reactionOf(next)!.emoji, count: 1, mine: true });
    }
  }
  return out;
}

/** A chip's name for screen readers, such as "Heart, 3, including yours". */
export function chipLabel(r: { key: ReactionKey; count: number; mine: boolean }) {
  const name = reactionOf(r.key)?.label ?? r.key;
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

/** The Reactions switch in Club features. */
export const REACTIONS_DETAIL =
  'Members react to posts with one of six emoji: 👍 ❤️ 😂 😮 👏 🔥. One each per post, no written replies. Turning it off hides reactions and deletes none.';

/** The switch that leaves reactions out of groups with under 18s. */
export const REACTIONS_UNDER_18_DETAIL =
  'No reactions at all in a group with a member under 18 in it. Parents and guardians don’t count as under 18. Turned off, members under 18 react only in their own squad’s or team’s groups while a coach is in them, see counts but never who reacted, and their parents see their reactions.';

/** "Jordan reacted ❤️" lines on a post's own page. */
export function reactionPeopleLines(people: ReactionPerson[]): string[] {
  return people
    .filter((p) => reactionOf(p.reaction))
    .map((p) => {
      const emoji = reactionOf(p.reaction)!.emoji;
      if (p.mine) return `You ${emoji}`;
      return `${p.full_name}${p.child ? ' (your child)' : ''} ${emoji}`;
    });
}
