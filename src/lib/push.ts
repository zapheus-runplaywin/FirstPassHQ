import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { router, type Href } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Linking, Platform } from 'react-native';

import { Colors } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { useClubChoice } from '@/lib/club-choice';
import { supabase } from '@/lib/supabase';

/** Android groups notifications into channels people can mute separately. */
const TODOS_CHANNEL = 'todos';
const JOIN_REQUESTS_CHANNEL = 'join-requests';
const MESSAGES_CHANNEL = 'messages';
const CALENDAR_CHANNEL = 'calendar';

// Show notifications that arrive while the app is open, too.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

/** Phones get push notifications; the web and simulators don't. */
export const canGetPush = Platform.OS !== 'web' && Device.isDevice;

// A tap on a notification from another club switches club first, which mounts
// the app again; the screen to open waits here until the new club is ready.
let waitingHref: { club: string; href: string } | null = null;
// Taps already handled, so the same tap isn't acted on again after a remount.
const handled = new Set<string>();

/**
 * Registers this phone for notifications while a member is signed in who is
 * approved, or waiting for approval (so they can be told when they're approved,
 * PUSH-9), whatever they turned off, because the safety ones always come
 * (PUSH-12), and opens the right club and screen when one is tapped. Screens
 * open once the app has loaded (`ready`).
 */
export function usePushNotifications(ready: boolean) {
  const { session, profile, refresh } = useAuth();
  const { club, choose } = useClubChoice();
  const approved = !!session && profile?.status === 'approved';
  const waiting = !!session && profile?.status === 'pending';
  const clubCode = club?.code ?? null;

  useEffect(() => {
    if (!(approved || waiting) || !canGetPush) return;
    registerForPush(clubCode).catch((error) => console.warn('Push registration failed', error));
  }, [approved, waiting, clubCode]);

  // Told they're approved while the app is open on the waiting screen: load
  // their membership again, so the app opens up without a pull to refresh.
  useEffect(() => {
    if (Platform.OS === 'web' || !waiting) return;
    const subscription = Notifications.addNotificationReceivedListener?.((notification) => {
      if (isApprovedNotice(notification.request.content.data)) refresh?.();
    });
    return () => subscription?.remove();
  }, [waiting, refresh]);

  // Open a screen held over from a tap that switched club.
  useEffect(() => {
    if (!ready || !approved || !waitingHref || waitingHref.club !== clubCode) return;
    const { href } = waitingHref;
    waitingHref = null;
    router.push(href as Href);
  }, [ready, approved, clubCode]);

  useEffect(() => {
    if (Platform.OS === 'web' || !ready) return;
    const open = (response: Notifications.NotificationResponse) => {
      const id = response.notification.request.identifier;
      if (handled.has(id)) return;
      handled.add(id);
      const data = response.notification.request.content.data ?? {};
      // Told they're approved: load their membership again first.
      if (isApprovedNotice(data)) refresh?.();
      const href = notificationHref(data);
      const fromClub = typeof data.club === 'string' ? data.club : null;
      if (fromClub && fromClub !== clubCode) {
        waitingHref = href ? { club: fromClub, href } : null;
        choose(fromClub);
        return;
      }
      if (href) router.push(href as Href);
    };
    // A tap that opened the app from closed.
    const last = Notifications.getLastNotificationResponse();
    if (last) open(last);
    const subscription = Notifications.addNotificationResponseReceivedListener(open);
    return () => subscription.remove();
  }, [ready, clubCode, choose, refresh]);
}

/** The notification that tells a member they're approved (PUSH-9). */
function isApprovedNotice(data: Record<string, unknown> | undefined) {
  return data?.kind === 'approved';
}

/** The screen a notification opens: a path inside the app, a join request or a session plan. */
function notificationHref(data: Record<string, unknown>) {
  if (typeof data.href === 'string' && data.href.startsWith('/')) return data.href;
  if (typeof data.memberId === 'string') return `/admin/${data.memberId}`;
  // A session plan shared with the member for the first time.
  if (typeof data.planId === 'string') return `/session-plans/${data.planId}`;
  return null;
}

/** Whether the phone lets the app show notifications. */
export type PushPermission = 'granted' | 'denied' | 'undetermined' | 'unavailable';

/** When the check-in and daily actions still to do are sent (PUSH-13). */
export type DailyReminders = 'morning' | 'afternoon' | 'both';

/**
 * The member's notification switches (PUSH-5), one for each kind in
 * notification-kinds.ts, saved with their club, and whether the phone allows
 * notifications at all. All on until changed. `choices` is null while loading;
 * `failed` when they couldn't be read, such as by an app newer than its
 * club's database.
 */
