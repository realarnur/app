import { useLocalSearchParams } from 'expo-router';
import { Award, Lock, ListChecks } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LessonRow } from '@/components/course/CourseBits';
import { GlassButton, GlassCard, ProgressBar } from '@/components/glass';
import { ModuleCover } from '@/components/illustrations/ModuleCover';
import { Chip, EmptyState, SectionHeader } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { moduleCompletion } from '@/domain/unlocking';
import { useNow } from '@/hooks/useNow';
import { useStudentSummary } from '@/hooks/useStudent';
import { startTest } from '@/services/testing';
import { useContent, useCurrentUserId, useUserAttempts, useUserProgress } from '@/store';
import { colors, radius, sectionTones, spacing } from '@/theme/tokens';

export default function ModuleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const userId = useCurrentUserId();
  const now = useNow();
  const module = useContent((s) => s.modules.find((m) => m.id === id));
  const lessons = useContent((s) => s.lessons);
  const tests = useContent((s) => s.tests);
  const progress = useUserProgress(userId);
  const attempts = useUserAttempts(userId);
  const summary = useStudentSummary(userId, now);

  if (!module) {
    return (
      <Screen title="Модуль">
        <EmptyState icon={Lock} title="Модуль табылмады" />
      </Screen>
    );
  }
  const completion = moduleCompletion(module, progress);
  const exam = tests[module.examTestId];
  const examUnlocked = completion === 100;
  const examBest = attempts.filter((a) => a.testId === module.examTestId).reduce<number | null>((b, a) => (b == null || a.percent > b ? a.percent : b), null);

  return (
    <Screen title={module.title} largeTitle={false}>
      <View style={styles.hero}>
        <ModuleCover theme={module.cover} style={StyleSheet.absoluteFill} />
        <View style={styles.heroShade} />
        <View style={{ padding: spacing.lg }}>
          <Chip label={`${module.order}-модуль`} tone="accent" size="sm" />
          <Text variant="title" color={colors.onHero} style={{ marginTop: spacing.sm }}>
            {module.title}
          </Text>
          <Text variant="caption" color={colors.onHeroMuted}>
            {module.period}
          </Text>
        </View>
      </View>
      <Text variant="body" tone="secondary" style={{ marginTop: spacing.lg }}>
        {module.description}
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.lg }}>
        <ProgressBar value={completion / 100} style={{ flex: 1 }} accessibilityLabel={`Модуль ${completion}% аяқталды`} />
        <Text variant="callout" weight="700">
          {completion}%
        </Text>
      </View>

      <SectionHeader title="Сабақтар" />
      <GlassCard padding={spacing.sm}>
        {module.lessonIds.map((lid, i) => {
          const l = lessons[lid];
          if (!l || !l.published) return null;
          return <LessonRow key={lid} lesson={l} access={summary.access[lid]} progress={progress[lid]} index={i + 1} />;
        })}
      </GlassCard>

      {exam ? (
        <>
          <SectionHeader title="Модульдік емтихан" />
          <GlassCard variant={examUnlocked ? 'accent' : 'translucent'}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
              <Award size={26} color={examUnlocked ? sectionTones.course.accentStrong : colors.textMuted} />
              <View style={{ flex: 1 }}>
                <Text variant="callout" weight="700">
                  {exam.title}
                </Text>
                <Text variant="caption" tone={examUnlocked ? 'primary' : 'secondary'}>
                  {exam.questionIds.length} сұрақ · {Math.round(exam.timeLimitSec / 60)} мин · өту шегі {exam.passingScore}%
                  {examBest != null ? ` · үздік: ${examBest}%` : ''}
                </Text>
              </View>
            </View>
            {examUnlocked ? (
              <GlassButton title={examBest != null ? 'Қайта тапсыру' : 'Емтиханды бастау'} icon={ListChecks} variant="exam" style={{ marginTop: spacing.md }} onPress={() => startTest(exam.id)} />
            ) : (
              <Text variant="micro" tone="muted" style={{ marginTop: spacing.sm }}>
                Емтихан модульдің барлық сабақтары аяқталғанда ашылады.
              </Text>
            )}
          </GlassCard>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { height: 190, borderRadius: radius.xl, overflow: 'hidden', justifyContent: 'flex-end', borderWidth: 1, borderColor: colors.glassBorder },
  heroShade: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.coverShade },
});
