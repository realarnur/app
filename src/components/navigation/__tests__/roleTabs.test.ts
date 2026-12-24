import { activeTabIndex, hidesTabBar, parentTab, toneForRoute } from '../roleTabs';

// Node's fs, typed locally (the app has no Node type definitions). Jest runs from the project root.
type Dirent = { name: string; isDirectory(): boolean };
const fs = jest.requireActual<{
  readdirSync(dir: string, opts: { withFileTypes: true }): Dirent[];
  readFileSync(file: string, enc: 'utf8'): string;
}>('fs');

// Icons are irrelevant here (and lucide ships ESM only).
jest.mock('lucide-react-native', () => new Proxy({}, { get: () => () => null }));

const APP = 'src/app';

/** Route file → a concrete URL path: groups and `index` dropped, `[param]` filled in. */
function urlFor(file: string): string {
  const parts = file
    .slice(APP.length + 1)
    .replace(/\.tsx$/, '')
    .split('/')
    .filter((p) => !/^\(.*\)$/.test(p) && p !== 'index')
    .map((p) => p.replace(/^\[.+\]$/, 'x1'));
  return `/${parts.join('/')}`;
}

function routeFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = `${dir}/${e.name}`;
    if (e.isDirectory()) return e.name === '__tests__' ? [] : routeFiles(full);
    return e.name.endsWith('.tsx') && !e.name.startsWith('_') ? [full] : [];
  });
}

describe('bottom menu visibility', () => {
  const files = routeFiles(APP);
  const signedInPages = files.filter((f) => !/\(auth\)|onboarding\.tsx$|^src\/app\/index\.tsx$/.test(f));

  it('is hidden exactly on the pages that do not reserve room for it (nav={false})', () => {
    expect(signedInPages.length).toBeGreaterThan(40);
    for (const file of signedInPages) {
      const optsOut = fs.readFileSync(file, 'utf8').includes('nav={false}');
      expect({ route: urlFor(file), hidden: hidesTabBar(urlFor(file)) }).toEqual({ route: urlFor(file), hidden: optsOut });
    }
  });

  it('is hidden on the sign-in pages', () => {
    for (const p of ['/', '/onboarding', '/welcome', '/phone', '/verify', '/google', '/profile-setup']) expect(hidesTabBar(p)).toBe(true);
  });
});

describe('highlighted tab', () => {
  it('highlights the tab itself or the tab a page belongs to', () => {
    expect(activeTabIndex('student', '/home')).toBe(0);
    expect(activeTabIndex('student', '/lesson/abc')).toBe(1);
    expect(activeTabIndex('student', '/quiz/result/r1')).toBe(1);
    expect(activeTabIndex('student', '/history')).toBe(1);
    expect(activeTabIndex('student', '/atlas')).toBe(2);
    expect(activeTabIndex('student', '/settings')).toBe(3);
    expect(activeTabIndex('student', '/profile')).toBe(3);
    expect(activeTabIndex('student', '/homework/h1')).toBe(0);
    expect(activeTabIndex('teacher', '/teacher')).toBe(0);
    expect(activeTabIndex('teacher', '/teacher/group/g1')).toBe(1);
    expect(activeTabIndex('teacher', '/teacher/settings-anything')).toBe(4);
    expect(activeTabIndex('admin', '/admin')).toBe(-1);
    expect(parentTab('student', '/live/l1')).toBe('home');
  });
});

test('a page takes the colours of the tab it is highlighted under', () => {
  expect(['home', 'study', 'materials', 'profile'].map((r) => toneForRoute('student', r))).toEqual(['home', 'course', 'results', 'slides']);
  expect(toneForRoute('student', 'module/[id]')).toBe('course');
  expect(toneForRoute('student', 'quiz/index')).toBe('tests');
  expect(toneForRoute('student', 'settings')).toBe('slides');
  expect(toneForRoute('student', 'mistakes')).toBe('tests');
  expect(toneForRoute('teacher', 'teacher/group/[id]')).toBe('course');
  expect(toneForRoute('teacher', 'homework-edit')).toBe('tests');
  expect(toneForRoute('admin', 'users')).toBe('home');
});
