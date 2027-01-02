/**
 * Push notifications (src/lib/push.ts): every approved member's phone, and the
 * phone of someone waiting for approval (so they're told when approved, PUSH-9),
 * registers for notifications with its club, whatever they turned off, because
 * the safety ones always come (PUSH-12). Tapping one opens its screen, switching
 * club first when it came from another club. Each switch on the Notifications
 * screen saves its own choice. Signing out
 * removes this phone's token, so it stops getting the club's notifications.
 */
import { act, renderHook } from '@testing-library/react-native';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { Platform } from 'react-native';

import {
  unregisterForPush,
  useNotificationChoices,
  usePushNotifications,
} from '@/lib/push';
import { supabase } from '@/lib/supabase';

jest.mock('@/global.css', () => ({}));
jest.mock('@/constants/club', () =>
  jest.requireActual('../../__tests__/helpers/harness').constantsClubMock(),
);
jest.mock('expo-device', () => ({ __esModule: true, isDevice: true }));
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { extra: { eas: { projectId: 'project-1' } } } },
}));
jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  getLastNotificationResponse: jest.fn(() => null),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  addNotificationReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  setNotificationChannelAsync: jest.fn(async () => {}),
  getPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  requestPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  getExpoPushTokenAsync: jest.fn(async () => ({ data: 'ExponentPushToken[abc]' })),
  AndroidImportance: { HIGH: 4 },
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/lib/auth', () => ({ useAuth: jest.fn() }));
jest.mock('@/lib/club-choice', () => ({ useClubChoice: jest.fn() }));

const N = Notifications as unknown as Record<string, jest.Mock>;
const rpc = supabase.rpc as jest.Mock;
const device = jest.requireMock('expo-device') as { isDevice: boolean };
const useAuth = jest.requireMock('@/lib/auth').useAuth as jest.Mock;
const useClubChoice = jest.requireMock('@/lib/club-choice').useClubChoice as jest.Mock;
const choose = jest.fn();

/** The member's saved switches, as `my_notification_kinds` returns them; null for a database without it. */
let kinds: { kind: string; is_on: boolean }[] | null = null;

/** Lets the registration's awaits finish. */
async function flush() {
  for (let i = 0; i < 10; i++) await Promise.resolve();
}

let tapId = 0;
/** A tap on a notification carrying `data`, each with its own id. */
const response = (data: Record<string, unknown>) => ({
  notification: { request: { identifier: `tap-${++tapId}`, content: { data } } },
});

beforeEach(() => {
  jest.clearAllMocks();
  kinds = [
    { kind: 'messages', is_on: true },
    { kind: 'goals', is_on: false },
  ];
  rpc.mockImplementation(async (name: string) => {
    if (name === 'my_notification_kinds') {
      return kinds ? { data: kinds, error: null } : { data: null, error: new Error('Could not find the function') };
    }
    return { data: name === 'my_daily_reminders' ? 'both' : null, error: null };
  });
  device.isDevice = true;
  N.getPermissionsAsync.mockResolvedValue({ status: 'granted' });
  N.requestPermissionsAsync.mockResolvedValue({ status: 'granted' });
  useAuth.mockReturnValue({ session: { user: { id: 'u-1' } }, profile: { status: 'approved' } });
  useClubChoice.mockReturnValue({ club: { code: 'THUNDER' }, choose });
});

it('shows notifications that arrive while the app is open', async () => {
  const handler = (jest.requireMock('expo-notifications') as { setNotificationHandler: jest.Mock })
    .setNotificationHandler;
  // Set once when the module loads, before clearAllMocks ran.
  jest.isolateModules(() => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    require('@/lib/push');
  });
  const { handleNotification } = handler.mock.calls[0][0];
  await expect(handleNotification()).resolves.toEqual({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  });
});

