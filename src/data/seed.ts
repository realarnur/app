/**
 * Builds the complete demonstration dataset relative to "now", so schedules, deadlines and
 * activity history always look current. Used on first launch and by «Демо деректерін қалпына келтіру».
 */
import type {
  ActivityEntry,
  AppNotification,
  Conversation,
  FlashcardProgress,
  Homework,
  HomeworkSubmission,
  LiveLesson,
  Message,
  StudentStats,
} from '@/types/models';
import { DEFAULT_CERT_RULES } from '@/domain/certificate';
import { DEFAULT_WEIGHTS } from '@/domain/ranking';
import { createRng, hashString } from '@/domain/random';
import { addDays, dayKey, dayKeyToDate, fromAlmaty, toAlmaty } from '@/domain/time';
import { DEFAULT_UNLOCK_RULES } from '@/domain/unlocking';
import type { CommunityData, ContentData, LearningData, SettingsData } from '@/store/types';
import { seedEvents, seedStates } from './events';
import { seedFlashcards } from './flashcards';
import { seedMaps } from './maps';
import { seedCourse, seedModules } from './modules';
import { buildPeople, DEMO_STUDENT_ID, DEMO_TEACHER_ID } from './people';
import { seedPersons } from './persons';

export const SEED_VERSION = 3;

// ───────────────────────────── Content ─────────────────────────────

