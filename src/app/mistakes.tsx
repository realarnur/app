import { CheckCheck, PlayCircle, RefreshCcw } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { GlassButton, GlassCard, GlassSegmentedControl } from '@/components/glass';
import { QuestionView } from '@/components/quiz/QuestionView';
import { Chip, EmptyState, Notice } from '@/components/ui/primitives';
import { MotionItem } from '@/components/ui/MotionItem';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { relativeTime } from '@/domain/time';
import { useNow } from '@/hooks/useNow';
import { startMistakes } from '@/services/testing';
import { useContent, useCurrentUserId, useLearning } from '@/store';
import { sectionTones, spacing } from '@/theme/tokens';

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

  const mine = useMemo(() => mistakes.filter((m) => m.userId === userId && questions[m.questionId]), [mistakes, userId, questions]);
  const openIds = new Set(mine.filter((m) => !m.resolved).map((m) => questions[m.questionId].moduleId));
  const openModules = modules.filter((m) => openIds.has(m.id));
  // The chosen module may run out of mistakes, and its chip goes with them.
  const activeModule = openModules.some((m) => m.id === moduleFilter) ? moduleFilter : null;
  const list = mine
    .filter((m) => (tab === 'open' ? !m.resolved : m.resolved))
    .filter((m) => tab !== 'open' || !activeModule || questions[m.questionId].moduleId === activeModule)
    .sort((a, b) => b.timesWrong - a.timesWrong);
  const openCount = mine.filter((m) => !m.resolved).length;

  return (
    <Screen title="Қатемен жұмыс">
      <GlassCard variant="glass" style={{ marginBottom: spacing.lg }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <RefreshCcw size={24} color={sectionTones.tests.accentStrong} />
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
      {openModules.length > 1 && tab === 'open' ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md }}>
          <Chip label="Барлық модуль" selected={!activeModule} onPress={() => setModuleFilter(null)} />
          {openModules.map((m) => (
            <Chip key={m.id} label={`${m.order}. ${m.title}`} selected={activeModule === m.id} onPress={() => setModuleFilter(m.id)} />
          ))}
        </View>
      ) : null}
      <View style={{ gap: spacing.lg }}>
        {list.map((m) => {
          const q = questions[m.questionId];
          if (!q) return null;
          const att = attempts.find((a) => a.id === m.attemptId);
          return (
            <MotionItem key={m.id}>
              <GlassCard variant="solid" padding={spacing.xl}>
                <View style={{ flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md, flexWrap: 'wrap' }}>
                  <Chip label={`${m.timesWrong} рет қате`} tone="error" size="sm" />
                  <Chip label={relativeTime(m.createdAt, now)} tone="muted" size="sm" />
                  {m.resolved ? <Chip label="Түзетілді" tone="success" size="sm" /> : null}
                </View>
                <QuestionView question={q} order={att?.optionOrder[q.id]} response={att?.responses[q.id]} review />
                <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md, flexWrap: 'wrap' }}>
                  {!m.resolved ? <GlassButton title="Түсіндім" icon={CheckCheck} variant="ghost" size="sm" onPress={() => resolve(m.id)} /> : null}
                </View>
              </GlassCard>
            </MotionItem>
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
    </Screen>
  );
}