describe('registering', () => {
  it('an approved member’s phone registers its token with the club', async () => {
    await renderHook(() => usePushNotifications(true));
    await flush();
    expect(N.getExpoPushTokenAsync).toHaveBeenCalledWith({ projectId: 'project-1' });
    expect(rpc).toHaveBeenCalledWith('register_push_device', {
      p_token: 'ExponentPushToken[abc]',
      p_platform: Platform.OS,
      p_club: 'THUNDER',
    });
  });

  it('someone waiting for approval registers, so they can be told when they’re approved', async () => {
    useAuth.mockReturnValue({ session: { user: { id: 'u-1' } }, profile: { status: 'pending' } });
    await renderHook(() => usePushNotifications(true));
    await flush();
    expect(rpc).toHaveBeenCalledWith('register_push_device', {
      p_token: 'ExponentPushToken[abc]',
      p_platform: Platform.OS,
      p_club: 'THUNDER',
    });
  });

  it.each([
    ['signed out', { session: null, profile: null }],
    ['not approved', { session: { user: { id: 'u-1' } }, profile: { status: 'rejected' } }],
    ['with no profile yet', { session: { user: { id: 'u-1' } }, profile: null }],
  ])('nobody %s registers', async (_, auth) => {
    useAuth.mockReturnValue(auth);
    await renderHook(() => usePushNotifications(true));
    await flush();
    expect(N.getPermissionsAsync).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
  });

  it('a member who turned every kind off still registers, for the safety ones', async () => {
    kinds = [{ kind: 'messages', is_on: false }];
    await renderHook(() => usePushNotifications(true));
    await flush();
    expect(rpc).toHaveBeenCalledWith('register_push_device', expect.objectContaining({ p_club: 'THUNDER' }));
  });

  it('makes a Calendar changes channel on Android', async () => {
    const os = Platform.OS;
    Platform.OS = 'android';
    try {
      await renderHook(() => usePushNotifications(true));
      await flush();
      expect(N.setNotificationChannelAsync).toHaveBeenCalledWith(
        'calendar',
        expect.objectContaining({ name: 'Calendar changes' }),
      );
    } finally {
      Platform.OS = os;
    }
  });

  it('makes a Messages channel on Android', async () => {
    const os = Platform.OS;
    Platform.OS = 'android';
    try {
      await renderHook(() => usePushNotifications(true));
      await flush();
      expect(N.setNotificationChannelAsync).toHaveBeenCalledWith(
        'messages',
        expect.objectContaining({ name: 'Messages' }),
      );
    } finally {
      Platform.OS = os;
    }
  });

  it('asks for permission first, and registers nothing when refused', async () => {
    N.getPermissionsAsync.mockResolvedValue({ status: 'undetermined' });
    N.requestPermissionsAsync.mockResolvedValue({ status: 'denied' });
    await renderHook(() => usePushNotifications(true));
    await flush();
    expect(N.requestPermissionsAsync).toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalledWith('register_push_device', expect.anything());
  });

  it('registers once permission is given when asked', async () => {
    N.getPermissionsAsync.mockResolvedValue({ status: 'undetermined' });
    await renderHook(() => usePushNotifications(true));
    await flush();
    expect(rpc).toHaveBeenCalledWith(
      'register_push_device',
      expect.objectContaining({ p_token: 'ExponentPushToken[abc]' }),
    );
  });

  it('a simulator never registers', async () => {
    jest.isolateModules(() => {
      device.isDevice = false;
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const push = require('@/lib/push') as typeof import('@/lib/push');
      expect(push.canGetPush).toBe(false);
    });
  });

  it('a failed registration only warns', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    N.getExpoPushTokenAsync.mockRejectedValueOnce(new Error('no network'));
    await renderHook(() => usePushNotifications(true));
    await flush();
    expect(warn).toHaveBeenCalledWith('Push registration failed', expect.any(Error));
    warn.mockRestore();
  });
});

