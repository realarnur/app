import { AlertTriangle } from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';
import { useAdminWide } from '@/components/admin/AdminShell';
import { BarList, ChartCard, ColumnChart } from '@/components/charts/charts';
import { GlassCard } from '@/components/glass';
import { Grid } from '@/components/ui/Grid';
import { ListRow, Notice, SectionHeader } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { useNow } from '@/hooks/useNow';
import { usePlatformStats } from '@/hooks/usePlatform';
import { moduleAverages } from '@/hooks/useTeacher';
import { useCommunity, useContent } from '@/store';
import { colors, spacing } from '@/theme/tokens';

export default function AdminAnalytics() {
  const wide = useAdminWide();
  const now = useNow();
  const s = usePlatformStats(now);
  const groups = useCommunity((st) => st.groups);
  const modules = useContent((st) => st.modules);
  const modAvg = moduleAverages(s.rows, modules.map((m) => m.id)).filter((m) => m.percent !== null);
  const groupRows = groups.map((g) => {
    const list = s.rows.filter((r) => r.groupId === g.id);
    const withAvg = list.filter((r) => r.avgPercent !== null);
    return {
      key: g.id,
      label: g.name,
      avg: withAvg.length ? Math.round(withAvg.reduce((a, r) => a + (r.avgPercent ?? 0), 0) / withAvg.length) : null,
      completion: list.length ? Math.round(list.reduce((a, r) => a + r.completionPct, 0) / list.length) : 0,
      n: list.length,
    };
  });
  const completionBuckets = [0, 25, 50, 75].map((from) => ({
    key: `${from}`,
    label: `${from}–${from === 75 ? 100 : from + 24}%`,
    value: s.rows.filter((r) => r.completionPct >= from && (from === 75 ? r.completionPct <= 100 : r.completionPct < from + 25)).length,
  }));

  return (
    <Screen title="Талдау" subtitle={`${s.rows.length} оқушы · ${s.attempts} тест нәтижесі`} back={!wide} width="wide">
      <Grid columns={wide ? 2 : 1}>
        <ChartCard title="Тест нәтижелерінің таралуы" caption="Барлық тапсырылған тест саны, пайыз аралығы бойынша" table={s.buckets.map((b) => [b.label, `${b.count}`])}>
          <ColumnChart accessibilityLabel="Тест нәтижелерінің таралуы" data={s.buckets.map((b) => ({ key: b.label, label: b.label, value: b.count }))} />
        </ChartCard>
        <ChartCard title="Курсты аяқтау деңгейі" caption="Оқушылар саны" table={completionBuckets.map((b) => [b.label, `${b.value}`])}>
          <ColumnChart accessibilityLabel="Курсты аяқтау деңгейі бойынша оқушылар" data={completionBuckets} />
        </ChartCard>
        <ChartCard title="Топтардың орташа нәтижесі" caption="Барлық тест, %" table={groupRows.map((g) => [g.label, `${g.avg === null ? '—' : `${g.avg}%`} · аяқтау ${g.completion}%`])}>
          <BarList rows={groupRows.map((g) => ({ key: g.key, label: g.label, value: g.avg ?? 0, empty: g.avg === null, note: `${g.n} оқушы · аяқтау ${g.completion}%` }))} />
        </ChartCard>
        <ChartCard title="Модульдер бойынша нәтиже" caption="Әлсіз тақырыптар жоғарыда" table={modAvg.map((m) => [modules.find((x) => x.id === m.moduleId)?.title ?? '', `${m.percent}%`])}>
          <BarList rows={[...modAvg].sort((a, b) => (a.percent ?? 0) - (b.percent ?? 0)).map((m) => ({ key: m.moduleId, label: modules.find((x) => x.id === m.moduleId)?.title ?? '', value: m.percent ?? 0, note: `${m.n} тест` }))} />
        </ChartCard>
      </Grid>
      <SectionHeader title="Жиі қателесетін сұрақтар" />
      <GlassCard padding={spacing.sm}>
        {s.hardest.length ? (
          s.hardest.map((h) => <ListRow key={h.question.id} title={h.question.prompt} subtitle={`${h.n} рет қате жауап`} icon={AlertTriangle} iconColor={colors.warning} />)
        ) : (
          <ListRow title="Әзірге дерек жоқ" icon={AlertTriangle} />
        )}
      </GlassCard>
      <View style={{ height: spacing.md }} />
      <Notice tone="muted" text="Қате жауаптар статистикасы тек осы құрылғыда тапсырылған тесттерден есептеледі. Демо-оқушылардың синтетикалық статистикасы тек нәтиже пайызын қамтиды." />
    </Screen>
  );
}
