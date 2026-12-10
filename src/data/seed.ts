/**
 * Builds the complete demonstration dataset relative to "now", so schedules, deadlines and
 * activity history always look current. Used on first launch and by «Демо деректерін қалпына келтіру».
 */
import type {
  ActiveTestSession,
  ActivityEntry,
  AppNotification,
  Conversation,
  FlashcardProgress,
  Homework,
  HomeworkSubmission,
  LessonProgress,
  LiveLesson,
  Message,
  Mistake,
  Question,
  StudentStats,
  Test,
  TestAttempt,
  TestKind,
  TestResponse,
} from '@/types/models';
import { DEFAULT_CERT_RULES } from '@/domain/certificate';
import { DEFAULT_WEIGHTS } from '@/domain/ranking';
import { createRng, hashString, pickN } from '@/domain/random';
import { buildSessionOrder, finalizeAttempt } from '@/domain/scoring';
import { addDays, dayKey, dayKeyToDate, fromAlmaty, toAlmaty } from '@/domain/time';
import { DEFAULT_UNLOCK_RULES } from '@/domain/unlocking';
import type { CommunityData, ContentData, LearningData, SettingsData } from '@/store/types';
import { seedEvents, seedStates } from './events';
import { seedFlashcards } from './flashcards';
import { fullLessons } from './lessonsFull';
import { shortLessons } from './lessonsShort';
import { seedMaps } from './maps';
import { seedCourse, seedModules } from './modules';
import { buildPeople, DEMO_STUDENT_ID, DEMO_TEACHER_ID } from './people';
import { seedPersons } from './persons';
import { seedQuestions } from './questions';

export const SEED_VERSION = 3;

// ───────────────────────────── Content ─────────────────────────────

export function buildContent(): ContentData {
  const lessons = Object.fromEntries([...fullLessons, ...shortLessons].map((l) => [l.id, l]));
  const questions = Object.fromEntries(seedQuestions.map((q) => [q.id, q]));
  const tests: Record<string, Test> = {};

  for (const l of Object.values(lessons)) {
    const qids = seedQuestions.filter((q) => q.lessonId === l.id).map((q) => q.id);
    tests[l.testId] = {
      id: l.testId,
      kind: 'lesson',
      title: `«${l.title}» — міндетті тест`,
      questionIds: qids,
      timeLimitSec: Math.max(180, qids.length * 75),
      passingScore: DEFAULT_UNLOCK_RULES.defaultPassingScore,
      shuffleQuestions: true,
      shuffleOptions: true,
      lessonId: l.id,
      moduleId: l.moduleId,
      published: true,
    };
  }
  for (const m of seedModules) {
    const qids = seedQuestions.filter((q) => q.moduleId === m.id).map((q) => q.id);
    tests[m.examTestId] = {
      id: m.examTestId,
      kind: 'module',
      title: `${m.title} — модульдік емтихан`,
      questionIds: qids,
      timeLimitSec: qids.length * 60,
      passingScore: 70,
      shuffleQuestions: true,
      shuffleOptions: true,
      moduleId: m.id,
      published: true,
    };
  }
  tests['t-topic-khanate'] = {
    id: 't-topic-khanate',
    kind: 'topic',
    title: 'Қазақ хандығы және жоңғар соғыстары',
    questionIds: seedQuestions.filter((q) => q.moduleId === 'm07' || q.moduleId === 'm08').map((q) => q.id),
    timeLimitSec: 12 * 60,
    passingScore: 70,
    shuffleQuestions: true,
    shuffleOptions: true,
    published: true,
    createdBy: DEMO_TEACHER_ID,
  };

  return {
    course: seedCourse,
    modules: seedModules,
    lessons,
    questions,
    tests,
    flashcards: seedFlashcards,
    persons: seedPersons,
    events: seedEvents,
    states: seedStates,
    maps: seedMaps,
  };
}

// ───────────────────────────── Learning ─────────────────────────────

