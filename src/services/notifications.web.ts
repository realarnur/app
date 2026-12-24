/**
 * Web build of the notification service. Browsers get no OS-level scheduled reminders in this
 * prototype, so expo-notifications is not loaded at all here; the in-app notification centre
 * (and `ReminderHost`) is the fallback. Same API as notifications.ts.
 */
export const localNotificationsSupported = false;

export async function ensureNotificationPermission(): Promise<boolean> {
  return false;
}

export async function scheduleReminder(_opts: { title: string; body: string; at: Date; route?: string }): Promise<string | null> {
  return null;
}

export async function scheduleDailyReminder(_opts: { title: string; body: string; at: Date; route?: string }): Promise<string | null> {
  return null;
}

export async function cancelReminder(_id: string | null | undefined): Promise<void> {}

export function NotificationBridge() {
  return null;
}
