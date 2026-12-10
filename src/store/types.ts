/** Serializable state shapes of every persisted store (data only, no actions). */
import type {
  ActiveTestSession,
  ActivityEntry,
  AppNotification,
  Bookmark,
  Certificate,
  Conversation,
  Course,
  Download,
  Flashcard,
  FlashcardProgress,
  GoalId,
  Group,
  HistoricalEvent,
  HistoricalMap,
  HistoricalPerson,
  HistoricalState,
  Homework,
  HomeworkSubmission,
  ID,
  Lesson,
  LessonProgress,
  LiveLesson,
  Message,
  Mistake,
  Module,
  Question,
  Role,
  StudentProfile,
  StudentStats,
  TeacherProfile,
  Test,
  TestAttempt,
  User,
} from '@/types/models';
import type { CertificateRules } from '@/domain/certificate';
import type { RatingWeights } from '@/domain/ranking';
import type { UnlockRules } from '@/domain/unlocking';

export type AuthStage = 'signed_out' | 'verify' | 'profile' | 'goal' | 'assessment' | 'done';

export interface SessionData {
  onboardingDone: boolean;
  authStage: AuthStage;
  pendingPhone: string | null;
  /** Simulated code shown on the SMS screen (prototype only). */
  pendingCode: string | null;
  loginMethod: 'phone' | 'google' | 'demo' | null;
  currentUserId: ID | null;
  role: Role | null;
  draftName: string;
  draftGoal: GoalId | null;
  draftTarget: number;
}

export interface ContentData {
  course: Course;
  modules: Module[];
  lessons: Record<ID, Lesson>;
  questions: Record<ID, Question>;
  tests: Record<ID, Test>;
  flashcards: Flashcard[];
  persons: HistoricalPerson[];
  events: HistoricalEvent[];
  states: HistoricalState[];
  maps: HistoricalMap[];
}

export interface LearningData {
  progress: Record<ID, Record<ID, LessonProgress>>;
  attempts: TestAttempt[];
  sessions: Record<ID, ActiveTestSession | null>;
  mistakes: Mistake[];
  cards: Record<ID, Record<ID, FlashcardProgress>>;
  bookmarks: Bookmark[];
  downloads: Download[];
  activity: Record<ID, ActivityEntry[]>;
  recentSearches: Record<ID, string[]>;
  certificates: Certificate[];
  bookmarkedTimeline: Record<ID, ID[]>;
}

export interface CommunityData {
  users: User[];
  students: StudentProfile[];
  teachers: TeacherProfile[];
  groups: Group[];
  stats: StudentStats[];
  liveLessons: LiveLesson[];
  homework: Homework[];
  submissions: HomeworkSubmission[];
  conversations: Conversation[];
  messages: Message[];
  notifications: AppNotification[];
}

export interface NotificationPrefs {
  live: boolean;
  lessons: boolean;
  homework: boolean;
  results: boolean;
  messages: boolean;
  streak: boolean;
  announcements: boolean;
  reminderMinutes: number;
}

export type A11yOverride = 'system' | 'on' | 'off';

export interface SettingsData {
  seededAt: string;
  timeOffsetMs: number;
  unlockRules: UnlockRules;
  ratingWeights: RatingWeights;
  untConfig: { questionCount: number; timeLimitMin: number; passingScore: number };
  certRules: CertificateRules;
  notificationPrefs: NotificationPrefs;
  reduceMotion: A11yOverride;
  reduceTransparency: A11yOverride;
  dailyGoalMin: number;
  scheduledReminderIds: Record<ID, string>;
}