export function buildContent(): ContentData {
  // Lessons, lesson tests and the question bank start EMPTY: the course content is loaded from the
  // teacher's own material (see docs/CONTENT_IMPORT.md). Modules are kept as empty shells.
  return {
    course: seedCourse,
    modules: seedModules,
    lessons: {},
    questions: {},
    tests: {},
    flashcards: seedFlashcards,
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
  const at = (daysAgo: number, hour: number, minute = 0) => {
    const p = toAlmaty(dayKeyToDate(addDays(today, -daysAgo)));
    return fromAlmaty(p.year, p.month, p.day, hour, minute).getTime();
  };

  // No lesson progress, attempts or mistakes: they would reference lessons and questions that
  // do not exist yet. Only content-independent history (activity, flashcards, bookmarks) is seeded.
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
    progress: {},
    attempts: [],
    sessions: {},
    mistakes: [],
    cards: { [uid]: cards },
    bookmarks: [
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
  const soon = new Date(Math.ceil((now + 90 * 60_000) / (15 * 60_000)) * 15 * 60_000).toISOString();

  const liveLessons: LiveLesson[] = [
    { id: 'live-1', title: 'Қазақ хандығы: ҰБТ сұрақтарын талдау', description: 'Хандықтың құрылуы мен нығаюы бойынша жиі кездесетін сұрақтарды бірге шешеміз.', teacherId: DEMO_TEACHER_ID, groupId: 'g-1', startsAt: soon, durationMin: 60, meetingUrl: null, status: 'scheduled'  },
    { id: 'live-2', title: 'Алаш қозғалысы: деректермен жұмыс', description: 'Алаш партиясының бағдарламасы мен съезд құжаттарын талдау.', teacherId: DEMO_TEACHER_ID, groupId: 'g-1', startsAt: atDay(3, 18, 30), durationMin: 75, meetingUrl: null, status: 'scheduled'  },
    { id: 'live-3', title: 'Сынақ ҰБТ: қателермен жұмыс', description: 'Топтың сынақ нәтижелері бойынша ортақ қателерді талдау.', teacherId: DEMO_TEACHER_ID, groupId: 'g-1', startsAt: atDay(6, 19, 0), durationMin: 90, meetingUrl: null, status: 'scheduled' },
    { id: 'live-4', title: 'Түркі дәуірі: карталармен жұмыс', description: 'Түркі мемлекеттерінің аумағы мен орталықтары.', teacherId: DEMO_TEACHER_ID, groupId: 'g-1', startsAt: atDay(-2, 19, 0), durationMin: 60, meetingUrl: null, status: 'completed'  },
    { id: 'live-5', title: 'Кеңестік кезең: негізгі даталар', description: 'Б тобына арналған шолу сабағы.', teacherId: 'u-teacher2', groupId: 'g-2', startsAt: atDay(2, 17, 0), durationMin: 60, meetingUrl: null, status: 'scheduled' },
  ];

  const homework: Homework[] = [
    { id: 'hw-1', title: 'Тас дәуірі: кезеңдер кестесі', description: 'Палеолит, мезолит, неолит, энеолит кезеңдерінің негізгі белгілерін кесте түрінде жазыңыз.', lessonId: null, groupId: 'g-1', teacherId: DEMO_TEACHER_ID, assignedAt: atDay(-14, 10), dueAt: atDay(-10, 23, 59), maxGrade: 10 },
    { id: 'hw-2', title: 'Сақтар туралы эссе', description: '«Алтын адам» олжасының Қазақстан тарихы үшін маңызы туралы 150–200 сөзден тұратын эссе жазыңыз.', lessonId: null, groupId: 'g-1', teacherId: DEMO_TEACHER_ID, assignedAt: atDay(-5, 10), dueAt: atDay(-1, 23, 59), maxGrade: 10 },
    { id: 'hw-3', title: 'Андронов мәдениеті: кескін карта', description: 'Андронов мәдениетінің негізгі ескерткіштерін кескін картаға түсіріп, суретін тіркеңіз.', lessonId: null, groupId: 'g-1', teacherId: DEMO_TEACHER_ID, assignedAt: atDay(-9, 10), dueAt: atDay(-3, 23, 59), maxGrade: 10 },
    { id: 'hw-4', title: 'Түрік қағанаты: лауазымдар сөздігі', description: 'Қаған, ябғу, шад, тегін, бек, тархан, будун ұғымдарына анықтама беріңіз.', lessonId: null, groupId: 'g-1', teacherId: DEMO_TEACHER_ID, assignedAt: atDay(-1, 10), dueAt: atDay(2, 23, 59), maxGrade: 10 },
    { id: 'hw-5', title: 'Қазақ хандығының құрылуы: дереккөз талдау', description: '«Тарих-и Рашиди» үзіндісін оқып, хандықтың құрылу себептерін 3 тезиспен жазыңыз.', lessonId: null, groupId: 'g-1', teacherId: DEMO_TEACHER_ID, assignedAt: atDay(0, 9), dueAt: atDay(5, 23, 59), maxGrade: 10 },
    { id: 'hw-6', title: 'Хронологиялық лента: XV–XVIII ғғ.', description: '1465 жылдан 1771 жылға дейінгі 10 маңызды оқиғаны хронологиялық лентаға орналастырыңыз.', lessonId: null, groupId: 'g-1', teacherId: DEMO_TEACHER_ID, assignedAt: atDay(0, 9), dueAt: atDay(9, 23, 59), maxGrade: 10 },
    { id: 'hw-7', title: 'Алаш бағдарламасы: 10 бөлім', description: 'Бағдарламаның 10 бөлімінің әрқайсысының негізгі идеясын бір сөйлеммен жазыңыз.', lessonId: null, groupId: 'g-2', teacherId: 'u-teacher2', assignedAt: atDay(-3, 10), dueAt: atDay(3, 23, 59), maxGrade: 10 },
    { id: 'hw-8', title: 'Ашаршылық тарихы: естеліктер', description: 'Отбасыңыздың немесе өңіріңіздің 1930-жылдардағы тарихы туралы деректер жинаңыз.', lessonId: null, groupId: 'g-2', teacherId: 'u-teacher2', assignedAt: atDay(-2, 10), dueAt: atDay(6, 23, 59), maxGrade: 10 },
    { id: 'hw-9', title: 'Отырар қорғанысы', description: 'Отырар қорғанысының барысын 5 кезеңге бөліп сипаттаңыз.', lessonId: null, groupId: 'g-3', teacherId: 'u-teacher3', assignedAt: atDay(-4, 10), dueAt: atDay(1, 23, 59), maxGrade: 10 },
    { id: 'hw-10', title: 'Тәуелсіздік хронологиясы', description: '1986–1997 жылдардағы оқиғалардың хронологиясын жасаңыз.', lessonId: null, groupId: 'g-3', teacherId: 'u-teacher3', assignedAt: atDay(-1, 10), dueAt: atDay(7, 23, 59), maxGrade: 10 },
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
  const community = buildCommunity(now);
  return { content, learning, community, settings: buildSettings(now) };
}
