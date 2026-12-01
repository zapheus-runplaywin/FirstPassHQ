/**
 * The words and sums behind reactions in chat groups (src/lib/chat-reactions.ts).
 * Where reactions work and who may react is the database's job
 * (supabase/tests/chat-reactions.sql).
 */
import {
  CLUB_REACTION_CHOICES,
  chipLabel,
  CLUB_HEARTS,
  clubHeart,
  HEART,
  reactionChoices,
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
  const { readFileSync } = jest.requireActual('fs') as {
    readFileSync(path: string, encoding: 'utf8'): string;
  };
  const migration = readFileSync(
    `${process.cwd()}/supabase/migrations/20261201200000_chat_reactions.sql`,
    'utf8',
  );

  it('are the seven set ones the database takes, in order, plus the club’s own', () => {
    const keys = ['thumbs_up', 'thumbs_down', 'heart', 'laugh', 'wow', 'clap', 'fire'];
    expect(REACTIONS.map((r) => r.key)).toEqual(keys);
    // The table and set_chat_reaction take the same keys, and 'club'.
    const list = [...keys, 'club'].map((k) => `'${k}'`).join(', ');
    expect(migration.split(list).length - 1).toBe(2);
    expect(REACTIONS.map((r) => r.emoji).join(' ')).toBe('👍 👎 ❤️ 😂 😮 👏 🔥');
    expect(REACTIONS_DETAIL).toContain('👍 👎 ❤️ 😂 😮 👏 🔥');
  });

  it('starts the heart as the red heart emoji', () => {
    expect(HEART).toBe('❤️');
  });

  it('offers admins the same club reactions the database accepts', () => {
    const check = migration.slice(migration.indexOf('chat_reaction_emoji in ('));
    const inDatabase = check.slice(check.indexOf('(') + 1, check.indexOf(')')).match(/'[^']+'/g)!;
    expect(inDatabase.map((e: string) => e.slice(1, -1))).toEqual([...CLUB_REACTION_CHOICES]);
    expect(CLUB_REACTION_CHOICES).toContain('⚡');
    // Each is one emoji, never text.
    for (const emoji of CLUB_REACTION_CHOICES) expect(emoji).not.toMatch(/[A-Za-z0-9 ]/);
  });

  it('knows each by its key, and no other', () => {
    expect(reactionOf('heart')?.label).toBe('Heart');
    expect(reactionOf('thumbs_down')?.emoji).toBe('👎');
    expect(reactionOf('poo')).toBeUndefined();
  });

  it('knows the club’s own only while the club has one', () => {
    expect(reactionOf('club')).toBeUndefined();
    expect(reactionOf('club', '⚡')).toEqual({ key: 'club', emoji: '⚡', label: 'Club reaction' });
  });

  it('puts the club’s own first on the bar', () => {
    expect(reactionChoices(null).map((r) => r.key)).toEqual(REACTIONS.map((r) => r.key));
    expect(reactionChoices('⚡').map((r) => r.emoji).slice(0, 2)).toEqual(['⚡', '👍']);
    expect(reactionChoices('⚡')).toHaveLength(8);
  });
});

