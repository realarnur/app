import { computeAllAccess, DEFAULT_UNLOCK_RULES, isModuleLocked, moduleCompletion, orderedLessons } from '@/domain/unlocking';
import { lesson, moduleOf, progress } from './fixtures';

const NOW = Date.parse('2026-12-10T06:00:00.000Z');
const EXACT = 'Келесі сабақтың ашылуы үшін алдыңғы сабақты аяқтап, тесттен кемінде 80% жинаңыз.';

const lessons = {
  l1: lesson('l1', 1),
  l2: lesson('l2', 2),
  l3: lesson('l3', 1, { moduleId: 'm2' }),
};
const modules = [moduleOf('m2', 2, ['l3']), moduleOf('m1', 1, ['l1', 'l2'])];

describe('lesson unlocking', () => {
  it('orders lessons by module then lesson order', () => {
    expect(orderedLessons(modules, lessons).map((l) => l.id)).toEqual(['l1', 'l2', 'l3']);
  });

  it('opens only the first lesson for a new student, with the exact locked message', () => {
    const a = computeAllAccess(modules, lessons, {}, DEFAULT_UNLOCK_RULES, NOW);
    expect(a.l1.status).toBe('available');
    expect(a.l2.status).toBe('locked');
    expect(a.l2.reason).toBe(EXACT);
    expect(a.l3.status).toBe('locked');
  });

  it('keeps the next lesson locked when the test score is below the threshold', () => {
    const p = { l1: progress('l1', { bestScore: 70, testPassed: false }) };
    expect(computeAllAccess(modules, lessons, p, DEFAULT_UNLOCK_RULES, NOW).l2.status).toBe('locked');
  });

  it('unlocks after completion with a passed test', () => {
    const p = { l1: progress('l1', { bestScore: 85, testPassed: true, completedAt: '2026-12-09T10:00:00.000Z' }) };
    const a = computeAllAccess(modules, lessons, p, DEFAULT_UNLOCK_RULES, NOW);
    expect(a.l1.status).toBe('completed');
    expect(a.l2.status).toBe('available');
  });

  it('waits for the teacher release date even when the previous lesson is done', () => {
    const p = { l1: progress('l1', { testPassed: true, completedAt: '2026-12-09T10:00:00.000Z' }) };
    const scheduled = { ...lessons, l2: lesson('l2', 2, { releaseAt: '2026-12-11T04:00:00.000Z' }) };
    const before = computeAllAccess(modules, scheduled, p, DEFAULT_UNLOCK_RULES, NOW);
    expect(before.l2.status).toBe('scheduled');
    expect(before.l2.reason).toContain('Алматы уақыты');
    const after = computeAllAccess(modules, scheduled, p, DEFAULT_UNLOCK_RULES, Date.parse('2026-12-11T04:00:00.000Z'));
    expect(after.l2.status).toBe('available');
  });

  it('uses the per-lesson passing score override in the message', () => {
    const custom = { ...lessons, l1: lesson('l1', 1, { passingScore: 90 }) };
    expect(computeAllAccess(modules, custom, {}, DEFAULT_UNLOCK_RULES, NOW).l2.reason).toContain('90%');
  });

  it('respects relaxed rules', () => {
    const open = computeAllAccess(modules, lessons, {}, { ...DEFAULT_UNLOCK_RULES, requirePrevious: false, requireTest: false }, NOW);
    expect(open.l3.status).toBe('available');
    const p = { l1: progress('l1', { completedAt: '2026-12-09T10:00:00.000Z', testPassed: false }) };
    const prevOnly = computeAllAccess(modules, lessons, p, { ...DEFAULT_UNLOCK_RULES, requireTest: false }, NOW);
    expect(prevOnly.l2.status).toBe('available');
  });

  it('treats unpublished lessons as locked and skips them in the chain', () => {
    const hidden = { ...lessons, l2: lesson('l2', 2, { published: false }) };
    const p = { l1: progress('l1', { testPassed: true, completedAt: '2026-12-09T10:00:00.000Z' }) };
    const a = computeAllAccess(modules, hidden, p, DEFAULT_UNLOCK_RULES, NOW);
    expect(a.l2.status).toBe('locked');
    expect(a.l3.status).toBe('available');
  });

  it('computes module completion and lock state', () => {
    const p = { l1: progress('l1', { testPassed: true, completedAt: '2026-12-09T10:00:00.000Z' }) };
    expect(moduleCompletion(modules[1], p, lessons)).toBe(50);
    const a = computeAllAccess(modules, lessons, {}, DEFAULT_UNLOCK_RULES, NOW);
    expect(isModuleLocked(modules[0], a)).toBe(true);
    expect(isModuleLocked(modules[1], a)).toBe(false);
  });
});
