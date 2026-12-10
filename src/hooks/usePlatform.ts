/** Platform-wide aggregates for the admin dashboard and analytics (local + synthetic demo data). */
import { useMemo } from 'react';
import { addDays, dayKey, lastNDays } from '@/domain/time';
import { useCommunity, useContent, useLearning } from '@/store';
import { useStudentRows } from './useTeacher';

export function usePlatformStats(now: number) {
  const users = useCommunity((s) => s.users);
  const groups = useCommunity((s) => s.groups);
  const lessons = useContent((s) => s.lessons);
  const questions = useContent((s) => s.questions);
  const tests = useContent((s) => s.tests);
  const mistakes = useLearning((s) => s.mistakes);
  const rows = useStudentRows('all', now);
  const today = dayKey(now);

  return useMemo(() => {
    const byRole = { student: 0, teacher: 0, admin: 0 };
    users.forEach((u) => byRole[u.role]++);
    const allAttempts = rows.flatMap((r) => r.attempts);
    const avg = allAttempts.length ? Math.round(allAttempts.reduce((s, a) => s + a.percent, 0) / allAttempts.length) : null;
    const days = lastNDays(today, 14);
    const activeByDay = days.map((d) => ({
      day: d,
      students: rows.filter((r) => r.attempts.some((a) => a.date === d) || r.lastActive === d).length,
      tests: allAttempts.filter((a) => a.date === d).length,
    }));
    const active7 = rows.filter((r) => r.active7 > 0).length;
    const buckets = [0, 20, 40, 60, 80].map((from) => ({
      from,
      label: `${from}–${from === 80 ? 100 : from + 19}%`,
      count: allAttempts.filter((a) => a.percent >= from && (from === 80 ? a.percent <= 100 : a.percent < from + 20)).length,
    }));
    const missCount = new Map<string, number>();
    mistakes.forEach((m) => missCount.set(m.questionId, (missCount.get(m.questionId) ?? 0) + m.timesWrong));
    const hardest = [...missCount.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([id, n]) => ({ question: questions[id], n }))
      .filter((x) => !!x.question);
    const lessonList = Object.values(lessons);
    return {
      byRole,
      groups: groups.length,
      lessonsTotal: lessonList.length,
      lessonsPublished: lessonList.filter((l) => l.published).length,
      lessonsFull: lessonList.filter((l) => l.full).length,
      questions: Object.keys(questions).length,
      tests: Object.keys(tests).length,
      attempts: allAttempts.length,
      avg,
      active7,
      activeByDay,
      buckets,
      hardest,
      rows,
      weekAgo: addDays(today, -6),
    };
  }, [users, groups, lessons, questions, tests, mistakes, rows, today]);
}
