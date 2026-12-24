/** Teacher-side derived data: a uniform per-student summary from local activity or synthetic demo stats. */
import { useMemo } from 'react';
import { completedLessonCount } from '@/domain/analytics';
import { activeInRange, uniqueSortedDays } from '@/domain/streak';
import { addDays, dayKey } from '@/domain/time';
import { orderedLessons } from '@/domain/unlocking';
import { useCommunity, useContent, useLearning } from '@/store';
import type { DayKey, Group, ID, StudentProfile, User } from '@/types/models';
import { activeDaysFrom } from './useStudent';

export interface StudentRow {
  user: User;
  profile: StudentProfile | undefined;
  groupId: ID | null;
  attempts: { date: DayKey; percent: number; moduleId: ID }[];
  avgPercent: number | null;
  completed: number;
  completionPct: number;
  lastActive: DayKey | null;
  active7: number;
  atRisk: boolean;
  riskReason: string | null;
  /** True when the row comes from real on-device activity rather than synthetic demo stats. */
  live: boolean;
}

export function useStudentRows(groupIds: ID[] | 'all', now: number): StudentRow[] {
  const users = useCommunity((s) => s.users);
  const students = useCommunity((s) => s.students);
  const stats = useCommunity((s) => s.stats);
  const progress = useLearning((s) => s.progress);
  const attempts = useLearning((s) => s.attempts);
  const activity = useLearning((s) => s.activity);
  const modules = useContent((s) => s.modules);
  const lessons = useContent((s) => s.lessons);
  const today = dayKey(now);
  const key = groupIds === 'all' ? 'all' : groupIds.join(',');

  return useMemo(() => {
    const ordered = orderedLessons(modules, lessons);
    const total = ordered.length || 1;
    const statsBy = new Map(stats.map((s) => [s.userId, s]));
    const wanted = groupIds === 'all' ? null : new Set(groupIds);
    return users
      .filter((u) => u.role === 'student')
      .map((u) => ({ u, p: students.find((x) => x.userId === u.id) }))
      .filter(({ p }) => !wanted || (p?.groupId && wanted.has(p.groupId)))
      .map(({ u, p }) => {
        const local = attempts.filter((a) => a.userId === u.id);
        const st = statsBy.get(u.id);
        const live = local.length > 0 || Object.keys(progress[u.id] ?? {}).length > 0 || !st;
        const att = live
          ? local.map((a) => ({ date: dayKey(a.finishedAt), percent: a.percent, moduleId: a.byTopic[0]?.moduleId ?? '' }))
          : st!.attempts;
        const days = uniqueSortedDays(live ? activeDaysFrom(activity[u.id] ?? []) : st!.activeDays);
        const completed = live ? completedLessonCount(progress[u.id] ?? {}, ordered) : Math.min(st!.completedLessons, total);
        const avg = att.length ? Math.round(att.reduce((s, a) => s + a.percent, 0) / att.length) : null;
        const lastActive = days.length ? days[days.length - 1] : null;
        const active7 = activeInRange(days, addDays(today, -6), today);
        const inactiveDays = lastActive ? Math.round((Date.parse(today) - Date.parse(lastActive)) / 86_400_000) : 99;
        const riskReason = avg !== null && avg < 60 ? `Орташа нәтиже төмен (${avg}%)` : inactiveDays >= 5 ? `${inactiveDays >= 99 ? 'Белсенділік жоқ' : `${inactiveDays} күн белсенді емес`}` : null;
        return {
          user: u,
          profile: p,
          groupId: p?.groupId ?? null,
          attempts: att,
          avgPercent: avg,
          completed,
          completionPct: Math.round((completed / total) * 100),
          lastActive,
          active7,
          atRisk: !!riskReason,
          riskReason,
          live,
        };
      })
      .sort((a, b) => a.user.fullName.localeCompare(b.user.fullName, 'kk'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [users, students, stats, progress, attempts, activity, modules, lessons, today, key]);
}

export function useTeacherGroups(teacherId: ID): Group[] {
  const groups = useCommunity((s) => s.groups);
  return useMemo(() => groups.filter((g) => g.teacherId === teacherId), [groups, teacherId]);
}

/** Average percent per module across the given rows. */
export function moduleAverages(rows: StudentRow[], moduleIds: ID[]): { moduleId: ID; percent: number | null; n: number }[] {
  return moduleIds.map((m) => {
    const list = rows.flatMap((r) => r.attempts.filter((a) => a.moduleId === m));
    return { moduleId: m, percent: list.length ? Math.round(list.reduce((s, a) => s + a.percent, 0) / list.length) : null, n: list.length };
  });
}
