/**
 * The bottom menu of each role. One bar (`GlobalTabBar`) is drawn above every student and teacher
 * page, so pages slide and fade underneath it and «Басты бет» is one tap away from anywhere.
 */
import type { LucideIcon } from 'lucide-react-native';
import { BookOpen, CalendarDays, ChartColumn, ClipboardList, Ellipsis, House, LayoutDashboard, ListChecks, Users } from 'lucide-react-native';
import type { ToneName } from '@/theme/tokens';
import type { Role } from '@/types/models';

export interface RoleTab {
  /** Route name inside the role's tab navigator. */
  name: string;
  href: string;
  label: string;
  icon: LucideIcon;
  /** The section's colours, shared by the tab, its page and every page opened from it. */
  tone: ToneName;
}

export const STUDENT_TABS: RoleTab[] = [
  { name: 'home', href: '/home', label: 'Басты бет', icon: House, tone: 'home' },
  { name: 'course', href: '/course', label: 'Курс', icon: BookOpen, tone: 'course' },
  { name: 'tests', href: '/tests', label: 'Тест', icon: ListChecks, tone: 'tests' },
  { name: 'analytics', href: '/analytics', label: 'Нәтиже', icon: ChartColumn, tone: 'results' },
];

export const TEACHER_TABS: RoleTab[] = [
  { name: 'index', href: '/teacher', label: 'Басты бет', icon: LayoutDashboard, tone: 'home' },
  { name: 'groups', href: '/teacher/groups', label: 'Топтар', icon: Users, tone: 'course' },
  { name: 'work', href: '/teacher/work', label: 'Тапсырма', icon: ClipboardList, tone: 'tests' },
  { name: 'schedule', href: '/teacher/schedule', label: 'Кесте', icon: CalendarDays, tone: 'results' },
  { name: 'more', href: '/teacher/more', label: 'Тағы', icon: Ellipsis, tone: 'slides' },
];

/** Which tab a sub-screen belongs to: the first matching path prefix wins. */
const STUDENT_PARENT: [string, string][] = [
  ['/module', 'course'],
  ['/lesson', 'course'],
  ['/atlas', 'course'],
  ['/timeline', 'course'],
  ['/encyclopedia', 'course'],
  ['/quiz', 'tests'],
  ['/history', 'analytics'],
  ['/mistakes', 'tests'],
  ['/search', 'course'],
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

/** The tab to highlight for a sub-screen path; unlisted pages open from Home (student) or «Тағы» (teacher). */
export function parentTab(role: Role | undefined, path: string): string | null {
  const table = role === 'student' ? STUDENT_PARENT : role === 'teacher' ? TEACHER_PARENT : null;
  if (!table) return null;
  const hit = table.find(([prefix]) => path === prefix || path.startsWith(`${prefix}/`) || path.startsWith(`${prefix}-`));
  if (hit) return hit[1];
  return role === 'student' ? 'home' : 'more';
}

/**
 * Pages that hide the bottom menu: full-screen flows where a stray tap would lose work (a running
 * test, a chat thread, edit forms) plus the sign-in pages. Each of these screens also passes
 * `nav={false}` to `Screen`, so it does not reserve room for the bar (checked by a unit test).
 */
const NO_TAB_BAR: RegExp[] = [
  /^\/$/,
  /^\/onboarding$/,
  /^\/(welcome|phone|verify|google|profile-setup)$/,
  /^\/quiz$/,
  /^\/messages\/[^/]+$/,
  /^\/profile-edit$/,
  /^\/teacher\/(homework-edit|announce|question-edit|test-builder|live-edit)$/,
];

export function hidesTabBar(path: string): boolean {
  return NO_TAB_BAR.some((re) => re.test(path));
}

/** Index of the tab to highlight for `path`: the tab itself, or the tab a sub-screen belongs to. */
export function activeTabIndex(role: Role | undefined, path: string): number {
  const tabs = tabsForRole(role);
  if (!tabs) return -1;
  const own = tabs.findIndex((t) => t.href === path);
  if (own >= 0) return own;
  const parent = parentTab(role, path);
  return tabs.findIndex((t) => t.name === parent);
}

/** The colours of a page, from its route name (`lesson/[id]`, or the bare tab name), matching the highlighted tab. */
export function toneForRoute(role: Role | undefined, route: string): ToneName {
  const tabs = tabsForRole(role);
  if (!tabs) return 'home';
  const own = tabs.find((t) => t.name === route);
  if (own) return own.tone;
  const paths = role === 'teacher' ? [`/${route}`, `/teacher/${route}`] : [`/${route}`];
  const fallback = parentTab(role, '/');
  const parent = paths.map((p) => parentTab(role, p)).find((name) => name !== fallback) ?? fallback;
  return tabs.find((t) => t.name === parent)?.tone ?? 'home';
}
