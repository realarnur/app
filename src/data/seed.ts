/**
 * Builds the complete demonstration dataset relative to "now", so schedules, deadlines and
 * activity history always look current. Used on first launch and by «Демо деректерін қалпына келтіру».
 */
import type {
  ActivityEntry,
  AppNotification,
  Conversation,
  Test,
  Homework,
  HomeworkSubmission,
  LiveLesson,
  Message,
  StudentStats,
} from '@/types/models';
import { DEFAULT_CERT_RULES } from '@/domain/certificate';
import { DEFAULT_STUDY_HOUR } from '@/domain/reminders';
import { DEFAULT_WEIGHTS } from '@/domain/ranking';
import { syncGroupChats } from '@/domain/groupChats';
import { createRng, hashString } from '@/domain/random';
import { addDays, dayKey, dayKeyToDate, fromAlmaty, toAlmaty } from '@/domain/time';
import { DEFAULT_UNLOCK_RULES } from '@/domain/unlocking';
import type { CommunityData, ContentData, LearningData, SettingsData } from '@/store/types';
import { seedEvents, seedStates } from './events';
import { testLessons, testQuestions } from './testContent';
import { seedMaps } from './maps';
import { seedCourse, seedModules } from './modules';
import { buildPeople, DEMO_STUDENT_ID, DEMO_TEACHER_ID } from './people';
import { seedPersons } from './persons';

export const SEED_VERSION = 6;

/** Data saved by this earlier version only needs the palette change below; anything older is rebuilt. */
export const KEEP_FROM_VERSION = 5;

/** Version 6 replaced the Graphite accent with Dusk Lilac: demo avatars move to the new tones. */
const AVATAR_RECOLOR: Record<string, string> = { '#7C8DA6': '#B3A8D9', '#A9B7CC': '#CEC6EA', '#D3DBE7': '#E9E5F6' };

export function recolorAvatars<T extends { avatarColor: string }>(users: T[]): T[] {
  return users.map((u) => (AVATAR_RECOLOR[u.avatarColor.toUpperCase()] ? { ...u, avatarColor: AVATAR_RECOLOR[u.avatarColor.toUpperCase()] } : u));
}

// ───────────────────────────── Content ─────────────────────────────

