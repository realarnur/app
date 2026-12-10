import { buildSeed } from '@/data/seed';

describe('demo seed integrity', () => {
  const now = Date.UTC(2026, 11, 10, 6, 0);
  const seed = buildSeed(now);
  const { content, learning, community } = seed;

  it('ships no lessons, lesson tests or questions (course content is loaded separately)', () => {
    expect(content.lessons).toEqual({});
    expect(content.questions).toEqual({});
    expect(content.tests).toEqual({});
    expect(content.modules.every((m) => m.lessonIds.length === 0)).toBe(true);
    expect(learning.attempts).toHaveLength(0);
    expect(Object.keys(learning.progress)).toHaveLength(0);
  });

  it('meets the remaining dataset minimums', () => {
    expect(content.modules).toHaveLength(16);
    expect(content.flashcards.length).toBeGreaterThanOrEqual(60);
    expect(content.persons.length).toBeGreaterThanOrEqual(30);
    expect(content.events.length).toBeGreaterThanOrEqual(40);
    expect(content.maps.length).toBeGreaterThanOrEqual(6);
    expect(community.groups.length).toBeGreaterThanOrEqual(3);
    expect(community.users.filter((u) => u.role === 'student').length).toBeGreaterThanOrEqual(30);
    expect(community.users.filter((u) => u.role === 'teacher').length).toBeGreaterThanOrEqual(3);
    expect(community.liveLessons.length).toBeGreaterThanOrEqual(5);
    expect(community.homework.length).toBeGreaterThanOrEqual(10);
  });

  it('has unique ids', () => {
    const lists: { id: string }[][] = [
      content.modules,
      Object.values(content.questions),
      content.flashcards,
      content.persons,
      content.events,
      content.states,
      content.maps,
      community.users,
      community.groups,
      community.liveLessons,
      community.homework,
      community.notifications,
      community.messages,
    ];
    for (const list of lists) {
      const ids = list.map((x) => x.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('keeps references consistent', () => {
    const moduleIds = new Set(content.modules.map((m) => m.id));
    const personIds = new Set(content.persons.map((p) => p.id));
    for (const m of content.modules) {
      for (const lid of m.lessonIds) expect(content.lessons[lid]?.moduleId).toBe(m.id);
    }
    for (const l of Object.values(content.lessons)) {
      expect(moduleIds.has(l.moduleId)).toBe(true);
      const t = content.tests[l.testId];
      expect(t).toBeDefined();
      expect(t.questionIds.length).toBeGreaterThanOrEqual(3);
      for (const pid of l.personIds) expect(personIds.has(pid)).toBe(true);
    }
    for (const t of Object.values(content.tests)) for (const q of t.questionIds) expect(content.questions[q]).toBeDefined();
    for (const q of Object.values(content.questions)) {
      expect(moduleIds.has(q.moduleId)).toBe(true);
      if (q.lessonId) expect(content.lessons[q.lessonId]).toBeDefined();
      if (q.options) {
        const optIds = new Set(q.options.map((o) => o.id));
        expect(q.correctOptionIds?.length).toBeGreaterThan(0);
        for (const c of q.correctOptionIds ?? []) expect(optIds.has(c)).toBe(true);
      }
      if (q.type === 'matching') expect(q.pairs?.length).toBeGreaterThanOrEqual(3);
      if (q.type === 'ordering') expect(q.orderItems?.length).toBeGreaterThanOrEqual(3);
      if (q.map) {
        const map = content.maps.find((m) => m.id === q.map!.mapId);
        expect(map?.markers.some((mk) => mk.id === q.map!.markerId)).toBe(true);
      }
    }
    for (const p of content.persons) for (const r of p.relatedIds) expect(personIds.has(r)).toBe(true);
    for (const e of content.events) {
      expect(moduleIds.has(e.moduleId)).toBe(true);
      for (const pid of e.personIds) expect(personIds.has(pid)).toBe(true);
    }
    for (const c of content.flashcards) expect(moduleIds.has(c.moduleId)).toBe(true);
    const userIds = new Set(community.users.map((u) => u.id));
    for (const g of community.groups) {
      expect(userIds.has(g.teacherId)).toBe(true);
      for (const s of g.studentIds) expect(userIds.has(s)).toBe(true);
    }
    for (const m of community.messages) expect(community.conversations.some((c) => c.id === m.conversationId)).toBe(true);
    for (const a of learning.attempts) for (const q of a.questionIds) expect(content.questions[q]).toBeDefined();
  });
});
