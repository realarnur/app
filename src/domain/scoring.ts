/**
 * Test scoring engine. Pure functions — no UI, no storage.
 *
 * Scoring rules (demo configuration, documented in IMPLEMENTATION_STATUS.md):
 *  - single / context / image / map: full points only for the correct option.
 *  - multiple: full points only when the selected set equals the correct set.
 *  - matching: points split evenly per correctly matched pair (partial credit).
 *  - ordering: full points only for the exact chronological order.
 */
import type {
  ActiveTestSession,
  ID,
  MatchPair,
  Question,
  QuestionResult,
  TestAttempt,
  TestResponse,
  TopicScore,
} from '@/types/models';
import { createRng, hashString, shuffle } from './random';

export function isAnswered(q: Question, r: TestResponse | undefined): boolean {
  if (!r) return false;
  switch (q.type) {
    case 'matching':
      return !!r.matching && Object.keys(r.matching).length > 0;
    case 'ordering':
      return !!r.order && r.order.length > 0;
    default:
      return !!r.selectedOptionIds && r.selectedOptionIds.length > 0;
  }
}

/** Pairs may share a right-hand text («XVIII ғ.» twice), so the text decides, not the pair it came from. */
export function isPairCorrect(pairs: readonly MatchPair[], leftId: ID, chosenId: ID | undefined): boolean {
  if (!chosenId) return false;
  if (chosenId === leftId) return true;
  const right = pairs.find((p) => p.id === leftId)?.right;
  return right !== undefined && pairs.find((p) => p.id === chosenId)?.right === right;
}

function sameSet(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false;
  const s = new Set(a);
  return b.every((x) => s.has(x));
}

export function evaluateQuestion(q: Question, r: TestResponse | undefined): QuestionResult {
  const max = q.points;
  const answered = isAnswered(q, r);
  if (!answered || !r) return { questionId: q.id, correct: false, answered: false, earned: 0, max };

  switch (q.type) {
    case 'matching': {
      const pairs = q.pairs ?? [];
      const ok = pairs.filter((p) => isPairCorrect(pairs, p.id, r.matching?.[p.id])).length;
      const earned = pairs.length ? Math.round((ok / pairs.length) * max * 100) / 100 : 0;
      return { questionId: q.id, correct: ok === pairs.length && pairs.length > 0, answered, earned, max };
    }
    case 'ordering': {
      const expected = (q.orderItems ?? []).map((i) => i.id);
      const correct = expected.length > 0 && expected.every((id, i) => r.order?.[i] === id);
      return { questionId: q.id, correct, answered, earned: correct ? max : 0, max };
    }
    default: {
      const correct = sameSet(q.correctOptionIds ?? [], r.selectedOptionIds ?? []);
      return { questionId: q.id, correct, answered, earned: correct ? max : 0, max };
    }
  }
}

export interface ScoreSummary {
  results: QuestionResult[];
  score: number;
  maxScore: number;
  percent: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  byTopic: TopicScore[];
}

export function scoreResponses(questions: Question[], responses: Record<ID, TestResponse>): ScoreSummary {
  const results = questions.map((q) => evaluateQuestion(q, responses[q.id]));
  const score = Math.round(results.reduce((s, r) => s + r.earned, 0) * 100) / 100;
  const maxScore = results.reduce((s, r) => s + r.max, 0);
  const correctCount = results.filter((r) => r.correct).length;
  const unansweredCount = results.filter((r) => !r.answered).length;
  const incorrectCount = results.length - correctCount - unansweredCount;

  const topicMap = new Map<ID, TopicScore>();
  questions.forEach((q, i) => {
    const t = topicMap.get(q.moduleId) ?? { moduleId: q.moduleId, correct: 0, total: 0 };
    t.total += 1;
    if (results[i].correct) t.correct += 1;
    topicMap.set(q.moduleId, t);
  });

  return {
    results,
    score,
    maxScore,
    percent: maxScore ? Math.round((score / maxScore) * 100) : 0,
    correctCount,
    incorrectCount,
    unansweredCount,
    byTopic: [...topicMap.values()],
  };
}

export interface SessionInit {
  questionIds: ID[];
  optionOrder: Record<ID, ID[]>;
}

/**
 * Builds the randomised presentation of a test. Question and option identifiers stay
 * stable — only their display order changes — so scoring never depends on position.
 */
export function buildSessionOrder(
  questions: Question[],
  opts: { shuffleQuestions: boolean; shuffleOptions: boolean; seed: string },
): SessionInit {
  const rng = createRng(hashString(opts.seed));
  const ordered = opts.shuffleQuestions ? shuffle(questions, rng) : questions.slice();
  const optionOrder: Record<ID, ID[]> = {};
  for (const q of ordered) {
    if (q.options?.length) {
      const ids = q.options.map((o) => o.id);
      optionOrder[q.id] = opts.shuffleOptions ? shuffle(ids, rng) : ids;
    } else if (q.type === 'ordering' && q.orderItems) {
      // Ensure the starting arrangement is never already correct.
      let ids = shuffle(
        q.orderItems.map((i) => i.id),
        rng,
      );
      if (ids.every((id, i) => id === q.orderItems![i].id)) ids = ids.slice().reverse();
      optionOrder[q.id] = ids;
    } else if (q.type === 'matching' && q.pairs) {
      optionOrder[q.id] = shuffle(
        q.pairs.map((p) => p.id),
        rng,
      );
    }
  }
  return { questionIds: ordered.map((q) => q.id), optionOrder };
}

export function finalizeAttempt(
  session: ActiveTestSession,
  questions: Question[],
  finishedAt: Date,
  attemptId: ID,
  autoSubmitted: boolean,
): TestAttempt {
  const byId = new Map(questions.map((q) => [q.id, q]));
  const ordered = session.questionIds.map((id) => byId.get(id)).filter((q): q is Question => !!q);
  const s = scoreResponses(ordered, session.responses);
  const startedMs = new Date(session.startedAt).getTime();
  let durationSec = Math.max(0, Math.round((finishedAt.getTime() - startedMs) / 1000));
  if (session.deadlineAt) {
    const limit = Math.round((new Date(session.deadlineAt).getTime() - startedMs) / 1000);
    durationSec = Math.min(durationSec, limit);
  }
  return {
    id: attemptId,
    userId: session.userId,
    testId: session.testId,
    kind: session.kind,
    title: session.title,
    startedAt: session.startedAt,
    finishedAt: finishedAt.toISOString(),
    durationSec,
    questionIds: session.questionIds,
    optionOrder: session.optionOrder,
    responses: session.responses,
    ...s,
    passed: s.percent >= session.passingScore,
    passingScore: session.passingScore,
    autoSubmitted,
  };
}

/** ҰБТ-style point projection used on the analytics screen (demo: 20-point scale). */
export function toUntScale(percent: number, maxPoints = 20): number {
  return Math.round((percent / 100) * maxPoints);
}
