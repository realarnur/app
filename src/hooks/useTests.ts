/** What the student can practise right now; shared by Home and Study. */
import { useMemo } from 'react';
import { isAnswered } from '@/domain/scoring';
import { practicePool } from '@/domain/testQuestions';
import { dayKey } from '@/domain/time';
import { useContent, useLearning, useUserAttempts } from '@/store';
import type { ID } from '@/types/models';

export function useTestOverview(userId: ID, now: number) {
  const session = useLearning((s) => s.sessions[userId] ?? null);
  const mistakes = useLearning((s) => s.mistakes);
  const questions = useContent((s) => s.questions);
  const modules = useContent((s) => s.modules);
  const lessons = useContent((s) => s.lessons);
  const attempts = useUserAttempts(userId);
  // Labels show what a generated test will really contain while the question bank is still small.
  const pool = useMemo(() => practicePool(questions, lessons, modules).length, [questions, lessons, modules]);
  return {
    session,
    /** Questions of the running test with a real answer (a cleared choice does not count). */
    answered: session ? session.questionIds.filter((id) => questions[id] && isAnswered(questions[id], session.responses[id])).length : 0,
    pool,
    dailyDone: attempts.some((a) => a.testId === `daily-${dayKey(now)}`),
    openMistakes: mistakes.filter((m) => m.userId === userId && !m.resolved && questions[m.questionId]).length,
  };
}