/** Simulates a realistic attempt: each question is answered correctly with probability `p`. */
function simulateAttempt(
  id: string,
  userId: string,
  kind: TestKind,
  testId: string,
  title: string,
  questions: Question[],
  p: number,
  finishedAt: number,
  passingScore: number,
  rng: () => number,
  forceCorrect = false,
): TestAttempt {
  const order = buildSessionOrder(questions, { shuffleQuestions: true, shuffleOptions: true, seed: id });
  const responses: Record<string, TestResponse> = {};
  for (const q of questions) {
    const ok = forceCorrect || rng() < p;
    if (q.type === 'matching') {
      const pairs = q.pairs ?? [];
      const matching: Record<string, string> = {};
      pairs.forEach((pr, i) => (matching[pr.id] = ok ? pr.id : pairs[(i + 1) % pairs.length].id));
      responses[q.id] = { questionId: q.id, matching };
    } else if (q.type === 'ordering') {
      const ids = (q.orderItems ?? []).map((i) => i.id);
      responses[q.id] = { questionId: q.id, order: ok ? ids : order.optionOrder[q.id] };
    } else {
      const correct = q.correctOptionIds ?? [];
      const wrong = (q.options ?? []).map((o) => o.id).filter((oid) => !correct.includes(oid));
      responses[q.id] = { questionId: q.id, selectedOptionIds: ok ? correct : [wrong[Math.floor(rng() * wrong.length)]] };
    }
  }
  const durationSec = Math.round(questions.length * (35 + rng() * 40));
  const session: ActiveTestSession = {
    id,
    userId,
    testId,
    kind,
    title,
    questionIds: order.questionIds,
    optionOrder: order.optionOrder,
    responses,
    flagged: [],
    currentIndex: 0,
    startedAt: new Date(finishedAt - durationSec * 1000).toISOString(),
    deadlineAt: null,
    passingScore,
  };
  return finalizeAttempt(session, questions, new Date(finishedAt), id, false);
}

