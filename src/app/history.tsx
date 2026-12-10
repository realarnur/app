import { router } from 'expo-router';
import { History as HistoryIcon } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { ChartCard, LineChart } from '@/components/charts/charts';
import { GlassCard, GlassSegmentedControl } from '@/components/glass';
import { Chip, Divider, EmptyState, ListRow } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { formatDate, formatDateTime, formatDuration } from '@/domain/time';
import { testKindLabel } from '@/services/testing';
import { useCurrentUserId, useUserAttempts } from '@/store';
import { spacing } from '@/theme/tokens';
import type { TestKind } from '@/types/models';

type Filter = 'all' | 'lesson' | 'unt' | 'other';

export default function HistoryScreen() {
  const userId = useCurrentUserId();
  const attempts = useUserAttempts(userId);
  const [filter, setFilter] = useState<Filter>('all');
  const list = useMemo(() => {
    const match = (k: TestKind) => (filter === 'all' ? true : filter === 'lesson' ? k === 'lesson' || k === 'module' : filter === 'unt' ? k === 'unt' : !['lesson', 'module', 'unt'].includes(k));
    return attempts.filter((a) => match(a.kind)).slice().reverse();
  }, [attempts, filter]);
  const chartData = list
    .slice(0, 12)
    .reverse()
    .map((a) => ({ key: a.id, label: formatDate(a.finishedAt).split(' ')[0], value: a.percent, detail: `${a.title} · ${formatDate(a.finishedAt)}` }));

  return (
    <Screen title="Тест тарихы" subtitle={`${attempts.length} талпыныс`}>
      <GlassSegmentedControl<Filter>
        segments={[
          { key: 'all', label: 'Барлығы' },
          { key: 'lesson', label: 'Сабақ/модуль' },
          { key: 'unt', label: 'ҰБТ' },
          { key: 'other', label: 'Басқа' },
        ]}
        value={filter}
        onChange={setFilter}
        style={{ marginBottom: spacing.lg }}
      />
      {chartData.length >= 2 ? (
        <ChartCard title="Нәтижелер динамикасы" caption="Соңғы 12 талпыныс, % (сүзгі бойынша)" table={chartData.map((d) => [d.detail ?? d.label, `${d.value}%`])} style={{ marginBottom: spacing.lg }}>
          <LineChart data={chartData} reference={{ value: 80, label: '80%' }} accessibilityLabel="Тест нәтижелерінің динамикасы" />
        </ChartCard>
      ) : null}
      {list.length ? (
        <GlassCard padding={spacing.sm}>
          {list.map((a, i) => (
            <View key={a.id}>
              {i ? <Divider inset={spacing.sm} /> : null}
              <ListRow
                title={a.title}
                subtitle={`${testKindLabel[a.kind]} · ${formatDateTime(a.finishedAt)} · ${formatDuration(a.durationSec)}`}
                right={<Chip label={`${a.percent}%`} tone={a.passed ? 'success' : 'error'} size="sm" />}
                onPress={() => router.push(`/quiz/result/${a.id}`)}
                style={{ paddingHorizontal: spacing.sm }}
              />
            </View>
          ))}
        </GlassCard>
      ) : (
        <EmptyState icon={HistoryIcon} title="Тарих бос" message="Бұл сүзгі бойынша тест тапсырылмаған." />
      )}
    </Screen>
  );
}
