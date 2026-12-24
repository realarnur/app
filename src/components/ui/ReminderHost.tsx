/** Shows reminders inside the app where the system cannot (web, or permission denied). Mounted once at the root. */
import { useEffect } from 'react';
import { DAILY_KEY, dueReminders } from '@/domain/reminders';
import { dayKey, formatTime } from '@/domain/time';
import { useNow } from '@/hooks/useNow';
import { useCommunity, useCurrentUser, useSettings } from '@/store';
import { toast } from '@/store/ui';

export function ReminderHost() {
  const user = useCurrentUser();
  const now = useNow();
  const ids = useSettings((s) => s.scheduledReminderIds);
  const minutesBefore = useSettings((s) => s.notificationPrefs.reminderMinutes);
  const studyHour = useSettings((s) => s.studyHour);
  const shownOn = useSettings((s) => s.dailyReminderShownOn);
  const lessons = useCommunity((s) => s.liveLessons);

  useEffect(() => {
    if (!user) return;
    const due = dueReminders({ ids, lessons, userId: user.id, minutesBefore, studyHour, shownOn, now });
    const settings = useSettings.getState();
    const { notify } = useCommunity.getState();
    for (const key of due.expired) settings.setReminderId(key, null);
    for (const { key, lesson } of due.live) {
      settings.setReminderId(key, null);
      const body = `«${lesson.title}» сағат ${formatTime(lesson.startsAt)}-де басталады.`;
      notify({ userId: user.id, type: 'live', title: 'Тікелей сабақ жақында басталады', body, route: `/live/${lesson.id}` });
      toast(body, 'info');
    }
    if (due.daily && user.role === 'student' && DAILY_KEY in ids) {
      settings.setDailyReminderShownOn(dayKey(now));
      notify({ userId: user.id, type: 'streak', title: 'Оқу уақыты келді', body: 'Бүгінгі сабақты жалғастырып, серияңызды сақтаңыз.', route: '/home' });
      toast('Оқу уақыты келді', 'info');
    }
  }, [user, ids, lessons, minutesBefore, studyHour, shownOn, now]);

  return null;
}
