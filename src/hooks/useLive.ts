import { useCallback } from 'react';
import { formatDateTime } from '@/domain/time';
import { cancelReminder, localNotificationsSupported, scheduleReminder } from '@/services/notifications';
import { nowMs, useCommunity, useSettings } from '@/store';
import { toast } from '@/store/ui';
import type { ID, LiveLesson } from '@/types/models';

export { livePhase, phaseMeta, WAITING_ROOM_MIN, type LivePhase } from '@/domain/live';

export function useLiveReminder(live: LiveLesson | undefined, userId: ID) {
  const key = live ? `live:${live.id}` : '';
  const on = useSettings((s) => !!key && key in s.scheduledReminderIds);
  const toggle = useCallback(async () => {
    if (!live) return;
    const { reminderMinutes } = useSettings.getState().notificationPrefs;
    if (on) {
      const id = useSettings.getState().scheduledReminderIds[key];
      await cancelReminder(id === 'in-app' ? null : id);
      useSettings.getState().setReminderId(key, null);
      toast('Еске салғыш өшірілді', 'info');
      return;
    }
    const startMs = new Date(live.startsAt).getTime();
    // Real device time for the OS scheduler: subtract the simulated offset.
    const at = new Date(startMs - reminderMinutes * 60_000 - (nowMs() - Date.now()));
    const id = await scheduleReminder({
      title: 'Тікелей сабақ жақында басталады',
      body: `«${live.title}» — ${formatDateTime(live.startsAt)}`,
      at,
      route: `/live/${live.id}`,
    });
    useSettings.getState().setReminderId(key, id ?? 'in-app');
    useCommunity.getState().notify({
      userId,
      type: 'live',
      title: 'Еске салғыш орнатылды',
      body: `«${live.title}» басталуынан ${reminderMinutes} минут бұрын еске саламыз.`,
      route: `/live/${live.id}`,
    });
    toast(
      id ? `Еске салғыш: басталуға ${reminderMinutes} мин қалғанда` : localNotificationsSupported ? 'Жүйелік хабарландыруға рұқсат жоқ — қолданба ішінде еске саламыз' : 'Вебте тек қолданба ішіндегі хабарландыру қолжетімді',
      'success',
    );
  }, [live, on, key, userId]);
  return { on, toggle };
}
