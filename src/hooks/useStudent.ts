/** Derived, memoised student data shared by Home, Course, Analytics, Profile and Ranking. */
import { useMemo } from 'react';
import { averagePercent, completedLessonCount } from '@/domain/analytics';
import { computeLeaderboard, type RankingPeriod, type RatingInput } from '@/domain/ranking';
import { currentStreak, longestStreak } from '@/domain/streak';
import { addDays, dayKey } from '@/domain/time';
import { orderedLessons, type LessonAccess } from '@/domain/unlocking';
import { useCommunity, useContent, useLearning, useLessonAccess, useSettings, useUserAttempts, useUserProgress } from '@/store';
import type { ActivityEntry, ID, Lesson, LeaderboardEntry } from '@/types/models';

const EMPTY_LOG: ActivityEntry[] = [];

export function activeDaysFrom(log: ActivityEntry[]): string[] {
  return log.filter((e) => e.minutes > 0 || e.lessons > 0 || e.tests > 0 || e.reviews > 0).map((e) => e.day);
}

export function useActivity(userId: ID): ActivityEntry[] {
  return useLearning((s) => s.activity[userId] ?? EMPTY_LOG);
}

export interface StudentSummary {
  access: Record<ID, LessonAccess>;
  ordered: Lesson[];
  totalLessons: number;
  completed: number;
  completionPct: number;
  avgPercent: number | null;
  streak: number;
  longest: number;
  activeDays: string[];
  todayMinutes: number;
  /** The lesson to continue: first in-progress, else first available. */
  next: Lesson | null;
}

export function useStudentSummary(userId: ID, now: number): StudentSummary {
  const modules = useContent((s) => s.modules);
  const lessons = useContent((s) => s.lessons);
  const progress = useUserProgress(userId);
  const attempts = useUserAttempts(userId);
  const log = useActivity(userId);
  const access = useLessonAccess(userId, now);
  const today = dayKey(now);

  return useMemo(() => {
    const ordered = orderedLessons(modules, lessons);
    const completed = completedLessonCount(progress, ordered);
    const activeDays = activeDaysFrom(log);
    const next =
      ordered.find((l) => access[l.id]?.status === 'in_progress') ?? ordered.find((l) => access[l.id]?.status === 'available') ?? null;
    return {
      access,
      ordered,
      totalLessons: ordered.length,
      completed,
      completionPct: ordered.length ? Math.round((completed / ordered.length) * 100) : 0,
      avgPercent: averagePercent(attempts),
      streak: currentStreak(activeDays, today),
      longest: longestStreak(activeDays),
      activeDays,
      todayMinutes: log.find((e) => e.day === today)?.minutes ?? 0,
      next,
    };
  }, [modules, lessons, progress, attempts, log, access, today]);
}

/** Leaderboard across all students: real local activity for users who have it, synthetic stats otherwise. */
export function useLeaderboard(period: RankingPeriod, now: number): LeaderboardEntry[] {
  const users = useCommunity((s) => s.users);
  const students = useCommunity((s) => s.students);
  const stats = useCommunity((s) => s.stats);
  const progress = useLearning((s) => s.progress);
  const attempts = useLearning((s) => s.attempts);
  const activity = useLearning((s) => s.activity);
  const weights = useSettings((s) => s.ratingWeights);
  const modules = useContent((s) => s.modules);
  const lessons = useContent((s) => s.lessons);
  const seededAt = useSettings((s) => s.seededAt);
  const today = dayKey(now);

  return useMemo(() => {
    const ordered = orderedLessons(modules, lessons);
    const statsBy = new Map(stats.map((s) => [s.userId, s]));
    const inputs: RatingInput[] = users
      .filter((u) => u.role === 'student')
      .map((u) => {
        const profile = students.find((p) => p.userId === u.id);
        const local = attempts.filter((a) => a.userId === u.id);
        const st = statsBy.get(u.id);
        const hasLocal = local.length > 0 || Object.keys(progress[u.id] ?? {}).length > 0;
        if (hasLocal || !st) {
          return {
            userId: u.id,
            displayName: u.displayName,
            avatarColor: u.avatarColor,
            groupId: profile?.groupId ?? null,
            attempts: local.map((a) => ({ date: dayKey(a.finishedAt), percent: a.percent })),
            completedLessons: completedLessonCount(progress[u.id] ?? {}, ordered),
            activeDays: activeDaysFrom(activity[u.id] ?? []),
          };
        }
        return {
          userId: u.id,
          displayName: u.displayName,
          avatarColor: u.avatarColor,
          groupId: profile?.groupId ?? null,
          attempts: st.attempts,
          completedLessons: st.completedLessons,
          activeDays: st.activeDays,
        };
      });
    const firstDay = addDays(dayKey(seededAt), -45);
    return computeLeaderboard(inputs, { period, today, totalLessons: ordered.length, weights, firstDay });
  }, [users, students, stats, progress, attempts, activity, weights, modules, lessons, seededAt, period, today]);
}
