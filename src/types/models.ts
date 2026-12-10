/**
 * TARIH 360 — strongly typed domain models.
 *
 * Every entity carries a stable string `id`. Dates are ISO-8601 strings (UTC) so that
 * the models serialise cleanly to AsyncStorage today and to a SQL / document backend
 * (Supabase, Firebase) later without a rewrite.
 */

export type ID = string;
export type ISODate = string;
/** Calendar day in Asia/Almaty, formatted `YYYY-MM-DD`. */
export type DayKey = string;

export type Role = 'student' | 'teacher' | 'admin';

export interface User {
  id: ID;
  role: Role;
  fullName: string;
  /** Short public name used on leaderboards (no surname). */
  displayName: string;
  phone?: string;
  avatarColor: string;
  createdAt: ISODate;
  /** Fictional demo identity — never a real person. */
  demo: true;
}

export type GoalId = 'grant' | 'improve' | 'scratch' | 'repeat';

export interface StudentProfile {
  userId: ID;
  groupId: ID | null;
  targetScore: number;
  goal: GoalId;
  city: string;
  school: string;
  initialLevel: number | null;
}

export interface TeacherProfile {
  userId: ID;
  subject: string;
  bio: string;
  experienceYears: number;
}

export interface Group {
  id: ID;
  name: string;
  teacherId: ID;
  studentIds: ID[];
  createdAt: ISODate;
}

export interface Course {
  id: ID;
  title: string;
  description: string;
  moduleIds: ID[];
}

export type CoverTheme =
  | 'stone'
  | 'bronze'
  | 'saka'
  | 'turkic'
  | 'silk'
  | 'mongol'
  | 'khanate'
  | 'jungar'
  | 'empire'
  | 'uprising'
  | 'xx'
  | 'alash'
  | 'soviet'
  | 'war'
  | 'postwar'
  | 'independence';

export interface Module {
  id: ID;
  order: number;
  title: string;
  /** Human readable span, e.g. «б.з.б. 2,5 млн – 12 мың ж.» */
  period: string;
  description: string;
  cover: CoverTheme;
  lessonIds: ID[];
  examTestId: ID;
  published: boolean;
}

export interface KeyDate {
  year: string;
  text: string;
}

export interface TheorySection {
  id: ID;
  heading: string;
  paragraphs: string[];
  /** Highlighted «ҰБТ-да жиі кездеседі» facts. */
  untFacts?: string[];
  dates?: KeyDate[];
  illustration?: IllustrationKey;
}

export interface Term {
  id: ID;
  term: string;
  definition: string;
  moduleId: ID;
}

export interface SummaryBlock {
  essentials: string[];
  dates: KeyDate[];
  events: string[];
  causeEffect: { cause: string; effect: string }[];
  examTips: string[];
}

export interface Slide {
  id: ID;
  title: string;
  bullets: string[];
  accent?: string;
}

export type ResourceKind = 'pdf' | 'summary' | 'slides';

export interface LessonResource {
  id: ID;
  lessonId: ID;
  title: string;
  kind: ResourceKind;
}

export interface LessonVideo {
  /** `demo` = the bundled placeholder clip shipped with the prototype. */
  source: 'demo';
  durationLabel: string;
  placeholder: true;
}

export interface Lesson {
  id: ID;
  moduleId: ID;
  order: number;
  title: string;
  durationMin: number;
  /** Fully developed demonstration lesson (rich theory, slides and test). */
  full: boolean;
  published: boolean;
  /** Teacher-defined release moment (ISO, UTC). `null` = no schedule restriction. */
  releaseAt: ISODate | null;
  /** Per-lesson passing threshold override (percent). `null` = course default. */
  passingScore: number | null;
  video: LessonVideo;
  intro: string;
  theory: TheorySection[];
  summary: SummaryBlock;
  slides: Slide[];
  testId: ID;
  personIds: ID[];
  terms: Term[];
}

export type LessonStatus = 'available' | 'in_progress' | 'completed' | 'locked' | 'scheduled';

export interface LessonProgress {
  lessonId: ID;
  startedAt: ISODate;
  videoPositionSec: number;
  videoWatched: boolean;
  theoryRead: boolean;
  summaryRead: boolean;
  slidesViewed: boolean;
  bestScore: number | null;
  testPassed: boolean;
  completedAt: ISODate | null;
  studySeconds: number;
}

