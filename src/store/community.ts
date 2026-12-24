/**
 * Users, groups, schedule, homework, messaging and notifications (local implementation).
 * PROTOTYPE: messaging is local only — there is no real-time server connection.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { buildSeed, KEEP_FROM_VERSION, recolorAvatars, SEED_VERSION } from '@/data/seed';
import { syncGroupChats } from '@/domain/groupChats';
import { uid } from '@/domain/random';
import type {
  AppNotification,
  Conversation,
  Group,
  Homework,
  HomeworkSubmission,
  ID,
  LiveLesson,
  StudentProfile,
  TeacherProfile,
  User,
} from '@/types/models';
import { initialSeed, storage, STORE_KEYS } from './persist';
import { nowMs } from './settings';
import type { CommunityData } from './types';

interface CommunityActions {
  upsertUser: (u: User) => void;
  deleteUser: (id: ID) => void;
  upsertStudentProfile: (p: StudentProfile) => void;
  upsertTeacherProfile: (p: TeacherProfile) => void;
  upsertGroup: (g: Group) => void;
  deleteGroup: (id: ID) => void;
  moveStudent: (studentId: ID, groupId: ID | null) => void;
  upsertLive: (l: LiveLesson) => void;
  cancelLive: (id: ID) => void;
  deleteLive: (id: ID) => void;
  upsertHomework: (h: Homework) => void;
  deleteHomework: (id: ID) => void;
  submitHomework: (s: Omit<HomeworkSubmission, 'id' | 'grade' | 'feedback' | 'gradedAt'>) => HomeworkSubmission;
  gradeSubmission: (id: ID, grade: number, feedback: string) => void;
  sendMessage: (conversationId: ID, senderId: ID, text: string) => void;
  markConversationRead: (conversationId: ID, userId: ID) => void;
  ensureDirectConversation: (a: ID, b: ID, title: string) => ID;
  notify: (n: Omit<AppNotification, 'id' | 'createdAt' | 'read'>) => void;
  notifyMany: (userIds: ID[], n: Omit<AppNotification, 'id' | 'createdAt' | 'read' | 'userId'>) => void;
  markNotificationRead: (id: ID) => void;
  markAllRead: (userId: ID) => void;
  deleteNotification: (id: ID) => void;
  reset: (data: CommunityData) => void;
}

const upsertIn = <T extends { id: ID }>(list: T[], item: T) =>
  list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item];

/** Any change of groups keeps the group chats in step. */
const withChats = (s: CommunityData, groups: Group[]) => ({ groups, conversations: syncGroupChats(groups, s.conversations) });

const iso = () => new Date(nowMs()).toISOString();

