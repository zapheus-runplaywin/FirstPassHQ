import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { router, type Href } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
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

/** The member's three notification switches, as `my_notification_settings` returns them. */
export type NotificationSettings = { todos: boolean; messages: boolean; chat: boolean };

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
 * PUSH-9), and hasn't turned every kind off (to-dos, messages, chat group
 * posts, event changes), and opens the right club and screen when one is
 * tapped. Screens open once the app has loaded (`ready`).
 */
export function usePushNotifications(ready: boolean) {
  const { session, profile, refresh } = useAuth();
  const { club, choose } = useClubChoice();
  const approved = !!session && profile?.status === 'approved';
  const waiting = !!session && profile?.status === 'pending';
  const clubCode = club?.code ?? null;

  useEffect(() => {
    if (!(approved || waiting) || !canGetPush) return;
    (async () => {
      const [{ data }, { data: events }] = await Promise.all([
        supabase.rpc('my_notification_settings').maybeSingle<NotificationSettings>(),
        supabase.rpc('my_event_notifications'),
      ]);
      // An app talking to a database without event notifications yet gets an
      // error here: count them as on.
      if (data && !data.todos && !data.messages && !data.chat && events === false) return;
      await registerForPush(clubCode);
    })().catch((error) => console.warn('Push registration failed', error));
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

/**
 * The member's to-do notification switch, saved with their club, and whether
 * the phone allows notifications at all.
 */
export function useTodoNotifications() {
  const { club } = useClubChoice();
  const [on, setOn] = useState<boolean | null>(null);
  const [permission, setPermission] = useState<PushPermission>(
    canGetPush ? 'undetermined' : 'unavailable',
  );

  useEffect(() => {
    supabase
      .rpc('my_push_settings')
      .maybeSingle<{ todos: boolean }>()
      .then(({ data }) => setOn(data?.todos ?? true));
    if (canGetPush) {
      Notifications.getPermissionsAsync().then(({ status }) => setPermission(status));
    }
  }, []);

  const save = useCallback(
    async (next: boolean) => {
      const { error } = await supabase.rpc('set_todo_notifications', { p_on: next });
      if (error) throw error;
      setOn(next);
      if (next && canGetPush) {
        setPermission(await registerForPush(club?.code ?? null));
      }
    },
    [club],
  );

  return { on, permission, save };
}

/** A message or chat group notification switch. */
export type MessageNotificationKind = 'messages' | 'chat';

/**
 * The member's message and chat group notification switches, saved with their
 * club. Both are on until changed. Turning one on registers this phone again,
 * in case every kind was off before.
 */
export function useMessageNotifications() {
  const { club } = useClubChoice();
  const [settings, setSettings] = useState<Record<MessageNotificationKind, boolean> | null>(null);

  useEffect(() => {
    supabase
      .rpc('my_notification_settings')
      .maybeSingle<NotificationSettings>()
      .then(({ data }) =>
        setSettings({ messages: data?.messages ?? true, chat: data?.chat ?? true }),
      );
  }, []);

  const save = useCallback(
    async (kind: MessageNotificationKind, next: boolean) => {
      const { error } = await supabase.rpc('set_message_notifications', {
        p_kind: kind,
        p_on: next,
      });
      if (error) throw error;
      setSettings((current) => ({ messages: true, chat: true, ...current, [kind]: next }));
      if (next && canGetPush) await registerForPush(club?.code ?? null);
    },
    [club],
  );

  return { settings, save };
}

/**
 * The member's event change notification switch, saved with their club: one
 * notification 15 minutes after an upcoming event they see is cancelled, put
 * back on, removed, or moves. On until changed.
 */
export function useEventNotifications() {
  const { club } = useClubChoice();
  const [on, setOn] = useState<boolean | null>(null);

  useEffect(() => {
    supabase
      .rpc('my_event_notifications')
      .then(({ data }) => setOn(typeof data === 'boolean' ? data : true));
  }, []);

  const save = useCallback(
    async (next: boolean) => {
      const { error } = await supabase.rpc('set_event_notifications', { p_on: next });
      if (error) throw error;
      setOn(next);
      if (next && canGetPush) await registerForPush(club?.code ?? null);
    },
    [club],
  );

  return { on, save };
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
