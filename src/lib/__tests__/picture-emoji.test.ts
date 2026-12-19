/**
 * Emoji pictures (src/lib/picture-emoji.ts): the set list, who may pick one,
 * what shows, and the senders' pictures the Messages screens ask for. Who may
 * save and see one is the database's job (supabase/tests/picture-emoji.sql);
 * this keeps the app's copy of the rule and list in step with it.
 */
import { act, renderHook, waitFor } from '@testing-library/react-native';

import {
  canPickPictureEmoji,
  CLUB_LOGO_PICTURE,
  forgetPictureEmojis,
  isPicture,
  isPictureEmoji,
  PICTURE_BATCH,
  PICTURE_CHOICES,
  PICTURE_EMOJI,
  savePictureEmoji,
  shownPictureEmoji,
  usePictureEmojis,
} from '@/lib/picture-emoji';
import { supabase } from '@/lib/supabase';

jest.mock('@/lib/supabase', () => ({ supabase: { rpc: jest.fn() } }));

const rpc = supabase.rpc as unknown as jest.Mock;

const { readFileSync } = jest.requireActual('fs') as {
  readFileSync(path: string, encoding: 'utf8'): string;
};

// Pinned so the ages below don't drift (CI runs in UTC).
beforeAll(() => {
  jest.useFakeTimers({ now: new Date('2026-12-17T04:00:00Z'), doNotFake: ['setTimeout', 'setImmediate', 'nextTick', 'queueMicrotask'] });
});
afterAll(() => jest.useRealTimers());

beforeEach(() => {
  rpc.mockReset();
  forgetPictureEmojis();
});

const adult = { date_of_birth: '1990-05-01', under_17: false };
const child = { date_of_birth: '2012-05-01', under_17: true };
const turns18Tomorrow = { date_of_birth: '2008-12-18', under_17: false };
const noDateAdult = { date_of_birth: null, under_17: false };
const noDateChild = { date_of_birth: null, under_17: true };

describe('the set list', () => {
  it('has 40 different emoji', () => {
    expect(PICTURE_EMOJI).toHaveLength(40);
    expect(new Set(PICTURE_EMOJI).size).toBe(40);
  });

  it('is the same list, in the same order, as the database: the emoji, then the club’s logo', () => {
    // The newest migration that sets the list is the one the database has.
    const sql = readFileSync('supabase/migrations/20261219100000_picture_club_logo.sql', 'utf8');
    const body = sql.slice(sql.indexOf('select array['), sql.indexOf(']::text[]'));
    const inSql = [...body.matchAll(/'([^']+)'/g)].map((m) => m[1]);
    expect(inSql).toEqual([...PICTURE_CHOICES]);
    expect(PICTURE_CHOICES).toEqual([...PICTURE_EMOJI, CLUB_LOGO_PICTURE]);
  });

  it('knows the club’s logo as a picture but not as an emoji', () => {
    expect(isPicture(CLUB_LOGO_PICTURE)).toBe(true);
    expect(isPicture('🐶')).toBe(true);
    expect(isPicture('Casey')).toBe(false);
    expect(isPicture(null)).toBe(false);
    expect(isPictureEmoji(CLUB_LOGO_PICTURE)).toBe(false);
  });

  it('has no faces, people, hands, flags or skin tones', () => {
    for (const emoji of PICTURE_EMOJI) {
      // Smileys and people, hands, flags (regional indicators), skin tones, joiners.
      expect(emoji).not.toMatch(/[\u{1F600}-\u{1F64F}\u{1F466}-\u{1F487}\u{1F44A}-\u{1F450}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}\u200D]/u);
    }
  });

  it('knows its own and nothing else', () => {
    expect(isPictureEmoji('🐶')).toBe(true);
    expect(isPictureEmoji('😈')).toBe(false);
    expect(isPictureEmoji('Casey')).toBe(false);
    expect(isPictureEmoji('')).toBe(false);
    expect(isPictureEmoji(null)).toBe(false);
    expect(isPictureEmoji(undefined)).toBe(false);
  });
});

describe('who may pick one', () => {
  it('an adult always may, switch on or off', () => {
    expect(canPickPictureEmoji(adult, false)).toBe(true);
    expect(canPickPictureEmoji(adult, true)).toBe(true);
    expect(canPickPictureEmoji(noDateAdult, false)).toBe(true);
  });

  it('a member under 18 only with the club switch on', () => {
    for (const person of [child, turns18Tomorrow, noDateChild]) {
      expect(canPickPictureEmoji(person, false)).toBe(false);
      expect(canPickPictureEmoji(person, true)).toBe(true);
    }
  });

  it('nobody signed in may not', () => {
    expect(canPickPictureEmoji(null, true)).toBe(false);
    expect(canPickPictureEmoji(undefined, true)).toBe(false);
  });
});

