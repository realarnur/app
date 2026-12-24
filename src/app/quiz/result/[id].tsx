import { router, useLocalSearchParams } from 'expo-router';
import { CircleCheck, CircleMinus, CircleX, Clock, ListChecks, RotateCcw, Sparkles } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { BarList, ChartCard, SegmentedBar } from '@/components/charts/charts';
import { GlassButton, GlassCard, ProgressRing } from '@/components/glass';
import { Chip, EmptyState, Notice, SectionHeader } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { toUntScale } from '@/domain/scoring';
import { formatDateTime, formatDuration } from '@/domain/time';
import { useNow } from '@/hooks/useNow';
import { useStudentSummary } from '@/hooks/useStudent';
import { useReduceMotion } from '@/theme/a11y';
import { startDaily, startMistakes, startMixed, startTest, startTopic, startUnt, testKindLabel } from '@/services/testing';
import { useContent, useLearning } from '@/store';
import { toast } from '@/store/ui';
import { colors, spacing } from '@/theme/tokens';

export default function ResultScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const attempt = useLearning((s) => s.attempts.find((a) => a.id === id));
  const modules = useContent((s) => s.modules);
  const tests = useContent((s) => s.tests);
  const reduceMotion = useReduceMotion();
  const now = useNow();
  const course = useStudentSummary(attempt?.userId ?? '', now);

  const topicRows = useMemo(
    () =>
      (attempt?.byTopic ?? [])
        .map((t) => {
          const m = modules.find((x) => x.id === t.moduleId);
          return { key: t.moduleId, label: m ? `${m.order}. ${m.title}` : 'Жойылған модуль', value: t.total ? (t.correct / t.total) * 100 : 0, note: `${t.correct}/${t.total} дұрыс` };
        })
        .sort((a, b) => a.value - b.value),
    [attempt, modules],
  );

  if (!attempt) {
    return (
      <Screen title="Нәтиже">
        <EmptyState icon={ListChecks} title="Нәтиже табылмады" />
      </Screen>
    );
  }

  const test = tests[attempt.testId];
  const at = course.ordered.findIndex((l) => l.id === test?.lessonId);
  const nextLesson = at >= 0 ? course.ordered[at + 1] : undefined;
  const nextStatus = nextLesson ? course.access[nextLesson.id]?.status : undefined;
  const nextOpen = !!nextStatus && nextStatus !== 'locked' && nextStatus !== 'scheduled';
  const retry = () => {
    if (test) return startTest(test.id);
    if (attempt.kind === 'daily') return startDaily();
    if (attempt.kind === 'unt') return startUnt();
    if (attempt.kind === 'mistakes') return startMistakes();
    if (attempt.kind === 'mixed') return startMixed();
    if (attempt.kind === 'topic') return startTopic(attempt.testId.replace('topic-', ''));
    toast('Бұл тест жойылған', 'info');
  };

  return (
    <Screen title="Тест нәтижесі" largeTitle={false}>
      <Animated.View entering={reduceMotion ? undefined : ZoomIn.springify().damping(16)}>
        <GlassCard variant={attempt.passed ? 'glass' : 'translucent'} style={{ alignItems: 'center', paddingVertical: spacing.xxl }}>
          <Chip label={testKindLabel[attempt.kind]} tone="accent" size="sm" />
          <Text variant="h3" align="center" style={{ marginTop: spacing.sm, marginBottom: spacing.lg }}>
            {attempt.title}
          </Text>
          <ProgressRing value={attempt.percent / 100} size={156} stroke={13} label={`${attempt.percent}%`} sublabel={`${attempt.score}/${attempt.maxScore} балл`} color={attempt.passed ? colors.success : undefined} />
          <Chip
            label={attempt.passed ? `Өтті · шегі ${attempt.passingScore}%` : `Өтпеді · қажет ${attempt.passingScore}%`}
            tone={attempt.passed ? 'success' : 'error'}
            icon={attempt.passed ? CircleCheck : CircleX}
            style={{ marginTop: spacing.lg }}
          />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: spacing.md }}>
            <Clock size={14} color={colors.textSecondary} />
            <Text variant="caption" tone="secondary">
              {formatDuration(attempt.durationSec)} · {formatDateTime(attempt.finishedAt)}
            </Text>
          </View>
        </GlassCard>
      </Animated.View>

      {attempt.autoSubmitted ? <Notice style={{ marginTop: spacing.md }} tone="warning" text="Уақыт аяқталғандықтан тест автоматты түрде тапсырылды." /> : null}
      {attempt.kind === 'unt' ? (
        <Notice
          style={{ marginTop: spacing.md }}
          icon={Sparkles}
          text={`Демо шкала бойынша: ${toUntScale(attempt.percent)}/20 балл. Бұл ресми ҰБТ бағалауы емес — дайындық деңгейін бағдарлау үшін ғана.`}
        />
      ) : null}
      {attempt.kind === 'lesson' ? (
        <Notice
          style={{ marginTop: spacing.md }}
          tone={attempt.passed ? 'success' : 'neutral'}
          text={attempt.passed ? (nextOpen ? 'Сабақ аяқталды, келесі сабақ ашылды.' : 'Сабақ аяқталды.') : `Келесі сабақтың ашылуы үшін тесттен кемінде ${attempt.passingScore}% жинаңыз.`}
        />
      ) : null}

      <ChartCard
        title="Жауаптар құрамы"
        style={{ marginTop: spacing.lg }}
        table={[
          ['Дұрыс', String(attempt.correctCount)],
          ['Қате', String(attempt.incorrectCount)],
          ['Жауапсыз', String(attempt.unansweredCount)],
        ]}
      >
        <SegmentedBar
          accessibilityLabel={`Дұрыс ${attempt.correctCount}, қате ${attempt.incorrectCount}, жауапсыз ${attempt.unansweredCount}`}
          parts={[
            { key: 'ok', label: 'Дұрыс', value: attempt.correctCount, color: colors.success, icon: <CircleCheck size={14} color={colors.success} /> },
            { key: 'bad', label: 'Қате', value: attempt.incorrectCount, color: colors.error, icon: <CircleX size={14} color={colors.error} /> },
            { key: 'skip', label: 'Жауапсыз', value: attempt.unansweredCount, color: colors.textMuted, icon: <CircleMinus size={14} color={colors.textMuted} /> },
          ]}
        />
      </ChartCard>

      {topicRows.length > 1 ? (
        <ChartCard title="Тақырыптар бойынша нәтиже" caption="Әлсізден күштіге қарай" style={{ marginTop: spacing.md }} table={topicRows.map((r) => [r.label, `${Math.round(r.value)}% (${r.note})`])}>
          <BarList rows={topicRows} onPressRow={(k) => router.push(`/module/${k}`)} />
        </ChartCard>
      ) : null}

      <SectionHeader title="Келесі қадам" />
      <View style={{ gap: spacing.md }}>
        <GlassButton title="Жауаптарды талдау" icon={ListChecks} full onPress={() => router.push(`/quiz/review/${attempt.id}`)} testID="result-review" />
        <GlassButton title="Қайта тапсыру" icon={RotateCcw} variant="secondary" full onPress={retry} />
        {attempt.kind === 'lesson' && test?.lessonId ? <GlassButton title="Сабаққа оралу" variant="ghost" onPress={() => router.dismissTo(`/lesson/${test.lessonId}`)} style={{ alignSelf: 'center' }} /> : null}
      </View>
    </Screen>
  );
}
