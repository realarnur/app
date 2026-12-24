/** Local account helpers for the simulated sign-up flow. */
import { uid } from '@/domain/random';
import { toE164 } from '@/domain/phone';
import { nowMs, useCommunity } from '@/store';
import { avatarColors } from '@/theme/tokens';
import type { ID, User } from '@/types/models';

export function createStudentAccount(opts: { phone?: string | null; fullName?: string }): ID {
  const id = uid('u');
  const name = opts.fullName?.trim() || 'Жаңа оқушы';
  const user: User = {
    id,
    role: 'student',
    fullName: name,
    displayName: name.split(' ')[0] ?? name,
    phone: opts.phone ? toE164(opts.phone) : undefined,
    avatarColor: avatarColors[Math.floor(Math.random() * avatarColors.length)],
    createdAt: new Date(nowMs()).toISOString(),
    demo: true,
  };
  const c = useCommunity.getState();
  c.upsertUser(user);
  c.upsertStudentProfile({ userId: id, groupId: null, city: '', school: '' });
  return id;
}

/** The short name follows the full name only when that changes: «Ғалия Нұрланқызы» is not cut to «Ғалия» by saving a city. */
export function displayNameFor(user: Pick<User, 'fullName' | 'displayName'>, fullName: string): string {
  const next = fullName.trim();
  return next === user.fullName ? user.displayName : (next.split(' ')[0] ?? next);
}

export function updateStudentBasics(userId: ID, patch: { fullName?: string; city?: string; school?: string; groupId?: ID | null }) {
  const c = useCommunity.getState();
  const user = c.users.find((u) => u.id === userId);
  if (user && patch.fullName) c.upsertUser({ ...user, fullName: patch.fullName.trim(), displayName: displayNameFor(user, patch.fullName) });
  const profile = c.students.find((p) => p.userId === userId);
  if (profile) {
    const next = {
      ...profile,
      ...(patch.city !== undefined ? { city: patch.city } : {}),
      ...(patch.school !== undefined ? { school: patch.school } : {}),
    };
    c.upsertStudentProfile(next);
    if (patch.groupId !== undefined && patch.groupId !== profile.groupId) c.moveStudent(userId, patch.groupId);
  }
}
