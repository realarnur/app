import type { Lesson, LessonProgress, Module, Question, TestAttempt } from '@/types/models';

export function lesson(id: string, order: number, patch: Partial<Lesson> = {}): Lesson {
  return {
    id,
    moduleId: 'm1',
    order,
    title: `Сабақ ${id}`,
    durationMin: 20,
    full: false,
    published: true,
    releaseAt: null,
    passingScore: null,
    video: { source: 'demo', durationLabel: '10:00', placeholder: true },
    intro: '',
    theory: [],
    summary: { essentials: [], dates: [], events: [], causeEffect: [], examTips: [] },
    slides: [],
    testId: `t-${id}`,
    personIds: [],
    terms: [],
    ...patch,
  };
}

export function moduleOf(id: string, order: number, lessonIds: string[], patch: Partial<Module> = {}): Module {
  return {
    id,
    order,
    title: `Модуль ${id}`,
    period: '',
    description: '',
    cover: 'stone',
    lessonIds,
    examTestId: `exam-${id}`,
    published: true,
    ...patch,
  };
}

export function progress(lessonId: string, patch: Partial<LessonProgress> = {}): LessonProgress {
  return {
    lessonId,
    startedAt: '2026-12-01T05:00:00.000Z',
    videoPositionSec: 0,
    videoWatched: false,
    theoryRead: false,
    summaryRead: false,
    slidesViewed: false,
    bestScore: null,
    testPassed: false,
    completedAt: null,
    studySeconds: 0,
    ...patch,
  };
}

export function single(id: string, correct = 'a', moduleId = 'm1'): Question {
  return {
    id,
    type: 'single',
    moduleId,
    difficulty: 1,
    prompt: id,
    options: ['a', 'b', 'c', 'd'].map((o) => ({ id: o, text: o.toUpperCase() })),
    correctOptionIds: [correct],
    explanation: '',
    points: 1,
  };
}

export function attempt(patch: Partial<TestAttempt>): TestAttempt {
  return {
    id: 'att',
    userId: 'u1',
    testId: 't',
    kind: 'lesson',
    title: '',
    startedAt: '2026-12-01T05:00:00.000Z',
    finishedAt: '2026-12-01T05:10:00.000Z',
    durationSec: 600,
    questionIds: [],
    optionOrder: {},
    responses: {},
    results: [],
    score: 0,
    maxScore: 0,
    percent: 0,
    correctCount: 0,
    incorrectCount: 0,
    unansweredCount: 0,
    passed: false,
    passingScore: 80,
    byTopic: [],
    autoSubmitted: false,
    ...patch,
  };
}
