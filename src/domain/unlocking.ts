/**
 * Configurable lesson unlocking.
 *
 * A lesson is available only when ALL configured conditions are met:
 *  1. it is published;
 *  2. its teacher-defined release moment (if any) has arrived;
 *  3. the previous lesson in course order is completed (if `requirePrevious`);
 *  4. the previous mandatory test was passed with ≥ passing threshold (if `requireTest`).
 */
import type { Lesson, LessonProgress, LessonStatus, Module } from '@/types/models';
import { formatDateTime } from './time';

export interface UnlockRules {
  defaultPassingScore: number;
  requirePrevious: boolean;
  requireTest: boolean;
}

export const DEFAULT_UNLOCK_RULES: UnlockRules = {
  defaultPassingScore: 80,
  requirePrevious: true,
  requireTest: true,
};

export interface LessonAccess {
  status: LessonStatus;
  /** Explanation shown to the student when the lesson is not available. */
  reason: string | null;
  releaseAt: string | null;
}

export function passingScoreFor(lesson: Lesson, rules: UnlockRules): number {
  return lesson.passingScore ?? rules.defaultPassingScore;
}

/** Lessons in course order (module order, then lesson order), published only. */
export function orderedLessons(modules: Module[], lessons: Record<string, Lesson>): Lesson[] {
  return modules
    .filter((m) => m.published)
    .sort((a, b) => a.order - b.order)
    .flatMap((m) =>
      m.lessonIds
        .map((id) => lessons[id])
        .filter((l): l is Lesson => !!l && l.published)
        .sort((a, b) => a.order - b.order),
    );
}

export function isLessonComplete(p: LessonProgress | undefined): boolean {
  return !!p?.completedAt;
}

export function computeLessonAccess(
  lesson: Lesson,
  previous: Lesson | null,
  progress: Record<string, LessonProgress>,
  rules: UnlockRules,
  now: number,
): LessonAccess {
  const own = progress[lesson.id];
  if (own?.completedAt) return { status: 'completed', reason: null, releaseAt: lesson.releaseAt };

  if (!lesson.published) {
    return { status: 'locked', reason: 'Сабақ әлі жарияланбаған.', releaseAt: null };
  }

  if (previous) {
    const prev = progress[previous.id];
    const threshold = passingScoreFor(previous, rules);
    const prevDone = isLessonComplete(prev);
    const prevPassed = !!prev?.testPassed;
    if (rules.requirePrevious && rules.requireTest && (!prevDone || !prevPassed)) {
      return {
        status: 'locked',
        // Exact wording required by the product brief (threshold is 80% by default).
        reason: `Келесі сабақтың ашылуы үшін алдыңғы сабақты аяқтап, тесттен кемінде ${threshold}% жинаңыз.`,
        releaseAt: lesson.releaseAt,
      };
    }
    if (rules.requirePrevious && !rules.requireTest && !prevDone) {
      return {
        status: 'locked',
        reason: `Алдымен «${previous.title}» сабағын аяқтаңыз.`,
        releaseAt: lesson.releaseAt,
      };
    }
    if (!rules.requirePrevious && rules.requireTest && !prevPassed) {
      return {
        status: 'locked',
        reason: `Алдыңғы сабақтың тестінен кемінде ${threshold}% жинаңыз.`,
        releaseAt: lesson.releaseAt,
      };
    }
  }

  if (lesson.releaseAt && new Date(lesson.releaseAt).getTime() > now) {
    return {
      status: 'scheduled',
      reason: `Сабақ ${formatDateTime(lesson.releaseAt)} (Алматы уақыты) ашылады.`,
      releaseAt: lesson.releaseAt,
    };
  }

  if (own) return { status: 'in_progress', reason: null, releaseAt: lesson.releaseAt };
  return { status: 'available', reason: null, releaseAt: lesson.releaseAt };
}

export function computeAllAccess(
  modules: Module[],
  lessons: Record<string, Lesson>,
  progress: Record<string, LessonProgress>,
  rules: UnlockRules,
  now: number,
): Record<string, LessonAccess> {
  const ordered = orderedLessons(modules, lessons);
  const out: Record<string, LessonAccess> = {};
  ordered.forEach((lesson, i) => {
    out[lesson.id] = computeLessonAccess(lesson, i > 0 ? ordered[i - 1] : null, progress, rules, now);
  });
  // Unpublished lessons still get a state so the UI can render them.
  Object.values(lessons).forEach((l) => {
    if (!out[l.id]) out[l.id] = { status: 'locked', reason: 'Сабақ әлі жарияланбаған.', releaseAt: l.releaseAt };
  });
  return out;
}

/**
 * Completion rule for a lesson: the mandatory test must be passed. Reading/watching
 * sections are tracked for analytics but do not block completion.
 */
export function canCompleteLesson(p: LessonProgress | undefined): boolean {
  return !!p?.testPassed;
}

/** Share of the module's published lessons that are completed (drafts are invisible to students). */
export function moduleCompletion(module: Module, progress: Record<string, LessonProgress>, lessons: Record<string, Lesson>): number {
  const ids = module.lessonIds.filter((id) => lessons[id]?.published);
  if (!ids.length) return 0;
  const done = ids.filter((id) => progress[id]?.completedAt).length;
  return Math.round((done / ids.length) * 100);
}

export function isModuleLocked(module: Module, access: Record<string, LessonAccess>): boolean {
  return module.lessonIds.every((id) => {
    const s = access[id]?.status;
    return s === 'locked' || s === 'scheduled' || s === undefined;
  });
}
