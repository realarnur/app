/** Unified local search across lessons, people, dates/events, states and terms. */
import type { HistoricalEvent, HistoricalPerson, HistoricalState, Lesson, Term } from '@/types/models';

export type SearchCategory = 'lesson' | 'person' | 'event' | 'state' | 'term';

export interface SearchResult {
  id: string;
  category: SearchCategory;
  title: string;
  subtitle: string;
  route: string;
  score: number;
}

/** Lower-cases and folds common Kazakh/Russian look-alikes so «Абылай» ≈ «абылай», «ё» ≈ «е». */
export function normalize(input: string): string {
  return input
    .toLocaleLowerCase('kk')
    .replace(/ё/g, 'е')
    .replace(/[«»"'().,:;!?–—-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function scoreText(haystack: string, tokens: string[], weight: number): number {
  const h = normalize(haystack);
  let s = 0;
  for (const t of tokens) {
    if (!t) continue;
    if (h.startsWith(t)) s += 3 * weight;
    else if (h.includes(' ' + t)) s += 2 * weight;
    else if (h.includes(t)) s += 1 * weight;
    else return 0;
  }
  return s;
}

export interface SearchCorpus {
  lessons: Lesson[];
  persons: HistoricalPerson[];
  events: HistoricalEvent[];
  states: HistoricalState[];
  terms: Term[];
}

export function search(corpus: SearchCorpus, query: string, categories?: SearchCategory[]): SearchResult[] {
  const tokens = normalize(query).split(' ').filter(Boolean);
  if (!tokens.length) return [];
  const want = (c: SearchCategory) => !categories || categories.length === 0 || categories.includes(c);
  const out: SearchResult[] = [];
  const push = (r: Omit<SearchResult, 'score'>, primary: string, secondary: string) => {
    const s = Math.max(scoreText(primary, tokens, 3), scoreText(primary + ' ' + secondary, tokens, 1));
    if (s > 0) out.push({ ...r, score: s });
  };

  if (want('lesson'))
    corpus.lessons.forEach((l) =>
      push(
        { id: l.id, category: 'lesson', title: l.title, subtitle: 'Сабақ', route: `/lesson/${l.id}` },
        l.title,
        l.intro + ' ' + l.summary.essentials.join(' '),
      ),
    );
  if (want('person'))
    corpus.persons.forEach((p) =>
      push({ id: p.id, category: 'person', title: p.name, subtitle: p.years, route: `/encyclopedia/person/${p.id}` }, p.name, p.summary),
    );
  if (want('event'))
    corpus.events.forEach((e) =>
      push(
        { id: e.id, category: 'event', title: e.title, subtitle: e.dateLabel, route: `/encyclopedia/event/${e.id}` },
        e.title + ' ' + e.dateLabel,
        e.description,
      ),
    );
  if (want('state'))
    corpus.states.forEach((s) =>
      push({ id: s.id, category: 'state', title: s.name, subtitle: s.years, route: `/encyclopedia/state/${s.id}` }, s.name, s.description),
    );
  if (want('term'))
    corpus.terms.forEach((t) =>
      push({ id: t.id, category: 'term', title: t.term, subtitle: 'Термин', route: `/encyclopedia/term/${t.id}` }, t.term, t.definition),
    );

  return out.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title)).slice(0, 60);
}
