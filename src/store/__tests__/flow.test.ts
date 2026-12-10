/**
 * Integration: the real stores + scoring engine + unlocking rules working together.
 * The seed ships without lessons, so this test loads two small fixture lessons itself.
 */
import { lesson, moduleOf, single } from '@/domain/__tests__/fixtures';
import { computeAllAccess, orderedLessons } from '@/domain/unlocking';
import { demoCompleteLesson, simulateAttempt } from '@/services/demo';
import { resetDemoData, useContent, useLearning, useSettings } from '@/store';
import type { Test } from '@/types/models';

const USER = 'u-integration-test';

function loadFixtureCourse() {
  const questions = Object.fromEntries(['q1', 'q2', 'q3', 'q4', 'q5'].map((id) => [id, { ...single(id), lessonId: 'fx1', moduleId: 'fxm' }]));
  const mk = (lessonId: string): Test => ({
    id: `t-${lessonId}`,
    kind: 'lesson',
    title: 'T',
    questionIds: Object.keys(questions),
    timeLimitSec: 0,
    passingScore: 80,
    shuffleQuestions: false,
    shuffleOptions: false,
    lessonId,
    moduleId: 'fxm',
    published: true,
  });
  useContent.setState({
    modules: [moduleOf('fxm', 1, ['fx1', 'fx2'], { examTestId: 't-fxm' })],
    lessons: { fx1: lesson('fx1', 1, { moduleId: 'fxm' }), fx2: lesson('fx2', 2, { moduleId: 'fxm' }) },
    questions,
    tests: { 't-fx1': mk('fx1'), 't-fx2': mk('fx2') },
  });
}

function access() {
  const { modules, lessons } = useContent.getState();
  return computeAllAccess(modules, lessons, useLearning.getState().progress[USER] ?? {}, useSettings.getState().unlockRules, Date.now());
}

describe('learning flow', () => {
  beforeEach(() => {
    resetDemoData();
    loadFixtureCourse();
  });

  it('keeps lesson 2 locked after a 60% attempt and unlocks it after passing', () => {
    const { lessons, tests, questions } = useContent.getState();
    const [first, second] = orderedLessons(useContent.getState().modules, lessons);
    expect(access()[first.id].status).toBe('available');
    expect(access()[second.id].status).toBe('locked');

    const qs = tests[first.testId].questionIds.map((id) => questions[id]);
    const low = simulateAttempt({ userId: USER, testId: first.testId, kind: 'lesson', title: 't', questions: qs, targetPercent: 60, passingScore: 80, lessonId: first.id });
    expect(low?.passed).toBe(false);
    expect(useLearning.getState().progress[USER]?.[first.id]?.completedAt ?? null).toBeNull();
    expect(access()[second.id].status).toBe('locked');
    expect(useLearning.getState().mistakes.some((m) => m.userId === USER && !m.resolved)).toBe(true);

    expect(demoCompleteLesson(USER, first.id, 100)).toBe(true);
    expect(access()[first.id].status).toBe('completed');
    expect(access()[second.id].status).toBe('available');
  });

  it('records attempts for analytics and resets cleanly', () => {
    demoCompleteLesson(USER, 'fx1', 90);
    expect(useLearning.getState().attempts.filter((a) => a.userId === USER)).toHaveLength(1);
    resetDemoData();
    expect(useLearning.getState().attempts.filter((a) => a.userId === USER)).toHaveLength(0);
    expect(Object.keys(useContent.getState().lessons)).toEqual(['l01a', 'l01b']);
  });
});
