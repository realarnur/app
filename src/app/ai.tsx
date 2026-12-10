import { router } from 'expo-router';
import { BookOpen, Brain, ChevronRight, MessageCircleQuestion, Send, ShieldCheck, Sparkles, Target, TrendingDown, TrendingUp, Wand2, XCircle } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { AIExplainSheet, useKnowledgeBase } from '@/components/ai/AIExplainSheet';
import { GlassButton, GlassCard, GlassSearchBar, GlassSegmentedControl, ProgressRing } from '@/components/glass';
import { Chip, DemoBadge, EmptyState, ListRow, Notice, Row, SectionHeader } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { consistency } from '@/domain/analytics';
import { dayKey } from '@/domain/time';
import { useNow } from '@/hooks/useNow';
import { activeDaysFrom, useActivity } from '@/hooks/useStudent';
import { useTerms } from '@/hooks/useTerms';
import { aiService, type AskAnswer, type LevelAnalysis } from '@/services/ai';
import { startCustom } from '@/services/testing';
import { useContent, useCurrentUserId, useLearning, useUserAttempts } from '@/store';
import { useReduceMotion } from '@/theme/a11y';
import { colors, spacing } from '@/theme/tokens';
import type { Difficulty, Question, QuestionType } from '@/types/models';

type Tab = 'level' | 'mistakes' | 'generator' | 'ask';
const LEVEL_LABEL: Record<LevelAnalysis['level'], string> = { start: 'Бастапқы', basic: 'Базалық', intermediate: 'Орта', advanced: 'Жоғары' };

export default function AIScreen() {
  const [tab, setTab] = useState<Tab>('level');
  return (
    <Screen title="ЖИ көмекші" subtitle="Жеке талдау, түсіндірме және жаттығулар" headerRight={<DemoBadge label="Симуляция" />}>
      <Notice
        icon={ShieldCheck}
        tone="violet"
        text="Симуляцияланған ЖИ: жауаптар курс деректері мен ережелер негізінде құрылғыда есептеледі. Ешқандай сыртқы ЖИ қызметі мен API кілті қолданылмайды."
      />
      <GlassSegmentedControl<Tab>
        segments={[
          { key: 'level', label: 'Деңгей', icon: Brain },
          { key: 'mistakes', label: 'Қателер', icon: XCircle },
          { key: 'generator', label: 'Генератор', icon: Wand2 },
          { key: 'ask', label: 'Сұрақ', icon: MessageCircleQuestion },
        ]}
        value={tab}
        onChange={setTab}
        scrollable
        style={{ marginTop: spacing.lg }}
      />
      <View style={{ marginTop: spacing.lg }}>
        {tab === 'level' ? <LevelTab /> : tab === 'mistakes' ? <MistakesTab /> : tab === 'generator' ? <GeneratorTab /> : <AskTab />}
      </View>
    </Screen>
  );
}

function Thinking({ text = 'Талдап жатыр…' }: { text?: string }) {
  return (
    <Row style={{ justifyContent: 'center', paddingVertical: spacing.xxl }} gap={spacing.sm}>
      <ActivityIndicator color={colors.violetLiquid} />
      <Text variant="callout" tone="secondary">
        {text}
      </Text>
    </Row>
  );
}