export function buildContent(): ContentData {
  // Only a tiny single-topic test course ships (see testContent.ts). Everything else is loaded
  // from the owner's material (docs/CONTENT_IMPORT.md).
  const lessons = Object.fromEntries(testLessons.map((l) => [l.id, l]));
  const questions = Object.fromEntries(testQuestions.map((q) => [q.id, q]));
  const tests: Record<string, Test> = {};
  for (const l of testLessons) {
    const qids = testQuestions.filter((q) => q.lessonId === l.id).map((q) => q.id);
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
    const qids = testQuestions.filter((q) => q.moduleId === m.id).map((q) => q.id);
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
  return {
    course: seedCourse,
    modules: seedModules,
    lessons,
    questions,
    tests,
    persons: seedPersons,
    events: seedEvents,
    states: seedStates,
    maps: seedMaps,
  };
}

// ───────────────────────────── Learning ─────────────────────────────

function buildLearning(_content: ContentData, now: number): LearningData {
  const today = dayKey(now);
  const rng = createRng(hashString('learning-seed'));
  const uid = DEMO_STUDENT_ID;

  // No lesson progress, attempts or mistakes: they would reference lessons and questions that
  // do not exist yet. Only content-independent history (activity, bookmarks) is seeded.
  const activeDaysAgo = [1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 15, 18, 21];
  const activity: ActivityEntry[] = activeDaysAgo
    .map((d) => ({
      day: addDays(today, -d),
      minutes: 20 + Math.round(rng() * 35),
      lessons: 0,
      tests: 0,
      reviews: d % 3 === 0 ? 1 : 0,
    }))
    .sort((a, b) => a.day.localeCompare(b.day));

  return {
    progress: {},
    attempts: [],
    sessions: {},
    mistakes: [],
    bookmarks: [
    ],
    downloads: [],
    activity: { [uid]: activity },
    recentSearches: {},
    certificates: [],
    bookmarkedTimeline: {},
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
      void skill;
      for (let d = 44; d >= 0; d--) {
        if (rng() < activityRate) {
          const day = addDays(today, -d);
          activeDays.push(day);
        }
      }
      return {
        userId: id,
        attempts,
        completedLessons: 0,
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
  /** For things that have already happened: early in the day today's hours are still ahead. */
  const doneAt = (offset: number, hour: number, minute = 0) => {
    const latest = new Date(now - 5 * 60_000).toISOString();
    const at = atDay(offset, hour, minute);
    return at < latest ? at : latest;
  };
  const soon = new Date(Math.ceil((now + 90 * 60_000) / (15 * 60_000)) * 15 * 60_000).toISOString();

  const liveLessons: LiveLesson[] = [
    { id: 'live-1', title: 'Тікелей сабақ (демо) 1', description: 'Демонстрациялық тікелей сабақ.', teacherId: DEMO_TEACHER_ID, groupId: 'g-1', startsAt: soon, durationMin: 60, meetingUrl: null, status: 'scheduled'  },
    { id: 'live-2', title: 'Тікелей сабақ (демо) 2', description: 'Демонстрациялық тікелей сабақ.', teacherId: DEMO_TEACHER_ID, groupId: 'g-1', startsAt: atDay(3, 18, 30), durationMin: 75, meetingUrl: null, status: 'scheduled'  },
    { id: 'live-3', title: 'Тікелей сабақ (демо) 3', description: 'Демонстрациялық тікелей сабақ.', teacherId: DEMO_TEACHER_ID, groupId: 'g-1', startsAt: atDay(6, 19, 0), durationMin: 90, meetingUrl: null, status: 'scheduled' },
    { id: 'live-4', title: 'Тікелей сабақ (демо) 4', description: 'Демонстрациялық тікелей сабақ.', teacherId: DEMO_TEACHER_ID, groupId: 'g-1', startsAt: atDay(-2, 19, 0), durationMin: 60, meetingUrl: null, status: 'completed'  },
    { id: 'live-5', title: 'Тікелей сабақ (демо) 5', description: 'Демонстрациялық тікелей сабақ.', teacherId: 'u-teacher2', groupId: 'g-2', startsAt: atDay(2, 17, 0), durationMin: 60, meetingUrl: null, status: 'scheduled' },
  ];

  const homework: Homework[] = [
    { id: 'hw-1', title: 'Демо тапсырма 1', description: 'Тапсырма мәтіні мұғалімнің материалынан қосылады.', lessonId: null, groupId: 'g-1', teacherId: DEMO_TEACHER_ID, assignedAt: doneAt(-14, 10), dueAt: atDay(-10, 23, 59), maxGrade: 10 },
    { id: 'hw-2', title: 'Демо тапсырма 2', description: 'Тапсырма мәтіні мұғалімнің материалынан қосылады.', lessonId: null, groupId: 'g-1', teacherId: DEMO_TEACHER_ID, assignedAt: doneAt(-5, 10), dueAt: atDay(-1, 23, 59), maxGrade: 10 },
    { id: 'hw-3', title: 'Демо тапсырма 3', description: 'Тапсырма мәтіні мұғалімнің материалынан қосылады.', lessonId: null, groupId: 'g-1', teacherId: DEMO_TEACHER_ID, assignedAt: doneAt(-9, 10), dueAt: atDay(-3, 23, 59), maxGrade: 10 },
    { id: 'hw-4', title: 'Демо тапсырма 4', description: 'Тапсырма мәтіні мұғалімнің материалынан қосылады.', lessonId: null, groupId: 'g-1', teacherId: DEMO_TEACHER_ID, assignedAt: doneAt(-1, 10), dueAt: atDay(2, 23, 59), maxGrade: 10 },
    { id: 'hw-5', title: 'Демо тапсырма 5', description: 'Тапсырма мәтіні мұғалімнің материалынан қосылады.', lessonId: null, groupId: 'g-1', teacherId: DEMO_TEACHER_ID, assignedAt: doneAt(0, 9), dueAt: atDay(5, 23, 59), maxGrade: 10 },
    { id: 'hw-6', title: 'Демо тапсырма 6', description: 'Тапсырма мәтіні мұғалімнің материалынан қосылады.', lessonId: null, groupId: 'g-1', teacherId: DEMO_TEACHER_ID, assignedAt: doneAt(0, 9), dueAt: atDay(9, 23, 59), maxGrade: 10 },
    { id: 'hw-7', title: 'Демо тапсырма 7', description: 'Тапсырма мәтіні мұғалімнің материалынан қосылады.', lessonId: null, groupId: 'g-2', teacherId: 'u-teacher2', assignedAt: doneAt(-3, 10), dueAt: atDay(3, 23, 59), maxGrade: 10 },
    { id: 'hw-8', title: 'Демо тапсырма 8', description: 'Тапсырма мәтіні мұғалімнің материалынан қосылады.', lessonId: null, groupId: 'g-2', teacherId: 'u-teacher2', assignedAt: doneAt(-2, 10), dueAt: atDay(6, 23, 59), maxGrade: 10 },
    { id: 'hw-9', title: 'Демо тапсырма 9', description: 'Тапсырма мәтіні мұғалімнің материалынан қосылады.', lessonId: null, groupId: 'g-3', teacherId: 'u-teacher3', assignedAt: doneAt(-4, 10), dueAt: atDay(1, 23, 59), maxGrade: 10 },
    { id: 'hw-10', title: 'Демо тапсырма 10', description: 'Тапсырма мәтіні мұғалімнің материалынан қосылады.', lessonId: null, groupId: 'g-3', teacherId: 'u-teacher3', assignedAt: doneAt(-1, 10), dueAt: atDay(7, 23, 59), maxGrade: 10 },
  ];

  const g1 = people.groups[0].studentIds;
  const submissions: HomeworkSubmission[] = [
    { id: 'sub-1', homeworkId: 'hw-1', studentId: DEMO_STUDENT_ID, text: 'Демо жауап мәтіні.', attachmentName: 'demo.pdf', submittedAt: doneAt(-11, 20), late: false, grade: 9, feedback: 'Жақсы жұмыс.', gradedAt: doneAt(-9, 15) },
    { id: 'sub-2', homeworkId: 'hw-2', studentId: DEMO_STUDENT_ID, text: 'Демо жауап мәтіні.', attachmentName: null, submittedAt: doneAt(-1, 21, 30), late: false, grade: null, feedback: null, gradedAt: null },
    ...g1
      .filter((id) => id !== DEMO_STUDENT_ID)
      .slice(0, 6)
      .map((sid, i) => ({
        id: `sub-g1-${i}`,
        homeworkId: 'hw-2',
        studentId: sid,
        text: 'Демо жауап мәтіні.',
        attachmentName: i % 2 ? 'demo.docx' : null,
        submittedAt: doneAt(i < 4 ? -1 : 0, 19 + (i % 4), 10),
        late: i >= 4,
        grade: i < 2 ? 8 + i : null,
        feedback: i < 2 ? 'Мазмұны дұрыс, дереккөздерге сілтеме қосыңыз.' : null,
        gradedAt: i < 2 ? doneAt(0, 10) : null,
      })),
    ...g1
      .filter((id) => id !== DEMO_STUDENT_ID)
      .slice(0, 3)
      .map((sid, i) => ({ id: `sub-g1-hw4-${i}`, homeworkId: 'hw-4', studentId: sid, text: 'Демо жауап мәтіні.', attachmentName: null, submittedAt: doneAt(0, 8 + i), late: false, grade: null, feedback: null, gradedAt: null })),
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
    { id: 'msg-1', conversationId: 'c-1', senderId: DEMO_STUDENT_ID, text: 'Сәлеметсіз бе, Ғалия Нұрланқызы! Бұл тақырыпты қалай оңай есте сақтауға болады?', sentAt: ago(60 * 26), readBy: [DEMO_STUDENT_ID, DEMO_TEACHER_ID] },
    { id: 'msg-2', conversationId: 'c-1', senderId: DEMO_TEACHER_ID, text: 'Сәлем, Аружан! Сабақтың конспектісін қайталап шық, көмектеседі.', sentAt: ago(60 * 25), readBy: [DEMO_STUDENT_ID, DEMO_TEACHER_ID] },
    { id: 'msg-3', conversationId: 'c-1', senderId: DEMO_STUDENT_ID, text: 'Рақмет! Тапсырманы бүгін жібердім.', sentAt: ago(60 * 3), readBy: [DEMO_STUDENT_ID, DEMO_TEACHER_ID] },
    { id: 'msg-4', conversationId: 'c-1', senderId: DEMO_TEACHER_ID, text: 'Жақсы, ертең тексеремін. Бүгінгі тікелей эфирге қосылуды ұмытпа 🙂', sentAt: ago(40), readBy: [DEMO_TEACHER_ID] },
    { id: 'msg-5', conversationId: 'c-2', senderId: DEMO_TEACHER_ID, text: 'Құрметті оқушылар! Осы аптада тікелей сабақ өтеді. Кестені тексеріңіздер.', sentAt: ago(60 * 30), readBy: [DEMO_TEACHER_ID, DEMO_STUDENT_ID] },
    { id: 'msg-6', conversationId: 'c-2', senderId: DEMO_TEACHER_ID, text: 'Сынақ тест тапсырмаған оқушылар жексенбіге дейін тапсырсын.', sentAt: ago(60 * 5), readBy: [DEMO_TEACHER_ID] },
    { id: 'msg-7', conversationId: 'c-3', senderId: 'u-s02', text: 'Ғалия апай, үй жұмысының мерзімін бір күнге ұзартуға бола ма?', sentAt: ago(90), readBy: ['u-s02'] },
    { id: 'msg-8', conversationId: 'c-4', senderId: 'u-teacher2', text: 'Б тобы, жаңа тапсырма жарияланды.', sentAt: ago(60 * 50), readBy: ['u-teacher2'] },
    { id: 'msg-9', conversationId: 'c-5', senderId: 'u-teacher2', text: 'Ғалия Нұрланқызы, келесі аптадағы тесттің сұрақтарын бірге қарайық па?', sentAt: ago(60 * 8), readBy: ['u-teacher2'] },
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
    n('n-1', DEMO_STUDENT_ID, 'live', 'Тікелей сабақ жақында басталады', '«Тікелей сабақ (демо) 1» — бүгін.', 30, false, '/schedule'),
    n('n-2', DEMO_STUDENT_ID, 'message', 'Жаңа хабарлама', 'Ғалия Нұрланқызы: Бүгінгі тікелей эфирге қосылуды ұмытпа', 40, false, '/messages/c-1'),
    n('n-3', DEMO_STUDENT_ID, 'homework', 'Үй жұмысының мерзімі жақындады', '«Демо тапсырма 4» — 2 күн қалды.', 60 * 4, false, '/homework/hw-4'),
    n('n-6', DEMO_STUDENT_ID, 'streak', 'Серияңызды үзбеңіз!', 'Бүгін бір сабақ немесе тест тапсырып, оқу сериясын жалғастырыңыз.', 60 * 2, false, '/streak'),
    n('n-7', DEMO_STUDENT_ID, 'announcement', 'Топ хабарландыруы', 'Сынақ тест тапсырмаған оқушылар жексенбіге дейін тапсырсын.', 60 * 5, true, '/messages/c-2'),
    n('n-8', DEMO_TEACHER_ID, 'homework', 'Жаңа жұмыс тапсырылды', 'Аружан Серікова «Демо тапсырма 2» жұмысын жіберді.', 60 * 3, false, '/teacher/homework/hw-2'),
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
    conversations: syncGroupChats(people.groups, conversations),
    messages,
    notifications,
  };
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
    studyHour: DEFAULT_STUDY_HOUR,
    dailyReminderShownOn: null,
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
  const community = buildCommunity(now);
  return { content, learning, community, settings: buildSettings(now) };
}
