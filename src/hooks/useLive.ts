import { useCallback } from 'react';
import { formatDateTime } from '@/domain/time';
import { cancelReminder, localNotificationsSupported, scheduleReminder } from '@/services/notifications';
import { nowMs, useCommunity, useSettings } from '@/store';
import { toast } from '@/store/ui';
import type { ID, LiveLesson } from '@/types/models';

export type LivePhase = 'upcoming' | 'waiting' | 'live' | 'ended' | 'cancelled';

/** Waiting room opens 15 minutes before the start. */
export const WAITING_ROOM_MIN = 15;

export function livePhase(l: LiveLesson, now: number): LivePhase {
  if (l.status === 'cancelled') return 'cancelled';
  const start = new Date(l.startsAt).getTime();
  const end = start + l.durationMin * 60_000;
  if (l.status === 'completed' || now >= end) return 'ended';
  if (now >= start) return 'live';
  if (now >= start - WAITING_ROOM_MIN * 60_000) return 'waiting';
  return 'upcoming';
}

export const phaseMeta: Record<LivePhase, { label: string; tone: 'violet' | 'success' | 'warning' | 'muted' | 'error' }> = {
  upcoming: { label: 'Жоспарланған', tone: 'violet' },
  waiting: { label: 'Күту бөлмесі ашық', tone: 'warning' },
  live: { label: 'Тікелей эфир', tone: 'success' },
  ended: { label: 'Аяқталды', tone: 'muted' },
  cancelled: { label: 'Бас тартылды', tone: 'error' },
};

/** Reminder toggle for a live lesson: a local notification on iOS/Android, an in-app entry everywhere. */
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
