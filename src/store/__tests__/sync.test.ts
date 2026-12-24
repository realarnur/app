/** The stores keep related records in step when teachers and administrators edit them. */
import { lesson, moduleOf, single } from '@/domain/__tests__/fixtures';
import { displayNameFor } from '@/services/accounts';
import { resetDemoData, useCommunity, useContent, useLearning, useSession } from '@/store';
import type { User } from '@/types/models';

const chatOf = (groupId: string) => useCommunity.getState().conversations.find((c) => c.kind === 'group' && c.groupId === groupId);

beforeEach(() => {
  resetDemoData();
  useContent.setState({ modules: [], lessons: {}, questions: {}, tests: {} });
});

describe('course content', () => {
  it('a new module gets an exam that collects its questions, and its time follows their number', () => {
    const c = useContent.getState();
    c.upsertModule(moduleOf('a', 1, []));
    c.upsertQuestion(single('q1', 'a', 'a'));
    c.upsertQuestion(single('q2', 'a', 'a'));
    expect(useContent.getState().tests['exam-a']).toMatchObject({ kind: 'module', questionIds: ['q1', 'q2'], timeLimitSec: 120 });

    // A limit set by hand stays.
    c.upsertTest({ ...useContent.getState().tests['exam-a'], timeLimitSec: 900 });
    c.deleteQuestion('q1');
    expect(useContent.getState().tests['exam-a']).toMatchObject({ questionIds: ['q2'], timeLimitSec: 900 });
  });

  it('a lesson lives in one module, and a question without a lesson joins no lesson test', () => {
    const c = useContent.getState();
    c.upsertModule(moduleOf('a', 1, []));
    c.upsertModule(moduleOf('b', 2, []));
    c.upsertLesson(lesson('l1', 1, { moduleId: 'a' }));
    c.upsertLesson(lesson('l1', 1, { moduleId: 'b' }));
    expect(useContent.getState().modules.map((m) => m.lessonIds)).toEqual([[], ['l1']]);

    useContent.setState((s) => ({ tests: { ...s.tests, 't-l1': { ...s.tests['t-l1'], lessonId: undefined } } }));
    c.upsertQuestion(single('q1', 'a', 'b'));
    expect(useContent.getState().tests['t-l1'].questionIds).toEqual([]);
  });

  it('deleting a module or a lesson leaves no tests behind', () => {
    const c = useContent.getState();
    c.upsertModule(moduleOf('a', 1, []));
    c.upsertLesson(lesson('l1', 1, { moduleId: 'a' }));
    c.upsertLesson(lesson('l2', 2, { moduleId: 'a' }));
    c.upsertQuestion({ ...single('q1', 'a', 'a'), lessonId: 'l1' });
    c.deleteLesson('l1');
    expect(useContent.getState().tests['exam-a'].questionIds).toEqual([]);
    expect(useContent.getState().questions.q1).toBeDefined();
    c.deleteModule('a');
    expect(useContent.getState().tests).toEqual({});
  });
});

describe('groups', () => {
  it('the chat follows moves, teacher changes and deletions', () => {
    const c = useCommunity.getState();
    const [g1, g2] = c.groups;
    const student = g1.studentIds[0];
    c.moveStudent(student, g2.id);
    expect(chatOf(g1.id)?.participantIds).not.toContain(student);
    expect(chatOf(g2.id)?.participantIds).toContain(student);

    c.deleteUser(student);
    expect(chatOf(g2.id)?.participantIds).not.toContain(student);

    const other = c.teachers.find((t) => t.userId !== g1.teacherId)!.userId;
    c.upsertGroup({ ...useCommunity.getState().groups.find((g) => g.id === g1.id)!, teacherId: other });
    expect(chatOf(g1.id)?.participantIds[0]).toBe(other);

    const future = { ...useCommunity.getState().liveLessons[0], id: 'later', groupId: g1.id, status: 'scheduled' as const, startsAt: new Date(Date.now() + 86_400_000).toISOString() };
    c.upsertLive(future);
    c.deleteGroup(g1.id);
    expect(chatOf(g1.id)).toBeUndefined();
    expect(useCommunity.getState().liveLessons.find((l) => l.id === 'later')?.status).toBe('cancelled');
  });

  it('every group of the demo data has a chat', () => {
    for (const g of useCommunity.getState().groups) expect(chatOf(g.id)?.participantIds).toEqual([g.teacherId, ...g.studentIds]);
  });
});

describe('study time', () => {
  it('adds up short visits', () => {
    const l = useLearning.getState();
    for (let i = 0; i < 4; i++) l.addStudyTime('me', 'x', 40);
    expect(useLearning.getState().progress.me.x.studySeconds).toBe(160);
    expect(useLearning.getState().activity.me[0].minutes).toBe(2);
  });

  it('does not count an untimed test left open overnight as a day of study', () => {
    const l = useLearning.getState();
    const q = single('q1');
    l.startSession({ userId: 'me', testId: 'mistakes', kind: 'mistakes', title: '', questions: [q], timeLimitSec: 0, passingScore: 80, shuffleQuestions: false, shuffleOptions: false });
    useLearning.setState((s) => ({ sessions: { ...s.sessions, me: { ...s.sessions.me!, startedAt: new Date(Date.now() - 12 * 3_600_000).toISOString() } } }));
    l.submitSession('me', [q], false);
    expect(useLearning.getState().activity.me[0].minutes).toBe(3);
  });

  it('a lesson without test questions can still be finished', () => {
    useLearning.getState().completeWithoutTest('me', 'x');
    expect(useLearning.getState().progress.me.x).toMatchObject({ testPassed: true, bestScore: null });
    expect(useLearning.getState().progress.me.x.completedAt).not.toBeNull();
  });
});

describe('demo reset', () => {
  it('signs out an account that the reset erased, and keeps a demo account signed in', () => {
    const user: User = { id: 'mine', role: 'student', fullName: 'Жаңа Оқушы', displayName: 'Жаңа', avatarColor: '', createdAt: '', demo: true };
    useCommunity.getState().upsertUser(user);
    useSession.getState().signIn('mine', 'student', 'phone');
    resetDemoData();
    expect(useSession.getState()).toMatchObject({ currentUserId: null, authStage: 'signed_out', onboardingDone: true });

    useSession.getState().signIn('u-student', 'student', 'demo');
    resetDemoData();
    expect(useSession.getState().currentUserId).toBe('u-student');
  });
});

describe('short name', () => {
  it('changes only together with the full name', () => {
    const user = { fullName: 'Ғалия Нұрланқызы', displayName: 'Ғалия Нұрланқызы' };
    expect(displayNameFor(user, 'Ғалия Нұрланқызы ')).toBe('Ғалия Нұрланқызы');
    expect(displayNameFor(user, 'Гүлмира Сапарова')).toBe('Гүлмира');
  });
});