function buildLearning(content: ContentData, now: number): LearningData {
  const today = dayKey(now);
  const rng = createRng(hashString('learning-seed'));
  const uid = DEMO_STUDENT_ID;
  const at = (daysAgo: number, hour: number, minute = 0) => {
    const p = toAlmaty(dayKeyToDate(addDays(today, -daysAgo)));
    return fromAlmaty(p.year, p.month, p.day, hour, minute).getTime();
  };
  const qs = (ids: string[]) => ids.map((id) => content.questions[id]).filter(Boolean);
  const attempts: TestAttempt[] = [];

  const lessonPlan: { lessonId: string; daysAgo: number; failFirst?: boolean }[] = [
    { lessonId: 'l01a', daysAgo: 12 },
    { lessonId: 'l01b', daysAgo: 11 },
    { lessonId: 'l02a', daysAgo: 9, failFirst: true },
    { lessonId: 'l02b', daysAgo: 6 },
    { lessonId: 'l03a', daysAgo: 3 },
  ];
  const progress: Record<string, LessonProgress> = {};
  for (const step of lessonPlan) {
    const lesson = content.lessons[step.lessonId];
    const test = content.tests[lesson.testId];
    if (step.failFirst) {
      attempts.push(simulateAttempt(`seed-${lesson.id}-1`, uid, 'lesson', test.id, test.title, qs(test.questionIds), 0.5, at(step.daysAgo + 1, 18, 20), test.passingScore, rng));
    }
    const a = simulateAttempt(`seed-${lesson.id}`, uid, 'lesson', test.id, test.title, qs(test.questionIds), 1, at(step.daysAgo, 19, 10), test.passingScore, rng, true);
    attempts.push(a);
    progress[lesson.id] = {
      lessonId: lesson.id,
      startedAt: new Date(at(step.daysAgo, 18, 0)).toISOString(),
      videoPositionSec: 20,
      videoWatched: true,
      theoryRead: true,
      summaryRead: true,
      slidesViewed: true,
      bestScore: a.percent,
      testPassed: true,
      completedAt: a.finishedAt,
      studySeconds: lesson.durationMin * 60,
    };
  }
  progress['l03b'] = {
    lessonId: 'l03b',
    startedAt: new Date(at(1, 20, 0)).toISOString(),
    videoPositionSec: 8,
    videoWatched: false,
    theoryRead: true,
    summaryRead: false,
    slidesViewed: false,
    bestScore: null,
    testPassed: false,
    completedAt: null,
    studySeconds: 640,
  };

  const exam1 = content.tests['t-m01'];
  attempts.push(simulateAttempt('seed-exam-m01', uid, 'module', exam1.id, exam1.title, qs(exam1.questionIds), 0.86, at(10, 20, 5), exam1.passingScore, rng));
  const exam2 = content.tests['t-m02'];
  attempts.push(simulateAttempt('seed-exam-m02', uid, 'module', exam2.id, exam2.title, qs(exam2.questionIds), 0.7, at(5, 19, 40), exam2.passingScore, rng));

  const early = Object.values(content.questions).filter((q) => ['m01', 'm02', 'm03', 'm04'].includes(q.moduleId));
  attempts.push(simulateAttempt('seed-daily-1', uid, 'daily', 'daily', 'Күнделікті тест', pickN(early, 5, rng), 0.7, at(8, 21, 0), 60, rng));
  attempts.push(simulateAttempt('seed-daily-2', uid, 'daily', 'daily', 'Күнделікті тест', pickN(early, 5, rng), 0.8, at(2, 21, 15), 60, rng));

  // ҰБТ simulator: strong on early periods, weaker on the 19th–20th centuries.
  const untQs: Question[] = [];
  for (const m of content.modules) {
    const pool = Object.values(content.questions).filter((q) => q.moduleId === m.id && q.type !== 'matching');
    untQs.push(...pickN(pool, m.order <= 4 ? 2 : 1, rng));
  }
  const untSet = untQs.slice(0, 20);
  const untAttempt = (() => {
    const order = buildSessionOrder(untSet, { shuffleQuestions: true, shuffleOptions: true, seed: 'seed-unt' });
    const responses: Record<string, TestResponse> = {};
    untSet.forEach((q) => {
      const m = content.modules.find((x) => x.id === q.moduleId)!;
      const p = m.order <= 5 ? 0.85 : m.order <= 9 ? 0.6 : 0.4;
      const ok = rng() < p;
      if (q.type === 'ordering') responses[q.id] = { questionId: q.id, order: ok ? q.orderItems!.map((i) => i.id) : order.optionOrder[q.id] };
      else {
        const wrong = q.options!.map((o) => o.id).filter((id) => !q.correctOptionIds!.includes(id));
        responses[q.id] = { questionId: q.id, selectedOptionIds: ok ? q.correctOptionIds : [wrong[0]] };
      }
    });
    const finished = at(4, 16, 0);
    return finalizeAttempt(
      {
        id: 'seed-unt',
        userId: uid,
        testId: 'unt',
        kind: 'unt',
        title: 'ҰБТ сынақ тесті (демо форматы)',
        questionIds: order.questionIds,
        optionOrder: order.optionOrder,
        responses,
        flagged: [],
        currentIndex: 0,
        startedAt: new Date(finished - 24 * 60_000).toISOString(),
        deadlineAt: new Date(finished + 6 * 60_000).toISOString(),
        passingScore: 50,
      },
      untSet,
      new Date(finished),
      'seed-unt',
      false,
    );
  })();
  attempts.push(untAttempt);
  attempts.sort((a, b) => a.finishedAt.localeCompare(b.finishedAt));

  const mistakes: Mistake[] = [];
  for (const a of attempts) {
    for (const r of a.results) {
      if (r.correct) continue;
      const existing = mistakes.find((m) => m.questionId === r.questionId);
      if (existing) existing.timesWrong += 1;
      else mistakes.push({ id: `mis-${a.id}-${r.questionId}`, userId: uid, questionId: r.questionId, attemptId: a.id, createdAt: a.finishedAt, resolved: false, timesWrong: 1 });
    }
  }
  // A mistake fixed by a later correct answer is resolved.
  for (const m of mistakes) {
    const laterCorrect = attempts.some((a) => a.finishedAt > m.createdAt && a.results.some((r) => r.questionId === m.questionId && r.correct));
    if (laterCorrect) m.resolved = true;
  }

  const activeDaysAgo = [1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 15, 18, 21];
  const activity: ActivityEntry[] = activeDaysAgo
    .map((d) => {
      const day = addDays(today, -d);
      const dayAttempts = attempts.filter((a) => dayKey(a.finishedAt) === day);
      const lessonsDone = Object.values(progress).filter((p) => p.completedAt && dayKey(p.completedAt) === day).length;
      return {
        day,
        minutes: 20 + Math.round(rng() * 35) + dayAttempts.length * 8,
        lessons: lessonsDone,
        tests: dayAttempts.length,
        reviews: d % 3 === 0 ? 1 : 0,
      };
    })
    .sort((a, b) => a.day.localeCompare(b.day));

  const cards: Record<string, FlashcardProgress> = {};
  ['f01', 'f02', 'f05', 'f13', 'f14', 'f37', 'f39', 'f49'].forEach((id, i) => {
    cards[id] = {
      cardId: id,
      box: i % 3 === 0 ? 0 : 2,
      dueAt: new Date(now + (i % 3 === 0 ? -3600_000 : 2 * 86_400_000)).toISOString(),
      lastReviewedAt: new Date(at(2, 21, 30)).toISOString(),
      known: i % 3 === 0 ? 0 : 2,
      again: i % 3 === 0 ? 2 : 0,
    };
  });

  return {
    progress: { [uid]: progress },
    attempts,
    sessions: {},
    mistakes,
    cards: { [uid]: cards },
    bookmarks: [
      { id: 'bm-1', userId: uid, kind: 'lesson', refId: 'l07a', createdAt: new Date(at(5, 12)).toISOString() },
      { id: 'bm-2', userId: uid, kind: 'person', refId: 'p-abylai', createdAt: new Date(at(4, 12)).toISOString() },
      { id: 'bm-3', userId: uid, kind: 'event', refId: 'e18', createdAt: new Date(at(3, 12)).toISOString() },
    ],
    downloads: [],
    activity: { [uid]: activity },
    recentSearches: { [uid]: ['Абылай', '1465', 'Алаш'] },
    certificates: [],
    bookmarkedTimeline: { [uid]: ['e18', 'e48'] },
  };
}

