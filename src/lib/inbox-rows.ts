/**
 * The Inbox and Archived lists as one list of rows: the member's messages and
 * their chat groups together, newest first (Matt, 1 December 2026: "Do the
 * group messages need to be outside of the inbox?"). A group sits where its
 * latest post falls; a group with no posts yet goes last.
 *
 * Everything here sorts and sifts what the member already has on their phone.
 * Nothing reads anything new, so nobody finds a message or a group they
 * couldn't already open.
 */
import type { ChatGroup } from '@/lib/chat-groups';
import { isUnread } from '@/lib/inbox';
import { inboxSearchTexts, matchesSearch, needsAnswer, type InboxFilter } from '@/lib/message-list';
import type { InboxMessage } from '@/lib/types';

export type InboxRow =
  | { type: 'message'; key: string; at: string; copy: InboxMessage }
  | { type: 'group'; key: string; at: string | null; group: ChatGroup; muted: boolean };

/** What the All / Messages / Groups chips show. */
export type InboxKind = 'all' | 'messages' | 'groups';

export function messageRow(copy: InboxMessage): InboxRow {
  return { type: 'message', key: `m:${copy.message.id}`, at: copy.message.created_at, copy };
}

export function groupRow(group: ChatGroup, muted: ReadonlySet<string>): InboxRow {
  return {
    type: 'group',
    key: `g:${group.id}`,
    at: group.last_post_at,
    group,
    muted: muted.has(group.id),
  };
}

/**
 * Messages and groups in one list, newest first. Groups with no posts yet
 * come last, by name.
 */
export function inboxRows(
  messages: InboxMessage[],
  groups: ChatGroup[],
  muted: ReadonlySet<string> = new Set(),
): InboxRow[] {
  const rows = [...messages.map(messageRow), ...groups.map((g) => groupRow(g, muted))];
  return rows.sort((a, b) => {
    if (a.at && b.at) return b.at.localeCompare(a.at);
    if (a.at) return -1;
    if (b.at) return 1;
    return rowTitle(a).localeCompare(rowTitle(b));
  });
}

/** The name a row is known by: the group's name, or who sent the message. */
export function rowTitle(row: InboxRow) {
  return row.type === 'group' ? row.group.name : (row.copy.message.sender_name ?? 'Club');
}

/** How many unread things a row holds: a message's one, or a group's posts. */
export function rowUnread(row: InboxRow) {
  if (row.type === 'group') return row.group.unread_count;
  return isUnread(row.copy) ? 1 : 0;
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
  return row.type === 'group'
    ? [row.group.name, row.group.last_post, row.group.last_sender]
    : inboxSearchTexts(row.copy);
}

/** The rows the chips and the search box leave showing. */
export function filterRows(rows: InboxRow[], kind: InboxKind, filter: InboxFilter, query = '') {
  return rows.filter(
    (row) =>
      (kind === 'all' || (kind === 'groups') === (row.type === 'group')) &&
      (filter === 'unread'
        ? rowUnread(row) > 0
        : filter === 'toAnswer'
          ? rowNeedsAnswer(row)
          : true) &&
      matchesSearch(rowSearchTexts(row), query),
  );
}
