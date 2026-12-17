/**
 * Reading one open chat group quickly (src/lib/chat-group-load.ts; Matt,
 * 10 December 2026: "The performance of the app seems to have dropped").
 */
import { isMissingFunction, loadOneGroup, saveGroupLook, unlessSame } from '@/lib/chat-group-load';
import { supabase } from '@/lib/supabase';

jest.mock('@/lib/supabase', () => ({ supabase: { rpc: jest.fn() } }));

const rpc = supabase.rpc as jest.Mock;

const ROW = {
  id: 'g1',
  kind: 'team_staff',
  name: 'Open A coaches',
  team_id: 't1',
  is_member: true,
  can_post: true,
  read_only_reason: null,
  can_remove: true,
  member_count: 3,
  hidden: false,
  unread_count: 2,
  last_post_at: '2026-12-10T21:00:00Z',
  last_post: 'Training moved',
  last_sender: 'Sample coach',
};

beforeEach(() => rpc.mockReset());

describe('loadOneGroup', () => {
  it('asks for the one group, and splits off its icon and colour', async () => {
    rpc.mockResolvedValue({ data: [{ ...ROW, icon: 'flag', colour: 'teal' }], error: null });
    const one = await loadOneGroup('g1');
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc).toHaveBeenCalledWith('my_chat_group', { p_group_id: 'g1' });
    expect(one).toEqual({ group: ROW, look: { icon: 'flag', colour: 'teal', inverted: false }, failed: false });
  });

  it('reads Invert colours with the look', async () => {
    rpc.mockResolvedValue({ data: [{ ...ROW, icon: 'flag', colour: 'teal', inverted: true }], error: null });
    expect(await loadOneGroup('g1')).toEqual({ group: ROW, look: { icon: 'flag', colour: 'teal', inverted: true }, failed: false });
  });

  it('gives the default look when the group has none', async () => {
    rpc.mockResolvedValue({ data: [{ ...ROW, icon: null, colour: null }], error: null });
    expect((await loadOneGroup('g1')).look).toEqual({ icon: null, colour: null, inverted: false });
  });

  it('says the group is gone when the member can no longer see it', async () => {
    rpc.mockResolvedValue({ data: [], error: null });
    expect(await loadOneGroup('g1')).toEqual(expect.objectContaining({ group: null, failed: false }));
  });

  it('says the call failed, never that the group is gone, when it fails', async () => {
    rpc.mockResolvedValue({ data: null, error: { code: '57014', message: 'canceling statement due to statement timeout' } });
    const one = await loadOneGroup('g1');
    expect(one.failed).toBe(true);
    // And doesn't fall back to the slow list for an ordinary failure.
    expect(rpc).toHaveBeenCalledTimes(1);
  });

  it('falls back to the list and the icons on a club whose database is not updated yet', async () => {
    rpc.mockImplementation(async (name: string) => {
      if (name === 'my_chat_group')
        return { data: null, error: { code: 'PGRST202', message: 'Could not find the function public.my_chat_group(p_group_id) in the schema cache' } };
      if (name === 'my_chat_groups') return { data: [{ ...ROW, id: 'other' }, ROW], error: null };
      if (name === 'my_chat_group_icons') return { data: [{ group_id: 'g1', icon: 'star', colour: 'red' }], error: null };
      return { data: null, error: null };
    });
    expect(await loadOneGroup('g1')).toEqual({ group: ROW, look: { icon: 'star', colour: 'red', inverted: false }, failed: false });
  });

  it('keeps the default look in the fallback when the icons fail', async () => {
    rpc.mockImplementation(async (name: string) => {
      if (name === 'my_chat_group') return { data: null, error: { code: '42883', message: 'function does not exist' } };
      if (name === 'my_chat_groups') return { data: [ROW], error: null };
      return { data: null, error: { message: 'cannot execute INSERT in a read-only transaction' } };
    });
    expect(await loadOneGroup('g1')).toEqual({ group: ROW, look: { icon: null, colour: null, inverted: false }, failed: false });
  });

  it('says the fallback failed when the list fails', async () => {
    rpc.mockImplementation(async (name: string) =>
      name === 'my_chat_group'
        ? { data: null, error: { code: 'PGRST202', message: 'Could not find the function' } }
        : { data: null, error: { message: 'Network request failed' } },
    );
    expect((await loadOneGroup('g1')).failed).toBe(true);
  });
});

