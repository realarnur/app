/**
 * «ЖИ талдау» service.
 *
 * PROTOTYPE: there is NO real AI model connected. `MockAIService` produces deterministic
 * explanations and analyses from local data (question explanations, encyclopedia, attempt
 * history). The `AIService` interface is the seam for a future server-side integration:
 * a real implementation must call YOUR backend (e.g. a Supabase Edge Function), which holds
 * the model API key. Never ship an API key inside the client bundle.
 */
import type {
  Difficulty,
  HistoricalEvent,
  HistoricalPerson,
  ID,
  Lesson,
  Module,
  Question,
  QuestionType,
  TestAttempt,
  TestResponse,
} from '@/types/models';
import { performanceByModule, scoreTrend, strongWeak, type ModulePerformance } from '@/domain/analytics';
import { createRng, hashString, shuffle } from '@/domain/random';
import { normalize, search, type SearchCorpus, type SearchResult } from '@/domain/search';

export interface MistakeExplanation {
  yourAnswer: string;
  correctAnswer: string;
  whyWrong: string;
  whyCorrect: string;
  facts: string[];
  revisionLessonId: ID | null;
}

export interface LevelAnalysis {
  attemptsCount: number;
  average: number | null;
  trend: number;
  consistencyPercent: number;
  strong: ModulePerformance[];
  weak: ModulePerformance[];
  level: 'start' | 'basic' | 'intermediate' | 'advanced';
  narrative: string[];
  recommendations: { title: string; route: string }[];
}

export interface GeneratorRequest {
  moduleId: ID | 'all';
  lessonId: ID | 'all';
  difficulty: Difficulty | 'any';
  count: number;
  type: QuestionType | 'any';
  seed: string;
}

export interface KnowledgeBase {
  questions: Record<ID, Question>;
  lessons: Record<ID, Lesson>;
  modules: Module[];
  persons: HistoricalPerson[];
  events: HistoricalEvent[];
}

export interface AIService {
  readonly simulated: boolean;
  explainMistake(q: Question, response: TestResponse | undefined, kb: KnowledgeBase): Promise<MistakeExplanation>;
  analyzeLevel(attempts: TestAttempt[], kb: KnowledgeBase, ctx: { consistency: number; mistakes: number }): Promise<LevelAnalysis>;
  generateExercise(req: GeneratorRequest, kb: KnowledgeBase): Promise<ID[]>;
  /** Answers a free-text history question from the local course corpus (retrieval only — no generation). */
  ask(prompt: string, corpus: SearchCorpus): Promise<AskAnswer>;
}

export interface AskAnswer {
  paragraphs: string[];
  sources: SearchResult[];
  confident: boolean;
}

const optionText = (q: Question, ids: ID[] | undefined) =>
  (ids ?? [])
    .map((id) => q.options?.find((o) => o.id === id)?.text)
    .filter(Boolean)
    .join('; ');

function describeAnswer(q: Question, r: TestResponse | undefined): { yours: string; correct: string } {
  switch (q.type) {
    case 'matching': {
      const pairs = q.pairs ?? [];
      const yours = pairs
        .map((p) => {
          const chosen = pairs.find((x) => x.id === r?.matching?.[p.id]);
          return `${p.left} → ${chosen ? chosen.right : '—'}`;
        })
        .join('\n');
      return { yours: r?.matching ? yours : 'Жауап берілмеді', correct: pairs.map((p) => `${p.left} → ${p.right}`).join('\n') };
    }
    case 'ordering': {
      const items = q.orderItems ?? [];
      const byId = new Map(items.map((i) => [i.id, i.text]));
      return {
        yours: r?.order?.length ? r.order.map((id, i) => `${i + 1}. ${byId.get(id)}`).join('\n') : 'Жауап берілмеді',
        correct: items.map((it, i) => `${i + 1}. ${it.text}`).join('\n'),
      };
    }
    default:
      return {
        yours: r?.selectedOptionIds?.length ? optionText(q, r.selectedOptionIds) : 'Жауап берілмеді',
        correct: optionText(q, q.correctOptionIds),
      };
  }
}

/** Looks a chosen distractor up in the encyclopedia to explain what it actually refers to. */
function lookupDistractor(text: string, kb: KnowledgeBase): string | null {
  const t = normalize(text);
  if (t.length < 3) return null;
  const person = kb.persons.find((p) => {
    const n = normalize(p.name);
    return n === t || n.startsWith(t) || t.startsWith(n);
  });
  if (person) return `«${person.name}» (${person.years}) — ${person.summary}`;
  const event = kb.events.find((e) => normalize(e.title).includes(t) || t.includes(normalize(e.title)));
  if (event) return `«${event.title}» — ${event.dateLabel}. ${event.description}`;
  return null;
}

