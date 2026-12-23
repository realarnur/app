import { router } from 'expo-router';
import { RefreshCcw } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { View } from 'react-native';
import { BarList, ChartCard, LineChart } from '@/components/charts/charts';
import { GlassButton, ProgressRing } from '@/components/glass';
import { HeroCard } from '@/components/ui/HeroCard';
import { Chip, SectionHeader } from '@/components/ui/primitives';
import { RowGroup } from '@/components/ui/RowGroup';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { averagePercent, performanceByModule, projectedUntPoints, strongWeak } from '@/domain/analytics';
import { formatDate, relativeTime } from '@/domain/time';
import { useNow } from '@/hooks/useNow';
import { startTopic, startUnt, testKindLabel } from '@/services/testing';
import { useContent, useCurrentUserId, useUserAttempts } from '@/store';
import { colors, spacing } from '@/theme/tokens';

/** Results tab: how ready am I, what is weak, and what I did last. */
export default function Results() {
  const userId = useCurrentUserId();
  const now = useNow(60_000);
  const attempts = useUserAttempts(userId);
  const modules = useContent((s) => s.modules);

  const perf = useMemo(() => performanceByModule(attempts, modules), [attempts, modules]);
  const weakest = strongWeak(perf).weak[0];
  const lastEight = attempts.slice(-8);
  const projected = projectedUntPoints(averagePercent(lastEight));
  const trend = attempts.slice(-14).map((a) => ({ key: a.id, label: formatDate(a.finishedAt).split(' ')[0], value: a.percent, detail: `${a.title} · ${formatDate(a.finishedAt)}` }));
  const topics = perf
    .filter((p) => p.total > 0)
    .sort((a, b) => (a.percent ?? 0) - (b.percent ?? 0))
    .map((p) => ({ key: p.moduleId, label: `${p.order}. ${p.title}`, value: p.percent ?? 0, note: `${p.correct}/${p.total} дұрыс` }));

  if (!attempts.length) {
    return (
      <Screen title="Нәтиже" back={false} tabBarSpace>
        <HeroCard
          eyebrow="Болжамды ҰБТ балы"
          title="Алдымен бір тест тапсырыңыз"
          meta="Содан кейін мұнда болжамды балыңыз бен әлсіз тақырыптарыңыз көрінеді."
          action={{ label: 'Сынақ тестін бастау', onPress: startUnt, testID: 'results-start', exam: true }}
        />
      </Screen>
    );
  }

  return (
    <Screen title="Нәтиже" back={false} tabBarSpace>
      <HeroCard
        eyebrow="Болжамды ҰБТ балы"
        title={`${projected} / 20`}
        meta={`Соңғы ${lastEight.length} тест бойынша. Демо есеп, ресми болжам емес.`}
        aside={
          <ProgressRing value={projected / 20} size={76} stroke={8} color={colors.sun} trackColor={colors.heroTrack} accessibilityLabel="Болжамды балл">
            <Text variant="callout" weight="700" color={colors.onHero}>
              {Math.round((projected / 20) * 100)}%
            </Text>
          </ProgressRing>
        }
      />

      <ChartCard title="Тақырыптар" caption="Әлсізден күштіге қарай" table={topics.map((r) => [r.label, `${Math.round(r.value)}% (${r.note})`])} style={{ marginTop: spacing.md }}>
        <BarList rows={topics} onPressRow={(k) => router.push(`/module/${k}`)} />
        {weakest ? (
          <GlassButton title="Әлсіз тақырыпты қайталау" icon={RefreshCcw} full style={{ marginTop: spacing.lg }} onPress={() => startTopic(weakest.moduleId)} testID="results-practice" />
        ) : null}
      </ChartCard>

      {trend.length >= 2 ? (
        <ChartCard title="Динамика" caption="Әр тесттің пайызы · сызық — 80% шегі" table={trend.map((d) => [d.detail, `${d.value}%`])} style={{ marginTop: spacing.md }}>
          <LineChart data={trend} reference={{ value: 80, label: '80%' }} accessibilityLabel={`Нәтижелер динамикасы, соңғы ${trend.length} тест`} />
        </ChartCard>
      ) : null}

      <View>
        <SectionHeader title="Соңғы тесттер" action="Барлығы" onAction={() => router.push('/history')} />
        <RowGroup
          inset={0}
          rows={attempts
            .slice(-3)
            .reverse()
            .map((a) => ({
              key: a.id,
              title: a.title,
              subtitle: `${testKindLabel[a.kind]} · ${relativeTime(a.finishedAt, now)}`,
              right: <Chip label={`${a.percent}%`} tone={a.passed ? 'success' : 'error'} size="sm" />,
              onPress: () => router.push(`/quiz/result/${a.id}`),
            }))}
        />
      </View>
    </Screen>
  );
}