export type QuestionType =
  | 'single'
  | 'multiple'
  | 'context'
  | 'image'
  | 'map'
  | 'matching'
  | 'ordering';

export interface AnswerOption {
  id: ID;
  text: string;
}

export interface MatchPair {
  id: ID;
  left: string;
  right: string;
}

export interface OrderItem {
  id: ID;
  text: string;
}

export type IllustrationKey =
  | 'golden-man'
  | 'petroglyph'
  | 'balbal'
  | 'yasawi'
  | 'tamga'
  | 'kurgan'
  | 'yurt'
  | 'baiterek'
  | 'otrar'
  | 'horse'
  | 'scroll'
  | 'atom';

export type Difficulty = 1 | 2 | 3;

export interface Question {
  id: ID;
  type: QuestionType;
  moduleId: ID;
  lessonId?: ID;
  difficulty: Difficulty;
  prompt: string;
  /** Historical source / passage for context questions. */
  context?: string;
  illustration?: IllustrationKey;
  map?: { mapId: ID; markerId: ID };
  options?: AnswerOption[];
  correctOptionIds?: ID[];
  pairs?: MatchPair[];
  /** Items in the CORRECT chronological order. Shuffled at runtime. */
  orderItems?: OrderItem[];
  explanation: string;
  points: number;
}

export type TestKind = 'lesson' | 'module' | 'daily' | 'unt' | 'mistakes' | 'mixed' | 'topic' | 'ai' | 'diagnostic';

export interface Test {
  id: ID;
  kind: TestKind;
  title: string;
  questionIds: ID[];
  timeLimitSec: number;
  passingScore: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  moduleId?: ID;
  lessonId?: ID;
  published: boolean;
  createdBy?: ID;
}

export interface TestResponse {
  questionId: ID;
  selectedOptionIds?: ID[];
  /** leftPairId -> rightPairId */
  matching?: Record<ID, ID>;
  /** Item ids in the order the student arranged them. */
  order?: ID[];
}

export interface QuestionResult {
  questionId: ID;
  correct: boolean;
  answered: boolean;
  earned: number;
  max: number;
}

export interface TopicScore {
  moduleId: ID;
  correct: number;
  total: number;
}

export interface TestAttempt {
  id: ID;
  userId: ID;
  testId: ID;
  kind: TestKind;
  title: string;
  startedAt: ISODate;
  finishedAt: ISODate;
  durationSec: number;
  questionIds: ID[];
  optionOrder: Record<ID, ID[]>;
  responses: Record<ID, TestResponse>;
  results: QuestionResult[];
  score: number;
  maxScore: number;
  percent: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  passed: boolean;
  passingScore: number;
  byTopic: TopicScore[];
  autoSubmitted: boolean;
}

/** In-progress test, persisted so it survives an app restart. */
export interface ActiveTestSession {
  id: ID;
  userId: ID;
  testId: ID;
  kind: TestKind;
  title: string;
  questionIds: ID[];
  optionOrder: Record<ID, ID[]>;
  responses: Record<ID, TestResponse>;
  flagged: ID[];
  currentIndex: number;
  startedAt: ISODate;
  deadlineAt: ISODate | null;
  passingScore: number;
}

export interface Mistake {
  id: ID;
  userId: ID;
  questionId: ID;
  attemptId: ID;
  createdAt: ISODate;
  resolved: boolean;
  timesWrong: number;
}

export type FlashcardCategory = 'dates' | 'persons' | 'states' | 'terms' | 'events';

export interface Flashcard {
  id: ID;
  category: FlashcardCategory;
  front: string;
  back: string;
  moduleId: ID;
}

export interface FlashcardProgress {
  cardId: ID;
  /** Leitner box 0..5 */
  box: number;
  dueAt: ISODate;
  lastReviewedAt: ISODate | null;
  known: number;
  again: number;
}

export type PersonKind = 'khan' | 'batyr' | 'biy' | 'political' | 'scientist' | 'poet' | 'ruler' | 'hero';

export interface HistoricalPerson {
  id: ID;
  name: string;
  kind: PersonKind;
  years: string;
  period: string;
  moduleId: ID;
  summary: string;
  biography: string[];
  dates: KeyDate[];
  significance: string;
  relatedIds: ID[];
  /** No authentic portrait is bundled; a stylised monogram is shown instead. */
  portrait: 'monogram';
}

