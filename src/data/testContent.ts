/**
 * MINIMAL TEST CONTENT — one topic (Тас дәуірі), 2 lessons, 3 questions each — only so every screen
 * can be exercised. Replace with the owner's real material (see docs/CONTENT_IMPORT.md).
 */
import type { Lesson, Question } from '@/types/models';
import { makeLesson } from './lessonFactory';

export const testLessons: Lesson[] = [
  makeLesson({
    id: 'l01a',
    moduleId: 'm01',
    order: 1,
    title: 'Палеолит',
    durationMin: 10,
    full: true,
    intro: 'Палеолит — көне тас дәуірі. Тест үшін қысқа материал.',
    theory: [
      {
        id: 's1',
        heading: 'Кезеңделуі',
        paragraphs: ['Тас дәуірі палеолит, мезолит және неолит кезеңдеріне бөлінеді. Палеолит — олардың ішіндегі ең ұзағы.'],
        untFacts: ['Палеолит — адамзат тарихының ең ұзақ кезеңі.'],
      },
      {
        id: 's2',
        heading: 'Еңбек құралдары',
        paragraphs: ['Ерте палеолитте негізгі құрал шапқы болды. Кейінгі палеолитте сүйектен ине мен біз жасалды.'],
      },
    ],
    summary: {
      essentials: ['Палеолит — көне тас дәуірі.', 'Ең ұзақ кезең.'],
      dates: [],
      events: [],
      causeEffect: [{ cause: 'Құралдардың жетілуі', effect: 'Аң аулаудың тиімділігі артты' }],
      examTips: ['Тас дәуірінің ретін есте сақтаңыз: палеолит → мезолит → неолит.'],
    },
    slides: [
      { id: 'sl1', title: 'Палеолит', bullets: ['Көне тас дәуірі', 'Ең ұзақ кезең'] },
      { id: 'sl2', title: 'Құралдар', bullets: ['Шапқы', 'Сүйек ине мен біз'] },
    ],
    personIds: [],
    terms: [{ id: 'term-l01a-1', term: 'Палеолит', definition: 'Көне тас дәуірі.', moduleId: 'm01' }],
  }),
  makeLesson({
    id: 'l01b',
    moduleId: 'm01',
    order: 2,
    title: 'Мезолит пен неолит',
    durationMin: 10,
    full: true,
    intro: 'Мезолит пен неолит — тас дәуірінің кейінгі кезеңдері. Тест үшін қысқа материал.',
    theory: [
      {
        id: 's1',
        heading: 'Мезолит',
        paragraphs: ['Мезолитте садақ пен жебе пайда болды, микролит құралдар кең таралды.'],
      },
      {
        id: 's2',
        heading: 'Неолит',
        paragraphs: ['Неолитте адамдар қыш ыдыс жасап, тастарды тегістеп өңдеуді үйренді, өндіруші шаруашылық басталды.'],
        untFacts: ['Неолит — жаңа тас дәуірі.'],
      },
    ],
    summary: {
      essentials: ['Мезолит — орта тас дәуірі.', 'Неолит — жаңа тас дәуірі.'],
      dates: [],
      events: [],
      causeEffect: [{ cause: 'Қыш ыдыстың пайда болуы', effect: 'Азық-түлікті сақтау мүмкіндігі артты' }],
      examTips: ['Мезолит — садақ пен жебе; неолит — қыш ыдыс.'],
    },
    slides: [
      { id: 'sl1', title: 'Мезолит', bullets: ['Садақ пен жебе', 'Микролиттер'] },
      { id: 'sl2', title: 'Неолит', bullets: ['Қыш ыдыс', 'Тегістелген құралдар'] },
    ],
    personIds: [],
    terms: [{ id: 'term-l01b-1', term: 'Неолит', definition: 'Жаңа тас дәуірі.', moduleId: 'm01' }],
  }),
];

const o = (id: string, texts: string[]) => texts.map((text, i) => ({ id: `${id}-${'abcd'[i]}`, text }));

export const testQuestions: Question[] = [
  { id: 'qa1', type: 'single', moduleId: 'm01', lessonId: 'l01a', difficulty: 1, prompt: 'Тас дәуірінің ең ұзақ кезеңі қайсы?', options: o('qa1', ['Палеолит', 'Мезолит', 'Неолит', 'Энеолит']), correctOptionIds: ['qa1-a'], explanation: 'Палеолит — адамзат тарихының ең ұзақ кезеңі.', points: 1 },
  { id: 'qa2', type: 'multiple', moduleId: 'm01', lessonId: 'l01a', difficulty: 1, prompt: 'Тас дәуірінің кезеңдерін таңдаңыз.', options: o('qa2', ['Палеолит', 'Мезолит', 'Темір дәуірі', 'Неолит']), correctOptionIds: ['qa2-a', 'qa2-b', 'qa2-d'], explanation: 'Тас дәуірі палеолит, мезолит және неолитке бөлінеді.', points: 1 },
  {
    id: 'qa3',
    type: 'ordering',
    moduleId: 'm01',
    lessonId: 'l01a',
    difficulty: 1,
    prompt: 'Кезеңдерді хронологиялық ретпен орналастырыңыз.',
    orderItems: [
      { id: 'qa3-1', text: 'Палеолит' },
      { id: 'qa3-2', text: 'Мезолит' },
      { id: 'qa3-3', text: 'Неолит' },
    ],
    explanation: 'Палеолит → мезолит → неолит.',
    points: 1,
  },
  { id: 'qb1', type: 'single', moduleId: 'm01', lessonId: 'l01b', difficulty: 1, prompt: 'Мезолитте пайда болған қару қайсы?', options: o('qb1', ['Садақ пен жебе', 'Темір семсер', 'Мылтық', 'Қола айбалта']), correctOptionIds: ['qb1-a'], explanation: 'Мезолитте садақ пен жебе пайда болды.', points: 1 },
  { id: 'qb2', type: 'single', moduleId: 'm01', lessonId: 'l01b', difficulty: 1, prompt: 'Қыш ыдыс қай кезеңде пайда болды?', options: o('qb2', ['Неолит', 'Палеолит', 'Мезолит', 'Темір дәуірі']), correctOptionIds: ['qb2-a'], explanation: 'Қыш ыдыс неолитте пайда болды.', points: 1 },
  {
    id: 'qb3',
    type: 'matching',
    moduleId: 'm01',
    lessonId: 'l01b',
    difficulty: 1,
    prompt: 'Кезеңді оның белгісімен сәйкестендіріңіз.',
    pairs: [
      { id: 'qb3-1', left: 'Мезолит', right: 'Садақ пен жебе' },
      { id: 'qb3-2', left: 'Неолит', right: 'Қыш ыдыс' },
      { id: 'qb3-3', left: 'Палеолит', right: 'Шапқы' },
    ],
    explanation: 'Мезолит — садақ, неолит — қыш ыдыс, палеолит — шапқы.',
    points: 1,
  },
];
