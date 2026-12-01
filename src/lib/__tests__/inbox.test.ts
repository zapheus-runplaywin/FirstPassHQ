/**
 * The messages inbox (src/lib/inbox.ts): what counts as unread, what Mark all
 * read changes, and how archiving moves a message between Inbox and Archived.
 * The sender's read receipt (`read_at`) is never changed by any of them, and
 * nothing is ever deleted.
 */
import {
  archivedCopy,
  archivedSent,
  isArchived,
  isUnread,
  markedAllRead,
  messageBoxes,
  moveBetween,
  movedToInbox,
  moveSent,
  sentMovedToInbox,
  FULL_SWIPE_EXTRA,
  SWIPE_BUTTON_WIDTH,
  swipeSettle,
} from '@/lib/inbox';
import type { InboxMessage, Message, SentMessage } from '@/lib/types';

const MESSAGE: Message = {
  id: 'm1',
  sender_id: 'coach',
  sender_name: 'Coach',
  body: 'Hello',
  audience: 'club',
  audience_role: null,
  audience_label: null,
  created_at: '2026-11-20T00:00:00Z',
};

function row(id: string, read_at: string | null, unread?: boolean): InboxMessage {
  return {
    read_at,
    unread,
    for_children: null,
    for_child_names: null,
    message: { ...MESSAGE, id },
  };
}

describe('isUnread', () => {
  it.each<[string, string | null, boolean | undefined, boolean]>([
    ['never opened', null, true, true],
    ['opened', '2026-11-20T01:00:00Z', false, false],
    ['opened, then marked unread', '2026-11-20T01:00:00Z', true, true],
    ['cleared with Mark all read, never opened', null, false, false],
    ['never opened, from before the unread column', null, undefined, true],
    ['opened, from before the unread column', '2026-11-20T01:00:00Z', undefined, false],
  ])('%s', (_l, readAt, unread, expected) => {
    expect(isUnread({ read_at: readAt, unread })).toBe(expected);
  });
});

describe('messageBoxes', () => {
  it('gives everyone Inbox and Archived: chat groups and Sent are in the Inbox', () => {
    expect(messageBoxes().map((b) => b.value)).toEqual(['inbox', 'archived']);
    expect(messageBoxes().map((b) => b.label)).toEqual(['Inbox', 'Archived']);
  });

  it('carries the Inbox’s unread count, and none for Archived', () => {
    const boxes = messageBoxes(5);
    expect(boxes.find((b) => b.value === 'inbox')?.count).toBe(5);
    expect(boxes.find((b) => b.value === 'archived')?.count).toBeUndefined();
  });
});

describe('archiving', () => {
  const now = new Date('2026-11-21T09:00:00Z');

  it('moves the copy to Archived and clears its dot', () => {
    const after = archivedCopy(row('a', null, true), now);
    expect(isArchived(after)).toBe(true);
    expect(after.archived_at).toBe('2026-11-21T09:00:00.000Z');
    expect(isUnread(after)).toBe(false);
  });

  it('never tells the sender it was read', () => {
    expect(archivedCopy(row('a', null, true), now).read_at).toBeNull();
    expect(archivedCopy(row('b', '2026-11-20T01:00:00Z', false), now).read_at).toBe(
      '2026-11-20T01:00:00Z',
    );
  });

  it('keeps the first archived time', () => {
    const once = archivedCopy(row('a', null, true), now);
    expect(archivedCopy(once, new Date('2026-11-22T00:00:00Z')).archived_at).toBe(once.archived_at);
  });

  it('moving back to the inbox keeps it read', () => {
    const back = movedToInbox(archivedCopy(row('a', null, true), now));
    expect(isArchived(back)).toBe(false);
    expect(isUnread(back)).toBe(false);
  });

  it('a copy from before archiving existed is in the inbox', () => {
    expect(isArchived(row('a', null))).toBe(false);
  });
});

describe('moveBetween', () => {
  const older = {
    ...row('old', null, true),
    message: { ...MESSAGE, id: 'old', created_at: '2026-11-18T00:00:00Z' },
  };
  const newer = {
    ...row('new', null, true),
    message: { ...MESSAGE, id: 'new', created_at: '2026-11-20T00:00:00Z' },
  };
  const middle = {
    ...row('mid', null, true),
    message: { ...MESSAGE, id: 'mid', created_at: '2026-11-19T00:00:00Z' },
  };

  it('takes the message out of one list and puts it in the other, newest first', () => {
    const { from, to } = moveBetween([middle], [newer, older], 'mid', (c) => archivedCopy(c));
    expect(from).toEqual([]);
    expect(to.map((m) => m.message.id)).toEqual(['new', 'mid', 'old']);
    expect(isArchived(to[1])).toBe(true);
  });

  it('leaves both lists alone when the message isn’t there', () => {
    const lists = { from: [older], to: [newer] };
    expect(moveBetween(lists.from, lists.to, 'missing', movedToInbox)).toEqual(lists);
  });

  it('never shows the same message twice', () => {
    const { to } = moveBetween([middle], [middle], 'mid', movedToInbox);
    expect(to).toHaveLength(1);
  });
});

