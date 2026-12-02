/**
 * Which club, and so which club's database, the app connects to
 * (src/lib/club-choice.tsx), from "Find your club" and "Belonging to more
 * than one club" in section 2 of docs/user-guide.md.
 *
 * Each club has its own Supabase project, so the choice decides whose
 * records the app can reach: an unknown code must never connect, and
 * switching club forgets the current choice but keeps the list of clubs used
 * on this device.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { ClubChoiceProvider, clubToOpen, useClubChoice } from '@/lib/club-choice';
import { connectToClub, signOutOfClub } from '@/lib/supabase';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
// The club list reads the build's env; this build knows two clubs.
jest.mock('@/constants/clubs', () => {
  process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://thunder.example.test';
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'thunder-key';
  process.env.EXPO_PUBLIC_CLUB_CODE = 'THUNDER';
  process.env.EXPO_PUBLIC_CLUB_NAME = 'West Coast Thunder';
  process.env.EXPO_PUBLIC_TEST_CLUB_2_CODE = 'storm';
  process.env.EXPO_PUBLIC_TEST_CLUB_2_NAME = 'Sample Storm';
  process.env.EXPO_PUBLIC_TEST_CLUB_2_URL = 'https://storm.example.test';
  process.env.EXPO_PUBLIC_TEST_CLUB_2_ANON_KEY = 'storm-key';
  return jest.requireActual('@/constants/clubs');
});

const THUNDER = {
  code: 'THUNDER',
  name: 'West Coast Thunder',
  supabaseUrl: 'https://thunder.example.test',
  anonKey: 'thunder-key',
};
const STORM = {
  code: 'STORM',
  name: 'Sample Storm',
  supabaseUrl: 'https://storm.example.test',
  anonKey: 'storm-key',
};

const wrapper = ({ children }: { children: ReactNode }) => (
  <ClubChoiceProvider>{children}</ClubChoiceProvider>
);

async function openWith(saved: Record<string, string> = {}) {
  await AsyncStorage.clear();
  if (Object.keys(saved).length > 0) await AsyncStorage.multiSet(Object.entries(saved));
  (connectToClub as jest.Mock).mockClear();
  const hook = await renderHook(() => useClubChoice(), { wrapper });
  await act(async () => {});
  return hook;
}

const stored = async (key: string) => AsyncStorage.getItem(key);

describe('on first open', () => {
  it('has no club and connects to nothing until a code is entered', async () => {
    const { result } = await openWith();
    expect(result.current.ready).toBe(true);
    expect(result.current.club).toBeNull();
    expect(result.current.recent).toEqual([]);
    expect(connectToClub).not.toHaveBeenCalled();
  });
});

describe('a club picked before on this device', () => {
  it('with only that club, connects straight to it', async () => {
    const { result } = await openWith({
      'club-code': 'STORM',
      'club-codes-used': JSON.stringify(['STORM']),
    });
    expect(result.current.club).toEqual(STORM);
    expect(connectToClub).toHaveBeenCalledTimes(1);
    expect(connectToClub).toHaveBeenCalledWith(STORM);
    expect(result.current.recent).toEqual([STORM]);
  });

  it('with more than one club, connects to none so the member picks from Your clubs', async () => {
    const { result } = await openWith({
      'club-code': 'STORM',
      'club-codes-used': JSON.stringify(['STORM', 'THUNDER']),
    });
    expect(result.current.ready).toBe(true);
    expect(result.current.club).toBeNull();
    expect(connectToClub).not.toHaveBeenCalled();
    expect(result.current.recent).toEqual([STORM, THUNDER]);
    // The last club stays saved; picking one from the list connects to it.
    expect(await stored('club-code')).toBe('STORM');
    await act(async () => {
      result.current.choose('THUNDER');
    });
    expect(connectToClub).toHaveBeenCalledWith(THUNDER);
    expect(result.current.club).toEqual(THUNDER);
  });

  it('with one club on the list and none picked (closed on Find your club), goes straight into it', async () => {
    const { result } = await openWith({ 'club-codes-used': JSON.stringify(['THUNDER']) });
    expect(result.current.club).toEqual(THUNDER);
    expect(connectToClub).toHaveBeenCalledWith(THUNDER);
  });

  it('a picked club missing from the list (an older install) still goes straight in', async () => {
    const { result } = await openWith({ 'club-code': 'THUNDER' });
    expect(result.current.club).toEqual(THUNDER);
    expect(connectToClub).toHaveBeenCalledWith(THUNDER);
  });

  it('a picked club missing from a list with another club counts as two, so asks', async () => {
    const { result } = await openWith({
      'club-code': 'THUNDER',
      'club-codes-used': JSON.stringify(['STORM']),
    });
    expect(result.current.club).toBeNull();
    expect(connectToClub).not.toHaveBeenCalled();
  });

  it('a club this build no longer knows does not count towards more than one', async () => {
    const { result } = await openWith({
      'club-code': 'THUNDER',
      'club-codes-used': JSON.stringify(['THUNDER', 'GONE']),
    });
    expect(result.current.club).toEqual(THUNDER);
  });

  it('after removing down to one club, the next open goes straight in', async () => {
    const first = await openWith({ 'club-codes-used': JSON.stringify(['STORM', 'THUNDER']) });
    expect(first.result.current.club).toBeNull();
    await act(async () => {
      first.result.current.remove('STORM');
    });
    await first.unmount();
    (connectToClub as jest.Mock).mockClear();
    const { result } = await renderHook(() => useClubChoice(), { wrapper });
    await act(async () => {});
    expect(result.current.club).toEqual(THUNDER);
    expect(connectToClub).toHaveBeenCalledWith(THUNDER);
  });

  it('a saved club this build no longer knows connects to nothing', async () => {
    const { result } = await openWith({ 'club-code': 'GONE' });
    expect(result.current.ready).toBe(true);
    expect(result.current.club).toBeNull();
    expect(connectToClub).not.toHaveBeenCalled();
  });

  it('drops clubs this build no longer knows from the list', async () => {
    const { result } = await openWith({
      'club-codes-used': JSON.stringify(['GONE', 'THUNDER', 42]),
    });
    expect(result.current.recent).toEqual([THUNDER]);
  });

  it.each([
    ['not JSON', '{oops'],
    ['not a list', JSON.stringify({ code: 'THUNDER' })],
  ])('ignores a saved list that is %s', async (_l, saved) => {
    const { result } = await openWith({ 'club-codes-used': saved });
    expect(result.current.ready).toBe(true);
    expect(result.current.recent).toEqual([]);
  });

  it('still opens, with no club, when the device storage fails', async () => {
    await AsyncStorage.clear();
    (AsyncStorage.multiGet as jest.Mock).mockImplementationOnce(() =>
      Promise.reject(new Error('disk')),
    );
    const { result } = await renderHook(() => useClubChoice(), { wrapper });
    await act(async () => {});
    expect(result.current.ready).toBe(true);
    expect(result.current.club).toBeNull();
  });
});

describe('choosing a club', () => {
  it('ignores case and spaces in the code, connects and remembers it', async () => {
    const { result } = await openWith();
    let found = false;
    await act(async () => {
      found = result.current.choose(' st orm ');
    });
    expect(found).toBe(true);
    expect(connectToClub).toHaveBeenCalledWith(STORM);
    expect(result.current.club).toEqual(STORM);
    expect(result.current.recent).toEqual([STORM]);
    expect(await stored('club-code')).toBe('STORM');
    expect(JSON.parse((await stored('club-codes-used'))!)).toEqual(['STORM']);
  });

  it('a code no club has is refused and connects to nothing', async () => {
    const { result } = await openWith({ 'club-code': 'THUNDER' });
    (connectToClub as jest.Mock).mockClear();
    let found = true;
    await act(async () => {
      found = result.current.choose('NOTACLUB');
    });
    expect(found).toBe(false);
    expect(connectToClub).not.toHaveBeenCalled();
    expect(result.current.club).toEqual(THUNDER);
    expect(await stored('club-code')).toBe('THUNDER');
  });

  it.each(['', '   '])('a blank code %p is refused', async (code) => {
    const { result } = await openWith();
    expect(result.current.choose(code)).toBe(false);
    expect(connectToClub).not.toHaveBeenCalled();
  });

  it('puts the latest club first in the list, once', async () => {
    const { result } = await openWith({
      'club-code': 'THUNDER',
      'club-codes-used': JSON.stringify(['THUNDER', 'STORM']),
    });
    await act(async () => {
      result.current.choose('STORM');
    });
    expect(result.current.recent).toEqual([STORM, THUNDER]);
    expect(JSON.parse((await stored('club-codes-used'))!)).toEqual(['STORM', 'THUNDER']);
  });
});

describe('clubToOpen', () => {
  it.each([
    ['nothing saved', null, [], null],
    ['only a last club', THUNDER, [], THUNDER],
    ['the last club, alone on the list', THUNDER, [THUNDER], THUNDER],
    ['the only club on the list, none picked', null, [STORM], STORM],
    ['two clubs on the list', THUNDER, [THUNDER, STORM], null],
    ['two clubs on the list, none picked', null, [STORM, THUNDER], null],
    ['a last club plus another on the list', THUNDER, [STORM], null],
  ])('%s', (_l, last, used, expected) => {
    expect(clubToOpen(last, used)).toEqual(expected);
  });

  it.each([
    ['two clubs, one remembered', null, [THUNDER, STORM], STORM, STORM],
    ['remembered club is the last one too', THUNDER, [THUNDER, STORM], THUNDER, THUNDER],
    ['remembered club not on the list', null, [THUNDER, STORM], { ...STORM, code: 'X' }, null],
    ['one club: remembered makes no difference', null, [THUNDER], STORM, THUNDER],
  ])('%s', (_l, last, used, remembered, expected) => {
    expect(clubToOpen(last, used, remembered)).toEqual(expected);
  });
});

describe('Remember my choice', () => {
  const two = { 'club-codes-used': JSON.stringify(['STORM', 'THUNDER']) };

  it('with more than one club, opens straight into the remembered club', async () => {
    const { result } = await openWith({ ...two, 'club-code': 'THUNDER', 'club-remembered': 'STORM' });
    expect(result.current.club).toEqual(STORM);
    expect(result.current.remembered).toBe('STORM');
    expect(connectToClub).toHaveBeenCalledTimes(1);
    expect(connectToClub).toHaveBeenCalledWith(STORM);
  });

  it('a remembered club no longer on the list (or unknown to this build) asks again', async () => {
    for (const kept of ['GONE', 'OTHER']) {
      const { result, unmount } = await openWith({ ...two, 'club-remembered': kept });
      expect(result.current.club).toBeNull();
      expect(connectToClub).not.toHaveBeenCalled();
      await unmount();
    }
  });

  it('choose with remember saves it; with remember false forgets it', async () => {
    const { result } = await openWith(two);
    await act(async () => {
      result.current.choose('THUNDER', { remember: true });
    });
    expect(result.current.remembered).toBe('THUNDER');
    expect(await stored('club-remembered')).toBe('THUNDER');
    await act(async () => {
      result.current.choose('STORM', { remember: false });
    });
    expect(result.current.remembered).toBeNull();
    expect(await stored('club-remembered')).toBeNull();
  });

  it('a choice without remember (a notification tap or join link) leaves it as it was', async () => {
    const { result } = await openWith({ ...two, 'club-remembered': 'THUNDER' });
    await act(async () => {
      result.current.choose('STORM');
    });
    expect(result.current.club).toEqual(STORM);
    expect(await stored('club-remembered')).toBe('THUNDER');
  });

  it('Switch club keeps it, so the next open still goes straight in', async () => {
    const { result, unmount } = await openWith({ ...two, 'club-remembered': 'THUNDER' });
    await act(async () => {
      result.current.switchClub();
    });
    expect(result.current.club).toBeNull();
    expect(await stored('club-remembered')).toBe('THUNDER');
    await unmount();
    const next = await renderHook(() => useClubChoice(), { wrapper });
    await act(async () => {});
    expect(next.result.current.club).toEqual(THUNDER);
  });

  it('removing the remembered club forgets it; removing another keeps it', async () => {
    const { result } = await openWith({
      'club-codes-used': JSON.stringify(['STORM', 'THUNDER']),
      'club-remembered': 'THUNDER',
    });
    await act(async () => {
      result.current.remove('STORM');
    });
    expect(await stored('club-remembered')).toBe('THUNDER');
    await act(async () => {
      result.current.remove('THUNDER');
    });
    expect(result.current.remembered).toBeNull();
    expect(await stored('club-remembered')).toBeNull();
  });
});

describe('switching club', () => {
  it('forgets the current club but keeps the clubs used before', async () => {
    const { result } = await openWith({
      'club-code': 'THUNDER',
      'club-codes-used': JSON.stringify(['THUNDER']),
    });
    await act(async () => {
      result.current.switchClub();
    });
    expect(result.current.club).toBeNull();
    expect(result.current.recent).toEqual([THUNDER]);
    expect(await stored('club-code')).toBeNull();
    expect(await stored('club-codes-used')).toBe(JSON.stringify(['THUNDER']));
  });
});

describe('removing a club from this device', () => {
  const saved = {
    'club-codes-used': JSON.stringify(['STORM', 'THUNDER']),
    'club-profile:STORM': JSON.stringify({ club_name: 'Sample Storm' }),
    'club-profile:THUNDER': JSON.stringify({ club_name: 'West Coast Thunder' }),
  };

  beforeEach(() => (signOutOfClub as jest.Mock).mockClear());

  it('takes it off the list, signs out of it here and forgets its saved look', async () => {
    const { result } = await openWith(saved);
    await act(async () => {
      result.current.remove('STORM');
    });
    expect(result.current.recent).toEqual([THUNDER]);
    expect(JSON.parse((await stored('club-codes-used'))!)).toEqual(['THUNDER']);
    expect(await stored('club-profile:STORM')).toBeNull();
    expect(signOutOfClub).toHaveBeenCalledTimes(1);
    expect(signOutOfClub).toHaveBeenCalledWith(STORM);
  });

  it('leaves the other clubs, their sign-ins and their looks alone', async () => {
    const { result } = await openWith(saved);
    await act(async () => {
      result.current.remove('storm');
    });
    expect(await stored('club-profile:THUNDER')).not.toBeNull();
    expect(signOutOfClub).not.toHaveBeenCalledWith(THUNDER);
    expect(connectToClub).not.toHaveBeenCalled();
  });

  it('the code adds it back, first in the list', async () => {
    const { result } = await openWith(saved);
    await act(async () => {
      result.current.remove('STORM');
    });
    await act(async () => {
      result.current.choose('STORM');
    });
    expect(result.current.recent).toEqual([STORM, THUNDER]);
    expect(JSON.parse((await stored('club-codes-used'))!)).toEqual(['STORM', 'THUNDER']);
  });

  it('removing the club the app is using goes back to no club', async () => {
    // Two clubs on the list, so the member picked one on opening.
    const { result } = await openWith(saved);
    await act(async () => {
      result.current.choose('STORM');
    });
    expect(result.current.club).toEqual(STORM);
    await act(async () => {
      result.current.remove('STORM');
    });
    expect(result.current.club).toBeNull();
    expect(await stored('club-code')).toBeNull();
  });

  it('removing another club keeps the one in use', async () => {
    const { result } = await openWith(saved);
    await act(async () => {
      result.current.choose('THUNDER');
    });
    await act(async () => {
      result.current.remove('STORM');
    });
    expect(result.current.club).toEqual(THUNDER);
    expect(await stored('club-code')).toBe('THUNDER');
  });

  it('a code no club has changes nothing', async () => {
    const { result } = await openWith(saved);
    await act(async () => {
      result.current.remove('NOPE');
    });
    expect(result.current.recent).toEqual([STORM, THUNDER]);
    expect(await stored('club-codes-used')).toBe(saved['club-codes-used']);
    expect(signOutOfClub).not.toHaveBeenCalled();
  });

  it('removing the last club leaves an empty list', async () => {
    const { result } = await openWith({
      'club-codes-used': JSON.stringify(['THUNDER']),
    });
    await act(async () => {
      result.current.remove('THUNDER');
    });
    expect(result.current.recent).toEqual([]);
    expect(await stored('club-codes-used')).toBe('[]');
  });
});

it('is only usable inside ClubChoiceProvider', async () => {
  const error = jest.spyOn(console, 'error').mockImplementation(() => {});
  function Bare() {
    useClubChoice();
    return null;
  }
  await expect(render(<Bare />)).rejects.toThrow('useClubChoice must be used inside ClubChoiceProvider');
  error.mockRestore();
});
