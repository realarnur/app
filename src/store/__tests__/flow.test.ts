/**
 * Integration: the real stores + scoring engine + unlocking rules working together.
 */
import { computeAllAccess, orderedLessons } from '@/domain/unlocking';
import { demoCompleteLesson, simulateAttempt } from '@/services/demo';
import { resetDemoData, useContent, useLearning, useSettings } from '@/store';

const USER = 'u-integration-test';

function access() {
  const { modules, lessons } = useContent.getState();
  return computeAllAccess(modules, lessons, useLearning.getState().progress[USER] ?? {}, useSettings.getState().unlockRules, Date.now());
}

describe('learning flow', () => {
  beforeEach(() => resetDemoData());

  it('keeps lesson 2 locked after a 70% attempt and unlocks it after passing', () => {
    const { modules, lessons, tests, questions } = useContent.getState();
    const [first, second] = orderedLessons(modules, lessons);
    // Ensure the second lesson is not waiting for a teacher release in the seed.
    useContent.setState((s) => ({ lessons: { ...s.lessons, [second.id]: { ...s.lessons[second.id], releaseAt: null } } }));
    expect(access()[first.id].status).toBe('available');
    expect(access()[second.id].status).toBe('locked');

    const qs = tests[first.testId].questionIds.map((id) => questions[id]);
    const low = simulateAttempt({ userId: USER, testId: first.testId, kind: 'lesson', title: 't', questions: qs, targetPercent: 60, passingScore: 80, lessonId: first.id });
    expect(low?.passed).toBe(false);
    expect(useLearning.getState().progress[USER]?.[first.id]?.completedAt ?? null).toBeNull();
    expect(access()[second.id].status).toBe('locked');
    // Wrong answers become mistakes for the «Қателер» review.
    expect(useLearning.getState().mistakes.some((m) => m.userId === USER && !m.resolved)).toBe(true);

    expect(demoCompleteLesson(USER, first.id, 100)).toBe(true);
    expect(access()[first.id].status).toBe('completed');
    expect(access()[second.id].status).toBe('available');
  });

  it('records attempts for analytics and resets cleanly', () => {
    const { modules, lessons } = useContent.getState();
    demoCompleteLesson(USER, orderedLessons(modules, lessons)[0].id, 90);
    expect(useLearning.getState().attempts.filter((a) => a.userId === USER)).toHaveLength(1);
    resetDemoData();
    expect(useLearning.getState().attempts.filter((a) => a.userId === USER)).toHaveLength(0);
  });
});
