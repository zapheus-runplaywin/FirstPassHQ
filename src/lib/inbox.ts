/**
 * The member's own inbox: what shows as unread, what "Mark all read" changes,
 * and how archiving moves a message between Inbox and Archived. The database
 * keeps the same rules in message_recipients (`unread` in
 * supabase/migrations/20261120600000_message_read_controls.sql and
 * `archived_at` in 20261121100000_message_archive_and_access.sql).
 *
 * Nothing is ever deleted. Archiving moves only the member's own copy: the
 * sender, the other recipients and parents' copies are untouched. A sender
 * archives what they sent in their own Inbox only (message_sender_archived,
 * 20261201400000_sender_message_archive.sql).
 */
import type { InboxMessage, Message, SentMessage } from '@/lib/types';

/**
 * The note on a group post a coach hid, for the few who still see it. Others
 * in the group, and their parents, no longer get it at all.
 */
export function hiddenNote(message: Pick<Message, 'removed_at' | 'removed_by_name'>) {
  return message.removed_at
    ? `Hidden from the group by ${message.removed_by_name ?? 'a coach'}. Only its author, the group’s coaches and the author’s parents see it.`
    : null;
}

/**
 * The boxes across the top of Messages: Inbox (messages, chat groups and what
 * the member sent, together) and Archived. Chat groups and Sent used to have
 * boxes of their own (Matt, 1 December 2026: "Do the group messages need to
 * be outside of the inbox?", then "2 and 3 are also good ideas").
 */
export type MessageBox = 'inbox' | 'archived';

export function messageBoxes(inboxUnread = 0): { value: MessageBox; label: string; count?: number }[] {
  return [
    { value: 'inbox', label: 'Inbox', count: inboxUnread },
    { value: 'archived', label: 'Archived' },
  ];
}

/**
 * Whether a message shows as unread in the member's own inbox. "Mark all
 * read" and "Mark as unread" change this without touching `read_at`, which is
 * the sender's read receipt and only ever means the member opened it.
 */
export function isUnread(copy: Pick<InboxMessage, 'read_at' | 'unread'>) {
  return copy.unread ?? !copy.read_at;
}

export function isArchived(copy: Pick<InboxMessage, 'archived_at'>) {
  return !!copy.archived_at;
}

/** The inbox after "Mark all read": every message read, receipts untouched. */
export function markedAllRead(messages: InboxMessage[]) {
  return messages.map((m) => (isUnread(m) ? { ...m, unread: false } : m));
}

/**
 * The member's copy once archived: out of the inbox and no longer unread.
 * The sender's receipt (`read_at`) doesn't change, as with "Mark all read".
 */
export function archivedCopy(copy: InboxMessage, now = new Date()): InboxMessage {
  return {
    ...copy,
    archived_at: copy.archived_at ?? now.toISOString(),
    unread: false,
  };
}

/** The member's copy moved back to the inbox. It stays read. */
export function movedToInbox(copy: InboxMessage): InboxMessage {
  return { ...copy, archived_at: null };
}

/**
 * Moves one message from one list to the other, as the screen shows it
 * before the database answers. `from` loses the message; `to` gains it in
 * date order, newest first.
 */
export function moveBetween(
  from: InboxMessage[],
  to: InboxMessage[],
  messageId: string,
  change: (copy: InboxMessage) => InboxMessage,
): { from: InboxMessage[]; to: InboxMessage[] } {
  const copy = from.find((m) => m.message.id === messageId);
  if (!copy) return { from, to };
  const moved = change(copy);
  const next = [...to.filter((m) => m.message.id !== messageId), moved].sort((a, b) =>
    b.message.created_at.localeCompare(a.message.created_at),
  );
  return { from: from.filter((m) => m.message.id !== messageId), to: next };
}

/**
 * A message the member sent, once they archive it. Only their own Inbox
 * changes: everyone who got it keeps their copy, answers and receipts.
 */
export function archivedSent(sent: SentMessage, now = new Date()): SentMessage {
  return { ...sent, archived_at: sent.archived_at ?? now.toISOString() };
}

/** A message the member sent, moved back to their Inbox. */
export function sentMovedToInbox(sent: SentMessage): SentMessage {
  return { ...sent, archived_at: null };
}

/**
 * Moves one message the member sent between their Inbox and Archived, as
 * `moveBetween` does for messages they got.
 */
export function moveSent(
  from: SentMessage[],
  to: SentMessage[],
  messageId: string,
  change: (sent: SentMessage) => SentMessage,
): { from: SentMessage[]; to: SentMessage[] } {
  const sent = from.find((m) => m.id === messageId);
  if (!sent) return { from, to };
  const next = [...to.filter((m) => m.id !== messageId), change(sent)].sort((a, b) =>
    b.created_at.localeCompare(a.created_at),
  );
  return { from: from.filter((m) => m.id !== messageId), to: next };
}

/** How wide each button behind a swiped row is, in points. */
export const SWIPE_BUTTON_WIDTH = 80;

/** How much further than its buttons a row is swiped before letting go does the last one. */
export const FULL_SWIPE_EXTRA = 96;

/**
 * Where a row swiped left settles when let go, as in WhatsApp and Mail:
 * - `full`: swiped well past its buttons, so the last one (Archive) happens;
 * - `open`: past half its buttons, or flicked left, so they stay showing;
 * - `closed`: back where it was, or flicked right.
 * `offset` is how far it is from rest (negative is left) and `vx` how fast it
 * was moving, in points per millisecond.
 */
export function swipeSettle(offset: number, vx: number, buttons: number): 'full' | 'open' | 'closed' {
  const width = buttons * SWIPE_BUTTON_WIDTH;
  if (buttons > 0 && offset <= -(width + FULL_SWIPE_EXTRA)) return 'full';
  if (vx > 0.5) return 'closed';
  if (buttons > 0 && (offset < -width / 2 || vx < -0.5)) return 'open';
  return 'closed';
}