describe('tapping a notification', () => {
  const listen = async () => {
    await renderHook(() => usePushNotifications(true));
    return N.addNotificationResponseReceivedListener.mock.calls[0][0];
  };

  it('a to-do opens its screen', async () => {
    (await listen())(response({ kind: 'todo', href: '/check-in', club: 'THUNDER' }));
    expect(router.push).toHaveBeenCalledWith('/check-in');
  });

  it('a join request opens that member’s page', async () => {
    (await listen())(response({ memberId: 'm-1' }));
    expect(router.push).toHaveBeenCalledWith('/admin/m-1');
  });

  it('a shared session plan opens the plan', async () => {
    (await listen())(response({ planId: 'plan-1' }));
    expect(router.push).toHaveBeenCalledWith('/session-plans/plan-1');
  });

  it('anything else opens nothing', async () => {
    const open = await listen();
    open(response({ memberId: 42 }));
    open(response({ href: 'https://example.com' }));
    open(response({}));
    expect(router.push).not.toHaveBeenCalled();
  });

  it('the same tap is only followed once', async () => {
    const open = await listen();
    const tap = response({ href: '/awards' });
    open(tap);
    open(tap);
    expect(router.push).toHaveBeenCalledTimes(1);
  });

  it('one from another club switches club, then opens the screen there', async () => {
    const { rerender } = await renderHook(() => usePushNotifications(true));
    const open = N.addNotificationResponseReceivedListener.mock.calls[0][0];
    open(response({ href: '/training', club: 'WARRIORS' }));
    expect(choose).toHaveBeenCalledWith('WARRIORS');
    expect(router.push).not.toHaveBeenCalled();

    useClubChoice.mockReturnValue({ club: { code: 'WARRIORS' }, choose });
    await rerender({});
    expect(router.push).toHaveBeenCalledWith('/training');
  });

  it('waits until the app has loaded', async () => {
    await renderHook(() => usePushNotifications(false));
    expect(N.addNotificationResponseReceivedListener).not.toHaveBeenCalled();
  });

  it('a tap that opened the app from closed is followed', async () => {
    N.getLastNotificationResponse.mockReturnValueOnce(response({ memberId: 'm-2' }));
    await renderHook(() => usePushNotifications(true));
    expect(router.push).toHaveBeenCalledWith('/admin/m-2');
  });

  it('“You’re approved” loads their membership again, then opens the app', async () => {
    const refresh = jest.fn();
    useAuth.mockReturnValue({ session: { user: { id: 'u-1' } }, profile: { status: 'pending' }, refresh });
    (await listen())(response({ kind: 'approved', href: '/', club: 'THUNDER' }));
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(router.push).toHaveBeenCalledWith('/');
  });

  it('any other notification doesn’t load the membership again', async () => {
    const refresh = jest.fn();
    useAuth.mockReturnValue({ session: { user: { id: 'u-1' } }, profile: { status: 'approved' }, refresh });
    (await listen())(response({ kind: 'todo', href: '/check-in', club: 'THUNDER' }));
    expect(refresh).not.toHaveBeenCalled();
  });

  it('stops listening when the screen goes', async () => {
    const remove = jest.fn();
    N.addNotificationResponseReceivedListener.mockReturnValueOnce({ remove });
    const { unmount } = await renderHook(() => usePushNotifications(true));
    await unmount();
    expect(remove).toHaveBeenCalled();
  });
});

