import { router } from 'expo-router';
import { ChevronLeft, ChevronRight, Flag, Grid3x3, Send, Timer } from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeInLeft, FadeInRight } from 'react-native-reanimated';
import { SHEET_CLOSED_MS } from '@/components/glass/GlassBottomSheet';
import { GlassBottomSheet, GlassButton, GlassCard, GlassIconButton, GlassView, ProgressBar } from '@/components/glass';
import { QuestionView } from '@/components/quiz/QuestionView';
import { EmptyState } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { isAnswered } from '@/domain/scoring';
import { formatClock } from '@/domain/time';
import { useNow } from '@/hooks/useNow';
import { haptic } from '@/services/haptics';
import { goBackOr } from '@/services/session';
import { useCommunity, useContent, useCurrentUserId, useLearning } from '@/store';
import { confirm, toast, useUI } from '@/store/ui';
import { useReduceMotion } from '@/theme/a11y';
import { colors, fade, ink, radius, sectionTones, soft, spacing } from '@/theme/tokens';
import type { Question } from '@/types/models';

export default function QuizSession() {
  const userId = useCurrentUserId();
  const session = useLearning((s) => s.sessions[userId] ?? null);
  const questionsById = useContent((s) => s.questions);
  const tests = useContent((s) => s.tests);
  const answer = useLearning((s) => s.answer);
  const toggleFlag = useLearning((s) => s.toggleFlag);
  const setIndex = useLearning((s) => s.setIndex);
  const submitSession = useLearning((s) => s.submitSession);
  const notify = useCommunity((s) => s.notify);
  const now = useNow(1000);
  const tone = sectionTones.tests;
  const [navOpen, setNavOpen] = useState(false);
  const submitting = useRef(false);
  const reduceMotion = useReduceMotion();
  // Direction of the last question change: the next question slides in from the right, the
  // previous one from the left.
  const [step, setStep] = useState({ index: session?.currentIndex ?? 0, dir: 1 });

  const questions = useMemo(
    () => (session ? session.questionIds.map((id) => questionsById[id]).filter((q): q is Question => !!q) : []),
    [session, questionsById],
  );

  const doSubmit = useCallback(
    (auto: boolean) => {
      if (!session || submitting.current) return;
      submitting.current = true;
      const lessonId = tests[session.testId]?.lessonId;
      const attempt = submitSession(userId, questions, auto, lessonId);
      if (!attempt) {
        submitting.current = false;
        return;
      }
      // Time ran out under an open question («аяқтау керек пе?»): there is nothing left to answer.
      if (auto) useUI.getState().closeDialog(false);
      if (auto) haptic.warning();
      else if (attempt.passed) haptic.success();
      else haptic.light();
      notify({
        userId,
        type: 'result',
        title: 'Тест нәтижесі',
        body: `${attempt.title}: ${attempt.percent}% (${attempt.correctCount}/${attempt.questionIds.length})`,
        route: `/quiz/result/${attempt.id}`,
      });
      if (auto) toast('Уақыт аяқталды — тест автоматты түрде тапсырылды', 'info');
      router.replace(`/quiz/result/${attempt.id}`);
    },
    [session, tests, submitSession, userId, questions, notify],
  );

  const remainingMs = session?.deadlineAt ? new Date(session.deadlineAt).getTime() - now : null;
  useEffect(() => {
    if (remainingMs != null && remainingMs <= 0) doSubmit(true);
  }, [remainingMs, doSubmit]);

  if (!session) {
    return (
      <Screen title="Тест">
        <EmptyState
          icon={Send}
          title="Белсенді тест жоқ"
          message="«Оқу» бөлімінен жаңа тест бастаңыз."
          action={<GlassButton title="«Оқу» бөліміне өту" onPress={() => router.dismissTo('/study')} />}
        />
      </Screen>
    );
  }

  if (!questions.length) {
    return (
      <Screen title={session.title} largeTitle={false}>
        <EmptyState
          icon={Send}
          title="Бұл тесттің сұрақтары жойылған"
          message="Мұғалім сұрақтарды өшірген, сондықтан тестті жалғастыру мүмкін емес."
          action={
            <GlassButton
              title="Тестті жабу"
              onPress={() => {
                useLearning.getState().abandonSession(userId);
                goBackOr('/study');
              }}
            />
          }
        />
      </Screen>
    );
  }

  const idx = Math.max(0, Math.min(session.currentIndex, questions.length - 1));
  if (idx !== step.index) setStep({ index: idx, dir: idx > step.index ? 1 : -1 });
  const q = questions[idx];
  const answered = questions.filter((qq) => isAnswered(qq, session.responses[qq.id])).length;
  const flagged = session.flagged.includes(q?.id ?? '');
  const lowTime = remainingMs != null && remainingMs < 60_000;

  const askSubmit = async () => {
    const left = questions.length - answered;
    const ok = await confirm({
      title: 'Тестті аяқтау керек пе?',
      message: left > 0 ? `${left} сұраққа жауап берілмеген. Жауапсыз сұрақтар қате болып есептеледі.` : 'Барлық сұраққа жауап берілді.',
      confirmLabel: 'Аяқтау',
      cancelLabel: 'Жалғастыру',
    });
    if (ok) doSubmit(false);
  };

  const exit = async () => {
    const ok = await confirm({
      title: 'Тесттен шығу',
      message: 'Жауаптарыңыз сақталады, тестті кейін жалғастыра аласыз. Таймер тоқтамайды.',
      confirmLabel: 'Шығу',
      cancelLabel: 'Қалу',
    });
    if (ok) goBackOr('/study');
  };

  return (
    <Screen
      title={session.title}
      largeTitle={false}
      nav={false}
      onBack={exit}
      headerRight={<GlassIconButton icon={Grid3x3} label="Сұрақтар картасы" onPress={() => setNavOpen(true)} testID="quiz-nav" />}
      footer={
        <GlassView material="chrome" radius={radius.pill} style={styles.footer}>
          <GlassIconButton icon={ChevronLeft} label="Алдыңғы сұрақ" onPress={() => setIndex(userId, idx - 1)} disabled={idx === 0} />
          <GlassIconButton icon={Flag} label={flagged ? 'Белгіні алу' : 'Сұрақты белгілеу'} active={flagged} onPress={() => q && toggleFlag(userId, q.id)} testID="quiz-flag" />
          <View style={{ flex: 1 }}>
            {idx === questions.length - 1 ? (
              <GlassButton title="Аяқтау" icon={Send} full onPress={askSubmit} testID="quiz-submit" />
            ) : (
              <GlassButton title="Келесі" iconRight={ChevronRight} full onPress={() => setIndex(userId, idx + 1)} testID="quiz-next" />
            )}
          </View>
        </GlassView>
      }
    >
      <View style={styles.meta}>
        <Text variant="callout" weight="700">
          {idx + 1}
          <Text variant="callout" tone="secondary">
            {' '}/ {questions.length}
          </Text>
        </Text>
        <View style={{ flex: 1 }} />
        {remainingMs != null ? (
          <View style={[styles.timer, lowTime && { borderColor: colors.error, backgroundColor: soft.error }]} accessibilityLabel={`Қалған уақыт ${formatClock(Math.max(0, remainingMs / 1000))}`} accessibilityLiveRegion={lowTime ? 'polite' : 'none'}>
            <Timer size={14} color={lowTime ? colors.error : tone.accentStrong} />
            <Text variant="callout" weight="700" color={lowTime ? colors.error : colors.text} style={{ fontVariant: ['tabular-nums'] }}>
              {formatClock(Math.max(0, Math.ceil(remainingMs / 1000)))}
            </Text>
          </View>
        ) : (
          <Text variant="caption" tone="muted">
            Уақыт шектеусіз
          </Text>
        )}
      </View>
      <ProgressBar value={answered / Math.max(1, questions.length)} height={6} style={{ marginBottom: spacing.lg }} accessibilityLabel={`Жауап берілді: ${answered}`} />
      {q ? (
        <Animated.View
          key={q.id}
          entering={reduceMotion ? FadeIn.duration(120) : (step.dir > 0 ? FadeInRight : FadeInLeft).duration(280).easing(Easing.bezier(0.2, 0, 0, 1))}
        >
          <GlassCard variant="solid" padding={spacing.xl}>
            <QuestionView question={q} order={session.optionOrder[q.id]} response={session.responses[q.id]} onChange={(r) => answer(userId, r)} />
          </GlassCard>
        </Animated.View>
      ) : null}

      <GlassBottomSheet visible={navOpen} onClose={() => setNavOpen(false)} title="Сұрақтар картасы" subtitle={`${answered}/${questions.length} жауап · ${session.flagged.length} белгіленген`}>
        <View style={styles.grid}>
          {questions.map((qq, i) => {
            const a = isAnswered(qq, session.responses[qq.id]);
            const f = session.flagged.includes(qq.id);
            const cur = i === idx;
            return (
              <Pressable
                key={qq.id}
                onPress={() => {
                  setIndex(userId, i);
                  setNavOpen(false);
                }}
                style={[
                  styles.cell,
                  a && { backgroundColor: tone.soft, borderColor: fade(tone.accent, 0.6) },
                  cur && { borderColor: colors.text, borderWidth: 2 },
                ]}
                accessibilityRole="button"
                accessibilityLabel={`${i + 1}-сұрақ${a ? ', жауап берілген' : ', жауапсыз'}${f ? ', белгіленген' : ''}`}
              >
                <Text variant="callout" weight="700">
                  {i + 1}
                </Text>
                {f ? <View style={styles.flagDot} /> : null}
              </Pressable>
            );
          })}
        </View>
        <View style={styles.legend}>
          <Legend color={tone.soft} label="Жауап берілген" />
          <Legend color={ink(0.05)} label="Жауапсыз" />
          <Legend color={colors.warning} label="Белгіленген" dot />
        </View>
        <GlassButton title="Тестті аяқтау" icon={Send} full style={{ marginTop: spacing.lg }} onPress={() => { setNavOpen(false); setTimeout(askSubmit, SHEET_CLOSED_MS); }} />
      </GlassBottomSheet>
    </Screen>
  );
}

function Legend({ color, label, dot }: { color: string; label: string; dot?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={{ width: dot ? 8 : 14, height: dot ? 8 : 14, borderRadius: dot ? 4 : 4, backgroundColor: color, borderWidth: dot ? 0 : 1, borderColor: ink(0.2) }} />
      <Text variant="caption" tone="secondary">
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  meta: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.sm },
  timer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: fade(sectionTones.tests.accent, 0.35),
    backgroundColor: fade(sectionTones.tests.accent, 0.14),
  },
  footer: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  cell: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: ink(0.06),
    borderWidth: 1,
    borderColor: ink(0.12),
  },
  flagDot: { position: 'absolute', top: 6, right: 6, width: 8, height: 8, borderRadius: 4, backgroundColor: colors.warning },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.lg, marginTop: spacing.lg },
});
