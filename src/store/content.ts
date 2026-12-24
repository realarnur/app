/**
 * Course content repository (local implementation). Teachers and administrators edit this
 * state; every student screen reads from it, so changes propagate instantly.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { buildContent, KEEP_FROM_VERSION, SEED_VERSION } from '@/data/seed';
import type {
  HistoricalEvent,
  HistoricalMap,
  HistoricalPerson,
  HistoricalState,
  ID,
  Lesson,
  MapMarker,
  Module,
  Question,
  Test,
} from '@/types/models';
import { initialSeed, storage, STORE_KEYS } from './persist';
import type { ContentData } from './types';

interface ContentActions {
  upsertModule: (m: Module) => void;
  deleteModule: (id: ID) => void;
  upsertLesson: (l: Lesson) => void;
  patchLesson: (id: ID, patch: Partial<Lesson>) => void;
  deleteLesson: (id: ID) => void;
  upsertQuestion: (q: Question) => void;
  deleteQuestion: (id: ID) => void;
  upsertTest: (t: Test) => void;
  deleteTest: (id: ID) => void;
  upsertPerson: (p: HistoricalPerson) => void;
  deletePerson: (id: ID) => void;
  upsertEvent: (e: HistoricalEvent) => void;
  deleteEvent: (id: ID) => void;
  upsertState: (s: HistoricalState) => void;
  deleteState: (id: ID) => void;
  upsertMap: (m: HistoricalMap) => void;
  upsertMarker: (mapId: ID, marker: MapMarker) => void;
  deleteMarker: (mapId: ID, markerId: ID) => void;
  reset: () => void;
}

const upsertIn = <T extends { id: ID }>(list: T[], item: T) =>
  list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item];

const EXAM_SEC_PER_QUESTION = 60;

function blankExam(m: Module, questions: Record<ID, Question>): Test {
  const questionIds = Object.values(questions)
    .filter((q) => q.moduleId === m.id)
    .map((q) => q.id);
  return {
    id: m.examTestId,
    kind: 'module',
    title: `${m.title} — модульдік емтихан`,
    questionIds,
    timeLimitSec: questionIds.length * EXAM_SEC_PER_QUESTION,
    passingScore: 70,
    shuffleQuestions: true,
    shuffleOptions: true,
    moduleId: m.id,
    published: true,
  };
}

/** Changes a test's questions; an exam limit that nobody changed by hand keeps following their number. */
function withQuestions(t: Test, questionIds: ID[]): Test {
  const auto = t.kind === 'module' && t.timeLimitSec === t.questionIds.length * EXAM_SEC_PER_QUESTION;
  return { ...t, questionIds, timeLimitSec: auto ? questionIds.length * EXAM_SEC_PER_QUESTION : t.timeLimitSec };
}

