/**
 * Per-user learning state: lesson progress, active test sessions, attempts, mistakes,
 * bookmarks, downloads, activity log and certificates.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { buildSeed, KEEP_FROM_VERSION, SEED_VERSION } from '@/data/seed';
import { uid } from '@/domain/random';
import { buildSessionOrder, finalizeAttempt } from '@/domain/scoring';
import { dayKey } from '@/domain/time';
import type {
  ActiveTestSession,
  ActivityEntry,
  BookmarkKind,
  Certificate,
  Download,
  ID,
  LessonProgress,
  Mistake,
  Question,
  Test,
  TestAttempt,
  TestKind,
  TestResponse,
} from '@/types/models';
import { initialSeed, storage, STORE_KEYS } from './persist';
import { nowMs } from './settings';
import type { LearningData } from './types';

export type LessonSection = 'videoWatched' | 'theoryRead' | 'summaryRead' | 'slidesViewed';

export interface StartSessionInput {
  userId: ID;
  testId: ID;
  kind: TestKind;
  title: string;
  questions: Question[];
  timeLimitSec: number;
  passingScore: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
}

interface LearningActions {
  ensureProgress: (userId: ID, lessonId: ID) => void;
  markSection: (userId: ID, lessonId: ID, section: LessonSection) => void;
  setVideoPosition: (userId: ID, lessonId: ID, sec: number) => void;
  addStudyTime: (userId: ID, lessonId: ID, seconds: number) => void;
  completeLesson: (userId: ID, lessonId: ID) => boolean;
  /** For a lesson whose test has no questions yet: otherwise it would block the rest of the course. */
  completeWithoutTest: (userId: ID, lessonId: ID) => void;
  startSession: (input: StartSessionInput) => ActiveTestSession;
  startFromTest: (userId: ID, test: Test, questions: Question[], overrides?: Partial<StartSessionInput>) => ActiveTestSession;
  answer: (userId: ID, response: TestResponse) => void;
  clearAnswer: (userId: ID, questionId: ID) => void;
  toggleFlag: (userId: ID, questionId: ID) => void;
  setIndex: (userId: ID, index: number) => void;
  abandonSession: (userId: ID) => void;
  submitSession: (userId: ID, questions: Question[], autoSubmitted: boolean, lessonId?: ID) => TestAttempt | null;
  resolveMistake: (id: ID) => void;
  logActivity: (userId: ID, patch: Partial<Omit<ActivityEntry, 'day'>>) => void;
  toggleBookmark: (userId: ID, kind: BookmarkKind, refId: ID) => boolean;
  toggleTimelineBookmark: (userId: ID, eventId: ID) => void;
  addDownload: (d: Omit<Download, 'id' | 'savedAt'>) => Download;
  removeDownload: (id: ID) => void;
  addRecentSearch: (userId: ID, q: string) => void;
  clearRecentSearches: (userId: ID) => void;
  issueCertificate: (c: Certificate) => void;
  reset: (data: LearningData) => void;
}

const MAX_MIN_PER_QUESTION = 3;

const iso = () => new Date(nowMs()).toISOString();

const blankProgress = (lessonId: ID): LessonProgress => ({
  lessonId,
  startedAt: iso(),
  videoPositionSec: 0,
  videoWatched: false,
  theoryRead: false,
  summaryRead: false,
  slidesViewed: false,
  bestScore: null,
  testPassed: false,
  completedAt: null,
  studySeconds: 0,
});

