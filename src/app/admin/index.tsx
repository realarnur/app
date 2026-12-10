import { router } from 'expo-router';
import { Activity, BookOpen, FileQuestion, GraduationCap, ListChecks, Users, UsersRound } from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';
import { ADMIN_NAV } from '@/components/admin/AdminNav';
import { useAdminWide } from '@/components/admin/AdminShell';
import { ChartCard, ColumnChart, LineChart } from '@/components/charts/charts';
import { GlassCard } from '@/components/glass';
import { Grid } from '@/components/ui/Grid';
import { DemoBadge, Notice, SectionHeader, StatTile } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { formatDate } from '@/domain/time';
import { useNow } from '@/hooks/useNow';
import { usePlatformStats } from '@/hooks/usePlatform';
import { useCurrentUser } from '@/store';
import { colors, spacing } from '@/theme/tokens';

export default function AdminHome() {
  const wide = useAdminWide();
  const user = useCurrentUser();
  const now = useNow();
  const s = usePlatformStats(now);

  return (
    <Screen title="Басқару тақтасы" subtitle={`Сәлем, ${user?.displayName ?? ''} · ${formatDate(now, true)}`} back={false} width="wide" headerRight={<DemoBadge label="Прототип" />}>
      {!wide ? (
        <>
          <Grid columns={2} gap={spacing.sm}>
            {ADMIN_NAV.slice(1).map((n) => (
              <GlassCard key={n.href} padding={spacing.md} onPress={() => router.push(n.href as never)} accessibilityLabel={n.title}>
                <n.icon size={20} color={colors.lavender} />
                <Text variant="caption" weight="700" style={{ marginTop: spacing.sm }}>
                  {n.title}
                </Text>
              </GlassCard>
            ))}
          </Grid>
          <SectionHeader title="Көрсеткіштер" />
        </>
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>
        <StatTile label="Оқушылар" value={`${s.byRole.student}`} hint={`${s.active7} осы аптада белсенді`} icon={GraduationCap} />
        <StatTile label="Мұғалімдер" value={`${s.byRole.teacher}`} hint={`${s.groups} топ`} icon={UsersRound} />
        <StatTile label="Сабақтар" value={`${s.lessonsPublished}/${s.lessonsTotal}`} hint={`${s.lessonsFull} толық әзірленген`} icon={BookOpen} />
        <StatTile label="Сұрақтар банкі" value={`${s.questions}`} hint={`${s.tests} тест`} icon={FileQuestion} />
        <StatTile label="Тапсырылған тест" value={`${s.attempts}`} hint={s.avg !== null ? `орташа ${s.avg}%` : undefined} icon={ListChecks} />
        <StatTile label="Әкімшілер" value={`${s.byRole.admin}`} icon={Users} />
      </View>
      <Grid style={{ marginTop: spacing.lg }} columns={wide ? 2 : 1}>
        <ChartCard title="Белсенді оқушылар" caption="Соңғы 14 күн, күніне" table={s.activeByDay.map((d) => [formatDate(d.day), `${d.students}`])}>
          <ColumnChart accessibilityLabel="Соңғы 14 күндегі белсенді оқушылар" data={s.activeByDay.map((d, i) => ({ key: d.day, label: i % 2 ? '' : formatDate(d.day).split(' ')[0], value: d.students }))} emphasis={s.activeByDay.length - 1} />
        </ChartCard>
        <ChartCard title="Тапсырылған тесттер" caption="Соңғы 14 күн" table={s.activeByDay.map((d) => [formatDate(d.day), `${d.tests}`])}>
          <LineChart accessibilityLabel="Соңғы 14 күндегі тесттер саны" max={Math.max(4, ...s.activeByDay.map((d) => d.tests))} format={(v) => `${Math.round(v)}`} data={s.activeByDay.map((d, i) => ({ key: d.day, label: i % 2 ? '' : formatDate(d.day).split(' ')[0], value: d.tests }))} />
        </ChartCard>
      </Grid>
      <Notice
        icon={Activity}
        style={{ marginTop: spacing.lg }}
        tone="muted"
        text="Көрсеткіштер құрылғыдағы нақты әрекеттер мен демо-оқушылардың синтетикалық белсенділігінен есептеледі. Өндірістік нұсқада деректер сервердегі аналитикадан алынады."
      />
    </Screen>
  );
}