describe('isMissingFunction', () => {
  it('knows PostgREST’s and Postgres’s "no such function"', () => {
    expect(isMissingFunction({ code: 'PGRST202' })).toBe(true);
    expect(isMissingFunction({ code: '42883' })).toBe(true);
    expect(isMissingFunction({ message: 'Could not find the function public.my_chat_group(p_group_id) in the schema cache' })).toBe(true);
  });

  it('treats every other failure as a failure', () => {
    expect(isMissingFunction(null)).toBe(false);
    expect(isMissingFunction({ code: '57014', message: 'canceling statement due to statement timeout' })).toBe(false);
    expect(isMissingFunction({ message: 'Network request failed' })).toBe(false);
  });
});

describe('unlessSame', () => {
  it('keeps what shows when a refresh brings the same posts, so nothing redraws', () => {
    const shown = [{ id: 'p1', body: 'Hi', read_count: 2 }];
    const again = [{ id: 'p1', body: 'Hi', read_count: 2 }];
    expect(unlessSame(shown, again)).toBe(shown);
  });

  it('takes the new value when anything in it changed', () => {
    const shown = [{ id: 'p1', body: 'Hi', read_count: 2 }];
    const next = [{ id: 'p1', body: 'Hi', read_count: 3 }];
    expect(unlessSame(shown, next)).toBe(next);
    expect(unlessSame(shown, [...shown, { id: 'p2', body: 'Yo', read_count: 0 }])).not.toBe(shown);
  });

  it('compares maps of reactions and files by what is in them', () => {
    const shown = new Map([['p1', [{ key: 'thumbs_up', count: 2 }]]]);
    expect(unlessSame(shown, new Map([['p1', [{ key: 'thumbs_up', count: 2 }]]]))).toBe(shown);
    const changed = new Map([['p1', [{ key: 'thumbs_up', count: 3 }]]]);
    expect(unlessSame(shown, changed)).toBe(changed);
    const more = new Map([...shown, ['p2', []]]);
    expect(unlessSame(shown, more)).toBe(more);
    expect(unlessSame(new Map(), new Map())).not.toBeUndefined();
  });

  it('tells a group that went (null) from one that shows', () => {
    expect(unlessSame<object | null>(ROW, null)).toBeNull();
    expect(unlessSame<object | null | undefined>(undefined, ROW)).toBe(ROW);
    expect(unlessSame(ROW, { ...ROW })).toBe(ROW);
    expect(unlessSame(ROW, { ...ROW, unread_count: 0 })).not.toBe(ROW);
  });

  it('never mistakes a list for a map or an object', () => {
    const list: unknown = [];
    const map: unknown = new Map();
    const obj: unknown = {};
    expect(unlessSame(list, map)).toBe(map);
    expect(unlessSame(obj, list)).toBe(list);
    expect(unlessSame(map, obj)).toBe(obj);
  });
});

describe('saveGroupLook', () => {
  it('saves Invert colours alone when only it changed', async () => {
    rpc.mockResolvedValue({ data: null, error: null });
    const look = { icon: 'star', colour: 'red', inverted: false };
    expect(await saveGroupLook('g1', look, { ...look, inverted: true })).toBeNull();
    expect(rpc.mock.calls).toEqual([['admin_set_chat_group_inverted', { p_group_id: 'g1', p_inverted: true }]]);
  });

  it('gives back the first error and stops there', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'Only admins can choose a chat group’s icon' } });
    const error = await saveGroupLook('g1', { icon: 'solid', colour: 'red' }, { icon: null, colour: 'red', inverted: true });
    expect(error?.message).toMatch(/Only admins/);
    expect(rpc).toHaveBeenCalledTimes(1);
  });
});
