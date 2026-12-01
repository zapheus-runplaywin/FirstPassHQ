/**
 * The Inbox and Archived lists as one list of rows: the member's messages,
 * their chat groups and the messages they sent, together, newest first (Matt,
 * 1 December 2026: "Do the group messages need to be outside of the inbox?",
 * then "2 and 3 are also good ideas"). Groups the member pinned come first. A
 * group sits where its latest post falls; a group with no posts yet goes last.
 *
 * Everything here sorts and sifts what the member already has on their phone.
 * Nothing reads anything new, so nobody finds a message or a group they
 * couldn't already open.
 */
import type { ChatGroup } from '@/lib/chat-groups';
import { isUnread } from '@/lib/inbox';
import {
  inboxSearchTexts,
  matchesSearch,
  needsAnswer,
  sentSearchTexts,
  type InboxFilter,
} from '@/lib/message-list';
import type { InboxMessage, SentMessage } from '@/lib/types';

export type InboxRow =
  | { type: 'message'; key: string; at: string; copy: InboxMessage }
  | {
      type: 'group';
      key: string;
      at: string | null;
      group: ChatGroup;
      muted: boolean;
      pinned: boolean;
    }
  | { type: 'sent'; key: string; at: string; sent: SentMessage };

/** What the All / Messages / Groups / Sent chips show. */
export type InboxKind = 'all' | 'messages' | 'groups' | 'sent';

/** The member's own choices about their groups, and what they sent. */
export type InboxExtras = {
  muted?: ReadonlySet<string>;
  /** Pinned groups' ids, first pinned first. */
  pinned?: readonly string[];
  sent?: SentMessage[];
};

export function messageRow(copy: InboxMessage): InboxRow {
  return { type: 'message', key: `m:${copy.message.id}`, at: copy.message.created_at, copy };
}

export function groupRow(
  group: ChatGroup,
  muted: ReadonlySet<string> = new Set(),
  pinned: readonly string[] = [],
): InboxRow {
  return {
    type: 'group',
    key: `g:${group.id}`,
    at: group.last_post_at,
    group,
    muted: muted.has(group.id),
    pinned: pinned.includes(group.id),
  };
}

export function sentRow(sent: SentMessage): InboxRow {
  return { type: 'sent', key: `s:${sent.id}`, at: sent.created_at, sent };
}

/** Whether a row is a group the member pinned to the top. */
export function isPinned(row: InboxRow) {
  return row.type === 'group' && row.pinned;
}

/**
 * Messages, groups and what the member sent in one list: pinned groups
 * first, in the order they were pinned, then the rest newest first. Groups
 * with no posts yet come last, by name.
 */
export function inboxRows(
  messages: InboxMessage[],
  groups: ChatGroup[],
  { muted = new Set(), pinned = [], sent = [] }: InboxExtras = {},
): InboxRow[] {
  const rows = [
    ...messages.map(messageRow),
    ...groups.map((g) => groupRow(g, muted, pinned)),
    ...sent.map(sentRow),
  ];
  const pinOrder = (row: InboxRow) => (row.type === 'group' ? pinned.indexOf(row.group.id) : -1);
  return rows.sort((a, b) => {
    const [pa, pb] = [pinOrder(a), pinOrder(b)];
    if (pa >= 0 || pb >= 0) {
      if (pa < 0) return 1;
      if (pb < 0) return -1;
      return pa - pb;
    }
    if (a.at && b.at) return b.at.localeCompare(a.at);
    if (a.at) return -1;
    if (b.at) return 1;
    return rowTitle(a).localeCompare(rowTitle(b));
  });
}

/** The name a row is known by: the group's name, who sent the message, or "You". */
export function rowTitle(row: InboxRow) {
  if (row.type === 'group') return row.group.name;
  if (row.type === 'sent') return 'You';
  return row.copy.message.sender_name ?? 'Club';
}

/** How many unread things a row holds: a message's one, or a group's posts. What the member sent is never unread. */
export function rowUnread(row: InboxRow) {
  if (row.type === 'group') return row.group.unread_count;
  if (row.type === 'sent') return 0;
  return isUnread(row.copy) ? 1 : 0;
}

/** Which chip a row belongs under. */
export function rowKind(row: InboxRow): Exclude<InboxKind, 'all'> {
  return row.type === 'group' ? 'groups' : row.type === 'sent' ? 'sent' : 'messages';
}

/** Unread across the Inbox: unread messages, and unread posts in groups not archived. */
export function inboxUnread(messages: InboxMessage[], groups: ChatGroup[]) {
  return (
    messages.filter(isUnread).length +
    groups.filter((g) => !g.hidden).reduce((sum, g) => sum + g.unread_count, 0)
  );
}

/** Whether the row asks the member a question they haven't answered. Groups never do. */
export function rowNeedsAnswer(row: InboxRow) {
  return row.type === 'message' && needsAnswer(row.copy);
}

/** What the search box looks through on a row. */
export function rowSearchTexts(row: InboxRow) {
  if (row.type === 'group') return [row.group.name, row.group.last_post, row.group.last_sender];
  if (row.type === 'sent') return ['You', ...sentSearchTexts(row.sent)];
  return inboxSearchTexts(row.copy);
}

/** The rows the chips and the search box leave showing. */
export function filterRows(rows: InboxRow[], kind: InboxKind, filter: InboxFilter, query = '') {
  return rows.filter(
    (row) =>
      (kind === 'all' || rowKind(row) === kind) &&
      (filter === 'unread'
        ? rowUnread(row) > 0
        : filter === 'toAnswer'
          ? rowNeedsAnswer(row)
          : true) &&
      matchesSearch(rowSearchTexts(row), query),
  );
}
