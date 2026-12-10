import { certificateEligibility, certificateNumber, DEFAULT_CERT_RULES } from '@/domain/certificate';
import { homeworkState } from '@/domain/homework';
import { livePhase } from '@/domain/live';
import { formatKzPhone, isValidKzMobile, maskPhone, phoneDigits, toE164 } from '@/domain/phone';
import { computeLeaderboard, DEFAULT_WEIGHTS, normaliseWeights } from '@/domain/ranking';
import { buildDeck, isDue, isDifficult, MAX_BOX, newProgress, review } from '@/domain/srs';
import { currentStreak, longestStreak, weekFlags } from '@/domain/streak';
import { addDays, dayKey, diffDays, formatTime, fromAlmaty, toAlmaty } from '@/domain/time';
import type { Flashcard, Homework, LiveLesson } from '@/types/models';
import { attempt, progress } from './fixtures';

describe('Asia/Almaty time', () => {
  it('converts UTC to Almaty wall clock (UTC+5)', () => {
    expect(toAlmaty('2026-12-10T20:30:00.000Z')).toMatchObject({ year: 2026, month: 11, day: 11, hour: 1, minute: 30 });
    expect(fromAlmaty(2026, 11, 11, 1, 30).toISOString()).toBe('2026-12-10T20:30:00.000Z');
    expect(dayKey('2026-12-10T19:00:00.000Z')).toBe('2026-12-11');
    expect(formatTime('2026-12-10T13:00:00.000Z')).toBe('18:00');
  });
  it('does day arithmetic across month boundaries', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(diffDays('2027-01-02', '2026-12-30')).toBe(3);
  });
});

describe('streak', () => {
  const days = ['2026-12-06', '2026-12-07', '2026-12-08', '2026-12-09', '2026-12-01', '2026-12-02'];
  it('counts consecutive days, keeping yesterday alive', () => {
    expect(currentStreak(days, '2026-12-09')).toBe(4);
    expect(currentStreak(days, '2026-12-10')).toBe(4);
    expect(currentStreak(days, '2026-12-11')).toBe(0);
    expect(longestStreak([...days, '2026-12-09'])).toBe(4);
  });
  it('builds Monday-first week flags', () => {
    expect(weekFlags(days, '2026-12-07')).toEqual([true, true, true, false, false, false, false]);
  });
});

describe('Leitner SRS', () => {
  const t0 = Date.parse('2026-12-10T06:00:00.000Z');
  it('moves cards up on success and back to box 0 on failure', () => {
    let p = newProgress('c1', t0);
    expect(isDue(p, t0)).toBe(true);
    p = review(p, true, t0);
    expect(p.box).toBe(1);
    expect(isDue(p, t0 + 23 * 3600_000)).toBe(false);
    expect(isDue(p, t0 + 24 * 3600_000)).toBe(true);
    for (let i = 0; i < 10; i++) p = review(p, true, t0);
    expect(p.box).toBe(MAX_BOX);
    p = review(p, false, t0);
    expect(p.box).toBe(0);
    expect(isDifficult(p)).toBe(true);
  });
  it('builds due and difficult decks', () => {
    const cards = ['c1', 'c2', 'c3'].map((id) => ({ id, category: 'dates', front: id, back: id, moduleId: 'm1' }) as Flashcard);
    const prog = { c1: review(newProgress('c1', t0), true, t0), c2: review(newProgress('c2', t0), false, t0) };
    expect(buildDeck(cards, prog, 'due', t0).map((c) => c.id)).toEqual(['c3']);
    expect(buildDeck(cards, prog, 'difficult', t0).map((c) => c.id)).toEqual(['c2']);
    expect(buildDeck(cards, prog, 'random', t0, () => 0)).toHaveLength(3);
  });
});