export type PeriodId = 'ancient' | 'turkic' | 'medieval' | 'khanate' | 'empire' | 'soviet' | 'independent';

export interface HistoricalEvent {
  id: ID;
  /** Sortable year; negative = BCE. */
  year: number;
  dateLabel: string;
  title: string;
  period: PeriodId;
  moduleId: ID;
  description: string;
  personIds: ID[];
}

export interface HistoricalState {
  id: ID;
  name: string;
  years: string;
  period: PeriodId;
  moduleId: ID;
  capital?: string;
  description: string;
  founder?: string;
}

export interface MapRegion {
  id: ID;
  name: string;
  color: string;
  /** Polygon in [lon, lat] pairs (schematic). */
  polygon: [number, number][];
  years: string;
  info: string;
}

export type MarkerKind = 'city' | 'event' | 'site';

export interface MapMarker {
  id: ID;
  kind: MarkerKind;
  name: string;
  lon: number;
  lat: number;
  info: string;
  year?: string;
}

export interface HistoricalMap {
  id: ID;
  title: string;
  period: string;
  order: number;
  description: string;
  regions: MapRegion[];
  markers: MapMarker[];
}

export type LiveLessonStatus = 'scheduled' | 'cancelled' | 'completed';

export interface LiveLesson {
  id: ID;
  title: string;
  description: string;
  teacherId: ID;
  groupId: ID;
  startsAt: ISODate;
  durationMin: number;
  meetingUrl: string | null;
  status: LiveLessonStatus;
  lessonId?: ID;
}

export interface Homework {
  id: ID;
  title: string;
  description: string;
  lessonId: ID | null;
  groupId: ID;
  teacherId: ID;
  assignedAt: ISODate;
  dueAt: ISODate;
  maxGrade: number;
}

export interface HomeworkSubmission {
  id: ID;
  homeworkId: ID;
  studentId: ID;
  text: string;
  attachmentName: string | null;
  submittedAt: ISODate;
  late: boolean;
  grade: number | null;
  feedback: string | null;
  gradedAt: ISODate | null;
}

export type ConversationKind = 'direct' | 'group';

export interface Conversation {
  id: ID;
  kind: ConversationKind;
  title: string;
  participantIds: ID[];
  groupId?: ID;
}

export interface Message {
  id: ID;
  conversationId: ID;
  senderId: ID;
  text: string;
  sentAt: ISODate;
  readBy: ID[];
}

export type NotificationType =
  | 'live'
  | 'lesson'
  | 'homework'
  | 'result'
  | 'message'
  | 'streak'
  | 'announcement';

export interface AppNotification {
  id: ID;
  /** Recipient user id. */
  userId: ID;
  type: NotificationType;
  title: string;
  body: string;
  createdAt: ISODate;
  read: boolean;
  route?: string;
}

export type BookmarkKind = 'lesson' | 'person' | 'event' | 'state' | 'term';

export interface Bookmark {
  id: ID;
  userId: ID;
  kind: BookmarkKind;
  refId: ID;
  createdAt: ISODate;
}

export type DownloadKind = 'lesson' | 'summary' | 'slides' | 'flashcards' | 'pdf';

export interface Download {
  id: ID;
  userId: ID;
  kind: DownloadKind;
  refId: ID;
  title: string;
  sizeBytes: number;
  savedAt: ISODate;
  /** file:// uri on native, storage key on web. */
  location: string;
}

export interface Streak {
  userId: ID;
  activeDays: DayKey[];
  longest: number;
}

/** Synthetic activity of fictional classmates, used for rankings and teacher analytics. */
export interface StudentStats {
  userId: ID;
  attempts: { date: DayKey; percent: number; moduleId: ID }[];
  completedLessons: number;
  activeDays: DayKey[];
  studyMinutes: number;
}

export interface LeaderboardEntry {
  userId: ID;
  displayName: string;
  avatarColor: string;
  groupId: ID | null;
  testComponent: number;
  completionComponent: number;
  consistencyComponent: number;
  total: number;
  rank: number;
}

export interface Certificate {
  id: ID;
  userId: ID;
  number: string;
  studentName: string;
  courseTitle: string;
  issuedAt: ISODate;
  finalScore: number;
  demo: true;
}

export interface ActivityEntry {
  day: DayKey;
  minutes: number;
  lessons: number;
  tests: number;
  reviews: number;
}