// What the member sent moves between their own Inbox and Archived (Matt,
// 1 December 2026: "Allow author to archive"). Only the sender's lists change.
describe('moveSent', () => {
  const sent = (id: string, created_at: string): SentMessage => ({
    id,
    body: `Message ${id}`,
    audience: 'group',
    audience_role: null,
    audience_label: 'Sample Team',
    created_at,
    recipient_count: 12,
    read_count: 9,
  });
  const older = sent('old', '2026-11-18T00:00:00Z');
  const middle = sent('mid', '2026-11-19T00:00:00Z');
  const newer = sent('new', '2026-11-20T00:00:00Z');

  it('archives one, newest first, keeping its read count', () => {
    const now = new Date('2026-12-01T10:00:00Z');
    const { from, to } = moveSent([newer, middle], [older], 'mid', (m) => archivedSent(m, now));
    expect(from.map((m) => m.id)).toEqual(['new']);
    expect(to.map((m) => m.id)).toEqual(['mid', 'old']);
    expect(to[0]).toEqual({ ...middle, archived_at: '2026-12-01T10:00:00.000Z' });
  });

  it('keeps the first time it was archived', () => {
    const first = { ...middle, archived_at: '2026-11-25T00:00:00Z' };
    expect(archivedSent(first).archived_at).toBe('2026-11-25T00:00:00Z');
  });

  it('moves one back to the Inbox', () => {
    const archived = { ...middle, archived_at: '2026-11-25T00:00:00Z' };
    const { from, to } = moveSent([archived], [newer, older], 'mid', sentMovedToInbox);
    expect(from).toEqual([]);
    expect(to.map((m) => m.id)).toEqual(['new', 'mid', 'old']);
    expect(to[1].archived_at).toBeNull();
  });

  it('leaves both lists alone when the message isn’t there, and never shows one twice', () => {
    const lists = { from: [older], to: [newer] };
    expect(moveSent(lists.from, lists.to, 'missing', sentMovedToInbox)).toEqual(lists);
    expect(moveSent([middle], [middle], 'mid', sentMovedToInbox).to).toHaveLength(1);
  });
});

describe('swipeSettle', () => {
  const two = 2 * SWIPE_BUTTON_WIDTH;
  it.each<[string, number, number, 'full' | 'open' | 'closed']>([
    ['a short drag closes again', -20, 0, 'closed'],
    ['just under half its buttons closes', -two / 2 + 1, 0, 'closed'],
    ['past half its buttons stays open', -two / 2 - 1, 0, 'open'],
    ['all its buttons stays open', -two, 0, 'open'],
    ['a flick left opens, however short', -15, -0.8, 'open'],
    ['a flick right closes, even from open', -two, 0.8, 'closed'],
    ['just short of a full swipe stays open', -(two + FULL_SWIPE_EXTRA) + 1, 0, 'open'],
    ['a full swipe does the last button', -(two + FULL_SWIPE_EXTRA), 0, 'full'],
    ['further still does too', -600, 0, 'full'],
    ['a drag to the right closes', 40, 0, 'closed'],
  ])('%s', (_l, offset, vx, expected) => {
    expect(swipeSettle(offset, vx, 2)).toBe(expected);
  });

  it('works out a full swipe from how many buttons a row has', () => {
    expect(swipeSettle(-(SWIPE_BUTTON_WIDTH + FULL_SWIPE_EXTRA), 0, 1)).toBe('full');
    expect(swipeSettle(-(SWIPE_BUTTON_WIDTH + FULL_SWIPE_EXTRA), 0, 2)).toBe('open');
  });

  it('never opens a row with no buttons', () => {
    expect(swipeSettle(-600, -1, 0)).toBe('closed');
  });
});

describe('markedAllRead', () => {
  it('leaves nothing unread', () => {
    const after = markedAllRead([row('a', null, true), row('c', '2026-11-20T01:00:00Z', true)]);
    expect(after.filter(isUnread)).toEqual([]);
  });

  it('never invents a read time for a message that wasn’t opened', () => {
    const [after] = markedAllRead([row('a', null, true)]);
    expect(after.read_at).toBeNull();
  });

  it('keeps the first read time of an opened message', () => {
    const [after] = markedAllRead([row('c', '2026-11-20T01:00:00Z', true)]);
    expect(after.read_at).toBe('2026-11-20T01:00:00Z');
  });

  it('leaves read messages as they were', () => {
    const read = row('b', '2026-11-20T01:00:00Z', false);
    expect(markedAllRead([read])[0]).toBe(read);
  });
});
