/** What the student can practise right now; shared by Home and Tests. */
import { useMemo } from 'react';
import { dayKey } from '@/domain/time';
import { useContent, useLearning, useUserAttempts } from '@/store';
import type { ID } from '@/types/models';

export function useTestOverview(userId: ID, now: number) {
  const session = useLearning((s) => s.sessions[userId] ?? null);
  const mistakes = useLearning((s) => s.mistakes);
  const questions = useContent((s) => s.questions);
  const lessons = useContent((s) => s.lessons);
  const attempts = useUserAttempts(userId);
  // Labels show what a generated test will really contain while the question bank is still small.
  const pool = useMemo(() => Object.values(questions).filter((q) => !q.lessonId || lessons[q.lessonId]?.published !== false).length, [questions, lessons]);
  return {
    session,
    pool,
    dailyDone: attempts.some((a) => a.testId === `daily-${dayKey(now)}`),
    openMistakes: mistakes.filter((m) => m.userId === userId && !m.resolved).length,
  };
}
