/** Which in-app reminders are due (pure). They stand in for system notifications where those are not available. */
import type { DayKey, ID, LiveLesson } from '@/types/models';
import { dayKey, toAlmaty } from './time';

/** Stored instead of a system notification id when the reminder can only be shown inside the app. */
export const IN_APP = 'in-app';
export const DAILY_KEY = 'daily-study';
export const DEFAULT_STUDY_HOUR = 19;

export const liveReminderKey = (liveId: ID, userId: ID) => `live:${liveId}:${userId}`;
/** Earlier versions had one key per lesson for everybody on the device. */
export const oldLiveReminderKey = (liveId: ID) => `live:${liveId}`;

export interface DueReminders {
  live: { key: string; lesson: LiveLesson }[];
  /** Reminders of lessons that are over, cancelled or deleted. */
  expired: string[];
  daily: boolean;
}

export function dueReminders(opts: {
  ids: Record<string, string>;
  lessons: LiveLesson[];
  userId: ID;
  minutesBefore: number;
  studyHour: number;
  /** The last day the daily reminder was shown on. */
  shownOn: DayKey | null;
  now: number;
}): DueReminders {
  const out: DueReminders = { live: [], expired: [], daily: false };
  for (const [key, value] of Object.entries(opts.ids)) {
    const [kind, liveId, owner] = key.split(':');
    if (kind !== 'live' || value !== IN_APP || (owner && owner !== opts.userId)) continue;
    const lesson = opts.lessons.find((l) => l.id === liveId);
    const start = lesson ? new Date(lesson.startsAt).getTime() : 0;
    if (!lesson || lesson.status !== 'scheduled' || opts.now >= start + lesson.durationMin * 60_000) out.expired.push(key);
    else if (opts.now >= start - opts.minutesBefore * 60_000) out.live.push({ key, lesson });
  }
  out.daily = opts.ids[DAILY_KEY] === IN_APP && opts.shownOn !== dayKey(opts.now) && toAlmaty(opts.now).hour >= opts.studyHour;
  return out;
}
