import { router } from 'expo-router';
import { BookCheck, ChevronRight, Clock3, Flame, ListChecks, Sparkles, Target, TrendingDown, TrendingUp } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { BarList, ChartCard, ColumnChart, LineChart } from '@/components/charts/charts';
import { GlassCard, GlassSegmentedControl, ProgressRing } from '@/components/glass';
import { Chip, EmptyState, Notice, SectionHeader, StatTile } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import {
  activitySeries,
  attemptsInPeriod,
  averagePercent,
  consistency,
  performanceByModule,
  periodStart,
  scoreTrend,
  strongWeak,
  totalStudyMinutes,
  untTargetProgress,
  type AnalyticsPeriod,
} from '@/domain/analytics';
import { dayKey, formatDate, WEEKDAYS_SHORT_KK, toAlmaty } from '@/domain/time';
import { useNow } from '@/hooks/useNow';
import { activeDaysFrom, useActivity, useStudentSummary } from '@/hooks/useStudent';
import { useContent, useCurrentUserId, useStudentProfile, useUserAttempts } from '@/store';
import { colors, layout, spacing } from '@/theme/tokens';

export default function Analytics() {
  const userId = useCurrentUserId();
  const now = useNow(60_000);
  const today = dayKey(now);
  const [period, setPeriod] = useState<AnalyticsPeriod>('month');
  const attemptsAll = useUserAttempts(userId);
  const log = useActivity(userId);
  const modules = useContent((s) => s.modules);
  const profile = useStudentProfile(userId);
  const summary = useStudentSummary(userId, now);
  const { width } = useWindowDimensions();
  const wide = width >= layout.desktopBreakpoint;

  const attempts = useMemo(() => attemptsInPeriod(attemptsAll, period, today), [attemptsAll, period, today]);
  const avg = averagePercent(attempts);
  const trend = scoreTrend(attempts);
  const perf = useMemo(() => performanceByModule(attempts, modules), [attempts, modules]);
  const { strong, weak } = strongWeak(perf);
  const minutes = totalStudyMinutes(log, periodStart(period, today), today);
  const cons = Math.round(consistency(activeDaysFrom(log), today) * 100);
  const target = untTargetProgress(averagePercent(attemptsAll.slice(-8)), profile?.targetScore ?? 15);
  const days = period === 'week' ? 7 : 30;
  const series = activitySeries(log, today, days);
  const actData = series.map((d) => {
    const p = toAlmaty(Date.parse(d.day + 'T12:00:00Z'));
    return { key: d.day, label: period === 'week' ? WEEKDAYS_SHORT_KK[p.weekday] : String(p.day), value: d.minutes, detail: formatDate(Date.parse(d.day + 'T12:00:00Z')) };
  });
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

  const charts = (
    <>
      <ChartCard title="Тест нәтижелерінің динамикасы" caption="Әр талпыныстың пайызы · сары сызық — 80% шегі" table={lineData.map((d) => [d.detail ?? d.label, `${d.value}%`])}>
        {lineData.length >= 2 ? (
          <LineChart data={lineData} reference={{ value: 80, label: '80%' }} accessibilityLabel={`Нәтижелер динамикасы, соңғы ${lineData.length} талпыныс`} />
        ) : (
          <Text variant="callout" tone="secondary">
            Динамиканы көру үшін кемінде 2 тест тапсырыңыз.
          </Text>
        )}
      </ChartCard>
      <ChartCard title="Оқу белсенділігі" caption={`Күніне минут · соңғы ${days} күн`} style={{ marginTop: spacing.md }} table={actData.map((d) => [d.detail ?? d.label, `${d.value} мин`])}>
        <ColumnChart data={actData} emphasis={actData.length - 1} format={(v) => `${Math.round(v)}`} accessibilityLabel={`Соңғы ${days} күндегі оқу минуттары`} />
      </ChartCard>
    </>
  );

  const topics = (
    <>
      <ChartCard title="Модульдер бойынша нәтиже" caption="Дұрыс жауап үлесі · әлсізден күштіге" table={perfRows.map((r) => [r.label, `${Math.round(r.value)}% (${r.note})`])} style={{ marginTop: wide ? 0 : spacing.md }}>
        {perfRows.length ? <BarList rows={perfRows} onPressRow={(k) => router.push(`/module/${k}`)} /> : <Text variant="callout" tone="secondary">Бұл кезеңде деректер жоқ.</Text>}
      </ChartCard>
      <GlassCard variant="glass" style={{ marginTop: spacing.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.lg }}>
          <ProgressRing value={target.ratio} size={92} stroke={9} label={`${target.projected}`} sublabel={`/ ${profile?.targetScore ?? 15}`} />
          <View style={{ flex: 1 }}>
            <Text variant="h3">ҰБТ мақсатына жақындау</Text>
            <Text variant="caption" tone="secondary" style={{ marginTop: 4 }}>
              Соңғы 8 тест бойынша болжамды балл: {target.projected}/20. Мақсат: {profile?.targetScore ?? 15}. Демо есеп, ресми болжам емес.
            </Text>
          </View>
        </View>
      </GlassCard>
      <GlassCard style={{ marginTop: spacing.md }} onPress={() => router.push('/ai')} accessibilityLabel="ЖИ деңгей талдауын ашу">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <Sparkles size={22} color={colors.lavender} />
          <View style={{ flex: 1 }}>
            <Text variant="callout" weight="700">
              ЖИ деңгей талдауы
            </Text>
            <Text variant="caption" tone="secondary">
              Жеке ұсыныстар мен оқу жоспары (симуляция)
            </Text>
          </View>
          <ChevronRight size={20} color={colors.textSecondary} />
        </View>
      </GlassCard>
    </>
  );

  return (
    <Screen title="Талдау" subtitle="Нақты тест және белсенділік деректері негізінде" back={false} tabBarSpace width={wide ? 'wide' : 'reading'}>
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
            <StatTile icon={Target} label="Орташа нәтиже" value={avg == null ? '—' : `${avg}%`} hint={trend ? `${trend > 0 ? '+' : ''}${trend} п.п./тест` : 'тұрақты'} />
            <StatTile icon={ListChecks} label="Тапсырылған тест" value={String(attempts.length)} hint={`${attempts.filter((a) => a.passed).length} өтті`} color={colors.success} />
            <StatTile
              icon={Clock3}
              label="Оқу уақыты"
              value={minutes >= 60 ? `${(minutes / 60).toFixed(1).replace('.', ',')} сағ` : `${minutes} мин`}
              hint={`кезең ішінде · ${minutes} мин`}
              color="#7DD3FC"
            />
            <StatTile icon={BookCheck} label="Аяқталған сабақ" value={`${summary.completed}`} hint={`${summary.totalLessons} ішінен`} color={colors.lavender} />
            <StatTile icon={Flame} label="Тұрақтылық" value={`${cons}%`} hint="соңғы 14 күн" color={colors.warning} />
          </View>
          {trend !== 0 ? (
            <Notice
              style={{ marginTop: spacing.md }}
              icon={trend > 0 ? TrendingUp : TrendingDown}
              tone={trend > 0 ? 'success' : 'warning'}
              text={trend > 0 ? 'Нәтижелеріңіз жақсарып келеді — осы қарқынды сақтаңыз.' : 'Соңғы тесттерде нәтиже төмендеді. Әлсіз модульдерді қайталап, қатемен жұмыс жасаңыз.'}
            />
          ) : null}
          <SectionHeader title="Диаграммалар" />
          {wide ? (
            <View style={{ flexDirection: 'row', gap: spacing.lg, alignItems: 'flex-start' }}>
              <View style={{ flex: 1 }}>{charts}</View>
              <View style={{ flex: 1 }}>{topics}</View>
            </View>
          ) : (
            <>
              {charts}
              {topics}
            </>
          )}
          {weak.length ? (
            <>
              <SectionHeader title="Ұсынылатын қайталау" />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
                {weak.map((w) => (
                  <Chip key={w.moduleId} label={`${w.order}. ${w.title}`} tone="warning" onPress={() => router.push(`/module/${w.moduleId}`)} />
                ))}
              </View>
            </>
          ) : null}
        </>
      )}
    </Screen>
  );
}