// ───────────────────────────── Community ─────────────────────────────

function buildStats(studentIds: string[], today: string): StudentStats[] {
  return studentIds
    .filter((id) => id !== DEMO_STUDENT_ID)
    .map((id) => {
      const rng = createRng(hashString(id));
      const skill = 0.45 + rng() * 0.5;
      const activityRate = 0.25 + rng() * 0.65;
      const activeDays: string[] = [];
      const attempts: StudentStats['attempts'] = [];
      for (let d = 44; d >= 0; d--) {
        if (rng() < activityRate) {
          const day = addDays(today, -d);
          activeDays.push(day);
          if (rng() < 0.55) {
            const percent = Math.max(20, Math.min(100, Math.round((skill + (rng() - 0.5) * 0.3) * 100)));
            attempts.push({ date: day, percent, moduleId: `m${String(1 + Math.floor(rng() * 10)).padStart(2, '0')}` });
          }
        }
      }
      return {
        userId: id,
        attempts,
        completedLessons: Math.round(2 + rng() * 18 * activityRate),
        activeDays,
        studyMinutes: Math.round(activeDays.length * (15 + rng() * 40)),
      };
    });
}

function buildCommunity(now: number): CommunityData {
  const createdAt = new Date(now - 60 * 86_400_000).toISOString();
  const today = dayKey(now);
  const people = buildPeople(createdAt);
  const p = toAlmaty(now);
  const atDay = (offset: number, hour: number, minute = 0) => {
    const d = toAlmaty(dayKeyToDate(addDays(today, offset)));
    return fromAlmaty(d.year, d.month, d.day, hour, minute).toISOString();
  };
  const soon = new Date(Math.ceil((now + 90 * 60_000) / (15 * 60_000)) * 15 * 60_000).toISOString();

  const liveLessons: LiveLesson[] = [
    { id: 'live-1', title: 'Қазақ хандығы: ҰБТ сұрақтарын талдау', description: 'Хандықтың құрылуы мен нығаюы бойынша жиі кездесетін сұрақтарды бірге шешеміз.', teacherId: DEMO_TEACHER_ID, groupId: 'g-1', startsAt: soon, durationMin: 60, meetingUrl: null, status: 'scheduled', lessonId: 'l07a' },
    { id: 'live-2', title: 'Алаш қозғалысы: деректермен жұмыс', description: 'Алаш партиясының бағдарламасы мен съезд құжаттарын талдау.', teacherId: DEMO_TEACHER_ID, groupId: 'g-1', startsAt: atDay(3, 18, 30), durationMin: 75, meetingUrl: null, status: 'scheduled', lessonId: 'l12a' },
    { id: 'live-3', title: 'Сынақ ҰБТ: қателермен жұмыс', description: 'Топтың сынақ нәтижелері бойынша ортақ қателерді талдау.', teacherId: DEMO_TEACHER_ID, groupId: 'g-1', startsAt: atDay(6, 19, 0), durationMin: 90, meetingUrl: null, status: 'scheduled' },
    { id: 'live-4', title: 'Түркі дәуірі: карталармен жұмыс', description: 'Түркі мемлекеттерінің аумағы мен орталықтары.', teacherId: DEMO_TEACHER_ID, groupId: 'g-1', startsAt: atDay(-2, 19, 0), durationMin: 60, meetingUrl: null, status: 'completed', lessonId: 'l04a' },
    { id: 'live-5', title: 'Кеңестік кезең: негізгі даталар', description: 'Б тобына арналған шолу сабағы.', teacherId: 'u-teacher2', groupId: 'g-2', startsAt: atDay(2, 17, 0), durationMin: 60, meetingUrl: null, status: 'scheduled' },
  ];

  const homework: Homework[] = [
    { id: 'hw-1', title: 'Тас дәуірі: кезеңдер кестесі', description: 'Палеолит, мезолит, неолит, энеолит кезеңдерінің негізгі белгілерін кесте түрінде жазыңыз.', lessonId: 'l01a', groupId: 'g-1', teacherId: DEMO_TEACHER_ID, assignedAt: atDay(-14, 10), dueAt: atDay(-10, 23, 59), maxGrade: 10 },
    { id: 'hw-2', title: 'Сақтар туралы эссе', description: '«Алтын адам» олжасының Қазақстан тарихы үшін маңызы туралы 150–200 сөзден тұратын эссе жазыңыз.', lessonId: 'l03a', groupId: 'g-1', teacherId: DEMO_TEACHER_ID, assignedAt: atDay(-5, 10), dueAt: atDay(-1, 23, 59), maxGrade: 10 },
    { id: 'hw-3', title: 'Андронов мәдениеті: кескін карта', description: 'Андронов мәдениетінің негізгі ескерткіштерін кескін картаға түсіріп, суретін тіркеңіз.', lessonId: 'l02a', groupId: 'g-1', teacherId: DEMO_TEACHER_ID, assignedAt: atDay(-9, 10), dueAt: atDay(-3, 23, 59), maxGrade: 10 },
    { id: 'hw-4', title: 'Түрік қағанаты: лауазымдар сөздігі', description: 'Қаған, ябғу, шад, тегін, бек, тархан, будун ұғымдарына анықтама беріңіз.', lessonId: 'l04a', groupId: 'g-1', teacherId: DEMO_TEACHER_ID, assignedAt: atDay(-1, 10), dueAt: atDay(2, 23, 59), maxGrade: 10 },
    { id: 'hw-5', title: 'Қазақ хандығының құрылуы: дереккөз талдау', description: '«Тарих-и Рашиди» үзіндісін оқып, хандықтың құрылу себептерін 3 тезиспен жазыңыз.', lessonId: 'l07a', groupId: 'g-1', teacherId: DEMO_TEACHER_ID, assignedAt: atDay(0, 9), dueAt: atDay(5, 23, 59), maxGrade: 10 },
    { id: 'hw-6', title: 'Хронологиялық лента: XV–XVIII ғғ.', description: '1465 жылдан 1771 жылға дейінгі 10 маңызды оқиғаны хронологиялық лентаға орналастырыңыз.', lessonId: 'l07b', groupId: 'g-1', teacherId: DEMO_TEACHER_ID, assignedAt: atDay(0, 9), dueAt: atDay(9, 23, 59), maxGrade: 10 },
    { id: 'hw-7', title: 'Алаш бағдарламасы: 10 бөлім', description: 'Бағдарламаның 10 бөлімінің әрқайсысының негізгі идеясын бір сөйлеммен жазыңыз.', lessonId: 'l12a', groupId: 'g-2', teacherId: 'u-teacher2', assignedAt: atDay(-3, 10), dueAt: atDay(3, 23, 59), maxGrade: 10 },
    { id: 'hw-8', title: 'Ашаршылық тарихы: естеліктер', description: 'Отбасыңыздың немесе өңіріңіздің 1930-жылдардағы тарихы туралы деректер жинаңыз.', lessonId: 'l13b', groupId: 'g-2', teacherId: 'u-teacher2', assignedAt: atDay(-2, 10), dueAt: atDay(6, 23, 59), maxGrade: 10 },
    { id: 'hw-9', title: 'Отырар қорғанысы', description: 'Отырар қорғанысының барысын 5 кезеңге бөліп сипаттаңыз.', lessonId: 'l06a', groupId: 'g-3', teacherId: 'u-teacher3', assignedAt: atDay(-4, 10), dueAt: atDay(1, 23, 59), maxGrade: 10 },
    { id: 'hw-10', title: 'Тәуелсіздік хронологиясы', description: '1986–1997 жылдардағы оқиғалардың хронологиясын жасаңыз.', lessonId: 'l16a', groupId: 'g-3', teacherId: 'u-teacher3', assignedAt: atDay(-1, 10), dueAt: atDay(7, 23, 59), maxGrade: 10 },
  ];

  const g1 = people.groups[0].studentIds;
  const submissions: HomeworkSubmission[] = [
    { id: 'sub-1', homeworkId: 'hw-1', studentId: DEMO_STUDENT_ID, text: 'Палеолит — шапқы, от, ру қауымы. Мезолит — садақ пен жебе, микролиттер. Неолит — қыш ыдыс, тегістеу, өндіруші шаруашылық. Энеолит — мыс, Ботай.', attachmentName: 'kesteler.pdf', submittedAt: atDay(-11, 20), late: false, grade: 9, feedback: 'Жақсы құрылымдалған кесте. Әр кезеңнің ескерткішін де қосыңыз.', gradedAt: atDay(-9, 15) },
    { id: 'sub-2', homeworkId: 'hw-2', studentId: DEMO_STUDENT_ID, text: '«Алтын адам» — сақтардың жоғары мәдениетін көрсететін бірегей олжа. 1969 жылы Есік қорғанынан табылған бұл жауынгердің киімі 4 мыңнан астам алтын әшекеймен безендірілген...', attachmentName: null, submittedAt: atDay(-1, 21, 30), late: false, grade: null, feedback: null, gradedAt: null },
    ...g1
      .filter((id) => id !== DEMO_STUDENT_ID)
      .slice(0, 6)
      .map((sid, i) => ({
        id: `sub-g1-${i}`,
        homeworkId: 'hw-2',
        studentId: sid,
        text: 'Есік қорғанынан табылған «Алтын адам» сақ өнерінің «аң стилін» және сақтардың өз жазуы болғанын дәлелдейді. Бұл олжа еліміздің тәуелсіздік символына айналды.',
        attachmentName: i % 2 ? 'esse.docx' : null,
        submittedAt: atDay(i < 4 ? -1 : 0, 19 + (i % 4), 10),
        late: i >= 4,
        grade: i < 2 ? 8 + i : null,
        feedback: i < 2 ? 'Мазмұны дұрыс, дереккөздерге сілтеме қосыңыз.' : null,
        gradedAt: i < 2 ? atDay(0, 10) : null,
      })),
    ...g1
      .filter((id) => id !== DEMO_STUDENT_ID)
      .slice(0, 3)
      .map((sid, i) => ({ id: `sub-g1-hw4-${i}`, homeworkId: 'hw-4', studentId: sid, text: 'Қаған — жоғарғы билеуші; ябғу — қағаннан кейінгі лауазым; шад — әскербасы; будун — халық...', attachmentName: null, submittedAt: atDay(0, 8 + i), late: false, grade: null, feedback: null, gradedAt: null })),
  ];

  const conversations: Conversation[] = [
    { id: 'c-1', kind: 'direct', title: 'Ғалия Нұрланқызы', participantIds: [DEMO_STUDENT_ID, DEMO_TEACHER_ID] },
    { id: 'c-2', kind: 'group', title: 'ҰБТ-2027 · А тобы — хабарландырулар', participantIds: [DEMO_TEACHER_ID, ...g1], groupId: 'g-1' },
    { id: 'c-3', kind: 'direct', title: 'Айбек Омаров', participantIds: ['u-s02', DEMO_TEACHER_ID] },
    { id: 'c-4', kind: 'group', title: 'ҰБТ-2027 · Б тобы — хабарландырулар', participantIds: ['u-teacher2', ...people.groups[1].studentIds], groupId: 'g-2' },
    { id: 'c-5', kind: 'direct', title: 'Ерлан Бекұлы', participantIds: [DEMO_TEACHER_ID, 'u-teacher2'] },
  ];
  const ago = (min: number) => new Date(now - min * 60_000).toISOString();
  const messages: Message[] = [
    { id: 'msg-1', conversationId: 'c-1', senderId: DEMO_STUDENT_ID, text: 'Сәлеметсіз бе, Ғалия Нұрланқызы! Андронов мәдениетінің кезеңдерін қалай оңай есте сақтауға болады?', sentAt: ago(60 * 26), readBy: [DEMO_STUDENT_ID, DEMO_TEACHER_ID] },
    { id: 'msg-2', conversationId: 'c-1', senderId: DEMO_TEACHER_ID, text: 'Сәлем, Аружан! «Федоров → Алакөл → Беғазы-Дәндібай» ретін ерте–орта–соңғы деп байланыстырыңыз. Флеш-карталарда да бар.', sentAt: ago(60 * 25), readBy: [DEMO_STUDENT_ID, DEMO_TEACHER_ID] },
    { id: 'msg-3', conversationId: 'c-1', senderId: DEMO_STUDENT_ID, text: 'Рақмет! Эссені бүгін жібердім.', sentAt: ago(60 * 3), readBy: [DEMO_STUDENT_ID, DEMO_TEACHER_ID] },
    { id: 'msg-4', conversationId: 'c-1', senderId: DEMO_TEACHER_ID, text: 'Жақсы, ертең тексеремін. Бүгінгі тікелей эфирге қосылуды ұмытпа 🙂', sentAt: ago(40), readBy: [DEMO_TEACHER_ID] },
    { id: 'msg-5', conversationId: 'c-2', senderId: DEMO_TEACHER_ID, text: 'Құрметті оқушылар! Осы аптада «Қазақ хандығы» модулі бойынша тікелей сабақ өтеді. Кестені тексеріңіздер.', sentAt: ago(60 * 30), readBy: [DEMO_TEACHER_ID, DEMO_STUDENT_ID] },
    { id: 'msg-6', conversationId: 'c-2', senderId: DEMO_TEACHER_ID, text: 'Сынақ ҰБТ тапсырмаған оқушылар жексенбіге дейін тапсырсын.', sentAt: ago(60 * 5), readBy: [DEMO_TEACHER_ID] },
    { id: 'msg-7', conversationId: 'c-3', senderId: 'u-s02', text: 'Ғалия апай, үй жұмысының мерзімін бір күнге ұзартуға бола ма?', sentAt: ago(90), readBy: ['u-s02'] },
    { id: 'msg-8', conversationId: 'c-4', senderId: 'u-teacher2', text: 'Б тобы, Алаш бағдарламасы бойынша тапсырма жарияланды.', sentAt: ago(60 * 50), readBy: ['u-teacher2'] },
    { id: 'msg-9', conversationId: 'c-5', senderId: 'u-teacher2', text: 'Ғалия Нұрланқызы, келесі аптадағы сынақ тестінің сұрақтарын бірге қарайық па?', sentAt: ago(60 * 8), readBy: ['u-teacher2'] },
  ];

  const n = (id: string, userId: string, type: AppNotification['type'], title: string, body: string, minutesAgo: number, read: boolean, route?: string): AppNotification => ({
    id,
    userId,
    type,
    title,
    body,
    createdAt: ago(minutesAgo),
    read,
    route,
  });
  const notifications: AppNotification[] = [
    n('n-1', DEMO_STUDENT_ID, 'live', 'Тікелей сабақ жақында басталады', '«Қазақ хандығы: ҰБТ сұрақтарын талдау» — бүгін.', 30, false, '/schedule'),
    n('n-2', DEMO_STUDENT_ID, 'message', 'Жаңа хабарлама', 'Ғалия Нұрланқызы: Бүгінгі тікелей эфирге қосылуды ұмытпа', 40, false, '/messages/c-1'),
    n('n-3', DEMO_STUDENT_ID, 'homework', 'Үй жұмысының мерзімі жақындады', '«Түрік қағанаты: лауазымдар сөздігі» — 2 күн қалды.', 60 * 4, false, '/homework/hw-4'),
    n('n-4', DEMO_STUDENT_ID, 'result', 'Тест нәтижесі', `ҰБТ сынақ тесті: ${untScoreLabel()}`, 60 * 24 * 4, true, '/history'),
    n('n-5', DEMO_STUDENT_ID, 'lesson', 'Жаңа сабақ ашылды', '«Ғұндар, үйсіндер, қаңлылар және сарматтар» сабағы қолжетімді.', 60 * 24 * 3, true, '/lesson/l03b'),
    n('n-6', DEMO_STUDENT_ID, 'streak', 'Сериясыңызды үзбеңіз!', 'Бүгін бір сабақ немесе тест тапсырып, оқу сериясын жалғастырыңыз.', 60 * 2, false, '/streak'),
    n('n-7', DEMO_STUDENT_ID, 'announcement', 'Топ хабарландыруы', 'Сынақ ҰБТ тапсырмаған оқушылар жексенбіге дейін тапсырсын.', 60 * 5, true, '/messages/c-2'),
    n('n-8', DEMO_TEACHER_ID, 'homework', 'Жаңа жұмыс тапсырылды', 'Аружан Серікова «Сақтар туралы эссе» жұмысын жіберді.', 60 * 3, false, '/teacher/homework/hw-2'),
    n('n-9', DEMO_TEACHER_ID, 'message', 'Жаңа хабарлама', 'Айбек Омаров: үй жұмысының мерзімі туралы сұрақ.', 90, false, '/messages/c-3'),
    n('n-10', 'u-admin', 'announcement', 'Демо орта', 'Бұл прототип: барлық деректер құрылғыда жергілікті сақталады.', 60 * 24, false, '/admin/settings'),
  ];

  void p;
  return {
    ...people,
    stats: buildStats(people.users.filter((u) => u.role === 'student').map((u) => u.id), today),
    liveLessons,
    homework,
    submissions,
    conversations,
    messages,
    notifications,
  };
}

