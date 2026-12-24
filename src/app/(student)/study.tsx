import { router } from 'expo-router';
import { Award, BookOpenCheck, ChevronDown, ChevronUp, ListChecks, Lock, RefreshCcw, UserRoundPen } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BarList } from '@/components/charts/charts';
import { LessonRow } from '@/components/course/CourseBits';
import { GlassButton, GlassCard, ProgressBar, ProgressRing } from '@/components/glass';
import { HeroCard } from '@/components/ui/HeroCard';
import { IconTile } from '@/components/ui/IconTile';
import { Divider, ListRow, SectionHeader } from '@/components/ui/primitives';
import { PressableScale } from '@/components/ui/PressableScale';
import { RowGroup } from '@/components/ui/RowGroup';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { averagePercent, performanceByModule, projectedUntPoints, strongWeak } from '@/domain/analytics';
import { practicePool, questionsOfTest } from '@/domain/testQuestions';
import { formatTimeLimit } from '@/domain/time';
import { moduleCompletion } from '@/domain/unlocking';
import { useNow } from '@/hooks/useNow';
import { useStudentSummary } from '@/hooks/useStudent';
import { useTestOverview } from '@/hooks/useTests';
import { resumeActive, startTest, startTopic, startUnt } from '@/services/testing';
import { useContent, useCurrentUserId, useSettings, useUserAttempts, useUserProgress } from '@/store';
import { colors, spacing } from '@/theme/tokens';

/** How many of the weakest topics the page shows; the rest are on the results page. */
const WEAK_SHOWN = 3;

/**
 * Study tab: the exam rehearsal, every topic with its lessons and tests in one foldable card, then
 * the results. The daily test and mistake practice live on Home only.
 */
export default function Study() {
  const userId = useCurrentUserId();
  const now = useNow();
  const modules = useContent((s) => s.modules);
  const lessons = useContent((s) => s.lessons);
  const questions = useContent((s) => s.questions);
  const tests = useContent((s) => s.tests);
  const untConfig = useSettings((s) => s.untConfig);
  const progress = useUserProgress(userId);
  const attempts = useUserAttempts(userId);
  const summary = useStudentSummary(userId, now);
  const { session, answered, pool } = useTestOverview(userId, now);
  const published = modules.filter((m) => m.published);

  /** Unfolded topic: until the student picks one, the topic of their next lesson. */
  const [picked, setPicked] = useState<string | null | undefined>(undefined);
  const open = picked === undefined ? (summary.next?.moduleId ?? published[0]?.id ?? null) : picked;

  /** Topics a practice test can really be built from. */
  const testable = useMemo(() => new Set(practicePool(questions, lessons, modules).map((q) => q.moduleId)), [questions, lessons, modules]);
  const teacherTests = useMemo(() => Object.values(tests).filter((t) => t.kind === 'topic' && t.published && t.questionIds.length), [tests]);
  const untMeta = `${Math.min(untConfig.questionCount, pool)} сұрақ · ${untConfig.timeLimitMin} мин`;

  return (
    <Screen title="Оқу" back={false} tabBarSpace>
      {session ? (
        <HeroCard
          eyebrow="Аяқталмаған тест"
          title={session.title}
          meta={`${answered}/${session.questionIds.length} жауап берілді`}
          progress={answered / Math.max(1, session.questionIds.length)}
          action={{ label: 'Жалғастыру', onPress: resumeActive, testID: 'test-resume', exam: true }}
        />
      ) : (
        <HeroCard eyebrow="Демо формат" title="ҰБТ сынақ тесті" meta={untMeta} action={{ label: 'Сынақты бастау', onPress: startUnt, testID: 'test-cat-unt', exam: true }} />
      )}
      {session && session.kind !== 'unt' ? (
        <RowGroup style={{ marginTop: spacing.md }} rows={[{ key: 'unt', left: <IconTile icon={ListChecks} tone="coral" />, title: 'ҰБТ сынақ тесті', subtitle: `${untMeta} · демо формат`, onPress: startUnt, testID: 'test-cat-unt' }]} />
      ) : null}

      <View>
        <SectionHeader title="Тақырыптар" />
        <Text variant="caption" tone="secondary">
          {summary.completed}/{summary.totalLessons} сабақ аяқталды
        </Text>
        <ProgressBar value={summary.completionPct / 100} height={6} style={{ marginTop: spacing.sm }} accessibilityLabel="Курс барысы" />
      </View>

      {published.map((m) => {
        const expanded = open === m.id;
        const lessonIds = m.lessonIds.filter((lid) => lessons[lid]?.published);
        const done = lessonIds.filter((lid) => summary.access[lid]?.status === 'completed').length;
        const exam = tests[m.examTestId];
        const examSize = exam ? questionsOfTest(exam, questions, lessons).length : 0;
        const examOpen = moduleCompletion(m, progress, lessons) === 100;
        const examBest = attempts.filter((a) => a.testId === m.examTestId).reduce<number | null>((b, a) => (b == null || a.percent > b ? a.percent : b), null);
        return (
          <GlassCard key={m.id} padding={spacing.sm} style={{ marginTop: spacing.md }}>
            <PressableScale
              onPress={() => setPicked(expanded ? null : m.id)}
              accessibilityRole="button"
              accessibilityState={{ expanded }}
              accessibilityLabel={`${m.order}-тақырып. ${m.title}. ${done}/${lessonIds.length} сабақ`}
              pressedScale={0.985}
              style={styles.topic}
              testID={`module-toggle-${m.id}`}
            >
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text variant="h3" numberOfLines={2}>
                  {m.order}. {m.title}
                </Text>
                <Text variant="caption" tone="secondary" style={{ marginTop: 2 }}>
                  {done}/{lessonIds.length} сабақ
                </Text>
              </View>
              {expanded ? <ChevronUp size={20} color={colors.textMuted} /> : <ChevronDown size={20} color={colors.textMuted} />}
            </PressableScale>
            {expanded ? (
              <View>
                {lessonIds.map((lid, i) => (
                  <View key={lid}>
                    <Divider inset={60} />
                    <LessonRow lesson={lessons[lid]} access={summary.access[lid]} progress={progress[lid]} index={i + 1} />
                  </View>
                ))}
                {testable.has(m.id) ? (
                  <>
                    <Divider inset={60} />
                    <ListRow left={<IconTile icon={BookOpenCheck} tone="sun" />} title="Тақырып тесті" subtitle="Осы тақырыпты қайталау" onPress={() => startTopic(m.id)} style={styles.row} testID={`topic-test-${m.id}`} />
                  </>
                ) : null}
                {exam && examSize ? (
                  <>
                    <Divider inset={60} />
                    <ListRow
                      left={<IconTile icon={examOpen ? Award : Lock} tone="coral" />}
                      title="Модульдік емтихан"
                      subtitle={examOpen ? `${examSize} сұрақ · ${formatTimeLimit(exam.timeLimitSec)}${examBest != null ? ` · үздік ${examBest}%` : ''}` : 'Барлық сабақ аяқталғанда ашылады'}
                      onPress={examOpen ? () => startTest(exam.id) : undefined}
                      style={styles.row}
                      testID={`module-exam-${m.id}`}
                    />
                  </>
                ) : null}
              </View>
            ) : null}
          </GlassCard>
        );
      })}
      {!published.length ? (
        <Text variant="callout" tone="secondary" align="center" style={{ marginTop: spacing.xl }}>
          Тақырыптар әлі қосылмаған.
        </Text>
      ) : null}

      {teacherTests.length ? (
        <View>
          <SectionHeader title="Мұғалім берген тесттер" />
          <RowGroup
            rows={teacherTests.map((t) => ({
              key: t.id,
              left: <IconTile icon={UserRoundPen} tone="success" />,
              title: t.title,
              subtitle: `${t.questionIds.length} сұрақ · ${formatTimeLimit(t.timeLimitSec)}`,
              onPress: () => startTest(t.id),
            }))}
          />
        </View>
      ) : null}

      <ResultsSummary />
    </Screen>
  );
}

