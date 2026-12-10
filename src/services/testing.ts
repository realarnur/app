/**
 * Test launcher: builds question sets for every test category and opens the session screen.
 * Question / option identifiers stay stable; only presentation order is randomised.
 */
import { router } from 'expo-router';
import { createRng, hashString, pickN, shuffle } from '@/domain/random';
import { dayKey } from '@/domain/time';
import { nowMs, useContent, useLearning, useSession, useSettings } from '@/store';
import { confirm, toast } from '@/store/ui';
import { passingScoreFor } from '@/domain/unlocking';
import type { Question, TestKind } from '@/types/models';

function currentUser(): string | null {
  return useSession.getState().currentUserId;
}

async function launch(start: (userId: string) => void): Promise<void> {
  const userId = currentUser();
  if (!userId) return;
  const active = useLearning.getState().sessions[userId];
  if (active) {
    const ok = await confirm({
      title: 'Аяқталмаған тест бар',
      message: `«${active.title}» тесті әлі аяқталмаған. Оны тастап, жаңа тест бастайсыз ба?`,
      confirmLabel: 'Жаңасын бастау',
      cancelLabel: 'Ескісін жалғастыру',
      destructive: true,
    });
    if (!ok) {
      router.push('/quiz');
      return;
    }
  }
  start(userId);
  router.push('/quiz');
}

export function resumeActive(): boolean {
  const userId = currentUser();
  if (userId && useLearning.getState().sessions[userId]) {
    router.push('/quiz');
    return true;
  }
  return false;
}

/** Start a stored test (lesson test, module exam, teacher test). */
export function startTest(testId: string) {
  const { tests, questions } = useContent.getState();
  const test = tests[testId];
  if (!test) {
    toast('Тест табылмады', 'error');
    return;
  }
  const qs = test.questionIds.map((id) => questions[id]).filter((q): q is Question => !!q);
  if (!qs.length) {
    toast('Бұл тестте сұрақтар жоқ', 'error');
    return;
  }
  // A lesson test always uses the lesson's unlock threshold (teacher override or platform default),
  // so passing the test and unlocking the next lesson can never disagree.
  const lesson = test.kind === 'lesson' && test.lessonId ? useContent.getState().lessons[test.lessonId] : undefined;
  const overrides = lesson ? { passingScore: passingScoreFor(lesson, useSettings.getState().unlockRules) } : undefined;
  return launch((userId) => useLearning.getState().startFromTest(userId, test, qs, overrides));
}

function startDynamic(opts: { testId: string; kind: TestKind; title: string; questions: Question[]; timeLimitSec: number; passingScore: number }) {
  if (!opts.questions.length) {
    toast('Бұл тест үшін сұрақтар жеткіліксіз', 'info');
    return;
  }
  return launch((userId) =>
    useLearning.getState().startSession({
      userId,
      testId: opts.testId,
      kind: opts.kind,
      title: opts.title,
      questions: opts.questions,
      timeLimitSec: opts.timeLimitSec,
      passingScore: opts.passingScore,
      shuffleQuestions: true,
      shuffleOptions: true,
    }),
  );
}

const published = () => {
  const { questions, lessons } = useContent.getState();
  return Object.values(questions).filter((q) => !q.lessonId || lessons[q.lessonId]?.published !== false);
};

/** Daily test: 10 questions, deterministic for the calendar day (Asia/Almaty). */
export function startDaily() {
  const day = dayKey(nowMs());
  const rng = createRng(hashString(`daily-${day}`));
  const qs = pickN(published(), 10, rng);
  return startDynamic({ testId: `daily-${day}`, kind: 'daily', title: 'Күнделікті тест', questions: qs, timeLimitSec: 10 * 60, passingScore: 70 });
}

/** Demo ҰБТ simulator — mixed across modules with a spread of question types. Not an official format. */
export function startUnt() {
  const { untConfig } = useSettings.getState();
  const rng = createRng(hashString(`unt-${nowMs()}`));
  const all = published();
  const byModule = new Map<string, Question[]>();
  all.forEach((q) => byModule.set(q.moduleId, [...(byModule.get(q.moduleId) ?? []), q]));
  const picked: Question[] = [];
  // One question from each module first, then fill.
  for (const list of shuffle([...byModule.values()], rng)) {
    if (picked.length >= untConfig.questionCount) break;
    picked.push(list[Math.floor(rng() * list.length)]);
  }
  const rest = shuffle(
    all.filter((q) => !picked.includes(q)),
    rng,
  );
  while (picked.length < untConfig.questionCount && rest.length) picked.push(rest.shift()!);
  return startDynamic({
    testId: 'unt',
    kind: 'unt',
    title: 'ҰБТ сынақ тесті (демо)',
    questions: picked,
    timeLimitSec: untConfig.timeLimitMin * 60,
    passingScore: untConfig.passingScore,
  });
}

/** Mistake practice: unresolved mistakes, most frequent first. */
export function startMistakes(limit = 15) {
  const userId = currentUser();
  const { questions } = useContent.getState();
  const mistakes = useLearning
    .getState()
    .mistakes.filter((m) => m.userId === userId && !m.resolved)
    .sort((a, b) => b.timesWrong - a.timesWrong)
    .slice(0, limit);
  const qs = mistakes.map((m) => questions[m.questionId]).filter((q): q is Question => !!q);
  return startDynamic({ testId: 'mistakes', kind: 'mistakes', title: 'Қатемен жұмыс', questions: qs, timeLimitSec: 0, passingScore: 80 });
}

export function startMixed(count = 15) {
  const rng = createRng(hashString(`mixed-${nowMs()}`));
  return startDynamic({ testId: 'mixed', kind: 'mixed', title: 'Аралас тест', questions: pickN(published(), count, rng), timeLimitSec: count * 60, passingScore: 70 });
}

export function startTopic(moduleId: string) {
  const { modules } = useContent.getState();
  const m = modules.find((x) => x.id === moduleId);
  const qs = published().filter((q) => q.moduleId === moduleId);
  return startDynamic({
    testId: `topic-${moduleId}`,
    kind: 'topic',
    title: `Тақырыптық тест: ${m?.title ?? ''}`,
    questions: qs,
    timeLimitSec: Math.max(300, qs.length * 75),
    passingScore: 70,
  });
}

export function startCustom(opts: { testId: string; kind: TestKind; title: string; questions: Question[]; timeLimitSec?: number; passingScore?: number }) {
  return startDynamic({ timeLimitSec: 0, passingScore: 70, ...opts });
}

export const testKindLabel: Record<TestKind, string> = {
  lesson: 'Сабақ тесті',
  module: 'Модульдік емтихан',
  daily: 'Күнделікті тест',
  unt: 'ҰБТ сынақ тесті',
  mistakes: 'Қатемен жұмыс',
  mixed: 'Аралас тест',
  topic: 'Тақырыптық тест',
  ai: 'ЖИ жаттығуы',
  diagnostic: 'Диагностика',
};
