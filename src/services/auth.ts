/**
 * SimulatedAuthService — PROTOTYPE ONLY.
 *
 * No SMS is sent and no Google account is contacted. The verification code is generated
 * locally and shown on screen, labelled as a demo. Role restrictions in this prototype are
 * for demonstration and are NOT production security. A real implementation must verify
 * codes / OAuth tokens on a backend (e.g. Supabase Auth or Firebase Auth) and issue
 * server-side sessions; no secrets may ever live in this client.
 */
import { DEMO_ADMIN_ID, DEMO_STUDENT_ID, DEMO_TEACHER_ID } from '@/data/people';
import { toE164 } from '@/domain/phone';
import type { Role, User } from '@/types/models';

export interface AuthService {
  readonly simulated: true;
  requestCode(phone: string): Promise<{ code: string; expiresInSec: number }>;
  verifyCode(expected: string | null, entered: string): Promise<boolean>;
  findUserByPhone(users: User[], phone: string): User | null;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const authService: AuthService = {
  simulated: true,
  async requestCode() {
    await wait(500);
    const code = String(1000 + Math.floor(Math.random() * 9000));
    return { code, expiresInSec: 60 };
  },
  async verifyCode(expected, entered) {
    await wait(350);
    return !!expected && entered.trim() === expected;
  },
  findUserByPhone(users, phone) {
    const e164 = toE164(phone);
    return users.find((u) => u.phone && toE164(u.phone) === e164) ?? null;
  },
};

export interface DemoAccount {
  userId: string;
  role: Role;
  title: string;
  description: string;
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  { userId: DEMO_STUDENT_ID, role: 'student', title: 'Оқушы', description: 'Аружан Серікова · ҰБТ-2027 · А тобы' },
  { userId: DEMO_TEACHER_ID, role: 'teacher', title: 'Мұғалім', description: 'Ғалия Нұрланқызы · ҰБТ-2027 · А тобы' },
  { userId: DEMO_ADMIN_ID, role: 'admin', title: 'Әкімші', description: 'Марат Төлеуұлы · платформа басқаруы' },
];

export const roleLabel: Record<Role, string> = { student: 'Оқушы', teacher: 'Мұғалім', admin: 'Әкімші' };

export function homeFor(role: Role | null): string {
  if (role === 'teacher') return '/teacher';
  if (role === 'admin') return '/admin';
  return '/home';
}