describe('ranking (50/30/20)', () => {
  const base = { avatarColor: '#7955E9', groupId: 'g1', activeDays: [] as string[] };
  const today = '2026-12-10';
  it('normalises components before weighting and ranks with ties', () => {
    const rows = computeLeaderboard(
      [
        { ...base, userId: 'a', displayName: 'Әли', attempts: [{ date: today, percent: 100 }], completedLessons: 10, activeDays: ['2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07', '2026-12-08', '2026-12-09', today] },
        { ...base, userId: 'b', displayName: 'Бота', attempts: [{ date: today, percent: 80 }], completedLessons: 5 },
        { ...base, userId: 'c', displayName: 'Ғалым', attempts: [{ date: today, percent: 80 }], completedLessons: 5 },
        { ...base, userId: 'd', displayName: 'Дана', attempts: [{ date: '2026-11-01', percent: 100 }], completedLessons: 0 },
      ],
      { period: 'week', today, totalLessons: 10, weights: DEFAULT_WEIGHTS, firstDay: '2026-09-01' },
    );
    expect(rows[0]).toMatchObject({ userId: 'a', total: 1000, rank: 1 });
    // 0.5×0.8 + 0.3×0.5 + 0 = 0.55
    expect(rows[1]).toMatchObject({ total: 550, rank: 2 });
    expect(rows[2]).toMatchObject({ total: 550, rank: 2 });
    expect(rows[3]).toMatchObject({ userId: 'd', total: 0, rank: 4 });
  });
  it('normalises custom weights to 100%', () => {
    const w = normaliseWeights({ test: 1, completion: 1, consistency: 2 });
    expect(w.test + w.completion + w.consistency).toBeCloseTo(1);
    expect(w.consistency).toBeCloseTo(0.5);
    expect(normaliseWeights({ test: 0, completion: 0, consistency: 0 })).toEqual(DEFAULT_WEIGHTS);
  });
});

describe('Kazakhstan phone numbers', () => {
  it('formats, validates and masks', () => {
    expect(phoneDigits('8 701 123 45 67')).toBe('7011234567');
    expect(formatKzPhone('7011234567')).toBe('+7 (701) 123-45-67');
    expect(formatKzPhone('70112')).toBe('+7 (701) 12');
    expect(isValidKzMobile('+7 (701) 123-45-67')).toBe(true);
    expect(isValidKzMobile('+7 (727) 123-45-67')).toBe(false);
    expect(isValidKzMobile('+7 (701) 123-45')).toBe(false);
    expect(toE164('8 (777) 000 11 22')).toBe('+77770001122');
    expect(maskPhone('7011234567')).toBe('+7 (701) ***-**-67');
  });
});

describe('certificate', () => {
  const ids = ['l1', 'l2'];
  const done = { l1: progress('l1', { completedAt: 'x' }), l2: progress('l2', { completedAt: 'x' }) };
  it('requires full completion and the final score', () => {
    expect(certificateEligibility(ids, { l1: done.l1 }, [], DEFAULT_CERT_RULES)).toMatchObject({ eligible: false, completionPercent: 50, bestFinal: null });
    expect(certificateEligibility(ids, done, [attempt({ kind: 'unt', percent: 60 })], DEFAULT_CERT_RULES).missing).toHaveLength(1);
    expect(certificateEligibility(ids, done, [attempt({ kind: 'unt', percent: 60 }), attempt({ kind: 'unt', percent: 75 }), attempt({ kind: 'lesson', percent: 100 })], DEFAULT_CERT_RULES)).toMatchObject({ eligible: true, bestFinal: 75 });
  });
  it('produces a stable demo-marked number', () => {
    const n = certificateNumber('u1', '2026-12-10T06:00:00.000Z');
    expect(n).toMatch(/^T360-DEMO-2026-[0-9A-Z]{7}$/);
    expect(certificateNumber('u1', '2026-12-10T06:00:00.000Z')).toBe(n);
  });
});

describe('homework state', () => {
  const hw = { id: 'h', dueAt: '2026-12-10T18:59:00.000Z' } as Homework;
  const now = Date.parse('2026-12-10T12:00:00.000Z');
  it('derives todo / overdue / submitted / graded', () => {
    expect(homeworkState(hw, undefined, now)).toBe('todo');
    expect(homeworkState(hw, undefined, now + 8 * 3600_000)).toBe('overdue');
    const sub = { grade: null } as never;
    expect(homeworkState(hw, sub, now + 8 * 3600_000)).toBe('submitted');
    expect(homeworkState(hw, { grade: 9 } as never, now)).toBe('graded');
  });
});

describe('live lesson phases', () => {
  const live = { status: 'scheduled', startsAt: '2026-12-10T13:00:00.000Z', durationMin: 60 } as LiveLesson;
  const at = (iso: string) => livePhase(live, Date.parse(iso));
  it('opens the waiting room 15 minutes before the start', () => {
    expect(at('2026-12-10T12:44:00.000Z')).toBe('upcoming');
    expect(at('2026-12-10T12:45:00.000Z')).toBe('waiting');
    expect(at('2026-12-10T13:00:00.000Z')).toBe('live');
    expect(at('2026-12-10T14:00:00.000Z')).toBe('ended');
    expect(livePhase({ ...live, status: 'cancelled' }, Date.parse('2026-12-10T13:10:00.000Z'))).toBe('cancelled');
  });
});
