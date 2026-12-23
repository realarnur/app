import { router } from 'expo-router';
import { BookMarked, ChevronRight, GalleryVerticalEnd, Map as MapIcon, Search } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LessonRow } from '@/components/course/CourseBits';
import { GlassCard, GlassIconButton, ProgressBar } from '@/components/glass';
import { IconTile, type IconTileTone } from '@/components/ui/IconTile';
import { Divider, SectionHeader } from '@/components/ui/primitives';
import { PressableScale } from '@/components/ui/PressableScale';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { moduleCompletion } from '@/domain/unlocking';
import { useNow } from '@/hooks/useNow';
import { useStudentSummary } from '@/hooks/useStudent';
import { useContent, useCurrentUserId, useUserProgress } from '@/store';
import { colors, spacing } from '@/theme/tokens';

const MATERIALS: { title: string; icon: typeof MapIcon; route: string; tone: IconTileTone }[] = [
  { title: 'Атлас', icon: MapIcon, route: '/atlas', tone: 'accent' },
  { title: 'Хронология', icon: GalleryVerticalEnd, route: '/timeline', tone: 'sun' },
  { title: 'Анықтама', icon: BookMarked, route: '/encyclopedia', tone: 'success' },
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
    <Screen title="Курс" back={false} tabBarSpace headerRight={<GlassIconButton icon={Search} label="Іздеу" onPress={() => router.push('/search')} testID="course-search" />}>
      <View>
        <Text variant="callout" tone="secondary">
          {summary.completed}/{summary.totalLessons} сабақ аяқталды
        </Text>
        <ProgressBar value={summary.completionPct / 100} height={6} style={{ marginTop: spacing.sm }} accessibilityLabel="Курс барысы" />
      </View>

      {published.map((m) => (
        <View key={m.id} testID={`module-${m.id}`}>
          <PressableScale onPress={() => router.push(`/module/${m.id}`)} accessibilityRole="button" accessibilityLabel={`${m.order}-модуль. ${m.title}. ${moduleCompletion(m, progress)}% аяқталды`} style={styles.module}>
            <Text variant="h3" style={{ flexShrink: 1 }}>
              {m.order}. {m.title}
            </Text>
            <ChevronRight size={18} color={colors.textMuted} />
          </PressableScale>
          <GlassCard padding={spacing.sm}>
            {m.lessonIds
              .filter((lid) => lessons[lid]?.published)
              .map((lid, i) => (
                <View key={lid}>
                  {i ? <Divider inset={60} /> : null}
                  <LessonRow lesson={lessons[lid]} access={summary.access[lid]} progress={progress[lid]} index={m.lessonIds.indexOf(lid) + 1} />
                </View>
              ))}
          </GlassCard>
        </View>
      ))}
      {!published.length ? (
        <Text variant="callout" tone="secondary" align="center" style={{ marginTop: spacing.xl }}>
          Модульдер әлі қосылмаған.
        </Text>
      ) : null}

      <SectionHeader title="Көмекші материалдар" />
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        {MATERIALS.map((it) => (
          <GlassCard key={it.route} padding={spacing.md} style={{ flex: 1 }} onPress={() => router.push(it.route as never)} accessibilityLabel={it.title} testID={`material-${it.route.slice(1)}`}>
            <IconTile icon={it.icon} tone={it.tone} />
            <Text variant="caption" weight="600" numberOfLines={1} adjustsFontSizeToFit style={{ marginTop: spacing.sm }}>
              {it.title}
            </Text>
          </GlassCard>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  module: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, minHeight: 44, marginTop: spacing.xl, marginBottom: spacing.xs },
});
