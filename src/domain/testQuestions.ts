/** Which questions students may meet (pure): nothing from drafts, hidden modules or deleted lessons. */
import type { ID, Lesson, Module, Question, Test } from '@/types/models';

const isLessonOpen = (q: Question, lessons: Record<ID, Lesson>) => !q.lessonId || !!lessons[q.lessonId]?.published;

/** The bank that generated tests (daily, mixed, ҰБТ, by topic) draw from. */
export function practicePool(questions: Record<ID, Question>, lessons: Record<ID, Lesson>, modules: Module[]): Question[] {
  const open = new Set(modules.filter((m) => m.published).map((m) => m.id));
  return Object.values(questions).filter((q) => open.has(q.moduleId) && isLessonOpen(q, lessons));
}

/** Questions of a stored test. A module exam grows with the bank by itself, so it also skips drafts. */
export function questionsOfTest(test: Test, questions: Record<ID, Question>, lessons: Record<ID, Lesson>): Question[] {
  const found = test.questionIds.map((id) => questions[id]).filter((q): q is Question => !!q);
  return test.kind === 'module' ? found.filter((q) => isLessonOpen(q, lessons)) : found;
}
