/** Live lesson lifecycle (pure, Asia/Almaty-agnostic: works on absolute timestamps). */
import type { LiveLesson } from '@/types/models';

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