describe('the switches on the Notifications screen', () => {
  async function open() {
    const { result } = await renderHook(() => useNotificationChoices());
    await act(flush);
    return result;
  }

  it('start with the saved choices', async () => {
    const result = await open();
    expect(result.current.choices).toEqual({ messages: true, goals: false });
    expect(result.current.reminders).toBe('both');
    expect(result.current.permission).toBe('granted');
  });

  it('say so when they didn’t load, and load on another try', async () => {
    const saved = kinds;
    kinds = null;
    const result = await open();
    expect(result.current.failed).toBe(true);
    expect(result.current.choices).toBeNull();
    kinds = saved;
    await act(() => result.current.load());
    expect(result.current.failed).toBe(false);
    expect(result.current.choices).toEqual({ messages: true, goals: false });
  });

  it('turning one off saves it alone, without registering', async () => {
    const result = await open();
    await act(() => result.current.save('messages', false));
    expect(rpc).toHaveBeenCalledWith('set_notification_kind', { p_kind: 'messages', p_on: false });
    expect(result.current.choices).toEqual({ messages: false, goals: false });
    expect(rpc).not.toHaveBeenCalledWith('register_push_device', expect.anything());
  });

  it('turning one on registers this phone again', async () => {
    const result = await open();
    await act(() => result.current.save('goals', true));
    expect(rpc).toHaveBeenCalledWith('register_push_device', expect.objectContaining({ p_club: 'THUNDER' }));
  });

  it('a failed save puts the switch back', async () => {
    const result = await open();
    rpc.mockImplementationOnce(async () => ({ data: null, error: new Error('offline') }));
    await act(async () => {
      await expect(result.current.save('messages', false)).rejects.toThrow('offline');
    });
    expect(result.current.choices).toEqual({ messages: true, goals: false });
  });

  it('quick changes save one after another, ending as the member left them', async () => {
    const result = await open();
    await act(async () => {
      await Promise.all([result.current.save('messages', false), result.current.save('messages', true)]);
    });
    expect(rpc.mock.calls.filter(([name]) => name === 'set_notification_kind').map(([, args]) => args.p_on)).toEqual([
      false,
      true,
    ]);
    expect(result.current.choices?.messages).toBe(true);
  });

  it('saves when to be reminded, and puts it back when that fails', async () => {
    const result = await open();
    await act(() => result.current.saveReminders('afternoon'));
    expect(rpc).toHaveBeenCalledWith('set_daily_reminders', { p_when: 'afternoon' });
    expect(result.current.reminders).toBe('afternoon');
    rpc.mockImplementationOnce(async () => ({ data: null, error: new Error('offline') }));
    await act(async () => {
      await expect(result.current.saveReminders('morning')).rejects.toThrow('offline');
    });
    expect(result.current.reminders).toBe('afternoon');
  });
});

describe('signing out', () => {
  it('removes this phone’s token', async () => {
    await unregisterForPush();
    expect(rpc).toHaveBeenCalledWith('unregister_push_token', { p_token: 'ExponentPushToken[abc]' });
  });

  it('does nothing when the token can’t be read', async () => {
    N.getExpoPushTokenAsync.mockRejectedValueOnce(new Error('offline'));
    await unregisterForPush();
    expect(rpc).not.toHaveBeenCalled();
  });
});

describe('told they’re approved while the app is open', () => {
  const notification = (data: Record<string, unknown>) => ({ request: { content: { data } } });

  it('the waiting screen loads their membership again, without a pull to refresh', async () => {
    const refresh = jest.fn();
    useAuth.mockReturnValue({ session: { user: { id: 'u-1' } }, profile: { status: 'pending' }, refresh });
    await renderHook(() => usePushNotifications(true));
    const received = N.addNotificationReceivedListener.mock.calls[0][0];
    received(notification({ kind: 'approved', href: '/', club: 'THUNDER' }));
    expect(refresh).toHaveBeenCalledTimes(1);
    received(notification({ kind: 'todo', href: '/check-in' }));
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('an approved member isn’t listened for', async () => {
    await renderHook(() => usePushNotifications(true));
    expect(N.addNotificationReceivedListener).not.toHaveBeenCalled();
  });

  it('stops listening once approved, or when the screen goes', async () => {
    const remove = jest.fn();
    N.addNotificationReceivedListener.mockReturnValueOnce({ remove });
    useAuth.mockReturnValue({ session: { user: { id: 'u-1' } }, profile: { status: 'pending' }, refresh: jest.fn() });
    const { unmount } = await renderHook(() => usePushNotifications(true));
    await unmount();
    expect(remove).toHaveBeenCalled();
  });
});
