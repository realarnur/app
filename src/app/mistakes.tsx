import { CheckCheck, PlayCircle, RefreshCcw, Sparkles } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { AIExplainSheet } from '@/components/ai/AIExplainSheet';
import { GlassButton, GlassCard, GlassSegmentedControl } from '@/components/glass';
import { QuestionView } from '@/components/quiz/QuestionView';
import { Chip, EmptyState, Notice } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { relativeTime } from '@/domain/time';
import { useNow } from '@/hooks/useNow';
import { startMistakes } from '@/services/testing';
import { useContent, useCurrentUserId, useLearning } from '@/store';
import { spacing } from '@/theme/tokens';
import type { Question } from '@/types/models';

export default function Mistakes() {
  const userId = useCurrentUserId();
  const now = useNow();
  const mistakes = useLearning((s) => s.mistakes);
  const attempts = useLearning((s) => s.attempts);
  const resolve = useLearning((s) => s.resolveMistake);
  const questions = useContent((s) => s.questions);
  const modules = useContent((s) => s.modules);
  const [tab, setTab] = useState<'open' | 'resolved'>('open');
  const [moduleFilter, setModuleFilter] = useState<string | null>(null);
  const [explain, setExplain] = useState<Question | null>(null);

  const mine = useMemo(() => mistakes.filter((m) => m.userId === userId), [mistakes, userId]);
  const list = mine
    .filter((m) => (tab === 'open' ? !m.resolved : m.resolved))
    .filter((m) => !moduleFilter || questions[m.questionId]?.moduleId === moduleFilter)
    .sort((a, b) => b.timesWrong - a.timesWrong);
  const openCount = mine.filter((m) => !m.resolved).length;
  const moduleIds = [...new Set(mine.filter((m) => !m.resolved).map((m) => questions[m.questionId]?.moduleId).filter(Boolean))] as string[];

  return (
    <Screen title="Қатемен жұмыс" subtitle="Қате жауап берілген сұрақтар автоматты түрде осында жиналады">
      <GlassCard variant="glass" style={{ marginBottom: spacing.lg }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <RefreshCcw size={24} color="#C4B5FD" />
          <View style={{ flex: 1 }}>
            <Text variant="h3">{openCount} түзетілмеген қате</Text>
            <Text variant="caption" tone="secondary">
              Қайта тапсырып, дұрыс жауап берсеңіз — қате «түзетілді» болып белгіленеді.
            </Text>
          </View>
        </View>
        <GlassButton title="Қателер бойынша тест" icon={PlayCircle} full style={{ marginTop: spacing.md }} disabled={!openCount} onPress={() => startMistakes()} testID="mistakes-start" />
      </GlassCard>
      <GlassSegmentedControl
        segments={[
          { key: 'open' as const, label: `Түзетілмеген (${openCount})` },
          { key: 'resolved' as const, label: `Түзетілген (${mine.length - openCount})` },
        ]}
        value={tab}
        onChange={setTab}
        style={{ marginBottom: spacing.md }}
      />
      {moduleIds.length > 1 && tab === 'open' ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md }}>
          <Chip label="Барлық модуль" selected={!moduleFilter} onPress={() => setModuleFilter(null)} />
          {moduleIds.map((id) => {
            const m = modules.find((x) => x.id === id);
            return <Chip key={id} label={`${m?.order}. ${m?.title}`} selected={moduleFilter === id} onPress={() => setModuleFilter(id)} />;
          })}
        </View>
      ) : null}
      <View style={{ gap: spacing.lg }}>
        {list.map((m) => {
          const q = questions[m.questionId];
          if (!q) return null;
          const att = attempts.find((a) => a.id === m.attemptId);
          return (
            <GlassCard key={m.id} variant="solid" padding={spacing.xl}>
              <View style={{ flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md, flexWrap: 'wrap' }}>
                <Chip label={`${m.timesWrong} рет қате`} tone="error" size="sm" />
                <Chip label={relativeTime(m.createdAt, now)} tone="muted" size="sm" />
                {m.resolved ? <Chip label="Түзетілді" tone="success" size="sm" /> : null}
              </View>
              <QuestionView question={q} order={att?.optionOrder[q.id]} response={att?.responses[q.id]} review />
              <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md, flexWrap: 'wrap' }}>
                <GlassButton title="ЖИ түсіндірмесі" icon={Sparkles} variant="secondary" size="sm" onPress={() => setExplain(q)} />
                {!m.resolved ? <GlassButton title="Түсіндім" icon={CheckCheck} variant="ghost" size="sm" onPress={() => resolve(m.id)} /> : null}
              </View>
            </GlassCard>
          );
        })}
      </View>
      {!list.length ? (
        tab === 'open' ? (
          <EmptyState icon={CheckCheck} title="Түзетілмеген қате жоқ" message="Керемет! Жаңа тест тапсырып, біліміңізді тексеріңіз." />
        ) : (
          <Notice text="Әзірге түзетілген қате жоқ." />
        )
      ) : null}
      <AIExplainSheet
        question={explain}
        response={explain ? attempts.find((a) => a.id === mine.find((m) => m.questionId === explain.id)?.attemptId)?.responses[explain.id] : undefined}
        onClose={() => setExplain(null)}
      />
    </Screen>
  );
}
