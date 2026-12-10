import { router } from 'expo-router';
import { BookMarked, GalleryVerticalEnd, Map as MapIcon } from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';
import { LessonRow } from '@/components/course/CourseBits';
import { GlassCard, ProgressRing } from '@/components/glass';
import { Divider, ListRow, SectionHeader } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { moduleCompletion } from '@/domain/unlocking';
import { useNow } from '@/hooks/useNow';
import { useStudentSummary } from '@/hooks/useStudent';
import { useContent, useCurrentUserId, useUserProgress } from '@/store';
import { spacing } from '@/theme/tokens';

const MATERIALS = [
  { title: 'Атлас', icon: MapIcon, route: '/atlas' },
  { title: 'Хронология', icon: GalleryVerticalEnd, route: '/timeline' },
  { title: 'Энциклопедия', icon: BookMarked, route: '/encyclopedia' },
];

/** Course tab: every module with its lessons listed inline, so a lesson is one tap away. */
export default function Course() {
  const userId = useCurrentUserId();
  const now = useNow();
  const modules = useContent((s) => s.modules);
  const lessons = useContent((s) => s.lessons);
  const progress = useUserProgress(userId);
  const summary = useStudentSummary(userId, now);
  const published = modules.filter((m) => m.published);

  return (
    <Screen title="Курс" back={false} tabBarSpace>
      <GlassCard variant="glass">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.lg }}>
          <ProgressRing value={summary.completionPct / 100} size={60} stroke={6} label={`${summary.completionPct}%`} />
          <View style={{ flex: 1 }}>
            <Text variant="callout" weight="700">
              {summary.completed} / {summary.totalLessons} сабақ аяқталды
            </Text>
            <Text variant="caption" tone="secondary" style={{ marginTop: 2 }}>
              Келесі сабақ тесттен 80% жинағанда ашылады.
            </Text>
          </View>
        </View>
      </GlassCard>

      {published.map((m) => (
        <View key={m.id} testID={`module-${m.id}`}>
          <SectionHeader title={`${m.order}. ${m.title} · ${moduleCompletion(m, progress)}%`} action="Модуль" onAction={() => router.push(`/module/${m.id}`)} />
          <View style={{ gap: spacing.sm }}>
            {m.lessonIds.map((lid, i) => {
              const l = lessons[lid];
              if (!l || !l.published) return null;
              return <LessonRow key={lid} lesson={l} access={summary.access[lid]} progress={progress[lid]} index={i + 1} />;
            })}
          </View>
        </View>
      ))}
      {!published.length ? (
        <Text variant="callout" tone="secondary" align="center" style={{ marginTop: spacing.xl }}>
          Модульдер әлі қосылмаған.
        </Text>
      ) : null}

      <SectionHeader title="Материалдар" />
      <GlassCard padding={spacing.sm}>
        {MATERIALS.map((it, i) => (
          <View key={it.route}>
            {i ? <Divider inset={56} /> : null}
            <ListRow icon={it.icon} title={it.title} onPress={() => router.push(it.route as never)} style={{ paddingHorizontal: spacing.sm }} testID={`material-${it.route.slice(1)}`} />
          </View>
        ))}
      </GlassCard>
    </Screen>
  );
}