function whyWrongText(q: Question, r: TestResponse | undefined, kb: KnowledgeBase): string {
  if (!r) return 'Бұл сұраққа жауап берілмеді. Жауапсыз қалған сұрақ ұпай әкелмейді — уақытты бөліп, әр сұраққа жауап беруге тырысыңыз.';
  if (q.type === 'ordering') {
    const expected = (q.orderItems ?? []).map((i) => i.id);
    const wrongPos = expected.filter((id, i) => r.order?.[i] !== id).length;
    return `Ретті орналастыруда ${wrongPos} оқиғаның орны қате. Хронологиялық сұрақтарда әр оқиғаның нақты жылын еске түсіріп, ең ертесінен бастаңыз.`;
  }
  if (q.type === 'matching') {
    const pairs = q.pairs ?? [];
    const wrong = pairs.filter((p) => r.matching?.[p.id] !== p.id);
    return `Сәйкестендіруде ${wrong.length} жұп қате: ${wrong.map((p) => `«${p.left}»`).join(', ')}. Әр ұғымды жеке-жеке тексеріп, алдымен өзіңізге сенімді жұптарды белгілеңіз.`;
  }
  const chosen = (r.selectedOptionIds ?? []).map((id) => q.options?.find((o) => o.id === id)?.text ?? '');
  const notes = chosen.map((c) => lookupDistractor(c, kb)).filter(Boolean) as string[];
  if (q.type === 'multiple') {
    const correct = new Set(q.correctOptionIds);
    const extra = (r.selectedOptionIds ?? []).filter((id) => !correct.has(id)).length;
    const missed = (q.correctOptionIds ?? []).filter((id) => !r.selectedOptionIds?.includes(id)).length;
    return `Бірнеше дұрыс жауабы бар сұрақ: ${extra ? `${extra} артық нұсқа таңдалды` : 'артық нұсқа жоқ'}, ${missed ? `${missed} дұрыс нұсқа белгіленбеді` : 'барлық дұрыс нұсқа белгіленді'}. ${notes.join(' ')}`.trim();
  }
  if (notes.length) return `Сіз таңдаған нұсқа басқа тарихи ұғымға қатысты. ${notes.join(' ')}`;
  return `Таңдалған «${chosen.join(', ')}» нұсқасы сұрақтың шартына сәйкес келмейді. Сұрақтағы негізгі сөздерге (жыл, аймақ, тұлға) назар аударыңыз.`;
}

function relatedFacts(q: Question, kb: KnowledgeBase): string[] {
  const lesson = (q.lessonId && kb.lessons[q.lessonId]) || Object.values(kb.lessons).find((l) => l.moduleId === q.moduleId);
  if (!lesson) return [];
  const facts = [
    ...lesson.summary.dates.slice(0, 3).map((d) => `${d.year} — ${d.text}`),
    ...lesson.summary.examTips.slice(0, 1),
  ];
  return facts.slice(0, 4);
}

export class MockAIService implements AIService {
  readonly simulated = true;

  async explainMistake(q: Question, response: TestResponse | undefined, kb: KnowledgeBase): Promise<MistakeExplanation> {
    const { yours, correct } = describeAnswer(q, response);
    const lesson = (q.lessonId && kb.lessons[q.lessonId]) || Object.values(kb.lessons).find((l) => l.moduleId === q.moduleId) || null;
    return {
      yourAnswer: yours,
      correctAnswer: correct,
      whyWrong: whyWrongText(q, response, kb),
      whyCorrect: q.explanation,
      facts: relatedFacts(q, kb),
      revisionLessonId: lesson?.id ?? null,
    };
  }