/** How ready am I and what is weak. Charts and past tests are one tap further, on `/results`. */
function ResultsSummary() {
  const userId = useCurrentUserId();
  const attempts = useUserAttempts(userId);
  const modules = useContent((s) => s.modules);
  const perf = useMemo(() => performanceByModule(attempts, modules), [attempts, modules]);

  if (!attempts.length) {
    return (
      <View>
        <SectionHeader title="Нәтиже" />
        <GlassCard>
          <Text variant="callout" tone="secondary">
            Бірінші тесттен кейін мұнда болжамды балыңыз бен әлсіз тақырыптарыңыз көрінеді.
          </Text>
        </GlassCard>
      </View>
    );
  }

  const recent = attempts.slice(-8);
  const projected = projectedUntPoints(averagePercent(recent));
  const weakest = strongWeak(perf).weak[0];
  const topics = perf
    .filter((p) => p.total > 0)
    .sort((a, b) => (a.percent ?? 0) - (b.percent ?? 0))
    .slice(0, WEAK_SHOWN)
    .map((p) => ({ key: p.moduleId, label: `${p.order}. ${p.title}`, value: p.percent ?? 0, note: `${p.correct}/${p.total} дұрыс` }));

  return (
    <View testID="study-results">
      <SectionHeader title="Нәтиже" action="Толығырақ" onAction={() => router.push('/results')} />
      <GlassCard>
        <View style={styles.score}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text variant="caption" tone="secondary">
              Болжамды ҰБТ балы
            </Text>
            <Text variant="h2" style={{ marginTop: 2 }}>
              {projected} / 20
            </Text>
            <Text variant="caption" tone="secondary" style={{ marginTop: 2 }}>
              Соңғы {recent.length} тест бойынша, ресми болжам емес
            </Text>
          </View>
          <ProgressRing value={projected / 20} size={64} stroke={7} accessibilityLabel="Болжамды балл">
            <Text variant="caption" weight="700">
              {Math.round((projected / 20) * 100)}%
            </Text>
          </ProgressRing>
        </View>
        <Divider />
        <View style={{ marginTop: spacing.lg }}>
          <BarList rows={topics} />
        </View>
        {weakest ? <GlassButton title="Әлсіз тақырыпты қайталау" icon={RefreshCcw} full style={{ marginTop: spacing.lg }} onPress={() => startTopic(weakest.moduleId)} testID="results-practice" /> : null}
      </GlassCard>
    </View>
  );
}

const styles = StyleSheet.create({
  topic: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 56, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  row: { paddingHorizontal: spacing.sm },
  score: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, marginBottom: spacing.lg },
});
