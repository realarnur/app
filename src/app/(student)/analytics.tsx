import { router } from 'expo-router';
import { Clock3, Flame, ListChecks, Target, Trophy } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { BarList, ChartCard, LineChart } from '@/components/charts/charts';
import { GlassCard, GlassSegmentedControl, ProgressRing } from '@/components/glass';
import { Chip, Divider, EmptyState, ListRow, StatTile } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import {
  attemptsInPeriod,
  averagePercent,
  performanceByModule,
  periodStart,
  strongWeak,
  totalStudyMinutes,
  projectedUntPoints,
  type AnalyticsPeriod,
} from '@/domain/analytics';
import { dayKey, formatDate } from '@/domain/time';
import { useNow } from '@/hooks/useNow';
import { useActivity, useStudentSummary } from '@/hooks/useStudent';
import { useContent, useCurrentUserId, useUserAttempts } from '@/store';
import { layout, spacing } from '@/theme/tokens';

export default function Analytics() {
  const userId = useCurrentUserId();
  const now = useNow(60_000);
  const today = dayKey(now);
  const [period, setPeriod] = useState<AnalyticsPeriod>('month');
  const attemptsAll = useUserAttempts(userId);
  const log = useActivity(userId);
  const modules = useContent((s) => s.modules);
  const summary = useStudentSummary(userId, now);
  const { width } = useWindowDimensions();
  const wide = width >= layout.desktopBreakpoint;

  const attempts = useMemo(() => attemptsInPeriod(attemptsAll, period, today), [attemptsAll, period, today]);
  const avg = averagePercent(attempts);
  const perf = useMemo(() => performanceByModule(attempts, modules), [attempts, modules]);
  const { strong, weak } = strongWeak(perf);
  const minutes = totalStudyMinutes(log, periodStart(period, today), today);
  const projected = projectedUntPoints(averagePercent(attemptsAll.slice(-8)));
  const lineData = attempts.slice(-14).map((a) => ({ key: a.id, label: formatDate(a.finishedAt).split(' ')[0], value: a.percent, detail: `${a.title} · ${formatDate(a.finishedAt)}` }));
  const perfRows = perf
    .filter((p) => p.total > 0)
    .sort((a, b) => (a.percent ?? 0) - (b.percent ?? 0))
    .map((p) => ({
      key: p.moduleId,
      label: `${p.order}. ${p.title}`,
      value: p.percent ?? 0,
      note: `${p.correct}/${p.total} дұрыс`,
      flag: weak.some((w) => w.moduleId === p.moduleId) ? <Chip label="Әлсіз" tone="warning" size="sm" /> : strong.some((s) => s.moduleId === p.moduleId) ? <Chip label="Күшті" tone="success" size="sm" /> : undefined,
    }));

  const scoreChart = (
    <ChartCard title="Тест нәтижелері" caption="Әр талпыныстың пайызы · сызық — 80% шегі" table={lineData.map((d) => [d.detail ?? d.label, `${d.value}%`])}>
      {lineData.length >= 2 ? (
        <LineChart data={lineData} reference={{ value: 80, label: '80%' }} accessibilityLabel={`Нәтижелер динамикасы, соңғы ${lineData.length} талпыныс`} />
      ) : (
        <Text variant="callout" tone="secondary">
          Динамиканы көру үшін кемінде 2 тест тапсырыңыз.
        </Text>
      )}
    </ChartCard>
  );

  const topics = (
    <>
      <ChartCard title="Модульдер бойынша" caption="Дұрыс жауап үлесі" table={perfRows.map((r) => [r.label, `${Math.round(r.value)}% (${r.note})`])} style={{ marginTop: wide ? 0 : spacing.md }}>
        {perfRows.length ? <BarList rows={perfRows} onPressRow={(k) => router.push(`/module/${k}`)} /> : <Text variant="callout" tone="secondary">Бұл кезеңде деректер жоқ.</Text>}
      </ChartCard>
      <GlassCard variant="glass" style={{ marginTop: spacing.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.lg }}>
          <ProgressRing value={projected / 20} size={80} stroke={8} label={`${projected}`} sublabel="/ 20" />
          <View style={{ flex: 1 }}>
            <Text variant="h3">Болжамды ҰБТ балы</Text>
            <Text variant="caption" tone="secondary" style={{ marginTop: 4 }}>
              Соңғы 8 тест бойынша. Демо есеп, ресми болжам емес.
            </Text>
          </View>
        </View>
      </GlassCard>
    </>
  );

  return (
    <Screen title="Талдау" back={false} tabBarSpace width={wide ? 'wide' : 'reading'}>
      <GlassSegmentedControl<AnalyticsPeriod>
        segments={[
          { key: 'week', label: 'Апта' },
          { key: 'month', label: 'Ай' },
          { key: 'all', label: 'Барлығы' },
        ]}
        value={period}
        onChange={setPeriod}
        style={{ marginBottom: spacing.lg }}
        accessibilityLabel="Кезең"
      />
      {!attemptsAll.length && !log.length ? (
        <EmptyState icon={ListChecks} title="Деректер әлі жоқ" message="Сабақ оқып, тест тапсырған сайын мұнда талдау пайда болады." />
      ) : (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>
            <StatTile icon={Target} label="Орташа нәтиже" value={avg == null ? '—' : `${avg}%`} hint={`${attempts.length} тест`} />
            <StatTile icon={Clock3} label="Оқу уақыты" value={minutes >= 60 ? `${(minutes / 60).toFixed(1).replace('.', ',')} сағ` : `${minutes} мин`} color="#7DD3FC" />
          </View>
          <View style={{ height: spacing.lg }} />
          {wide ? (
            <View style={{ flexDirection: 'row', gap: spacing.lg, alignItems: 'flex-start' }}>
              <View style={{ flex: 1 }}>{scoreChart}</View>
              <View style={{ flex: 1 }}>{topics}</View>
            </View>
          ) : (
            <>
              {scoreChart}
              {topics}
            </>
          )}
        </>
      )}
      <GlassCard padding={spacing.sm} style={{ marginTop: spacing.lg }}>
        <ListRow icon={Trophy} title="Рейтинг" onPress={() => router.push('/ranking')} style={{ paddingHorizontal: spacing.sm }} testID="analytics-ranking" />
        <Divider inset={56} />
        <ListRow icon={Flame} title="Оқу сериясы" subtitle={`${summary.streak} күн`} onPress={() => router.push('/streak')} style={{ paddingHorizontal: spacing.sm }} testID="analytics-streak" />
      </GlassCard>
    </Screen>
  );
}
