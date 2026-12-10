/**
 * Leaderboard rating.
 *
 * Default weights: test performance 50%, lesson completion 30%, consistency 20%.
 * Each component is normalised to 0..1 BEFORE weighting:
 *  - test: average test percent in the period / 100
 *  - completion: completed lessons / total published lessons
 *  - consistency: active days in the period / period length (days)
 * Total = round(1000 × Σ weightᵢ × componentᵢ) → a 0–1000 rating score.
 */
import type { DayKey, ID, LeaderboardEntry } from '@/types/models';
import { activeInRange } from './streak';
import { addDays } from './time';

export interface RatingWeights {
  test: number;
  completion: number;
  consistency: number;
}

export const DEFAULT_WEIGHTS: RatingWeights = { test: 0.5, completion: 0.3, consistency: 0.2 };

export type RankingPeriod = 'week' | 'month' | 'all';

export interface RatingInput {
  userId: ID;
  displayName: string;
  avatarColor: string;
  groupId: ID | null;
  attempts: { date: DayKey; percent: number }[];
  completedLessons: number;
  activeDays: DayKey[];
}

export function periodRange(period: RankingPeriod, today: DayKey, firstDay: DayKey): { from: DayKey; days: number } {
  if (period === 'week') return { from: addDays(today, -6), days: 7 };
  if (period === 'month') return { from: addDays(today, -29), days: 30 };
  return { from: firstDay, days: Math.max(1, Math.round((Date.parse(today) - Date.parse(firstDay)) / 86_400_000) + 1) };
}

export function normaliseWeights(w: RatingWeights): RatingWeights {
  const sum = w.test + w.completion + w.consistency;
  if (sum <= 0) return DEFAULT_WEIGHTS;
  return { test: w.test / sum, completion: w.completion / sum, consistency: w.consistency / sum };
}

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

export function computeLeaderboard(
  inputs: RatingInput[],
  opts: { period: RankingPeriod; today: DayKey; totalLessons: number; weights: RatingWeights; firstDay: DayKey },
): LeaderboardEntry[] {
  const w = normaliseWeights(opts.weights);
  const { from, days } = periodRange(opts.period, opts.today, opts.firstDay);

  const rows = inputs.map((u) => {
    const inPeriod = u.attempts.filter((a) => a.date >= from && a.date <= opts.today);
    const testComponent = inPeriod.length ? clamp01(inPeriod.reduce((s, a) => s + a.percent, 0) / inPeriod.length / 100) : 0;
    const completionComponent = opts.totalLessons ? clamp01(u.completedLessons / opts.totalLessons) : 0;
    const consistencyComponent = clamp01(activeInRange(u.activeDays, from, opts.today) / days);
    const total = Math.round(1000 * (w.test * testComponent + w.completion * completionComponent + w.consistency * consistencyComponent));
    return {
      userId: u.userId,
      displayName: u.displayName,
      avatarColor: u.avatarColor,
      groupId: u.groupId,
      testComponent,
      completionComponent,
      consistencyComponent,
      total,
      rank: 0,
    };
  });

  rows.sort((a, b) => b.total - a.total || a.displayName.localeCompare(b.displayName));
  // Competition ranking: equal totals share a rank (1, 2, 2, 4).
  rows.forEach((r, i) => {
    r.rank = i > 0 && rows[i - 1].total === r.total ? rows[i - 1].rank : i + 1;
  });
  return rows;
}
