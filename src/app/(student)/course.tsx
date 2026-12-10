import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { ModuleCard } from '@/components/course/CourseBits';
import { GlassCard, GlassSearchBar, GlassSegmentedControl, ProgressRing } from '@/components/glass';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { isModuleLocked, moduleCompletion } from '@/domain/unlocking';
import { useNow } from '@/hooks/useNow';
import { useStudentSummary } from '@/hooks/useStudent';
import { useContent, useCurrentUserId, useUserProgress } from '@/store';
import { spacing } from '@/theme/tokens';

type Filter = 'all' | 'active' | 'done';

export default function Course() {
  const userId = useCurrentUserId();
  const now = useNow();
  const course = useContent((s) => s.course);
  const modules = useContent((s) => s.modules);
  const progress = useUserProgress(userId);
  const summary = useStudentSummary(userId, now);
  const [filter, setFilter] = useState<Filter>('all');
  const { width } = useWindowDimensions();
  const cols = width >= 1024 ? 3 : width >= 640 ? 2 : 1;

  const list = useMemo(
    () =>
      modules
        .filter((m) => m.published)
        .map((m) => ({ m, completion: moduleCompletion(m, progress), locked: isModuleLocked(m, summary.access) }))
        .filter(({ completion, locked }) => (filter === 'all' ? true : filter === 'done' ? completion === 100 : completion < 100 && !locked)),
    [modules, progress, summary.access, filter],
  );

  return (
    <Screen title="Курс" subtitle={course.title} back={false} tabBarSpace width={cols > 1 ? 'wide' : 'reading'}>
      <GlassSearchBar value="" onChangeText={() => undefined} onPressFake={() => router.push('/search')} style={{ marginBottom: spacing.lg }} />
      <GlassCard variant="glass" style={{ marginBottom: spacing.lg }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.lg }}>
          <ProgressRing value={summary.completionPct / 100} size={76} stroke={8} label={`${summary.completionPct}%`} />
          <View style={{ flex: 1 }}>
            <Text variant="h3">Жалпы прогресс</Text>
            <Text variant="caption" tone="secondary" style={{ marginTop: 2 }}>
              {summary.completed} / {summary.totalLessons} сабақ аяқталды · {modules.length} модуль
            </Text>
            <Text variant="micro" tone="muted" style={{ marginTop: 6 }}>
              Келесі сабақ алдыңғысы аяқталып, тесттен кемінде 80% жиналғанда ашылады.
            </Text>
          </View>
        </View>
      </GlassCard>
      <GlassSegmentedControl<Filter>
        segments={[
          { key: 'all', label: 'Барлығы' },
          { key: 'active', label: 'Оқылуда' },
          { key: 'done', label: 'Аяқталған' },
        ]}
        value={filter}
        onChange={setFilter}
        style={{ marginBottom: spacing.lg }}
        accessibilityLabel="Модульдер сүзгісі"
      />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -spacing.sm / 2 }}>
        {list.map(({ m, completion, locked }) => (
          <View key={m.id} style={{ width: `${100 / cols}%`, padding: spacing.sm / 2, marginBottom: spacing.sm }}>
            <ModuleCard module={m} completion={completion} locked={locked} lessonCount={m.lessonIds.length} onPress={() => router.push(`/module/${m.id}`)} />
          </View>
        ))}
      </View>
      {!list.length ? (
        <Text variant="callout" tone="secondary" align="center" style={{ marginTop: spacing.xl }}>
          Бұл сүзгі бойынша модульдер жоқ.
        </Text>
      ) : null}
    </Screen>
  );
}
