import { useLocalSearchParams } from 'expo-router';
import { ListChecks, Sparkles } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { AIExplainSheet } from '@/components/ai/AIExplainSheet';
import { GlassButton, GlassCard, GlassSegmentedControl } from '@/components/glass';
import { QuestionView } from '@/components/quiz/QuestionView';
import { Chip, EmptyState } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { useContent, useLearning } from '@/store';
import { spacing } from '@/theme/tokens';
import type { Question } from '@/types/models';

type Filter = 'all' | 'wrong' | 'right';

export default function ReviewScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const attempt = useLearning((s) => s.attempts.find((a) => a.id === id));
  const questions = useContent((s) => s.questions);
  const [filter, setFilter] = useState<Filter>('all');
  const [explain, setExplain] = useState<Question | null>(null);

  const rows = useMemo(() => {
    if (!attempt) return [];
    return attempt.questionIds
      .map((qid, i) => ({ q: questions[qid], r: attempt.results.find((x) => x.questionId === qid), i }))
      .filter((x) => !!x.q)
      .filter((x) => (filter === 'all' ? true : filter === 'wrong' ? !x.r?.correct : !!x.r?.correct));
  }, [attempt, questions, filter]);

  if (!attempt) {
    return (
      <Screen title="Талдау">
        <EmptyState icon={ListChecks} title="Талпыныс табылмады" />
      </Screen>
    );
  }

  return (
    <Screen title="Жауаптарды талдау" subtitle={attempt.title}>
      <GlassSegmentedControl<Filter>
        segments={[
          { key: 'all', label: `Барлығы (${attempt.questionIds.length})` },
          { key: 'wrong', label: `Қателер (${attempt.incorrectCount + attempt.unansweredCount})` },
          { key: 'right', label: `Дұрыс (${attempt.correctCount})` },
        ]}
        value={filter}
        onChange={setFilter}
        style={{ marginBottom: spacing.lg }}
      />
      <View style={{ gap: spacing.lg }}>
        {rows.map(({ q, r, i }) => (
          <GlassCard key={q.id} variant="solid" padding={spacing.xl}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md, gap: spacing.sm }}>
              <Text variant="callout" weight="700" style={{ flex: 1 }}>
                {i + 1}-сұрақ
              </Text>
              <Chip label={r?.correct ? 'Дұрыс' : r?.answered ? 'Қате' : 'Жауапсыз'} tone={r?.correct ? 'success' : r?.answered ? 'error' : 'muted'} size="sm" />
            </View>
            <QuestionView question={q} order={attempt.optionOrder[q.id]} response={attempt.responses[q.id]} review />
            {!r?.correct ? <GlassButton title="ЖИ түсіндірмесі" icon={Sparkles} variant="secondary" size="sm" style={{ marginTop: spacing.md }} onPress={() => setExplain(q)} /> : null}
          </GlassCard>
        ))}
      </View>
      {!rows.length ? <EmptyState icon={ListChecks} title="Бұл сүзгі бойынша сұрақ жоқ" /> : null}
      <AIExplainSheet question={explain} response={explain ? attempt.responses[explain.id] : undefined} onClose={() => setExplain(null)} />
    </Screen>
  );
}
