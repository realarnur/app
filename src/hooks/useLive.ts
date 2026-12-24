import { useCallback } from 'react';
import { IN_APP, liveReminderKey, oldLiveReminderKey } from '@/domain/reminders';
import { formatDateTime } from '@/domain/time';
import { cancelReminder, localNotificationsSupported, scheduleReminder } from '@/services/notifications';
import { nowMs, useCommunity, useSettings } from '@/store';
import { toast } from '@/store/ui';
import type { ID, LiveLesson } from '@/types/models';

export { livePhase, phaseMeta, WAITING_ROOM_MIN, type LivePhase } from '@/domain/live';

export function useLiveReminder(live: LiveLesson | undefined, userId: ID) {
  const ids = useSettings((s) => s.scheduledReminderIds);
  const keys = live ? [liveReminderKey(live.id, userId), oldLiveReminderKey(live.id)] : [];
  const key = keys.find((k) => k in ids) ?? keys[0] ?? '';
  const on = key in ids;
  const toggle = useCallback(async () => {
    if (!live) return;
    const { reminderMinutes } = useSettings.getState().notificationPrefs;
    if (on) {
      const id = useSettings.getState().scheduledReminderIds[key];
      await cancelReminder(id === IN_APP ? null : id);
      useSettings.getState().setReminderId(key, null);
      toast('Еске салғыш өшірілді', 'info');
      return;
    }
    const startMs = new Date(live.startsAt).getTime();
    // Real device time for the OS scheduler: subtract the simulated offset.
    const at = new Date(startMs - reminderMinutes * 60_000 - (nowMs() - Date.now()));
    if (at.getTime() <= Date.now() + 5_000) {
      toast(`Сабақтың басталуына ${reminderMinutes} минуттан аз қалды`, 'info');
      return;
    }
    const id = await scheduleReminder({
      title: 'Тікелей сабақ жақында басталады',
      body: `«${live.title}» — ${formatDateTime(live.startsAt)}`,
      at,
      route: `/live/${live.id}`,
    });
    useSettings.getState().setReminderId(key, id ?? IN_APP);
    useCommunity.getState().notify({
      userId,
      type: 'live',
      title: 'Еске салғыш орнатылды',
      body: `«${live.title}» басталуынан ${reminderMinutes} минут бұрын еске саламыз.`,
      route: `/live/${live.id}`,
    });
    toast(
      id ? `Еске салғыш: басталуға ${reminderMinutes} мин қалғанда` : localNotificationsSupported ? 'Жүйелік хабарландыруға рұқсат жоқ: қолданба ашық кезде еске саламыз' : 'Еске салғыш қосылды: қолданба ашық кезде көрсетіледі',
      'success',
    );
  }, [live, on, key, userId]);
  return { on, toggle };
}

/** A moved, cancelled or deleted lesson must not ring at its old time. */
export async function dropLiveReminders(liveId: ID): Promise<void> {
  const { scheduledReminderIds, setReminderId } = useSettings.getState();
  for (const [key, id] of Object.entries(scheduledReminderIds)) {
    if (key !== oldLiveReminderKey(liveId) && !key.startsWith(`${oldLiveReminderKey(liveId)}:`)) continue;
    await cancelReminder(id === IN_APP ? null : id);
    setReminderId(key, null);
  }
}
