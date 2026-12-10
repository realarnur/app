import { Rocket, RotateCcw, Sprout, TrendingUp, type LucideIcon } from 'lucide-react-native';
import type { GoalId } from '@/types/models';

export const GOALS: { id: GoalId; title: string; text: string; icon: LucideIcon }[] = [
  { id: 'grant', title: 'ҰБТ-дан грантқа дайындалу', text: 'Жоғары балл мен грантқа бағытталған қарқынды жоспар', icon: Rocket },
  { id: 'improve', title: 'Тарих бойынша нәтижені жақсарту', text: 'Әлсіз тақырыптарды анықтап, балды көтеру', icon: TrendingUp },
  { id: 'scratch', title: 'Пәнді нөлден үйрену', text: 'Ежелгі дәуірден бастап реттілікпен оқу', icon: Sprout },
  { id: 'repeat', title: 'Тақырыптарды қайталау', text: 'Конспект, флеш-карта және тестпен бекіту', icon: RotateCcw },
];

export const goalTitle = (g: GoalId) => GOALS.find((x) => x.id === g)?.title ?? '';
