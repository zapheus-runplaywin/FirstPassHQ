/**
 * The words and sums behind reactions in chat groups (src/lib/chat-reactions.ts).
 * Where reactions work and who may react is the database's job
 * (supabase/tests/chat-reactions.sql).
 */
import {
  chipLabel,
  myReaction,
  nextReaction,
  reactionOf,
  reactionPeopleLines,
  REACTIONS,
  REACTIONS_DETAIL,
  REACTIONS_UNDER_18_DETAIL,
  reactionsByPost,
  reactionStatusNote,
  withMyReaction,
} from '@/lib/chat-reactions';
import { featuresToSave } from '@/lib/club-settings';
import { FEATURES, resolveClub, type Features } from '@/lib/club';

jest.mock('@/lib/supabase', () => ({ supabase: { rpc: jest.fn() } }));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@/global.css', () => ({}));
jest.mock('@/lib/club-choice', () => ({ useClubChoice: () => ({ club: null }) }));
jest.mock('@/constants/club', () =>
  jest.requireActual('../../__tests__/helpers/harness').constantsClubMock(),
);

describe('the reactions', () => {
  it('are the six set ones the database takes, in order', () => {
    // supabase/migrations/20261201200000_chat_reactions.sql checks the same keys.
    expect(REACTIONS.map((r) => r.key)).toEqual(['thumbs_up', 'heart', 'laugh', 'wow', 'clap', 'fire']);
    expect(REACTIONS.map((r) => r.emoji).join(' ')).toBe('👍 ❤️ 😂 😮 👏 🔥');
    expect(REACTIONS_DETAIL).toContain('👍 ❤️ 😂 😮 👏 🔥');
  });

  it('knows each by its key, and no other', () => {
    expect(reactionOf('heart')?.label).toBe('Heart');
    expect(reactionOf('poo')).toBeUndefined();
  });
});

describe('reactionsByPost', () => {
  it('groups counts by post, most first, ties in bar order, and drops unknown or empty ones', () => {
    const byPost = reactionsByPost([
      { message_id: 'p1', reaction: 'fire', reaction_count: 1, mine: false },
      { message_id: 'p1', reaction: 'heart', reaction_count: 3, mine: true },
      { message_id: 'p1', reaction: 'thumbs_up', reaction_count: 1, mine: false },
      { message_id: 'p1', reaction: 'sparkles', reaction_count: 9, mine: false },
      { message_id: 'p2', reaction: 'clap', reaction_count: 0, mine: false },
    ]);
    expect(byPost.get('p1')).toEqual([
      { key: 'heart', emoji: '❤️', count: 3, mine: true },
      { key: 'thumbs_up', emoji: '👍', count: 1, mine: false },
      { key: 'fire', emoji: '🔥', count: 1, mine: false },
    ]);
    expect(byPost.has('p2')).toBe(false);
  });
});

describe('picking a reaction', () => {
  const list = [
    { key: 'heart' as const, emoji: '❤️', count: 2, mine: true },
    { key: 'clap' as const, emoji: '👏', count: 1, mine: false },
  ];

  it('finds the member’s own', () => {
    expect(myReaction(list)).toBe('heart');
    expect(myReaction(undefined)).toBeNull();
  });

  it('takes it away when the same one is picked again, else swaps to the new one', () => {
    expect(nextReaction('heart', 'heart')).toBeNull();
    expect(nextReaction('heart', 'clap')).toBe('clap');
    expect(nextReaction(null, 'fire')).toBe('fire');
  });

  it('moves the counts at once: the old one down, the new one up', () => {
    expect(withMyReaction(list, 'clap')).toEqual([
      { key: 'heart', emoji: '❤️', count: 1, mine: false },
      { key: 'clap', emoji: '👏', count: 2, mine: true },
    ]);
    expect(withMyReaction(list, null)).toEqual([
      { key: 'heart', emoji: '❤️', count: 1, mine: false },
      { key: 'clap', emoji: '👏', count: 1, mine: false },
    ]);
    expect(withMyReaction(undefined, 'wow')).toEqual([{ key: 'wow', emoji: '😮', count: 1, mine: true }]);
    // A reaction only the member had goes when they take it away.
    expect(withMyReaction([{ key: 'fire', emoji: '🔥', count: 1, mine: true }], null)).toEqual([]);
  });

  it('reads a chip out with its count and whether it’s the member’s', () => {
    expect(chipLabel(list[0])).toBe('Heart, 2, including yours');
    expect(chipLabel(list[1])).toBe('Clap, 1');
  });
});

describe('notes', () => {
  it('says why reactions don’t work here, and nothing when they do or are off', () => {
    expect(reactionStatusNote('under_18')).toMatch(/off in this group because a member under 18/);
    expect(reactionStatusNote('read_only')).toMatch(/not add your own/);
    expect(reactionStatusNote('on')).toBeNull();
    expect(reactionStatusNote('off')).toBeNull();
    expect(reactionStatusNote(null)).toBeNull();
  });

  it('tells admins parents don’t count as under 18, and what children get when allowed', () => {
    expect(REACTIONS_UNDER_18_DETAIL).toMatch(/Parents and guardians don’t count as under 18/);
    expect(REACTIONS_UNDER_18_DETAIL).toMatch(/never who reacted/);
  });

  it('names who reacted, the member as You and a parent’s own child as theirs', () => {
    expect(
      reactionPeopleLines([
        { reaction: 'heart', full_name: 'Sample Coach', mine: true, child: false },
        { reaction: 'clap', full_name: 'Sample Junior', mine: false, child: true },
        { reaction: 'thumbs_up', full_name: 'Sample Manager', mine: false, child: false },
        { reaction: 'sparkles', full_name: 'Someone', mine: false, child: false },
      ]),
    ).toEqual(['You ❤️', 'Sample Junior (your child) 👏', 'Sample Manager 👍']);
  });
});

describe('the club’s reaction switches', () => {
  const defaults = () =>
    Object.fromEntries(FEATURES.map((f) => [f.key, !('offByDefault' in f && f.offByDefault)])) as Features;

  it('start off: no reactions, and none in groups with under 18s', () => {
    expect(resolveClub(null).chatReactions).toEqual({ on: false, under18: false });
  });

  it('read only a saved true as on', () => {
    const club = (features: Record<string, boolean>) =>
      resolveClub({
        club_name: null,
        short_name: null,
        background_colour: null,
        text_colour: null,
        hero_colour: null,
        logo_path: null,
        features,
        updated_at: null,
      }).chatReactions;
    expect(club({ chatReactions: true })).toEqual({ on: true, under18: false });
    expect(club({ chatReactions: true, chatReactionsUnder18: true })).toEqual({ on: true, under18: true });
    expect(club({ chatReactions: false, chatReactionsUnder18: false })).toEqual({ on: false, under18: false });
  });

  it('are stored only when on, and never as features of their own', () => {
    expect(FEATURES.map((f) => f.key)).not.toContain('chatReactions');
    expect(featuresToSave(defaults(), true)).toEqual({});
    expect(featuresToSave(defaults(), true, { on: true, under18: false })).toEqual({ chatReactions: true });
    expect(featuresToSave(defaults(), true, { on: true, under18: true })).toEqual({
      chatReactions: true,
      chatReactionsUnder18: true,
    });
  });
});