export function useNotificationChoices() {
  const { club } = useClubChoice();
  const [choices, setChoices] = useState<Record<string, boolean> | null>(null);
  const [reminders, setReminders] = useState<DailyReminders>('morning');
  const savedReminders = useRef<DailyReminders>('morning');
  const [failed, setFailed] = useState(false);
  const [permission, setPermission] = useState<PushPermission>(
    canGetPush ? 'undetermined' : 'unavailable',
  );

  const load = useCallback(async () => {
    setFailed(false);
    const { data, error } = await supabase.rpc('my_notification_kinds');
    if (error || !data) {
      setFailed(true);
      return;
    }
    const rows = data as { kind: string; is_on: boolean }[];
    setChoices(Object.fromEntries(rows.map((row) => [row.kind, row.is_on])));
    const { data: when } = await supabase.rpc('my_daily_reminders');
    if (when) {
      savedReminders.current = when as DailyReminders;
      setReminders(savedReminders.current);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    if (canGetPush) {
      Notifications.getPermissionsAsync().then(({ status }) => setPermission(status));
    }
  }, [load]);

  // Changes show at once and save one after another, so a switch flipped twice
  // quickly ends as it was left; a refused change is put back (CLUB-3).
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const save = useCallback(
    async (kind: string, next: boolean) => {
      setChoices((current) => ({ ...current, [kind]: next }));
      const saving = queue.current.then(async () => {
        const { error } = await supabase.rpc('set_notification_kind', { p_kind: kind, p_on: next });
        if (error) throw error;
      });
      queue.current = saving.catch(() => {});
      try {
        await saving;
      } catch (error) {
        setChoices((current) => ({ ...current, [kind]: !next }));
        throw error;
      }
      if (next && canGetPush) setPermission(await registerForPush(club?.code ?? null));
    },
    [club],
  );

  const saveReminders = useCallback(async (next: DailyReminders) => {
    setReminders(next);
    const saving = queue.current.then(async () => {
      const { error } = await supabase.rpc('set_daily_reminders', { p_when: next });
      if (error) throw error;
      savedReminders.current = next;
    });
    queue.current = saving.catch(() => {});
    try {
      await saving;
    } catch (error) {
      setReminders(savedReminders.current);
      throw error;
    }
  }, []);

  return { choices, reminders, failed, permission, load, save, saveReminders };
}

/** Opens this app's page in the phone's settings, where notifications are allowed. */
export function openNotificationSettings() {
  Linking.openSettings().catch(() => {});
}

/** Removes this phone's token when signing out, so it stops getting the club's notifications. */
export async function unregisterForPush() {
  if (!canGetPush) return;
  const token = await currentToken().catch(() => null);
  if (token) await supabase.rpc('unregister_push_token', { p_token: token });
}

async function registerForPush(clubCode: string | null): Promise<PushPermission> {
  if (!canGetPush) return 'unavailable';

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(TODOS_CHANNEL, {
      name: 'To-dos',
      description: 'New things on your to-do list',
      // SDK 58 builds this enum in a way eslint-plugin-import can't read; it's exported.
      // eslint-disable-next-line import/namespace
      importance: Notifications.AndroidImportance.HIGH,
      lightColor: Colors.accent,
    });
    await Notifications.setNotificationChannelAsync(MESSAGES_CHANNEL, {
      name: 'Messages',
      description: 'New messages, and posts in your chat groups',
      // SDK 58 builds this enum in a way eslint-plugin-import can't read; it's exported.
      // eslint-disable-next-line import/namespace
      importance: Notifications.AndroidImportance.HIGH,
      lightColor: Colors.accent,
    });
    await Notifications.setNotificationChannelAsync(CALENDAR_CHANNEL, {
      name: 'Calendar changes',
      description: 'Events you see that are cancelled, put back on, removed or moved',
      // SDK 58 builds this enum in a way eslint-plugin-import can't read; it's exported.
      // eslint-disable-next-line import/namespace
      importance: Notifications.AndroidImportance.HIGH,
      lightColor: Colors.accent,
    });
    await Notifications.setNotificationChannelAsync(JOIN_REQUESTS_CHANNEL, {
      name: 'Join requests',
      description: 'New requests to join the club, for admins',
      // SDK 58 builds this enum in a way eslint-plugin-import can't read; it's exported.
      // eslint-disable-next-line import/namespace
      importance: Notifications.AndroidImportance.HIGH,
      lightColor: Colors.accent,
    });
  }

  let { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') {
    ({ status } = await Notifications.requestPermissionsAsync());
  }
  if (status !== 'granted') return status;

  const token = await currentToken();
  if (!token) return status;
  await supabase.rpc('register_push_device', {
    p_token: token,
    p_platform: Platform.OS,
    p_club: clubCode,
  });
  return status;
}

async function currentToken() {
  const projectId = Constants.expoConfig?.extra?.eas?.projectId as string | undefined;
  if (!projectId) {
    console.warn('Push notifications need an EAS project id. Run `npx eas-cli@latest init`.');
    return null;
  }
  const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
  return data;
}
