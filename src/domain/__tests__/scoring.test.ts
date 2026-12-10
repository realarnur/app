import { buildSessionOrder, evaluateQuestion, finalizeAttempt, scoreResponses, toUntScale } from '@/domain/scoring';
import type { ActiveTestSession, Question } from '@/types/models';
import { single } from './fixtures';

const multiple: Question = {
  ...single('q-multi'),
  type: 'multiple',
  correctOptionIds: ['a', 'c'],
};
const matching: Question = {
  ...single('q-match'),
  type: 'matching',
  options: undefined,
  correctOptionIds: undefined,
  points: 2,
  pairs: [
    { id: 'p1', left: 'Абылай', right: 'XVIII ғ.' },
    { id: 'p2', left: 'Керей', right: 'XV ғ.' },
    { id: 'p3', left: 'Тәуке', right: 'XVII ғ.' },
    { id: 'p4', left: 'Қасым', right: 'XVI ғ.' },
  ],
};
const ordering: Question = {
  ...single('q-order'),
  type: 'ordering',
  options: undefined,
  correctOptionIds: undefined,
  orderItems: [
    { id: 'o1', text: '1465' },
    { id: 'o2', text: '1511' },
    { id: 'o3', text: '1680' },
  ],
};

describe('evaluateQuestion', () => {
  it('scores single choice', () => {
    const q = single('q1', 'b');
    expect(evaluateQuestion(q, { questionId: 'q1', selectedOptionIds: ['b'] }).correct).toBe(true);
    expect(evaluateQuestion(q, { questionId: 'q1', selectedOptionIds: ['a'] }).earned).toBe(0);
    expect(evaluateQuestion(q, undefined)).toMatchObject({ answered: false, earned: 0 });
  });

  it('requires the exact set for multiple choice', () => {
    expect(evaluateQuestion(multiple, { questionId: 'q-multi', selectedOptionIds: ['c', 'a'] }).correct).toBe(true);
    expect(evaluateQuestion(multiple, { questionId: 'q-multi', selectedOptionIds: ['a'] }).correct).toBe(false);
    expect(evaluateQuestion(multiple, { questionId: 'q-multi', selectedOptionIds: ['a', 'b', 'c'] }).correct).toBe(false);
  });

  it('gives partial credit for matching', () => {
    const r = evaluateQuestion(matching, { questionId: 'q-match', matching: { p1: 'p1', p2: 'p2', p3: 'p4', p4: 'p3' } });
    expect(r.correct).toBe(false);
    expect(r.earned).toBe(1); // 2 of 4 pairs × 2 points
    const all = evaluateQuestion(matching, { questionId: 'q-match', matching: { p1: 'p1', p2: 'p2', p3: 'p3', p4: 'p4' } });
    expect(all).toMatchObject({ correct: true, earned: 2 });
  });

  it('requires the exact chronological order', () => {
    expect(evaluateQuestion(ordering, { questionId: 'q-order', order: ['o1', 'o2', 'o3'] }).correct).toBe(true);
    expect(evaluateQuestion(ordering, { questionId: 'q-order', order: ['o2', 'o1', 'o3'] }).correct).toBe(false);
  });
});

describe('scoreResponses', () => {
  it('summarises a mixed test with topic breakdown', () => {
    const qs = [single('q1', 'a', 'm1'), single('q2', 'b', 'm1'), single('q3', 'c', 'm2'), single('q4', 'd', 'm2')];
    const s = scoreResponses(qs, {
      q1: { questionId: 'q1', selectedOptionIds: ['a'] },
      q2: { questionId: 'q2', selectedOptionIds: ['a'] },
      q3: { questionId: 'q3', selectedOptionIds: ['c'] },
    });
    expect(s).toMatchObject({ score: 2, maxScore: 4, percent: 50, correctCount: 2, incorrectCount: 1, unansweredCount: 1 });
    expect(s.byTopic).toEqual([
      { moduleId: 'm1', correct: 1, total: 2 },
      { moduleId: 'm2', correct: 1, total: 2 },
    ]);
  });
});

describe('buildSessionOrder', () => {
  const qs = [single('q1'), single('q2'), single('q3'), single('q4'), single('q5'), ordering];

  it('is deterministic for a seed and keeps ids stable', () => {
    const a = buildSessionOrder(qs, { shuffleQuestions: true, shuffleOptions: true, seed: 'x' });
    const b = buildSessionOrder(qs, { shuffleQuestions: true, shuffleOptions: true, seed: 'x' });
    expect(a).toEqual(b);
    expect([...a.questionIds].sort()).toEqual(qs.map((q) => q.id).sort());
    expect([...a.optionOrder.q1].sort()).toEqual(['a', 'b', 'c', 'd']);
  });

  it('never starts an ordering question already solved', () => {
    for (let i = 0; i < 50; i++) {
      const s = buildSessionOrder([ordering], { shuffleQuestions: false, shuffleOptions: true, seed: `s${i}` });
      expect(s.optionOrder['q-order']).not.toEqual(['o1', 'o2', 'o3']);
    }
  });
});

describe('finalizeAttempt', () => {
  it('applies the passing score and caps duration at the deadline', () => {
    const qs = [single('q1'), single('q2'), single('q3'), single('q4'), single('q5')];
    const session: ActiveTestSession = {
      id: 's',
      userId: 'u',
      testId: 't',
      kind: 'lesson',
      title: 'T',
      questionIds: qs.map((q) => q.id),
      optionOrder: {},
      responses: Object.fromEntries(qs.slice(0, 4).map((q) => [q.id, { questionId: q.id, selectedOptionIds: ['a'] }])),
      flagged: [],
      currentIndex: 0,
      startedAt: '2026-12-10T05:00:00.000Z',
      deadlineAt: '2026-12-10T05:10:00.000Z',
      passingScore: 80,
    };
    const a = finalizeAttempt(session, qs, new Date('2026-12-10T05:30:00.000Z'), 'a1', true);
    expect(a.percent).toBe(80);
    expect(a.passed).toBe(true);
    expect(a.durationSec).toBe(600);
    const b = finalizeAttempt({ ...session, passingScore: 85 }, qs, new Date('2026-12-10T05:05:00.000Z'), 'a2', false);
    expect(b.passed).toBe(false);
    expect(b.durationSec).toBe(300);
  });

  it('projects onto the 20-point demo scale', () => {
    expect(toUntScale(80)).toBe(16);
    expect(toUntScale(100)).toBe(20);
  });
});
