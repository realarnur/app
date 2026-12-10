import type { Homework, HomeworkSubmission } from '@/types/models';

export type HomeworkState = 'todo' | 'overdue' | 'submitted' | 'graded';

export function homeworkState(h: Homework, sub: HomeworkSubmission | undefined, now: number): HomeworkState {
  if (sub?.grade != null) return 'graded';
  if (sub) return 'submitted';
  return new Date(h.dueAt).getTime() < now ? 'overdue' : 'todo';
}

export const homeworkStateMeta: Record<HomeworkState, { label: string; tone: 'violet' | 'error' | 'warning' | 'success' }> = {
  todo: { label: 'Орындау керек', tone: 'violet' },
  overdue: { label: 'Мерзімі өтті', tone: 'error' },
  submitted: { label: 'Тексерілуде', tone: 'warning' },
  graded: { label: 'Бағаланды', tone: 'success' },
};
