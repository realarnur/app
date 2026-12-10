/**
 * Demo scenario helpers for the prototype control panel (/demo).
 * They drive the REAL stores and the REAL scoring engine, so every derived screen
 * (unlocking, analytics, ranking, certificate) reacts exactly as it would to genuine study.
 */
import { createRng, hashString, shuffle } from '@/domain/random';
import { orderedLessons, passingScoreFor } from '@/domain/unlocking';
import { nowMs, useCommunity, useContent, useLearning, useSettings } from '@/store';
import type { ID, Question, TestAttempt, TestResponse } from '@/types/models';

function correctResponse(q: Question): TestResponse {
  switch (q.type) {
    case 'matching':
      return { questionId: q.id, matching: Object.fromEntries((q.pairs ?? []).map((p) => [p.id, p.id])) };
    case 'ordering':
      return { questionId: q.id, order: (q.orderItems ?? []).map((i) => i.id) };
    default:
      return { questionId: q.id, selectedOptionIds: [...(q.correctOptionIds ?? [])] };
  }
}

function wrongResponse(q: Question): TestResponse {
  switch (q.type) {
    case 'matching': {
      const ids = (q.pairs ?? []).map((p) => p.id);
      return { questionId: q.id, matching: Object.fromEntries(ids.map((id, i) => [id, ids[(i + 1) % ids.length]])) };
    }
    case 'ordering':
      return { questionId: q.id, order: (q.orderItems ?? []).map((i) => i.id).reverse() };
    default: {
      const wrong = (q.options ?? []).find((o) => !(q.correctOptionIds ?? []).includes(o.id));
      return { questionId: q.id, selectedOptionIds: wrong ? [wrong.id] : [] };
    }
  }
}

/** Runs a test through the real session + scoring pipeline, answering ≈ `targetPercent` correctly. */
export function simulateAttempt(opts: {
  userId: ID;
  testId: string;
  kind: TestAttempt['kind'];
  title: string;
  questions: Question[];
  targetPercent: number;
  passingScore: number;
  lessonId?: ID;
}): TestAttempt | null {
  const store = useLearning.getState();
  const previous = store.sessions[opts.userId] ?? null;
  store.startSession({
    userId: opts.userId,
    testId: opts.testId,
    kind: opts.kind,
    title: opts.title,
    questions: opts.questions,
    timeLimitSec: 0,
    passingScore: opts.passingScore,
    shuffleQuestions: false,
    shuffleOptions: false,
  });
  const rng = createRng(hashString(opts.testId + nowMs()));
  const nCorrect = Math.round((opts.targetPercent / 100) * opts.questions.length);
  const correctIds = new Set(shuffle(opts.questions, rng).slice(0, nCorrect).map((q) => q.id));
  opts.questions.forEach((q) => store.answer(opts.userId, correctIds.has(q.id) ? correctResponse(q) : wrongResponse(q)));
  const attempt = useLearning.getState().submitSession(opts.userId, opts.questions, false, opts.lessonId);
  // Restore an interrupted real session, if there was one.
  if (previous) useLearning.setState((s) => ({ sessions: { ...s.sessions, [opts.userId]: previous } }));
  return attempt;
}

function lessonQuestions(lessonId: ID): { questions: Question[]; testId: string; title: string } {
  const { lessons, tests, questions } = useContent.getState();
  const lesson = lessons[lessonId];
  const test = lesson ? tests[lesson.testId] : undefined;
  const qs = (test?.questionIds ?? []).map((id) => questions[id]).filter(Boolean);
  return { questions: qs, testId: test?.id ?? `lesson-${lessonId}`, title: test?.title ?? lesson?.title ?? '' };
}

/** Completes one lesson as a student would: marks every section and passes its test with `percent`. */
export function demoCompleteLesson(userId: ID, lessonId: ID, percent = 90): boolean {
  const learning = useLearning.getState();
  (['videoWatched', 'theoryRead', 'summaryRead', 'slidesViewed'] as const).forEach((s) => learning.markSection(userId, lessonId, s));
  const { questions, testId, title } = lessonQuestions(lessonId);
  const lesson = useContent.getState().lessons[lessonId];
  const pass = lesson ? passingScoreFor(lesson, useSettings.getState().unlockRules) : 80;
  if (questions.length) simulateAttempt({ userId, testId, kind: 'lesson', title, questions, targetPercent: percent, passingScore: pass, lessonId });
  else {
    useLearning.setState((s) => {
      const mine = s.progress[userId] ?? {};
      const p = mine[lessonId];
      return p ? { progress: { ...s.progress, [userId]: { ...mine, [lessonId]: { ...p, testPassed: true, bestScore: percent } } } } : {};
    });
    learning.completeLesson(userId, lessonId);
  }
  learning.addStudyTime(userId, lessonId, 25 * 60);
  return !!useLearning.getState().progress[userId]?.[lessonId]?.completedAt;
}

/** First lesson in course order that is not yet completed. */
export function nextIncompleteLesson(userId: ID): ID | null {
  const { modules, lessons } = useContent.getState();
  const progress = useLearning.getState().progress[userId] ?? {};
  return orderedLessons(modules, lessons).find((l) => !progress[l.id]?.completedAt)?.id ?? null;
}

/** Completes every published lesson and passes the demo ҰБТ test — enables the certificate flow. */
export function demoCompleteCourse(userId: ID): number {
  const { modules, lessons, questions } = useContent.getState();
  let n = 0;
  for (const l of orderedLessons(modules, lessons)) {
    if (!useLearning.getState().progress[userId]?.[l.id]?.completedAt) {
      demoCompleteLesson(userId, l.id, 86 + (n % 3) * 4);
      n++;
    }
  }
  const { untConfig } = useSettings.getState();
  const pool = shuffle(Object.values(questions), createRng(hashString('demo-unt' + nowMs()))).slice(0, untConfig.questionCount);
  simulateAttempt({ userId, testId: 'unt', kind: 'unt', title: 'ҰБТ сынақ тесті (демо)', questions: pool, targetPercent: 85, passingScore: untConfig.passingScore });
  useCommunity.getState().notify({ userId, type: 'result', title: 'Курс аяқталды (демо)', body: 'Сертификат алуға болады.', route: '/certificate' });
  return n;
}
