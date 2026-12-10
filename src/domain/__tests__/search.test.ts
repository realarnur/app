import { search, normalize, type SearchCorpus } from '@/domain/search';
import { askLocal } from '@/services/ai';
import type { HistoricalPerson } from '@/types/models';
import { lesson } from './fixtures';

// The shipped seed has no history content, so the search/AI tests use a tiny fixture corpus.
const person = { id: 'p-x', name: 'Абылай хан', kind: 'khan', years: '1711–1781', summary: 'Орта жүз ханы, дипломат.' } as unknown as HistoricalPerson;
const corpus: SearchCorpus = {
  lessons: [lesson('l1', 1, { title: 'Қазақ хандығының құрылуы', intro: 'Хандықтың құрылуы туралы сабақ.' })],
  persons: [person],
  events: [],
  states: [],
  terms: [],
};

describe('unified search', () => {
  it('normalises case and punctuation', () => {
    expect(normalize('  «Абылай» хан! ')).toBe('абылай хан');
  });
  it('finds people and lessons in Kazakh', () => {
    expect(search(corpus, 'абылай').some((x) => x.category === 'person')).toBe(true);
    expect(search(corpus, 'құрылуы').some((x) => x.category === 'lesson')).toBe(true);
    expect(search(corpus, 'zzzzqqq')).toEqual([]);
  });
  it('filters by category and routes to existing screens', () => {
    const r = search(corpus, 'хан', ['person']);
    expect(r.every((x) => x.category === 'person')).toBe(true);
    search(corpus, 'хан').forEach((x) => expect(x.route).toMatch(/^\/(lesson|encyclopedia\/(person|event|state|term))\//));
  });
  it('returns nothing for an empty corpus', () => {
    expect(search({ lessons: [], persons: [], events: [], states: [], terms: [] }, 'абылай')).toEqual([]);
  });
});

describe('AI mock (local retrieval, no network)', () => {
  it('answers from local sources and admits uncertainty', async () => {
    const a = await askLocal('Абылай хан кім?', corpus);
    expect(a.sources.length).toBeGreaterThan(0);
    expect((await askLocal('кванттық физика формуласы', corpus)).confident).toBe(false);
  });
});
