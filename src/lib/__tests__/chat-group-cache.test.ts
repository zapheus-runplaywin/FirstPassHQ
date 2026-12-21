import {
  forgetChatGroups,
  forgetGroup,
  recallGroup,
  rememberGroup,
  rememberGroups,
} from '@/lib/chat-group-cache';
import type { ChatGroup, ChatPost } from '@/lib/chat-groups';

// MSG-24: what the app remembers so a group opens at the tap.
function group(id: string, extra: Partial<ChatGroup> = {}): ChatGroup {
  return {
    id, kind: 'custom', name: `Group ${id}`, team_id: null, is_member: true, can_post: true,
    read_only_reason: null, can_remove: false, member_count: 3, hidden: false, unread_count: 0,
    last_post_at: null, last_post: null, last_sender: null, ...extra,
  };
}
function post(n: number): ChatPost {
  return {
    id: `p${n}`, sender_id: 'a', sender_name: 'A', body: `Post ${n}`, created_at: '2026-12-21T00:00:00Z',
    mine: false, body_removed: false, removed_by_name: null, read_count: null,
  } as ChatPost;
}

afterEach(forgetChatGroups);

describe('chat group memory', () => {
  it('remembers the Inbox’s groups with their looks and mutes', () => {
    rememberGroups('me', [group('g1'), group('g2')], new Map([['g1', { icon: 'flag', colour: 'teal', inverted: false }]]), new Set(['g2']));
    expect(recallGroup('me', 'g1')).toMatchObject({ group: { id: 'g1' }, look: { icon: 'flag' }, muted: false });
    expect(recallGroup('me', 'g2')).toMatchObject({ group: { id: 'g2' }, muted: true });
    expect(recallGroup('me', 'g2')?.look).toBeUndefined();
  });

  it('keeps what a visit learnt when the Inbox lists the group again', () => {
    rememberGroup('me', 'g1', { group: group('g1'), posts: [post(1)] });
    rememberGroups('me', [group('g1', { unread_count: 2 })]);
    expect(recallGroup('me', 'g1')).toMatchObject({ group: { unread_count: 2 }, posts: [{ id: 'p1' }] });
  });

  it('forgets a group the Inbox no longer lists, and one the member can no longer see', () => {
    rememberGroups('me', [group('g1'), group('g2')]);
    rememberGroups('me', [group('g1')]);
    expect(recallGroup('me', 'g2')).toBeUndefined();
    forgetGroup('g1');
    expect(recallGroup('me', 'g1')).toBeUndefined();
  });

  it('never gives one member’s groups to another, and forgets them when another signs in', () => {
    rememberGroup('coach', 'g1', { group: group('g1'), posts: [post(1)] });
    expect(recallGroup('athlete', 'g1')).toBeUndefined();
    rememberGroup('athlete', 'g2', { group: group('g2') });
    expect(recallGroup('coach', 'g1')).toBeUndefined();
    expect(recallGroup('athlete', 'g2')).toBeDefined();
  });

  it('remembers nothing without a signed-in member', () => {
    rememberGroup(undefined, 'g1', { group: group('g1') });
    rememberGroups(null, [group('g2')]);
    expect(recallGroup(undefined, 'g1')).toBeUndefined();
    expect(recallGroup('me', 'g2')).toBeUndefined();
  });

  it('keeps one page of the latest posts', () => {
    rememberGroup('me', 'g1', { posts: Array.from({ length: 80 }, (_, i) => post(i)) });
    const posts = recallGroup('me', 'g1')!.posts!;
    expect(posts).toHaveLength(50);
    expect(posts[0].id).toBe('p0');
  });
});
