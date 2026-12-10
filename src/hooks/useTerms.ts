import { useMemo } from 'react';
import { useContent } from '@/store';
import type { Term } from '@/types/models';

/** All glossary terms gathered from lessons, de-duplicated by term text. */
export function useTerms(): (Term & { lessonId: string })[] {
  const lessons = useContent((s) => s.lessons);
  return useMemo(() => {
    const seen = new Set<string>();
    const out: (Term & { lessonId: string })[] = [];
    Object.values(lessons)
      .sort((a, b) => a.moduleId.localeCompare(b.moduleId) || a.order - b.order)
      .forEach((l) =>
        l.terms.forEach((t) => {
          const k = t.term.toLocaleLowerCase('kk');
          if (seen.has(k)) return;
          seen.add(k);
          out.push({ ...t, lessonId: l.id });
        }),
      );
    return out.sort((a, b) => a.term.localeCompare(b.term, 'kk'));
  }, [lessons]);
}
