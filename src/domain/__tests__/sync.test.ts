import { completedLessonCount } from '@/domain/analytics';
import { syncGroupChats } from '@/domain/groupChats';
import { visibleNotifications, type NotificationTopics } from '@/domain/notificationPrefs';
import { DAILY_KEY, dueReminders, IN_APP, liveReminderKey, oldLiveReminderKey } from '@/domain/reminders';
import { evaluateQuestion } from '@/domain/scoring';
import { practicePool, questionsOfTest } from '@/domain/testQuestions';
import { dayKey, formatDuration, formatTimeLimit, fromAlmaty } from '@/domain/time';
import { moduleCompletion } from '@/domain/unlocking';
import type { AppNotification, Conversation, Group, LiveLesson, Question, Test } from '@/types/models';
import { lesson, moduleOf, progress, single } from './fixtures';

const done = { completedAt: '2026-12-09T10:00:00.000Z', testPassed: true };

describe('progress counts', () => {
  it('ignores lessons that are hidden or deleted', () => {
    const lessons = { l1: lesson('l1', 1), l2: lesson('l2', 2, { published: false }) };
    const p = { l1: progress('l1', done), l2: progress('l2', done), gone: progress('gone', done) };
    expect(completedLessonCount(p, [lessons.l1])).toBe(1);
    // A draft lesson must not keep the module exam closed.
    expect(moduleCompletion(moduleOf('m1', 1, ['l1', 'l2', 'gone']), { l1: progress('l1', done) }, lessons)).toBe(100);
  });
});

describe('questions students may meet', () => {
  const q = (id: string, lessonId?: string, moduleId = 'm1'): Question => ({ ...single(id, 'a', moduleId), lessonId });
  const lessons = { l1: lesson('l1', 1), l2: lesson('l2', 2, { published: false }) };
  const bank = { a: q('a', 'l1'), b: q('b', 'l2'), c: q('c', 'deleted'), d: q('d'), e: q('e', undefined, 'm2') };

  it('come from published lessons of published modules', () => {
    const modules = [moduleOf('m1', 1, ['l1', 'l2']), moduleOf('m2', 2, [], { published: false })];
    expect(practicePool(bank, lessons, modules).map((x) => x.id)).toEqual(['a', 'd']);
  });

  it('a module exam skips drafts, a teacher test keeps its own choice', () => {
    const test = { questionIds: ['a', 'b', 'missing'], kind: 'module' } as Test;
    expect(questionsOfTest(test, bank, lessons).map((x) => x.id)).toEqual(['a']);
    expect(questionsOfTest({ ...test, kind: 'topic' }, bank, lessons).map((x) => x.id)).toEqual(['a', 'b']);
  });
});

describe('matching questions', () => {
  it('accept either of two equal right-hand texts', () => {
    const question = {
      ...single('m'),
      type: 'matching',
      pairs: [
        { id: 'p1', left: 'Абылай', right: 'XVIII ғ.' },
        { id: 'p2', left: 'Тәуке', right: 'XVII ғ.' },
        { id: 'p3', left: 'Бөгенбай', right: 'XVIII ғ.' },
      ],
    } as Question;
    expect(evaluateQuestion(question, { questionId: 'm', matching: { p1: 'p3', p2: 'p2', p3: 'p1' } }).correct).toBe(true);
    expect(evaluateQuestion(question, { questionId: 'm', matching: { p1: 'p2', p2: 'p1', p3: 'p3' } }).correct).toBe(false);
  });
});

describe('group chats', () => {
  const group = (id: string, studentIds: string[], teacherId = 't1'): Group => ({ id, name: `Топ ${id}`, teacherId, studentIds, createdAt: '' });
  const direct: Conversation = { id: 'd', kind: 'direct', title: 'x', participantIds: ['a', 'b'] };

  it('follow members and teacher, appear for new groups and leave with deleted ones', () => {
    const old: Conversation[] = [
      direct,
      { id: 'c1', kind: 'group', title: 'Топ g1 — хабарландырулар', participantIds: ['t1', 's1'], groupId: 'g1' },
      { id: 'c9', kind: 'group', title: 'x', participantIds: ['t1'], groupId: 'gone' },
    ];
    const next = syncGroupChats([group('g1', ['s2'], 't2'), group('g3', [])], old);
    expect(next.map((c) => c.id)).toEqual(['d', 'c1', 'c-g3']);
    expect(next[1].participantIds).toEqual(['t2', 's2']);
    // Nothing to change: the same array, so nothing re-renders.
    expect(syncGroupChats([group('g1', ['s2'], 't2'), group('g3', [])], next)).toBe(next);
  });
});

describe('notification topics', () => {
  it('hide only what was switched off, and only for this person', () => {
    const n = (id: string, type: AppNotification['type'], userId = 'me') => ({ id, type, userId }) as AppNotification;
    const topics = { live: true, lessons: true, homework: false, results: true, messages: true, streak: true, announcements: true } as NotificationTopics;
    expect(visibleNotifications([n('1', 'homework'), n('2', 'live'), n('3', 'live', 'other')], 'me', topics).map((x) => x.id)).toEqual(['2']);
  });
});

describe('in-app reminders', () => {
  const start = fromAlmaty(2026, 11, 24, 18, 0).getTime();
  const live = { id: 'v1', startsAt: new Date(start).toISOString(), durationMin: 60, status: 'scheduled' } as LiveLesson;
  const base = { lessons: [live], userId: 'me', minutesBefore: 15, studyHour: 19, shownOn: null };
  const key = liveReminderKey('v1', 'me');

  it('ring in time, for the person who asked', () => {
    const at = (now: number, ids: Record<string, string>) => dueReminders({ ...base, ids, now }).live.map((d) => d.key);
    expect(at(start - 16 * 60_000, { [key]: IN_APP })).toEqual([]);
    expect(at(start - 15 * 60_000, { [key]: IN_APP })).toEqual([key]);
    expect(at(start - 60_000, { [liveReminderKey('v1', 'other')]: IN_APP })).toEqual([]);
    expect(at(start - 60_000, { [key]: 'system-id' })).toEqual([]);
    expect(at(start - 60_000, { [oldLiveReminderKey('v1')]: IN_APP })).toEqual([oldLiveReminderKey('v1')]);
  });

  it('are dropped once the lesson is over, cancelled or deleted', () => {
    const ids = { [key]: IN_APP };
    expect(dueReminders({ ...base, ids, now: start + 61 * 60_000 }).expired).toEqual([key]);
    expect(dueReminders({ ...base, ids, lessons: [{ ...live, status: 'cancelled' }], now: start - 60_000 }).expired).toEqual([key]);
    expect(dueReminders({ ...base, ids, lessons: [], now: start - 60_000 }).expired).toEqual([key]);
  });

  it('ask to study once a day, from the chosen hour', () => {
    const ids = { [DAILY_KEY]: IN_APP };
    const at = (hour: number, shownOn: string | null) => dueReminders({ ...base, ids, shownOn, now: fromAlmaty(2026, 11, 24, hour, 5).getTime() }).daily;
    expect(at(18, null)).toBe(false);
    expect(at(19, null)).toBe(true);
    expect(at(20, dayKey(start))).toBe(false);
    expect(at(20, '2026-12-23')).toBe(true);
  });
});

describe('durations', () => {
  it('never say «0 мин»', () => {
    expect(formatDuration(20)).toBe('20 с');
    expect(formatDuration(90)).toBe('2 мин');
    expect(formatTimeLimit(0)).toBe('уақыт шектеусіз');
    expect(formatTimeLimit(600)).toBe('10 мин');
  });
});
