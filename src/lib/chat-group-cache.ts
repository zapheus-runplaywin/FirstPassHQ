/**
 * What the app already knows about the member's chat groups, so a group opens
 * at the tap instead of after the database answers (MSG-24; Matt, 21 December
 * 2026: "Opening a group chat can take 0.5-2 seconds … 2 seconds is too much.
 * Even on empty group chats with very few people in them").
 *
 * The Inbox leaves each group's row, look and mute here as it loads, and an
 * open group leaves its latest posts, members and whether reactions and files
 * work there. Opening a group shows what is here at once, then asks the
 * database as before and puts its answer in place: nothing here is ever
 * trusted over the database, only shown until it answers.
 *
 * It lives in memory only, for one signed-in member: asking for another
 * member's groups forgets everything first, and nothing is written to the
 * phone.
 */
import type { GroupLook } from "@/lib/chat-group-icons";
import type { ChatFile, ChatFileStatus } from "@/lib/chat-files";
import type { ClubReaction, PostReactions, ReactionStatus } from "@/lib/chat-reactions";
import type { ChatGroup, ChatGroupMember, ChatPost } from "@/lib/chat-groups";

// Types only: this file loads nothing else, so the test set-up can empty it
// (jest.after-env.ts).

/** Posts kept for each group: one page, as `chat_group_posts` gives (POSTS_PAGE). */
const KEEP_POSTS = 50;

export type SeenGroup = {
  group?: ChatGroup;
  look?: GroupLook;
  muted?: boolean;
  /** The latest posts, newest first, at most one page. */
  posts?: ChatPost[];
  members?: ChatGroupMember[];
  reactionStatus?: ReactionStatus;
  clubReaction?: ClubReaction;
  reactions?: ReadonlyMap<string, PostReactions>;
  fileStatus?: ChatFileStatus;
  files?: ReadonlyMap<string, ChatFile[]>;
};

let owner: string | null = null;
const seen = new Map<string, SeenGroup>();

/** The memory for one member, forgetting another member's first. */
function forMember(memberId: string): Map<string, SeenGroup> {
  if (owner !== memberId) {
    owner = memberId;
    seen.clear();
  }
  return seen;
}

/** Keeps what was learnt about one group, beside what is already known. */
export function rememberGroup(
  memberId: string | null | undefined,
  groupId: string,
  part: SeenGroup,
): void {
  if (!memberId) return;
  const groups = forMember(memberId);
  const next = { ...groups.get(groupId), ...part };
  if (part.posts) next.posts = part.posts.slice(0, KEEP_POSTS);
  groups.set(groupId, next);
}

/**
 * The Inbox's list: each group's row, look and mute. A group no longer in
 * the list is forgotten, so it can't open from memory.
 */
export function rememberGroups(
  memberId: string | null | undefined,
  list: readonly ChatGroup[],
  looks?: ReadonlyMap<string, GroupLook>,
  muted?: ReadonlySet<string>,
): void {
  if (!memberId) return;
  const groups = forMember(memberId);
  const listed = new Set(list.map((g) => g.id));
  for (const id of [...groups.keys()]) if (!listed.has(id)) groups.delete(id);
  for (const group of list) {
    rememberGroup(memberId, group.id, {
      group,
      ...(looks?.has(group.id) ? { look: looks.get(group.id) } : {}),
      ...(muted ? { muted: muted.has(group.id) } : {}),
    });
  }
}

/** What is known about a group for this member, if anything. */
export function recallGroup(
  memberId: string | null | undefined,
  groupId: string,
): SeenGroup | undefined {
  if (!memberId || owner !== memberId) return undefined;
  return seen.get(groupId);
}

/** Forgets one group, when the member can no longer see it. */
export function forgetGroup(groupId: string): void {
  seen.delete(groupId);
}

/** Forgets everything (signing out, and between tests). */
export function forgetChatGroups(): void {
  owner = null;
  seen.clear();
}