  async analyzeLevel(attempts: TestAttempt[], kb: KnowledgeBase, ctx: { consistency: number; mistakes: number }): Promise<LevelAnalysis> {
    const perf = performanceByModule(attempts, kb.modules);
    const { strong, weak } = strongWeak(perf);
    const average = attempts.length ? Math.round(attempts.reduce((s, a) => s + a.percent, 0) / attempts.length) : null;
    const trend = scoreTrend(attempts);
    const consistencyPercent = Math.round(ctx.consistency * 100);
    const level: LevelAnalysis['level'] =
      average === null ? 'start' : average >= 85 ? 'advanced' : average >= 65 ? 'intermediate' : 'basic';

    const narrative: string[] = [];
    if (average === null) {
      narrative.push('Әзірге талдауға жеткілікті дерек жоқ. Бірнеше тақырыптық тест тапсырғаннан кейін білім деңгейіңіздің толық талдауы пайда болады.');
    } else {
      narrative.push(
        `Сіз ${attempts.length} тест тапсырдыңыз, орташа нәтиже — ${average}%. ` +
          (trend > 1
            ? `Нәтижелеріңіз тұрақты өсіп келеді (әр тестке шамамен +${trend} пайыз).`
            : trend < -1
              ? `Соңғы тесттерде нәтиже төмендеп барады (әр тестке шамамен ${trend} пайыз) — қайталауға көбірек уақыт бөліңіз.`
              : 'Нәтижелеріңіз тұрақты деңгейде.'),
      );
      if (strong.length) narrative.push(`Күшті тақырыптар: ${strong.slice(0, 3).map((s) => `«${s.title}» (${s.percent}%)`).join(', ')}.`);
      if (weak.length) narrative.push(`Назар аудару қажет: ${weak.slice(0, 3).map((s) => `«${s.title}» (${s.percent}%)`).join(', ')}.`);
      narrative.push(
        consistencyPercent >= 60
          ? `Оқу тұрақтылығы жақсы: соңғы 14 күннің ${consistencyPercent}%-ында белсенділік болды.`
          : `Оқу тұрақтылығы төмен: соңғы 14 күннің тек ${consistencyPercent}%-ында белсенділік болды. Күн сайын 20–30 минут шұғылдану ұсынылады.`,
      );
    }

    const recommendations: LevelAnalysis['recommendations'] = [];
    for (const w of weak.slice(0, 3)) {
      const mod = kb.modules.find((m) => m.id === w.moduleId);
      if (mod?.lessonIds[0]) recommendations.push({ title: `«${mod.title}» модулін қайталау`, route: `/module/${mod.id}` });
    }
    if (ctx.mistakes > 0) recommendations.push({ title: `Қатемен жұмыс: ${ctx.mistakes} сұрақ`, route: '/mistakes' });
    recommendations.push({ title: 'Флеш-карталармен даталарды қайталау', route: '/flashcards' });
    if (level === 'advanced' || level === 'intermediate') recommendations.push({ title: 'ҰБТ сынақ тестін тапсыру', route: '/tests' });

    return { attemptsCount: attempts.length, average, trend, consistencyPercent, strong, weak, level, narrative, recommendations };
  }

  ask(prompt: string, corpus: SearchCorpus): Promise<AskAnswer> {
    return askLocal(prompt, corpus);
  }

  async generateExercise(req: GeneratorRequest, kb: KnowledgeBase): Promise<ID[]> {
    const pool = Object.values(kb.questions).filter(
      (q) =>
        (req.moduleId === 'all' || q.moduleId === req.moduleId) &&
        (req.lessonId === 'all' || q.lessonId === req.lessonId) &&
        (req.difficulty === 'any' || q.difficulty === req.difficulty) &&
        (req.type === 'any' || q.type === req.type),
    );
    const rng = createRng(hashString(req.seed));
    return shuffle(pool, rng)
      .slice(0, req.count)
      .map((q) => q.id);
  }
}

function sourceText(r: SearchResult, corpus: SearchCorpus): string {
  switch (r.category) {
    case 'person': {
      const p = corpus.persons.find((x) => x.id === r.id);
      return p ? `${p.name} (${p.years}) — ${p.summary} ${p.significance}` : '';
    }
    case 'event': {
      const e = corpus.events.find((x) => x.id === r.id);
      return e ? `${e.dateLabel}: ${e.title}. ${e.description}` : '';
    }
    case 'state': {
      const st = corpus.states.find((x) => x.id === r.id);
      return st ? `${st.name} (${st.years}). ${st.description}` : '';
    }
    case 'term': {
      const t = corpus.terms.find((x) => x.id === r.id);
      return t ? `«${t.term}» — ${t.definition}` : '';
    }
    case 'lesson': {
      const l = corpus.lessons.find((x) => x.id === r.id);
      return l ? `«${l.title}» сабағында: ${l.summary.essentials.slice(0, 2).join(' ')}` : '';
    }
  }
}

const STOP = new Set(['кім', 'не', 'қашан', 'қай', 'қандай', 'неше', 'туралы', 'айтып', 'бер', 'бере', 'ме', 'ма', 'бе', 'ба', 'пе', 'па', 'және', 'мен', 'жылы', 'деген', 'қалай', 'неге', 'болды', 'болған']);

export async function askLocal(prompt: string, corpus: SearchCorpus): Promise<AskAnswer> {
  const tokens = normalize(prompt)
    .split(' ')
    .filter((t) => t.length > 1 && !STOP.has(t));
  // Try the full query first, then fall back to the strongest single keywords.
  let results = search(corpus, tokens.join(' '));
  if (!results.length) {
    const merged = new Map<string, SearchResult>();
    tokens
      .slice()
      .sort((a, b) => b.length - a.length)
      .slice(0, 4)
      .forEach((t) => search(corpus, t).slice(0, 3).forEach((r) => merged.set(r.category + r.id, r)));
    results = [...merged.values()].sort((a, b) => b.score - a.score);
  }
  const top = results.slice(0, 3);
  if (!top.length) {
    return {
      paragraphs: ['Бұл сұрақ бойынша курс материалдарынан ақпарат таппадым. Сұрақты нақтылап көріңіз: тұлғаның атын, оқиғаны немесе жылды жазыңыз.'],
      sources: [],
      confident: false,
    };
  }
  const paragraphs = top.map((r) => sourceText(r, corpus)).filter(Boolean);
  return { paragraphs, sources: top, confident: results.length > 0 && top[0].score >= 3 };
}

export const aiService: AIService = new MockAIService();
