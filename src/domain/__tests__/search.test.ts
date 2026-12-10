import { buildSeed } from '@/data/seed';
import { normalize, search, type SearchCorpus } from '@/domain/search';
import { askLocal } from '@/services/ai';

const seed = buildSeed(Date.UTC(2026, 11, 10, 6, 0));
const lessons = Object.values(seed.content.lessons);
const corpus: SearchCorpus = {
  lessons,
  persons: seed.content.persons,
  events: seed.content.events,
  states: seed.content.states,
  terms: lessons.flatMap((l) => l.terms),
};

describe('unified search', () => {
  it('normalises case and punctuation', () => {
    expect(normalize('  «Абылай» хан! ')).toBe('абылай хан');
  });
  it('finds people, events and lessons in Kazakh', () => {
    const r = search(corpus, 'абылай');
    expect(r.length).toBeGreaterThan(0);
    expect(r.some((x) => x.category === 'person')).toBe(true);
    expect(search(corpus, 'хандығы').some((x) => x.category === 'lesson' || x.category === 'state')).toBe(true);
    expect(search(corpus, 'zzzzqqq')).toEqual([]);
  });
  it('filters by category and sorts by relevance', () => {
    const r = search(corpus, 'хан', ['person']);
    expect(r.every((x) => x.category === 'person')).toBe(true);
    for (let i = 1; i < r.length; i++) expect(r[i - 1].score).toBeGreaterThanOrEqual(r[i].score);
  });
  it('routes results to existing screens', () => {
    search(corpus, 'қазақ').forEach((x) => expect(x.route).toMatch(/^\/(lesson|encyclopedia\/(person|event|state|term))\//));
  });
});

describe('AI mock (local retrieval, no network)', () => {
  it('answers from local sources and admits uncertainty', async () => {
    const a = await askLocal('Абылай хан кім?', corpus);
    expect(a.sources.length).toBeGreaterThan(0);
    expect(a.paragraphs.length).toBeGreaterThan(0);
    expect((await askLocal('кванттық физика формуласы', corpus)).confident).toBe(false);
  });
});
