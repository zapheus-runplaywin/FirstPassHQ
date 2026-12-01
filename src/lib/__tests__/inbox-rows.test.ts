/**
 * The Inbox and Archived lists as one list of messages and chat groups
 * (src/lib/inbox-rows.ts): newest first, what counts as unread, the All /
 * Messages / Groups chips, the Unread and To answer filters, and search.
 */
import type { ChatGroup } from '@/lib/chat-groups';
import {
  filterRows,
  inboxRows,
  isPinned,
  inboxUnread,
  rowNeedsAnswer,
  rowTitle,
  rowUnread,
} from '@/lib/inbox-rows';
import type { InboxMessage, Message } from '@/lib/types';

const MESSAGE: Message = {
  id: 'm1',
  sender_id: 'coach',
  sender_name: 'Casey Coach',
  body: 'Training moves to the north oval',
  audience: 'club',
  audience_role: null,
  audience_label: null,
  created_at: '2026-11-20T00:00:00Z',
};

function copy(id: string, at: string, extra: Partial<InboxMessage> = {}, message: Partial<Message> = {}): InboxMessage {
  return {
    read_at: null,
    unread: false,
    for_children: null,
    for_child_names: null,
    message: { ...MESSAGE, id, created_at: at, ...message },
    ...extra,
  };
}

function group(id: string, at: string | null, extra: Partial<ChatGroup> = {}): ChatGroup {
  return {
    id,
    kind: 'custom',
    name: id,
    team_id: null,
    is_member: true,
    can_post: true,
    read_only_reason: null,
    can_remove: false,
    member_count: 3,
    hidden: false,
    unread_count: 0,
    last_post_at: at,
    last_post: at ? 'Bibs are in the shed' : null,
    last_sender: at ? 'Emery Manager' : null,
    ...extra,
  };
}

const keys = (rows: { key: string }[]) => rows.map((r) => r.key);

describe('inboxRows', () => {
  it('puts messages and groups together, newest first', () => {
    const rows = inboxRows(
      [copy('old', '2026-11-20T00:00:00Z'), copy('new', '2026-11-22T00:00:00Z')],
      [group('Staff', '2026-11-21T00:00:00Z')],
    );
    expect(keys(rows)).toEqual(['m:new', 'g:Staff', 'm:old']);
  });

  it('puts groups with no posts yet last, by name', () => {
    const rows = inboxRows(
      [copy('m', '2026-11-20T00:00:00Z')],
      [group('Zebras', null), group('Admins', null), group('Staff', '2026-11-19T00:00:00Z')],
    );
    expect(keys(rows)).toEqual(['m:m', 'g:Staff', 'g:Admins', 'g:Zebras']);
  });

  it('marks the groups the member muted', () => {
    const rows = inboxRows([], [group('a', null), group('b', null)], { muted: new Set(['b']) });
    expect(rows.map((r) => r.type === 'group' && r.muted)).toEqual([false, true]);
  });

  it('names a row by its group, its sender, or the club', () => {
    const rows = inboxRows(
      [copy('m', '2026-11-20T00:00:00Z'), copy('club', '2026-11-19T00:00:00Z', {}, { sender_name: null })],
      [group('Staff', '2026-11-21T00:00:00Z')],
    );
    expect(rows.map(rowTitle)).toEqual(['Staff', 'Casey Coach', 'Club']);
  });
});

describe('pinned groups and what was sent', () => {
  const sent = {
    id: 's1',
    body: 'Bring a water bottle',
    audience: 'group' as const,
    audience_role: null,
    audience_label: 'Open A',
    created_at: '2026-11-21T12:00:00Z',
    recipient_count: 12,
    read_count: 9,
  };

  it('puts pinned groups first, in the order they were pinned, however old', () => {
    const rows = inboxRows(
      [copy('m', '2026-11-25T00:00:00Z')],
      [group('old', '2026-11-01T00:00:00Z'), group('empty', null), group('new', '2026-11-24T00:00:00Z')],
      { pinned: ['empty', 'old'] },
    );
    expect(keys(rows)).toEqual(['g:empty', 'g:old', 'm:m', 'g:new']);
    expect(rows.filter(isPinned).length).toBe(2);
  });

  it('puts what the member sent among the rest, by date, as never unread', () => {
    const rows = inboxRows(
      [copy('m', '2026-11-22T00:00:00Z')],
      [group('g', '2026-11-20T00:00:00Z')],
      { sent: [sent] },
    );
    expect(keys(rows)).toEqual(['m:m', 's:s1', 'g:g']);
    expect(rowTitle(rows[1])).toBe('You');
    expect(rowUnread(rows[1])).toBe(0);
    expect(rowNeedsAnswer(rows[1])).toBe(false);
  });

  it('shows what was sent only under All and Sent, and finds it by its words or who it went to', () => {
    const rows = inboxRows([copy('m', '2026-11-22T00:00:00Z')], [], { sent: [sent] });
    expect(keys(filterRows(rows, 'sent', 'all'))).toEqual(['s:s1']);
    expect(keys(filterRows(rows, 'messages', 'all'))).toEqual(['m:m']);
    expect(keys(filterRows(rows, 'all', 'unread'))).toEqual([]);
    expect(keys(filterRows(rows, 'all', 'all', 'water'))).toEqual(['s:s1']);
    expect(keys(filterRows(rows, 'all', 'all', 'open a'))).toEqual(['s:s1']);
  });
});

