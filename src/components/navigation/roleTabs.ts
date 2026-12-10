/**
 * The bottom menu of each role, shared by the tab navigators and by the bar that sub-screens
 * show (so every page keeps a one-tap way back to «Басты бет»).
 */
import type { LucideIcon } from 'lucide-react-native';
import { BookOpen, CalendarDays, ChartColumn, CircleUserRound, ClipboardList, Ellipsis, House, LayoutDashboard, ListChecks, Users } from 'lucide-react-native';
import type { Role } from '@/types/models';

export interface RoleTab {
  /** Route name inside the role's tab navigator. */
  name: string;
  href: string;
  label: string;
  icon: LucideIcon;
}

export const STUDENT_TABS: RoleTab[] = [
  { name: 'home', href: '/home', label: 'Басты бет', icon: House },
  { name: 'course', href: '/course', label: 'Курс', icon: BookOpen },
  { name: 'tests', href: '/tests', label: 'Тест', icon: ListChecks },
  { name: 'analytics', href: '/analytics', label: 'Талдау', icon: ChartColumn },
  { name: 'profile', href: '/profile', label: 'Профиль', icon: CircleUserRound },
];

export const TEACHER_TABS: RoleTab[] = [
  { name: 'index', href: '/teacher', label: 'Басты бет', icon: LayoutDashboard },
  { name: 'groups', href: '/teacher/groups', label: 'Топтар', icon: Users },
  { name: 'work', href: '/teacher/work', label: 'Тапсырма', icon: ClipboardList },
  { name: 'schedule', href: '/teacher/schedule', label: 'Кесте', icon: CalendarDays },
  { name: 'more', href: '/teacher/more', label: 'Тағы', icon: Ellipsis },
];

/** Which tab a sub-screen belongs to: the first matching path prefix wins. */
const STUDENT_PARENT: [string, string][] = [
  ['/module', 'course'],
  ['/lesson', 'course'],
  ['/atlas', 'course'],
  ['/timeline', 'course'],
  ['/encyclopedia', 'course'],
  ['/quiz', 'tests'],
  ['/history', 'tests'],
  ['/mistakes', 'tests'],
  ['/ranking', 'analytics'],
  ['/streak', 'analytics'],
  ['/search', 'home'],
  ['/notifications', 'home'],
  ['/live', 'home'],
];

const TEACHER_PARENT: [string, string][] = [
  ['/teacher/group', 'groups'],
  ['/teacher/student', 'groups'],
  ['/teacher/announce', 'groups'],
  ['/teacher/homework', 'work'],
  ['/teacher/test-builder', 'work'],
  ['/teacher/question-edit', 'work'],
  ['/teacher/live-edit', 'schedule'],
  ['/live', 'schedule'],
];

export function tabsForRole(role: Role | undefined): RoleTab[] | null {
  if (role === 'student') return STUDENT_TABS;
  if (role === 'teacher') return TEACHER_TABS;
  return null;
}

/** The tab to highlight for a sub-screen path; everything unlisted lives under the last tab. */
export function parentTab(role: Role | undefined, path: string): string | null {
  const table = role === 'student' ? STUDENT_PARENT : role === 'teacher' ? TEACHER_PARENT : null;
  if (!table) return null;
  const hit = table.find(([prefix]) => path === prefix || path.startsWith(`${prefix}/`) || path.startsWith(`${prefix}-`));
  if (hit) return hit[1];
  return role === 'student' ? 'profile' : 'more';
}
