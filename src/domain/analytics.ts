/**
 * Student analytics — every number is derived from real application data
 * (attempts, lesson progress, activity log). Nothing here is decorative.
 */
import type { ActivityEntry, DayKey, ID, Lesson, LessonProgress, Module, TestAttempt } from '@/types/models';
import { addDays, dayKey, lastNDays } from './time';

export type AnalyticsPeriod = 'week' | 'month' | 'all';

export function periodStart(period: AnalyticsPeriod, today: DayKey): DayKey | null {
  if (period === 'week') return addDays(today, -6);
  if (period === 'month') return addDays(today, -29);
  return null;
}

export function attemptsInPeriod(attempts: TestAttempt[], period: AnalyticsPeriod, today: DayKey): TestAttempt[] {
  const from = periodStart(period, today);
  return attempts.filter((a) => {
    const d = dayKey(a.finishedAt);
    return d <= today && (!from || d >= from);
  });
}

export function averagePercent(attempts: TestAttempt[]): number | null {
  if (!attempts.length) return null;
  return Math.round(attempts.reduce((s, a) => s + a.percent, 0) / attempts.length);
}

export interface ModulePerformance {
  moduleId: ID;
  title: string;
  order: number;
  correct: number;
  total: number;
  percent: number | null;
}

export function performanceByModule(attempts: TestAttempt[], modules: Module[]): ModulePerformance[] {
  const acc = new Map<ID, { correct: number; total: number }>();
  for (const a of attempts) {
    for (const t of a.byTopic) {
      const cur = acc.get(t.moduleId) ?? { correct: 0, total: 0 };
      cur.correct += t.correct;
      cur.total += t.total;
      acc.set(t.moduleId, cur);
    }
  }
  return modules
    .slice()
    .sort((a, b) => a.order - b.order)
    .map((m) => {
      const v = acc.get(m.id);
      return {
        moduleId: m.id,
        title: m.title,
        order: m.order,
        correct: v?.correct ?? 0,
        total: v?.total ?? 0,
        percent: v && v.total ? Math.round((v.correct / v.total) * 100) : null,
      };
    });
}

/** Strong: ≥ 75% with at least 3 answered questions. Weak: < 60% with at least 2. */
export function strongWeak(perf: ModulePerformance[]): { strong: ModulePerformance[]; weak: ModulePerformance[] } {
  const rated = perf.filter((p) => p.percent !== null);
  const strong = rated.filter((p) => p.total >= 3 && (p.percent as number) >= 75).sort((a, b) => (b.percent as number) - (a.percent as number));
  const weak = rated.filter((p) => p.total >= 2 && (p.percent as number) < 60).sort((a, b) => (a.percent as number) - (b.percent as number));
  return { strong, weak };
}

export interface DayActivity {
  day: DayKey;
  minutes: number;
  count: number;
}

export function activitySeries(log: ActivityEntry[], today: DayKey, days: number): DayActivity[] {
  const byDay = new Map(log.map((e) => [e.day, e]));
  return lastNDays(today, days).map((d) => {
    const e = byDay.get(d);
    return { day: d, minutes: e?.minutes ?? 0, count: (e?.lessons ?? 0) + (e?.tests ?? 0) + (e?.reviews ?? 0) };
  });
}

export function totalStudyMinutes(log: ActivityEntry[], from: DayKey | null, today: DayKey): number {
  return log.filter((e) => e.day <= today && (!from || e.day >= from)).reduce((s, e) => s + e.minutes, 0);
}

/** Counts only lessons of the current course: progress is kept for hidden and deleted lessons too. */
export function completedLessonCount(progress: Record<string, LessonProgress>, course: readonly Pick<Lesson, 'id'>[]): number {
  return course.filter((l) => progress[l.id]?.completedAt).length;
}

/** Simple linear trend of scores: positive = improving (points per attempt). */
export function scoreTrend(attempts: TestAttempt[]): number {
  const ys = attempts
    .slice()
    .sort((a, b) => a.finishedAt.localeCompare(b.finishedAt))
    .map((a) => a.percent);
  const n = ys.length;
  if (n < 2) return 0;
  const mx = (n - 1) / 2;
  const my = ys.reduce((s, y) => s + y, 0) / n;
  let num = 0;
  let den = 0;
  ys.forEach((y, x) => {
    num += (x - mx) * (y - my);
    den += (x - mx) ** 2;
  });
  return den ? Math.round((num / den) * 10) / 10 : 0;
}

/** Share of the last 14 days with any learning activity (0..1). */
export function consistency(activeDays: DayKey[], today: DayKey, window = 14): number {
  const days = new Set(lastNDays(today, window));
  const hit = new Set(activeDays.filter((d) => days.has(d))).size;
  return hit / window;
}

/** Demo ҰБТ projection: the average test percentage scaled to the subject's maximum points. */
export function projectedUntPoints(avgPercent: number | null, maxPoints = 20): number {
  return avgPercent === null ? 0 : Math.round((avgPercent / 100) * maxPoints);
}
