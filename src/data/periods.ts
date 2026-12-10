import type { PeriodId } from '@/types/models';

export const PERIODS: { id: PeriodId; title: string; span: string }[] = [
  { id: 'ancient', title: 'Ежелгі дәуір', span: 'б.з.б. – б.з. VI ғ.' },
  { id: 'turkic', title: 'Түркі дәуірі', span: 'VI – X ғғ.' },
  { id: 'medieval', title: 'Орта ғасырлар', span: 'X – XV ғғ.' },
  { id: 'khanate', title: 'Қазақ хандығы', span: '1465 – XIX ғ.' },
  { id: 'empire', title: 'Ресей империясы кезеңі', span: 'XVIII – 1917' },
  { id: 'soviet', title: 'Кеңестік кезең', span: '1917 – 1991' },
  { id: 'independent', title: 'Тәуелсіз Қазақстан', span: '1991 – қазір' },
];

export const periodTitle = (id: PeriodId) => PERIODS.find((p) => p.id === id)?.title ?? id;
