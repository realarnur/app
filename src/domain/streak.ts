/** Learning streak: a day counts when a qualifying lesson, test or review activity happened. */
import type { DayKey } from '@/types/models';
import { addDays, diffDays } from './time';

export function uniqueSortedDays(days: DayKey[]): DayKey[] {
  return [...new Set(days)].sort();
}

/**
 * Current streak counts consecutive active days ending today. If today is not yet
 * active, a streak ending yesterday is still "alive" (the student can extend it today).
 */
export function currentStreak(days: DayKey[], today: DayKey): number {
  const set = new Set(days);
  let cursor = set.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (set.has(cursor)) {
    n += 1;
    cursor = addDays(cursor, -1);
  }
  return n;
}

export function longestStreak(days: DayKey[]): number {
  const sorted = uniqueSortedDays(days);
  let best = 0;
  let run = 0;
  for (let i = 0; i < sorted.length; i++) {
    run = i > 0 && diffDays(sorted[i], sorted[i - 1]) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
  }
  return best;
}

export function activeInRange(days: DayKey[], from: DayKey, to: DayKey): number {
  return new Set(days.filter((d) => d >= from && d <= to)).size;
}

/** Monday-first activity flags for the week that contains `today`. */
export function weekFlags(days: DayKey[], weekStart: DayKey): boolean[] {
  const set = new Set(days);
  return Array.from({ length: 7 }, (_, i) => set.has(addDays(weekStart, i)));
}
