/**
 * Local notification service (expo-notifications). Schedules reminders on iOS/Android only;
 * on web, and whenever permission is denied, the in-app notification center is the fallback.
 * No push server is involved in this prototype.
 */
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { colors } from '@/theme/tokens';

export const localNotificationsSupported = Platform.OS === 'ios' || Platform.OS === 'android';

let handlerSet = false;
function ensureHandler() {
  if (handlerSet || !localNotificationsSupported) return;
  handlerSet = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
  if (Platform.OS === 'android') {
    Notifications.setNotificationChannelAsync('reminders', {
      name: 'Еске салғыштар',
      // eslint-disable-next-line import/namespace -- exported via `export *`; the resolver misses it
      importance: Notifications.AndroidImportance.DEFAULT,
      lightColor: colors.accent,
    }).catch(() => undefined);
  }
}

export async function ensureNotificationPermission(): Promise<boolean> {
  if (!localNotificationsSupported) return false;
  ensureHandler();
  try {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    const asked = await Notifications.requestPermissionsAsync();
    return asked.granted;
  } catch {
    return false;
  }
}

/** Schedules a local reminder; returns its identifier or null when not possible. */
export async function scheduleReminder(opts: { title: string; body: string; at: Date; route?: string }): Promise<string | null> {
  if (!localNotificationsSupported || opts.at.getTime() <= Date.now() + 5_000) return null;
  const ok = await ensureNotificationPermission();
  if (!ok) return null;
  try {
    return await Notifications.scheduleNotificationAsync({
      content: { title: opts.title, body: opts.body, data: { route: opts.route ?? '/notifications' } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: opts.at, channelId: 'reminders' },
    });
  } catch {
    return null;
  }
}

/** Repeats every day at the given moment's time of day; returns its identifier or null when not possible. */
export async function scheduleDailyReminder(opts: { title: string; body: string; at: Date; route?: string }): Promise<string | null> {
  if (!localNotificationsSupported || !(await ensureNotificationPermission())) return null;
  try {
    return await Notifications.scheduleNotificationAsync({
      content: { title: opts.title, body: opts.body, data: { route: opts.route ?? '/notifications' } },
      // The system repeats in the phone's own time zone, hence local hours here.
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: opts.at.getHours(), minute: opts.at.getMinutes(), channelId: 'reminders' },
    });
  } catch {
    return null;
  }
}

export async function cancelReminder(id: string | null | undefined): Promise<void> {
  if (!id || !localNotificationsSupported) return;
  await Notifications.cancelScheduledNotificationAsync(id).catch(() => undefined);
}

/** Mount once at the root: routes notification taps into the app. */
export function NotificationBridge() {
  useEffect(() => {
    if (!localNotificationsSupported) return;
    ensureHandler();
    const sub = Notifications.addNotificationResponseReceivedListener((resp) => {
      const route = resp.notification.request.content.data?.route;
      if (typeof route === 'string') router.push(route as never);
    });
    return () => sub.remove();
  }, []);
  return null;
}