describe('what shows', () => {
  it('an adult’s pick shows', () => {
    expect(shownPictureEmoji({ ...adult, picture_emoji: '🦘' }, false)).toBe('🦘');
  });

  it('a child’s pick shows only while the switch is on, and is kept when off', () => {
    const jordan = { ...child, picture_emoji: '🐬' };
    expect(shownPictureEmoji(jordan, true)).toBe('🐬');
    expect(shownPictureEmoji(jordan, false)).toBeNull();
    expect(jordan.picture_emoji).toBe('🐬');
  });

  it('the club’s logo shows like an emoji, a child’s only while the switch is on', () => {
    expect(shownPictureEmoji({ ...adult, picture_emoji: CLUB_LOGO_PICTURE }, false)).toBe(CLUB_LOGO_PICTURE);
    expect(shownPictureEmoji({ ...child, picture_emoji: CLUB_LOGO_PICTURE }, false)).toBeNull();
    expect(shownPictureEmoji({ ...child, picture_emoji: CLUB_LOGO_PICTURE }, true)).toBe(CLUB_LOGO_PICTURE);
  });

  it('nothing for none, or anything off the list', () => {
    expect(shownPictureEmoji({ ...adult, picture_emoji: null }, true)).toBeNull();
    expect(shownPictureEmoji(adult, true)).toBeNull();
    expect(shownPictureEmoji({ ...adult, picture_emoji: '😈' }, true)).toBeNull();
  });
});

describe('saving', () => {
  it('sends the pick, or none', async () => {
    rpc.mockResolvedValue({ error: null });
    await expect(savePictureEmoji('🐶')).resolves.toBeNull();
    expect(rpc).toHaveBeenCalledWith('set_my_picture_emoji', { p_emoji: '🐶' });
    await savePictureEmoji(null);
    expect(rpc).toHaveBeenLastCalledWith('set_my_picture_emoji', { p_emoji: null });
  });

  it('gives back the database’s refusal', async () => {
    rpc.mockResolvedValue({
      error: { message: 'Your club hasn’t turned on emoji pictures for members under 18' },
    });
    await expect(savePictureEmoji('🐬')).resolves.toBe(
      'Your club hasn’t turned on emoji pictures for members under 18',
    );
  });
});

describe('senders’ pictures', () => {
  it('asks once for each sender, and gives only those with one', async () => {
    rpc.mockResolvedValue({ data: [{ id: 'casey', emoji: '🔥' }], error: null });
    const { result } = await renderHook(() => usePictureEmojis(['casey', 'kai', null, 'casey']));
    await waitFor(() => expect(result.current.get('casey')).toBe('🔥'));
    expect(result.current.has('kai')).toBe(false);
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc).toHaveBeenCalledWith('member_picture_emojis', { p_ids: ['casey', 'kai'] });

    // Another screen with the same senders doesn't ask again.
    const again = await renderHook(() => usePictureEmojis(['kai', 'casey']));
    expect(again.result.current.get('casey')).toBe('🔥');
    expect(rpc).toHaveBeenCalledTimes(1);
  });

  it('asks again after the member changes their own', async () => {
    rpc.mockResolvedValueOnce({ data: [{ id: 'me', emoji: '🐶' }], error: null });
    const first = await renderHook(() => usePictureEmojis(['me']));
    await waitFor(() => expect(first.result.current.get('me')).toBe('🐶'));
    rpc.mockResolvedValueOnce({ error: null });
    await act(async () => {
      await savePictureEmoji('🐱');
    });
    rpc.mockResolvedValueOnce({ data: [{ id: 'me', emoji: '🐱' }], error: null });
    const second = await renderHook(() => usePictureEmojis(['me']));
    await waitFor(() => expect(second.result.current.get('me')).toBe('🐱'));
  });

  it('a screen on show asks again, and shows the new one, when the member changes theirs', async () => {
    rpc.mockResolvedValueOnce({ data: [{ id: 'me', emoji: '🐶' }], error: null });
    const shown = await renderHook(() => usePictureEmojis(['me']));
    await waitFor(() => expect(shown.result.current.get('me')).toBe('🐶'));
    rpc.mockResolvedValueOnce({ error: null });
    rpc.mockResolvedValueOnce({ data: [], error: null });
    await act(async () => {
      await savePictureEmoji(null);
    });
    await waitFor(() => expect(shown.result.current.has('me')).toBe(false));
    expect(rpc).toHaveBeenCalledTimes(3);
  });

  it('gives a sender’s club logo pick', async () => {
    rpc.mockResolvedValueOnce({ data: [{ id: 'casey', emoji: CLUB_LOGO_PICTURE }], error: null });
    const { result } = await renderHook(() => usePictureEmojis(['casey']));
    await waitFor(() => expect(result.current.get('casey')).toBe(CLUB_LOGO_PICTURE));
  });

  it('ignores anything off the list, and shows initials when the ask fails', async () => {
    rpc.mockResolvedValueOnce({ data: [{ id: 'x', emoji: '😈' }], error: null });
    const odd = await renderHook(() => usePictureEmojis(['x']));
    await waitFor(() => expect(rpc).toHaveBeenCalledTimes(1));
    expect(odd.result.current.size).toBe(0);

    rpc.mockResolvedValueOnce({ data: null, error: { message: 'offline' } });
    const failed = await renderHook(() => usePictureEmojis(['y']));
    await waitFor(() => expect(rpc).toHaveBeenCalledTimes(2));
    expect(failed.result.current.size).toBe(0);
  });

  it('asks for at most a batch at a time, and nothing with no senders', async () => {
    rpc.mockResolvedValue({ data: [], error: null });
    await renderHook(() => usePictureEmojis([]));
    expect(rpc).not.toHaveBeenCalled();
    const many = Array.from({ length: PICTURE_BATCH + 20 }, (_, i) => `m${String(i).padStart(4, '0')}`);
    await renderHook(() => usePictureEmojis(many));
    expect(rpc.mock.calls[0][1].p_ids).toHaveLength(PICTURE_BATCH);
  });
});