export const useLearning = create<LearningData & LearningActions>()(
  persist(
    (set, get) => {
      const patchProgress = (userId: ID, lessonId: ID, fn: (p: LessonProgress) => LessonProgress) =>
        set((s) => {
          const mine = s.progress[userId] ?? {};
          const current = mine[lessonId] ?? blankProgress(lessonId);
          return { progress: { ...s.progress, [userId]: { ...mine, [lessonId]: fn(current) } } };
        });

      const patchSession = (userId: ID, fn: (x: ActiveTestSession) => ActiveTestSession) =>
        set((s) => {
          const cur = s.sessions[userId];
          return cur ? { sessions: { ...s.sessions, [userId]: fn(cur) } } : {};
        });

      const logActivity = (userId: ID, patch: Partial<Omit<ActivityEntry, 'day'>>) =>
        set((s) => {
          const day = dayKey(nowMs());
          const log = s.activity[userId] ?? [];
          const existing = log.find((e) => e.day === day) ?? { day, minutes: 0, lessons: 0, tests: 0, reviews: 0 };
          const next: ActivityEntry = {
            day,
            minutes: existing.minutes + (patch.minutes ?? 0),
            lessons: existing.lessons + (patch.lessons ?? 0),
            tests: existing.tests + (patch.tests ?? 0),
            reviews: existing.reviews + (patch.reviews ?? 0),
          };
          const rest = log.filter((e) => e.day !== day);
          return { activity: { ...s.activity, [userId]: [...rest, next].sort((a, b) => a.day.localeCompare(b.day)) } };
        });

      return {
        ...initialSeed().learning,

        ensureProgress: (userId, lessonId) => {
          if (!get().progress[userId]?.[lessonId]) patchProgress(userId, lessonId, (p) => p);
        },
        markSection: (userId, lessonId, section) => patchProgress(userId, lessonId, (p) => (p[section] ? p : { ...p, [section]: true })),
        setVideoPosition: (userId, lessonId, sec) =>
          patchProgress(userId, lessonId, (p) => ({ ...p, videoPositionSec: Math.max(0, Math.round(sec)) })),
        addStudyTime: (userId, lessonId, seconds) => {
          if (seconds <= 0) return;
          const before = get().progress[userId]?.[lessonId]?.studySeconds ?? 0;
          patchProgress(userId, lessonId, (p) => ({ ...p, studySeconds: p.studySeconds + seconds }));
          // Whole minutes of the running total, so several short visits still add up.
          const minutes = Math.floor((before + seconds) / 60) - Math.floor(before / 60);
          if (minutes > 0) logActivity(userId, { minutes });
        },
        completeLesson: (userId, lessonId) => {
          const p = get().progress[userId]?.[lessonId];
          if (!p?.testPassed) return false;
          if (!p.completedAt) {
            patchProgress(userId, lessonId, (x) => ({ ...x, completedAt: iso() }));
            logActivity(userId, { lessons: 1 });
          }
          return true;
        },
        completeWithoutTest: (userId, lessonId) => {
          patchProgress(userId, lessonId, (p) => ({ ...p, testPassed: true }));
          get().completeLesson(userId, lessonId);
        },

        startSession: (input) => {
          const started = nowMs();
          const order = buildSessionOrder(input.questions, {
            shuffleQuestions: input.shuffleQuestions,
            shuffleOptions: input.shuffleOptions,
            seed: `${input.userId}:${input.testId}:${started}`,
          });
          const session: ActiveTestSession = {
            id: uid('ses'),
            userId: input.userId,
            testId: input.testId,
            kind: input.kind,
            title: input.title,
            questionIds: order.questionIds,
            optionOrder: order.optionOrder,
            responses: {},
            flagged: [],
            currentIndex: 0,
            startedAt: new Date(started).toISOString(),
            deadlineAt: input.timeLimitSec > 0 ? new Date(started + input.timeLimitSec * 1000).toISOString() : null,
            passingScore: input.passingScore,
          };
          set((s) => ({ sessions: { ...s.sessions, [input.userId]: session } }));
          return session;
        },
        startFromTest: (userId, test, questions, overrides) =>
          get().startSession({
            userId,
            testId: test.id,
            kind: test.kind,
            title: test.title,
            questions,
            timeLimitSec: test.timeLimitSec,
            passingScore: test.passingScore,
            shuffleQuestions: test.shuffleQuestions,
            shuffleOptions: test.shuffleOptions,
            ...overrides,
          }),
        answer: (userId, response) =>
          patchSession(userId, (x) => ({ ...x, responses: { ...x.responses, [response.questionId]: response } })),
        clearAnswer: (userId, questionId) =>
          patchSession(userId, (x) => {
            const responses = { ...x.responses };
            delete responses[questionId];
            return { ...x, responses };
          }),
        toggleFlag: (userId, questionId) =>
          patchSession(userId, (x) => ({
            ...x,
            flagged: x.flagged.includes(questionId) ? x.flagged.filter((f) => f !== questionId) : [...x.flagged, questionId],
          })),
        setIndex: (userId, index) =>
          patchSession(userId, (x) => ({ ...x, currentIndex: Math.max(0, Math.min(x.questionIds.length - 1, index)) })),
        abandonSession: (userId) => set((s) => ({ sessions: { ...s.sessions, [userId]: null } })),

        submitSession: (userId, questions, autoSubmitted, lessonId) => {
          const session = get().sessions[userId];
          if (!session) return null;
          const attempt = finalizeAttempt(session, questions, new Date(nowMs()), uid('att'), autoSubmitted);

          set((s) => {
            // Mistakes: record wrong answers, resolve ones answered correctly now.
            let mistakes: Mistake[] = s.mistakes.slice();
            for (const r of attempt.results) {
              const idx = mistakes.findIndex((m) => m.userId === userId && m.questionId === r.questionId);
              if (!r.correct) {
                if (idx >= 0) mistakes[idx] = { ...mistakes[idx], timesWrong: mistakes[idx].timesWrong + 1, resolved: false, attemptId: attempt.id, createdAt: attempt.finishedAt };
                else
                  mistakes.push({
                    id: uid('mis'),
                    userId,
                    questionId: r.questionId,
                    attemptId: attempt.id,
                    createdAt: attempt.finishedAt,
                    resolved: false,
                    timesWrong: 1,
                  });
              } else if (idx >= 0 && !mistakes[idx].resolved) {
                mistakes[idx] = { ...mistakes[idx], resolved: true };
              }
            }
            mistakes = mistakes.slice(-500);
            return {
              attempts: [...s.attempts, attempt],
              mistakes,
              sessions: { ...s.sessions, [userId]: null },
            };
          });

          if (lessonId && attempt.kind === 'lesson') {
            patchProgress(userId, lessonId, (p) => ({
              ...p,
              bestScore: Math.max(p.bestScore ?? 0, attempt.percent),
              testPassed: p.testPassed || attempt.passed,
            }));
            // Passing the mandatory test completes the lesson (and unlocks the next one).
            if (attempt.passed) get().completeLesson(userId, lessonId);
          }
          // An untimed test left open overnight must not count as a day of study.
          const minutes = Math.min(Math.round(attempt.durationSec / 60), session.deadlineAt ? Infinity : session.questionIds.length * MAX_MIN_PER_QUESTION);
          logActivity(userId, { tests: 1, minutes });
          return attempt;
        },

        resolveMistake: (id) => set((s) => ({ mistakes: s.mistakes.map((m) => (m.id === id ? { ...m, resolved: true } : m)) })),
        logActivity,

        toggleBookmark: (userId, kind, refId) => {
          const exists = get().bookmarks.find((b) => b.userId === userId && b.kind === kind && b.refId === refId);
          if (exists) {
            set((s) => ({ bookmarks: s.bookmarks.filter((b) => b.id !== exists.id) }));
            return false;
          }
          set((s) => ({ bookmarks: [{ id: uid('bm'), userId, kind, refId, createdAt: iso() }, ...s.bookmarks] }));
          return true;
        },
        toggleTimelineBookmark: (userId, eventId) =>
          set((s) => {
            const mine = s.bookmarkedTimeline[userId] ?? [];
            return {
              bookmarkedTimeline: {
                ...s.bookmarkedTimeline,
                [userId]: mine.includes(eventId) ? mine.filter((x) => x !== eventId) : [...mine, eventId],
              },
            };
          }),

        addDownload: (d) => {
          const item: Download = { ...d, id: uid('dl'), savedAt: iso() };
          set((s) => ({
            downloads: [item, ...s.downloads.filter((x) => !(x.userId === d.userId && x.kind === d.kind && x.refId === d.refId))],
          }));
          return item;
        },
        removeDownload: (id) => set((s) => ({ downloads: s.downloads.filter((d) => d.id !== id) })),

        addRecentSearch: (userId, q) =>
          set((s) => {
            const t = q.trim();
            if (t.length < 2) return {};
            const mine = (s.recentSearches[userId] ?? []).filter((x) => x.toLowerCase() !== t.toLowerCase());
            return { recentSearches: { ...s.recentSearches, [userId]: [t, ...mine].slice(0, 8) } };
          }),
        clearRecentSearches: (userId) => set((s) => ({ recentSearches: { ...s.recentSearches, [userId]: [] } })),

        issueCertificate: (c) => set((s) => ({ certificates: [...s.certificates.filter((x) => x.userId !== c.userId), c] })),
        reset: (data) => set(data),
      };
    },
    { name: STORE_KEYS.learning, storage, version: SEED_VERSION, migrate: (saved, version) => (version === KEEP_FROM_VERSION ? saved : buildSeed(Date.now()).learning) as never },
  ),
);