describe('clubHeart', () => {
  it.each([
    ['#FFCD00', 'yellow'], // Thunder
    ['#FF6414', 'orange'],
    ['#E10600', 'red'],
    ['#C2185B', 'red'], // magenta
    ['#FF3EA5', 'red'], // hot pink: no pink heart on older phones
    ['#8E44AD', 'purple'],
    ['#B39DDB', 'purple'], // lavender
    ['#1E5BFF', 'blue'],
    ['#29B6F6', 'blue'],
    ['#12213E', 'blue'], // navy
    ['#00A19A', 'green'], // teal
    ['#00A651', 'green'],
    ['#0B4D2C', 'green'], // bottle green
    ['#9BE22D', 'green'], // lime
    ['#C9A227', 'yellow'], // gold
    ['#7B1E2B', 'red'], // maroon
    ['#6B3E1E', 'brown'],
    ['#FFFFFF', 'white'],
    ['#C0C0C0', 'red'], // silver: no grey heart on older phones
    ['#2B2B2B', 'red'], // charcoal
    ['#000000', 'red'],
  ] as const)('gives %s the %s heart', (brand, heart) => {
    expect(clubHeart(brand)).toBe(CLUB_HEARTS[heart]);
  });

  it('is red with no brand colour, or one that is not a colour', () => {
    expect(clubHeart(null)).toBe('❤️');
    expect(clubHeart(undefined)).toBe('❤️');
    expect(clubHeart('orange')).toBe('❤️');
  });

  it('uses only hearts every phone in use can show', () => {
    expect(Object.values(CLUB_HEARTS)).toEqual(['❤️', '🧡', '💛', '💚', '💙', '💜', '🤍', '🤎']);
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
      { key: 'heart', emoji: HEART, count: 3, mine: true },
      { key: 'thumbs_up', emoji: '👍', count: 1, mine: false },
      { key: 'fire', emoji: '🔥', count: 1, mine: false },
    ]);
    expect(byPost.has('p2')).toBe(false);
  });

  it('shows the club’s own reaction only while the club has one, first among ties', () => {
    const rows = [
      { message_id: 'p1', reaction: 'thumbs_up', reaction_count: 1, mine: false },
      { message_id: 'p1', reaction: 'club', reaction_count: 1, mine: true },
    ];
    expect(reactionsByPost(rows).get('p1')!.map((r) => r.key)).toEqual(['thumbs_up']);
    expect(reactionsByPost(rows, '⚡').get('p1')).toEqual([
      { key: 'club', emoji: '⚡', count: 1, mine: true },
      { key: 'thumbs_up', emoji: '👍', count: 1, mine: false },
    ]);
  });
});

describe('picking a reaction', () => {
  const list = [
    { key: 'heart' as const, emoji: HEART, count: 2, mine: true },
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
      { key: 'heart', emoji: HEART, count: 1, mine: false },
      { key: 'clap', emoji: '👏', count: 2, mine: true },
    ]);
    expect(withMyReaction(list, null)).toEqual([
      { key: 'heart', emoji: HEART, count: 1, mine: false },
      { key: 'clap', emoji: '👏', count: 1, mine: false },
    ]);
    expect(withMyReaction(undefined, 'wow')).toEqual([{ key: 'wow', emoji: '😮', count: 1, mine: true }]);
    expect(withMyReaction(undefined, 'club', '⚡')).toEqual([{ key: 'club', emoji: '⚡', count: 1, mine: true }]);
    // A reaction only the member had goes when they take it away.
    expect(withMyReaction([{ key: 'fire', emoji: '🔥', count: 1, mine: true }], null)).toEqual([]);
  });

  it('reads a chip out with its count and whether it’s the member’s', () => {
    expect(chipLabel(list[0])).toBe('Heart, 2, including yours');
    expect(chipLabel(list[1])).toBe('Clap, 1');
    expect(chipLabel({ key: 'club', count: 4, mine: false })).toBe('Club reaction, 4');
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
    const people = [
      { reaction: 'heart', full_name: 'Sample Coach', mine: true, child: false },
      { reaction: 'clap', full_name: 'Sample Junior', mine: false, child: true },
      { reaction: 'thumbs_up', full_name: 'Sample Manager', mine: false, child: false },
      { reaction: 'sparkles', full_name: 'Someone', mine: false, child: false },
      { reaction: 'club', full_name: 'Sample Physio', mine: false, child: false },
    ];
    expect(reactionPeopleLines(people).map((l) => `${l.who} ${l.emoji}`)).toEqual([
      `You ${HEART}`,
      'Sample Junior (your child) 👏',
      'Sample Manager 👍',
    ]);
    expect(reactionPeopleLines(people, '⚡').map((l) => `${l.who} ${l.emoji}`)).toContain(
      'Sample Physio ⚡',
    );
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