export const useContent = create<ContentData & ContentActions>()(
  persist(
    (set) => ({
      ...initialSeed().content,
      upsertModule: (m) =>
        set((s) => {
          const exists = s.modules.some((x) => x.id === m.id);
          return {
            modules: upsertIn(s.modules, m).sort((a, b) => a.order - b.order),
            tests: s.tests[m.examTestId] ? s.tests : { ...s.tests, [m.examTestId]: blankExam(m, s.questions) },
            course: exists ? s.course : { ...s.course, moduleIds: [...s.course.moduleIds, m.id] },
          };
        }),
      deleteModule: (id) =>
        set((s) => {
          const mod = s.modules.find((m) => m.id === id);
          const lessons = { ...s.lessons };
          const tests = { ...s.tests };
          for (const lid of mod?.lessonIds ?? []) {
            if (lessons[lid]) delete tests[lessons[lid].testId];
            delete lessons[lid];
          }
          if (mod) delete tests[mod.examTestId];
          return {
            modules: s.modules.filter((m) => m.id !== id),
            lessons,
            tests,
            course: { ...s.course, moduleIds: s.course.moduleIds.filter((x) => x !== id) },
          };
        }),
      upsertLesson: (l) =>
        set((s) => ({
          lessons: { ...s.lessons, [l.id]: l },
          // A lesson belongs to one module: moving it takes it out of the old one.
          modules: s.modules.map((m) => {
            const has = m.lessonIds.includes(l.id);
            if (m.id === l.moduleId) return has ? m : { ...m, lessonIds: [...m.lessonIds, l.id] };
            return has ? { ...m, lessonIds: m.lessonIds.filter((x) => x !== l.id) } : m;
          }),
          tests: s.tests[l.testId]
            ? s.tests
            : {
                ...s.tests,
                [l.testId]: {
                  id: l.testId,
                  kind: 'lesson',
                  title: `«${l.title}» — міндетті тест`,
                  questionIds: [],
                  timeLimitSec: 300,
                  passingScore: 80,
                  shuffleQuestions: true,
                  shuffleOptions: true,
                  lessonId: l.id,
                  moduleId: l.moduleId,
                  published: true,
                },
              },
        })),
      patchLesson: (id, patch) => set((s) => (s.lessons[id] ? { lessons: { ...s.lessons, [id]: { ...s.lessons[id], ...patch } } } : s)),
      deleteLesson: (id) =>
        set((s) => {
          const lessons = { ...s.lessons };
          const l = lessons[id];
          delete lessons[id];
          const tests = { ...s.tests };
          if (l) delete tests[l.testId];
          // Its questions stay in the bank for teachers, but the module exam no longer asks them.
          for (const t of Object.values(tests)) {
            if (t.kind === 'module' && t.questionIds.some((q) => s.questions[q]?.lessonId === id))
              tests[t.id] = withQuestions(
                t,
                t.questionIds.filter((q) => s.questions[q]?.lessonId !== id),
              );
          }
          return { lessons, tests, modules: s.modules.map((m) => ({ ...m, lessonIds: m.lessonIds.filter((x) => x !== id) })) };
        }),
      upsertQuestion: (q) =>
        set((s) => {
          const tests = { ...s.tests };
          // Keep lesson & module tests in sync with the question bank.
          for (const t of Object.values(tests)) {
            const belongs = t.kind === 'lesson' ? !!q.lessonId && t.lessonId === q.lessonId : t.kind === 'module' && !!t.moduleId && t.moduleId === q.moduleId;
            const has = t.questionIds.includes(q.id);
            if ((t.kind === 'lesson' || t.kind === 'module') && belongs && !has) tests[t.id] = withQuestions(t, [...t.questionIds, q.id]);
            if ((t.kind === 'lesson' || t.kind === 'module') && !belongs && has) tests[t.id] = withQuestions(
                t,
                t.questionIds.filter((x) => x !== q.id),
              );
          }
          return { questions: { ...s.questions, [q.id]: q }, tests };
        }),
      deleteQuestion: (id) =>
        set((s) => {
          const questions = { ...s.questions };
          delete questions[id];
          const tests = Object.fromEntries(Object.entries(s.tests).map(([k, t]) => [k, t.questionIds.includes(id) ? withQuestions(t, t.questionIds.filter((x) => x !== id)) : t]));
          return { questions, tests };
        }),
      upsertTest: (t) => set((s) => ({ tests: { ...s.tests, [t.id]: t } })),
      deleteTest: (id) =>
        set((s) => {
          const tests = { ...s.tests };
          delete tests[id];
          return { tests };
        }),
      upsertPerson: (p) => set((s) => ({ persons: upsertIn(s.persons, p) })),
      deletePerson: (id) => set((s) => ({ persons: s.persons.filter((p) => p.id !== id) })),
      upsertEvent: (e) => set((s) => ({ events: upsertIn(s.events, e).sort((a, b) => a.year - b.year) })),
      deleteEvent: (id) => set((s) => ({ events: s.events.filter((e) => e.id !== id) })),
      upsertState: (st) => set((s) => ({ states: upsertIn(s.states, st) })),
      deleteState: (id) => set((s) => ({ states: s.states.filter((x) => x.id !== id) })),
      upsertMap: (m) => set((s) => ({ maps: upsertIn(s.maps, m) })),
      upsertMarker: (mapId, marker) =>
        set((s) => ({ maps: s.maps.map((m) => (m.id === mapId ? { ...m, markers: upsertIn(m.markers, marker) } : m)) })),
      deleteMarker: (mapId, markerId) =>
        set((s) => ({ maps: s.maps.map((m) => (m.id === mapId ? { ...m, markers: m.markers.filter((x) => x.id !== markerId) } : m)) })),
      reset: () => set(buildContent()),
    }),
    {
      name: STORE_KEYS.content,
      storage,
      version: SEED_VERSION,
      migrate: (saved, version) => (version === KEEP_FROM_VERSION ? saved : buildContent()) as never,
      // Modules added before exams were created with them get their exam on load.
      merge: (saved, current) => {
        const s = { ...current, ...(saved as Partial<ContentData> | undefined) };
        const missing = s.modules.filter((m) => m.examTestId && !s.tests[m.examTestId]);
        return missing.length ? { ...s, tests: { ...s.tests, ...Object.fromEntries(missing.map((m) => [m.examTestId, blankExam(m, s.questions)])) } } : s;
      },
    },
  ),
);