describe('unread', () => {
  it('counts a message once and a group by its unread posts', () => {
    const [m, g] = inboxRows(
      [copy('m', '2026-11-22T00:00:00Z', { unread: true })],
      [group('g', '2026-11-21T00:00:00Z', { unread_count: 4 })],
    );
    expect(rowUnread(m)).toBe(1);
    expect(rowUnread(g)).toBe(4);
  });

  it('adds up the Inbox, leaving out archived groups, whose posts arrive read', () => {
    expect(
      inboxUnread(
        [copy('a', '2026-11-22T00:00:00Z', { unread: true }), copy('b', '2026-11-22T00:00:00Z')],
        [
          group('shown', null, { unread_count: 3 }),
          group('archived', null, { hidden: true, unread_count: 9 }),
        ],
      ),
    ).toBe(4);
  });

  it('still counts a muted group’s posts: muting stops only notifications', () => {
    const [g] = inboxRows([], [group('g', null, { unread_count: 2 })], { muted: new Set(['g']) });
    expect(rowUnread(g)).toBe(2);
  });
});

describe('filterRows', () => {
  const question = copy('q', '2026-11-23T00:00:00Z', { unread: false, answer: null }, {
    answer_options: ['Yes', 'No'],
  } as Partial<Message>);
  const rows = inboxRows(
    [copy('m', '2026-11-22T00:00:00Z', { unread: true }), question],
    [
      group('Staff', '2026-11-21T00:00:00Z', { unread_count: 2 }),
      group('Managers', '2026-11-20T00:00:00Z'),
    ],
  );

  it('shows everything under All', () => {
    expect(keys(filterRows(rows, 'all', 'all'))).toEqual(['m:q', 'm:m', 'g:Staff', 'g:Managers']);
  });

  it('shows only messages under Messages, and only groups under Groups', () => {
    expect(keys(filterRows(rows, 'messages', 'all'))).toEqual(['m:q', 'm:m']);
    expect(keys(filterRows(rows, 'groups', 'all'))).toEqual(['g:Staff', 'g:Managers']);
  });

  it('shows unread messages and groups with unread posts under Unread', () => {
    expect(keys(filterRows(rows, 'all', 'unread'))).toEqual(['m:m', 'g:Staff']);
    expect(keys(filterRows(rows, 'groups', 'unread'))).toEqual(['g:Staff']);
  });

  it('shows only questions to answer under To answer: a group never asks one', () => {
    expect(rowNeedsAnswer(rows[0])).toBe(true);
    expect(keys(filterRows(rows, 'all', 'toAnswer'))).toEqual(['m:q']);
    expect(keys(filterRows(rows, 'groups', 'toAnswer'))).toEqual([]);
  });

  it('finds a group by its name, its latest post or who wrote it', () => {
    expect(keys(filterRows(rows, 'all', 'all', 'managers'))).toEqual(['g:Managers']);
    expect(keys(filterRows(rows, 'all', 'all', 'shed'))).toEqual(['g:Staff', 'g:Managers']);
    expect(keys(filterRows(rows, 'groups', 'all', 'emery staff'))).toEqual(['g:Staff']);
  });

  it('finds a message by its words or sender, as before', () => {
    expect(keys(filterRows(rows, 'all', 'all', 'north oval'))).toEqual(['m:q', 'm:m']);
    expect(keys(filterRows(rows, 'all', 'all', 'zebra'))).toEqual([]);
  });
});
