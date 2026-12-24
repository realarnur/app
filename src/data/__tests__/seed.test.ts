import { buildSeed, recolorAvatars } from '@/data/seed';

describe('demo seed integrity', () => {
  const now = Date.UTC(2026, 11, 10, 6, 0);
  const seed = buildSeed(now);
  const { content, learning, community } = seed;

  it('ships only the minimal single-topic test content', () => {
    expect(content.modules).toHaveLength(1);
    expect(Object.keys(content.lessons)).toEqual(['l01a', 'l01b']);
    expect(Object.keys(content.questions)).toHaveLength(6);
    expect(content.persons).toHaveLength(0);
    expect(content.events).toHaveLength(0);
    expect(content.states).toHaveLength(0);
    expect(content.maps).toHaveLength(0);
  });

  it('keeps the demo people and community data', () => {
    expect(community.groups.length).toBeGreaterThanOrEqual(3);
    expect(community.users.filter((u) => u.role === 'student').length).toBeGreaterThanOrEqual(30);
    expect(community.users.filter((u) => u.role === 'teacher').length).toBeGreaterThanOrEqual(3);
    expect(community.liveLessons.length).toBeGreaterThanOrEqual(5);
    expect(community.homework.length).toBeGreaterThanOrEqual(10);
  });

  it('dates nothing that already happened later than now', () => {
    // 01:30, 11:00 and 23:30 in Almaty.
    for (const utcHour of [-3.5, 6, 18.5]) {
      const at = Date.UTC(2026, 11, 10) + utcHour * 3_600_000;
      const c = buildSeed(at).community;
      const done = [
        ...c.submissions.flatMap((x) => [x.submittedAt, x.gradedAt]),
        ...c.homework.map((h) => h.assignedAt),
        ...c.messages.map((m) => m.sentAt),
        ...c.notifications.map((n) => n.createdAt),
      ];
      expect(done.filter((iso) => iso && Date.parse(iso) > at)).toEqual([]);
    }
  });

  it('has unique ids', () => {
    const lists: { id: string }[][] = [
      content.modules,
      Object.values(content.questions),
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
    const userIds = new Set(community.users.map((u) => u.id));
    for (const g of community.groups) {
      expect(userIds.has(g.teacherId)).toBe(true);
      for (const s of g.studentIds) expect(userIds.has(s)).toBe(true);
    }
    for (const m of community.messages) expect(community.conversations.some((c) => c.id === m.conversationId)).toBe(true);
    for (const a of learning.attempts) for (const q of a.questionIds) expect(content.questions[q]).toBeDefined();
  });
});

describe('palette upgrade of saved data', () => {
  it('moves Graphite avatar colours to Dusk Lilac and leaves the others', () => {
    const saved = [
      { id: 'a', avatarColor: '#7C8DA6' },
      { id: 'b', avatarColor: '#a9b7cc' },
      { id: 'c', avatarColor: '#D3DBE7' },
      { id: 'd', avatarColor: '#34D399' },
    ];
    expect(recolorAvatars(saved).map((u) => u.avatarColor)).toEqual(['#B3A8D9', '#CEC6EA', '#E9E5F6', '#34D399']);
    expect(recolorAvatars(saved)[3]).toBe(saved[3]);
  });

  it('seeds no Graphite avatar colours', () => {
    const colors = buildSeed(Date.UTC(2026, 11, 10)).community.users.map((u) => u.avatarColor.toUpperCase());
    for (const old of ['#7C8DA6', '#A9B7CC', '#D3DBE7']) expect(colors).not.toContain(old);
  });
});
