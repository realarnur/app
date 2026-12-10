/** Local account helpers for the simulated sign-up flow. */
import { uid } from '@/domain/random';
import { toE164 } from '@/domain/phone';
import { nowMs, useCommunity } from '@/store';
import type { GoalId, ID, User } from '@/types/models';

const AVATAR_COLORS = ['#A78BFA', '#7DD3FC', '#F0ABFC', '#6EE7B7', '#FCA5A5', '#FDBA74'];

export function createStudentAccount(opts: { phone?: string | null; fullName?: string }): ID {
  const id = uid('u');
  const name = opts.fullName?.trim() || 'Жаңа оқушы';
  const user: User = {
    id,
    role: 'student',
    fullName: name,
    displayName: name.split(' ')[0] ?? name,
    phone: opts.phone ? toE164(opts.phone) : undefined,
    avatarColor: AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)],
    createdAt: new Date(nowMs()).toISOString(),
    demo: true,
  };
  const c = useCommunity.getState();
  c.upsertUser(user);
  c.upsertStudentProfile({ userId: id, groupId: null, targetScore: 15, goal: 'improve', city: '', school: '', initialLevel: null });
  return id;
}

export function updateStudentBasics(userId: ID, patch: { fullName?: string; city?: string; school?: string; groupId?: ID | null; goal?: GoalId; targetScore?: number; initialLevel?: number | null }) {
  const c = useCommunity.getState();
  const user = c.users.find((u) => u.id === userId);
  if (user && patch.fullName) c.upsertUser({ ...user, fullName: patch.fullName.trim(), displayName: patch.fullName.trim().split(' ')[0] });
  const profile = c.students.find((p) => p.userId === userId);
  if (profile) {
    const next = {
      ...profile,
      ...(patch.city !== undefined ? { city: patch.city } : {}),
      ...(patch.school !== undefined ? { school: patch.school } : {}),
      ...(patch.goal ? { goal: patch.goal } : {}),
      ...(patch.targetScore !== undefined ? { targetScore: patch.targetScore } : {}),
      ...(patch.initialLevel !== undefined ? { initialLevel: patch.initialLevel } : {}),
    };
    c.upsertStudentProfile(next);
    if (patch.groupId !== undefined && patch.groupId !== profile.groupId) c.moveStudent(userId, patch.groupId);
  }
}