export const useCommunity = create<CommunityData & CommunityActions>()(
  persist(
    (set, get) => ({
      ...initialSeed().community,
      upsertUser: (u) => set((s) => ({ users: upsertIn(s.users, u) })),
      deleteUser: (id) =>
        set((s) => ({
          users: s.users.filter((u) => u.id !== id),
          students: s.students.filter((p) => p.userId !== id),
          teachers: s.teachers.filter((p) => p.userId !== id),
          ...withChats(
            s,
            s.groups.map((g) => ({ ...g, studentIds: g.studentIds.filter((x) => x !== id) })),
          ),
        })),
      upsertStudentProfile: (p) =>
        set((s) => ({
          students: s.students.some((x) => x.userId === p.userId) ? s.students.map((x) => (x.userId === p.userId ? p : x)) : [...s.students, p],
        })),
      upsertTeacherProfile: (p) =>
        set((s) => ({
          teachers: s.teachers.some((x) => x.userId === p.userId) ? s.teachers.map((x) => (x.userId === p.userId ? p : x)) : [...s.teachers, p],
        })),
      upsertGroup: (g) => set((s) => withChats(s, upsertIn(s.groups, g))),
      deleteGroup: (id) =>
        set((s) => ({
          ...withChats(
            s,
            s.groups.filter((g) => g.id !== id),
          ),
          students: s.students.map((p) => (p.groupId === id ? { ...p, groupId: null } : p)),
          // Nobody is left to attend; past lessons stay in the history.
          liveLessons: s.liveLessons.map((l) => (l.groupId === id && l.status === 'scheduled' && new Date(l.startsAt).getTime() > nowMs() ? { ...l, status: 'cancelled' as const } : l)),
        })),
      moveStudent: (studentId, groupId) =>
        set((s) => ({
          ...withChats(
            s,
            s.groups.map((g) => ({
              ...g,
              studentIds: g.id === groupId ? [...new Set([...g.studentIds, studentId])] : g.studentIds.filter((x) => x !== studentId),
            })),
          ),
          students: s.students.map((p) => (p.userId === studentId ? { ...p, groupId } : p)),
        })),
      upsertLive: (l) => set((s) => ({ liveLessons: upsertIn(s.liveLessons, l).sort((a, b) => a.startsAt.localeCompare(b.startsAt)) })),
      cancelLive: (id) => set((s) => ({ liveLessons: s.liveLessons.map((l) => (l.id === id ? { ...l, status: 'cancelled' } : l)) })),
      deleteLive: (id) => set((s) => ({ liveLessons: s.liveLessons.filter((l) => l.id !== id) })),
      upsertHomework: (h) => set((s) => ({ homework: upsertIn(s.homework, h) })),
      deleteHomework: (id) =>
        set((s) => ({ homework: s.homework.filter((h) => h.id !== id), submissions: s.submissions.filter((x) => x.homeworkId !== id) })),
      submitHomework: (input) => {
        const existing = get().submissions.find((x) => x.homeworkId === input.homeworkId && x.studentId === input.studentId);
        const sub: HomeworkSubmission = {
          ...input,
          id: existing?.id ?? uid('sub'),
          grade: null,
          feedback: null,
          gradedAt: null,
        };
        set((s) => ({ submissions: upsertIn(s.submissions, sub) }));
        return sub;
      },
      gradeSubmission: (id, grade, feedback) =>
        set((s) => ({ submissions: s.submissions.map((x) => (x.id === id ? { ...x, grade, feedback, gradedAt: iso() } : x)) })),
      sendMessage: (conversationId, senderId, text) =>
        set((s) => ({
          messages: [...s.messages, { id: uid('msg'), conversationId, senderId, text: text.trim(), sentAt: iso(), readBy: [senderId] }],
        })),
      markConversationRead: (conversationId, userId) =>
        set((s) => ({
          messages: s.messages.map((m) => (m.conversationId === conversationId && !m.readBy.includes(userId) ? { ...m, readBy: [...m.readBy, userId] } : m)),
        })),
      ensureDirectConversation: (a, b, title) => {
        const found = get().conversations.find((c) => c.kind === 'direct' && c.participantIds.includes(a) && c.participantIds.includes(b));
        if (found) return found.id;
        const c: Conversation = { id: uid('c'), kind: 'direct', title, participantIds: [a, b] };
        set((s) => ({ conversations: [...s.conversations, c] }));
        return c.id;
      },
      notify: (n) => set((s) => ({ notifications: [{ ...n, id: uid('n'), createdAt: iso(), read: false }, ...s.notifications] })),
      notifyMany: (userIds, n) =>
        set((s) => ({
          notifications: [...userIds.map((userId) => ({ ...n, userId, id: uid('n'), createdAt: iso(), read: false })), ...s.notifications],
        })),
      markNotificationRead: (id) => set((s) => ({ notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) })),
      markAllRead: (userId) => set((s) => ({ notifications: s.notifications.map((n) => (n.userId === userId ? { ...n, read: true } : n)) })),
      deleteNotification: (id) => set((s) => ({ notifications: s.notifications.filter((n) => n.id !== id) })),
      reset: (data) => set(data),
    }),
    {
      name: STORE_KEYS.community,
      storage,
      version: SEED_VERSION,
      // Data saved before the chats followed their groups is brought in step on load.
      merge: (saved, current) => {
        const s = { ...current, ...(saved as Partial<CommunityData> | undefined) };
        return { ...s, ...withChats(s, s.groups) };
      },
      migrate: (saved, version) => {
        if (version !== KEEP_FROM_VERSION) return buildSeed(Date.now()).community as never;
        const data = saved as CommunityData;
        return { ...data, users: recolorAvatars(data.users) } as never;
      },
    },
  ),
);