function LevelTab() {
  const userId = useCurrentUserId();
  const attempts = useUserAttempts(userId);
  const mistakes = useLearning((s) => s.mistakes.filter((m) => m.userId === userId && !m.resolved).length);
  const log = useActivity(userId);
  const kb = useKnowledgeBase();
  const now = useNow();
  const reduceMotion = useReduceMotion();
  const [data, setData] = useState<LevelAnalysis | null>(null);
  useEffect(() => {
    let alive = true;
    setData(null);
    const t = setTimeout(() => {
      aiService.analyzeLevel(attempts, kb, { consistency: consistency(activeDaysFrom(log), dayKey(now)), mistakes }).then((d) => alive && setData(d));
    }, 450);
    return () => {
      alive = false;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempts, kb, log, mistakes]);
  if (!data) return <Thinking />;
  return (
    <Animated.View entering={reduceMotion ? undefined : FadeInUp.duration(300)}>
      <GlassCard variant="accent">
        <Row gap={spacing.lg}>
          <ProgressRing value={(data.average ?? 0) / 100} size={92} stroke={9} label={data.average === null ? '—' : `${data.average}%`} sublabel="орташа" />
          <View style={{ flex: 1 }}>
            <Text variant="micro" tone="lavender">
              БІЛІМ ДЕҢГЕЙІ
            </Text>
            <Text variant="h2">{LEVEL_LABEL[data.level]}</Text>
            <Row style={{ marginTop: spacing.sm }} wrap>
              <Chip label={`${data.attemptsCount} тест`} size="sm" />
              {data.trend !== 0 ? <Chip label={`${data.trend > 0 ? '+' : ''}${data.trend}% / тест`} icon={data.trend > 0 ? TrendingUp : TrendingDown} tone={data.trend > 0 ? 'success' : 'warning'} size="sm" /> : null}
              <Chip label={`Тұрақтылық ${data.consistencyPercent}%`} size="sm" />
            </Row>
          </View>
        </Row>
      </GlassCard>
      <SectionHeader title="Талдау" />
      <GlassCard variant="solid">
        {data.narrative.map((p, i) => (
          <Text key={i} variant="body" style={{ marginBottom: i < data.narrative.length - 1 ? spacing.md : 0 }}>
            {p}
          </Text>
        ))}
      </GlassCard>
      {data.weak.length || data.strong.length ? (
        <>
          <SectionHeader title="Тақырыптар" />
          <GlassCard padding={spacing.sm}>
            {data.weak.slice(0, 3).map((w) => (
              <ListRow key={w.moduleId} title={w.title} subtitle={`${w.percent}% · ${w.correct}/${w.total} дұрыс — назар аудару керек`} icon={TrendingDown} iconColor={colors.warning} chevron onPress={() => router.push(`/module/${w.moduleId}`)} />
            ))}
            {data.strong.slice(0, 3).map((w) => (
              <ListRow key={w.moduleId} title={w.title} subtitle={`${w.percent}% · күшті тақырып`} icon={TrendingUp} iconColor={colors.success} />
            ))}
          </GlassCard>
        </>
      ) : null}
      <SectionHeader title="Ұсыныстар" />
      <GlassCard padding={spacing.sm}>
        {data.recommendations.map((r) => (
          <ListRow key={r.title} title={r.title} icon={Target} chevron onPress={() => router.push(r.route as never)} />
        ))}
      </GlassCard>
    </Animated.View>
  );
}

function MistakesTab() {
  const userId = useCurrentUserId();
  const all = useLearning((s) => s.mistakes);
  const attempts = useUserAttempts(userId);
  const questions = useContent((s) => s.questions);
  const [open, setOpen] = useState<{ q: Question; attemptId: string } | null>(null);
  const list = useMemo(() => all.filter((m) => m.userId === userId && !m.resolved).sort((a, b) => b.timesWrong - a.timesWrong || b.createdAt.localeCompare(a.createdAt)), [all, userId]);
  const response = open ? attempts.find((a) => a.id === open.attemptId)?.responses[open.q.id] : undefined;
  if (!list.length) return <EmptyState icon={Sparkles} title="Қате жоқ" message="Тест тапсырғаннан кейін қателеріңіздің түсіндірмесі осында пайда болады." />;
  return (
    <View>
      <Text variant="callout" tone="secondary" style={{ marginBottom: spacing.md }}>
        Сұрақты таңдаңыз — ЖИ қатеңіздің себебін, дұрыс жауапты және қайталау керек сабақты көрсетеді.
      </Text>
      <View style={{ gap: spacing.sm }}>
        {list.slice(0, 20).map((m) => {
          const q = questions[m.questionId];
          if (!q) return null;
          return (
            <GlassCard key={m.id} padding={spacing.md} onPress={() => setOpen({ q, attemptId: m.attemptId })} accessibilityLabel={q.prompt}>
              <Row style={{ alignItems: 'flex-start' }} gap={spacing.md}>
                <Sparkles size={18} color={colors.lavender} style={{ marginTop: 2 }} />
                <View style={{ flex: 1 }}>
                  <Text variant="callout" numberOfLines={2}>
                    {q.prompt}
                  </Text>
                  <Text variant="caption" tone="muted" style={{ marginTop: 4 }}>
                    {m.timesWrong} рет қате · түсіндірмені ашу
                  </Text>
                </View>
                <ChevronRight size={18} color={colors.textMuted} />
              </Row>
            </GlassCard>
          );
        })}
      </View>
      <GlassButton title="Қатемен жұмыс тестін бастау" variant="secondary" full style={{ marginTop: spacing.lg }} onPress={() => router.push('/mistakes')} />
      <AIExplainSheet question={open?.q ?? null} response={response} onClose={() => setOpen(null)} />
    </View>
  );
}

const TYPES: { key: QuestionType | 'any'; label: string }[] = [
  { key: 'any', label: 'Кез келген' },
  { key: 'single', label: 'Бір жауапты' },
  { key: 'multiple', label: 'Көп жауапты' },
  { key: 'context', label: 'Мәтінмен' },
  { key: 'matching', label: 'Сәйкестендіру' },
  { key: 'ordering', label: 'Хронология' },
];

function GeneratorTab() {
  const kb = useKnowledgeBase();
  const modules = useContent((s) => s.modules);
  const [moduleId, setModuleId] = useState<string | 'all'>('all');
  const [difficulty, setDifficulty] = useState<Difficulty | 'any'>('any');
  const [type, setType] = useState<QuestionType | 'any'>('any');
  const [count, setCount] = useState(5);
  const [busy, setBusy] = useState(false);
  const [empty, setEmpty] = useState(false);

  const generate = async () => {
    setBusy(true);
    setEmpty(false);
    const ids = await aiService.generateExercise({ moduleId, lessonId: 'all', difficulty, type, count, seed: `${Date.now()}` }, kb);
    await new Promise((r) => setTimeout(r, 500));
    setBusy(false);
    if (!ids.length) {
      setEmpty(true);
      return;
    }
    const mod = modules.find((m) => m.id === moduleId);
    startCustom({
      testId: `ai-${Date.now()}`,
      kind: 'ai',
      title: `ЖИ жаттығуы${mod ? `: ${mod.title}` : ''}`,
      questions: ids.map((id) => kb.questions[id]),
      timeLimitSec: ids.length * 90,
      passingScore: 70,
    });
  };

  return (
    <View>
      <Text variant="callout" tone="secondary">
        Параметрлерді таңдаңыз — генератор сұрақтар банкінен сізге арналған жаттығу құрастырады.
      </Text>
      <SectionHeader title="Тақырып" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
        <Chip label="Барлық тақырып" selected={moduleId === 'all'} tone={moduleId === 'all' ? 'violet' : 'neutral'} onPress={() => setModuleId('all')} />
        {modules.map((m) => (
          <Chip key={m.id} label={`${m.order}. ${m.title}`} selected={moduleId === m.id} tone={moduleId === m.id ? 'violet' : 'neutral'} onPress={() => setModuleId(m.id)} />
        ))}
      </ScrollView>
      <SectionHeader title="Күрделілігі" />
      <GlassSegmentedControl<string>
        segments={[
          { key: 'any', label: 'Аралас' },
          { key: '1', label: 'Жеңіл' },
          { key: '2', label: 'Орташа' },
          { key: '3', label: 'Күрделі' },
        ]}
        value={String(difficulty)}
        onChange={(k) => setDifficulty(k === 'any' ? 'any' : (Number(k) as Difficulty))}
      />
      <SectionHeader title="Сұрақ түрі" />
      <Row wrap>
        {TYPES.map((t) => (
          <Chip key={t.key} label={t.label} selected={type === t.key} tone={type === t.key ? 'violet' : 'neutral'} onPress={() => setType(t.key)} />
        ))}
      </Row>
      <SectionHeader title="Сұрақ саны" />
      <Row wrap>
        {[5, 10, 15, 20].map((n) => (
          <Chip key={n} label={`${n}`} selected={count === n} tone={count === n ? 'violet' : 'neutral'} onPress={() => setCount(n)} />
        ))}
      </Row>
      {empty ? <Notice style={{ marginTop: spacing.lg }} tone="warning" text="Бұл параметрлерге сай сұрақ табылмады. Сүзгілерді кеңейтіп көріңіз." /> : null}
      <GlassButton title="Жаттығу құрастыру" icon={Wand2} size="lg" full loading={busy} style={{ marginTop: spacing.xl }} onPress={generate} testID="ai-generate" />
    </View>
  );
}

const EXAMPLES = ['Абылай хан кім?', 'Қазақ хандығы қашан құрылды?', 'Алаш партиясы туралы', 'Аңырақай шайқасы'];

function AskTab() {
  const lessons = useContent((s) => s.lessons);
  const persons = useContent((s) => s.persons);
  const events = useContent((s) => s.events);
  const states = useContent((s) => s.states);
  const terms = useTerms();
  const corpus = useMemo(() => ({ lessons: Object.values(lessons).filter((l) => l.published), persons, events, states, terms }), [lessons, persons, events, states, terms]);
  const reduceMotion = useReduceMotion();
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [thread, setThread] = useState<{ q: string; a: AskAnswer }[]>([]);

  const ask = async (text = q) => {
    const t = text.trim();
    if (t.length < 3 || busy) return;
    setBusy(true);
    setQ('');
    const a = await aiService.ask(t, corpus);
    await new Promise((r) => setTimeout(r, 400));
    setThread((cur) => [{ q: t, a }, ...cur]);
    setBusy(false);
  };

  return (
    <View>
      <GlassSearchBar value={q} onChangeText={setQ} placeholder="Тарих бойынша сұрақ қойыңыз…" returnKeyType="send" onSubmitEditing={() => ask()} testID="ai-ask-input" />
      <Row wrap style={{ marginTop: spacing.md }}>
        {EXAMPLES.map((e) => (
          <Chip key={e} label={e} size="sm" onPress={() => ask(e)} />
        ))}
      </Row>
      <GlassButton title="Сұрау" icon={Send} full style={{ marginTop: spacing.md }} onPress={() => ask()} disabled={q.trim().length < 3} loading={busy} />
      {busy ? <Thinking text="Курс материалдарынан іздеп жатыр…" /> : null}
      <View style={{ gap: spacing.lg, marginTop: spacing.lg }}>
        {thread.map((t, i) => (
          <Animated.View key={thread.length - i} entering={reduceMotion ? undefined : FadeInUp.duration(280)}>
            <View style={{ alignSelf: 'flex-end', maxWidth: '85%', backgroundColor: colors.violet, borderRadius: 18, borderBottomRightRadius: 6, paddingHorizontal: 14, paddingVertical: 9 }}>
              <Text variant="body">{t.q}</Text>
            </View>
            <GlassCard variant="solid" style={{ marginTop: spacing.sm }}>
              <Row gap={6} style={{ marginBottom: spacing.sm }}>
                <Sparkles size={14} color={colors.lavender} />
                <Text variant="micro" tone="lavender">
                  СИМУЛЯЦИЯЛАНҒАН ЖИ · {t.a.confident ? 'курс деректерінен табылды' : 'нақты сәйкестік аз'}
                </Text>
              </Row>
              {t.a.paragraphs.map((p, j) => (
                <Text key={j} variant="body" style={{ marginBottom: spacing.sm }}>
                  {p}
                </Text>
              ))}
              {t.a.sources.length ? (
                <>
                  <Text variant="micro" tone="muted" style={{ marginTop: spacing.sm }}>
                    ДЕРЕККӨЗДЕР
                  </Text>
                  {t.a.sources.map((s) => (
                    <ListRow key={s.category + s.id} title={s.title} subtitle={s.subtitle} icon={BookOpen} chevron onPress={() => router.push(s.route as never)} />
                  ))}
                </>
              ) : null}
            </GlassCard>
          </Animated.View>
        ))}
      </View>
    </View>
  );
}