let lastUntPercent = 0;
function untScoreLabel() {
  return `${lastUntPercent}%`;
}

export function buildSettings(now: number): SettingsData {
  return {
    seededAt: new Date(now).toISOString(),
    timeOffsetMs: 0,
    unlockRules: { ...DEFAULT_UNLOCK_RULES },
    ratingWeights: { ...DEFAULT_WEIGHTS },
    untConfig: { questionCount: 20, timeLimitMin: 30, passingScore: 50 },
    certRules: { ...DEFAULT_CERT_RULES },
    notificationPrefs: { live: true, lessons: true, homework: true, results: true, messages: true, streak: true, announcements: true, reminderMinutes: 15 },
    reduceMotion: 'system',
    reduceTransparency: 'system',
    dailyGoalMin: 30,
    scheduledReminderIds: {},
  };
}

export interface SeedBundle {
  content: ContentData;
  learning: LearningData;
  community: CommunityData;
  settings: SettingsData;
}

export function buildSeed(now: number = Date.now()): SeedBundle {
  const content = buildContent();
  const learning = buildLearning(content, now);
  lastUntPercent = learning.attempts.find((a) => a.kind === 'unt')?.percent ?? 0;
  const community = buildCommunity(now);
  return { content, learning, community, settings: buildSettings(now) };
}
