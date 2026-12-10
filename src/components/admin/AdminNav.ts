import { BarChart3, BookOpen, CalendarDays, FileQuestion, LayoutDashboard, ListChecks, Map, Megaphone, Settings, Users, UsersRound } from 'lucide-react-native';

export const ADMIN_NAV = [
  { href: '/admin', title: 'Басқару тақтасы', icon: LayoutDashboard },
  { href: '/admin/users', title: 'Пайдаланушылар', icon: Users },
  { href: '/admin/groups', title: 'Топтар', icon: UsersRound },
  { href: '/admin/course', title: 'Курс және сабақтар', icon: BookOpen },
  { href: '/admin/questions', title: 'Сұрақтар банкі', icon: FileQuestion },
  { href: '/admin/tests', title: 'Тесттер', icon: ListChecks },
  { href: '/admin/content', title: 'Атлас және энциклопедия', icon: Map },
  { href: '/admin/schedule', title: 'Сабақ кестесі', icon: CalendarDays },
  { href: '/admin/broadcast', title: 'Хабарландырулар', icon: Megaphone },
  { href: '/admin/analytics', title: 'Талдау', icon: BarChart3 },
  { href: '/admin/settings', title: 'Платформа баптаулары', icon: Settings },
] as const;
