/** Initial diagnostic: 6 quick questions across periods → starting level and recommendation. */
import { router } from 'expo-router';
import { Sparkles } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn, FadeInRight } from 'react-native-reanimated';
import { GlassButton, GlassCard, ProgressBar, ProgressRing } from '@/components/glass';
import { QuestionView } from '@/components/quiz/QuestionView';
import { Notice } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { buildSessionOrder, scoreResponses } from '@/domain/scoring';
import { updateStudentBasics } from '@/services/accounts';
import { useContent, useCurrentUserId, useLearning, useSession } from '@/store';
import { spacing } from '@/theme/tokens';
import type { TestResponse } from '@/types/models';

const PICK_MODULES = ['m01', 'm04', 'm07', 'm09', 'm12', 'm16'];

export default function Assessment() {
  const userId = useCurrentUserId();
  const questions = useContent((s) => s.questions);
  const modules = useContent((s) => s.modules);
  const setStage = useSession((s) => s.setStage);
  const logActivity = useLearning((s) => s.logActivity);

  const set = useMemo(() => {
    const all = Object.values(questions);
    return PICK_MODULES.map((m) => all.find((q) => q.moduleId === m && q.type === 'single' && q.difficulty <= 2) ?? all.find((q) => q.moduleId === m)).filter(
      (q): q is NonNullable<typeof q> => !!q,
    );
  }, [questions]);
  const order = useMemo(() => buildSessionOrder(set, { shuffleQuestions: false, shuffleOptions: true, seed: `diag-${userId}` }), [set, userId]);
  const [idx, setIdx] = useState(0);
  const [responses, setResponses] = useState<Record<string, TestResponse>>({});
  const [done, setDone] = useState(false);

  const q = set[idx];
  const result = done ? scoreResponses(set, responses) : null;
  const level = result ? (result.percent >= 80 ? 'Жоғары' : result.percent >= 50 ? 'Орташа' : result.percent >= 25 ? 'Базалық' : 'Бастапқы') : '';
  const weakModule = result ? set.find((qq) => !result.results.find((r) => r.questionId === qq.id)?.correct)?.moduleId : undefined;
  const startModule = modules.find((m) => m.id === (weakModule ?? 'm01'));

  const finish = () => {
    updateStudentBasics(userId, { initialLevel: result?.percent ?? 0 });
    logActivity(userId, { tests: 1, minutes: 3 });
    setStage('done');
    router.replace('/home');
  };

  if (done && result) {
    return (
      <Screen title="Бастапқы деңгей" subtitle="3/3 · Диагностика нәтижесі" back={false}>
        <Animated.View entering={FadeIn.duration(400)}>
          <GlassCard variant="glass" style={{ alignItems: 'center', paddingVertical: spacing.xxl }}>
            <ProgressRing value={result.percent / 100} size={140} stroke={12} label={`${result.percent}%`} sublabel={`${result.correctCount}/${set.length} дұрыс`} />
            <Text variant="h2" style={{ marginTop: spacing.lg }}>
              Деңгей: {level}
            </Text>
            <Text variant="callout" tone="secondary" align="center" style={{ marginTop: spacing.sm, maxWidth: 380 }}>
              {startModule ? `Ұсыныс: «${startModule.title}» модулінен бастап, бірізді оқу жоспарын ұстаныңыз.` : 'Курсты бірінші модульден бастаңыз.'}
            </Text>
          </GlassCard>
          <Notice style={{ marginTop: spacing.lg }} icon={Sparkles} text="Бұл қысқа диагностика бағдар ретінде ғана беріледі. Толық талдау «Талдау» бөлімінде тесттер тапсырған сайын нақтыланады." />
          <GlassButton title="Оқуды бастау" size="lg" full style={{ marginTop: spacing.xxl }} onPress={finish} testID="assessment-finish" />
        </Animated.View>
      </Screen>
    );
  }

  return (
    <Screen title="Бастапқы деңгейді анықтау" subtitle={`3/3 · ${set.length} қысқа сұрақ`} back={false}>
      <ProgressBar value={(idx + 1) / set.length} style={{ marginBottom: spacing.xl }} accessibilityLabel={`${idx + 1}-сұрақ, барлығы ${set.length}`} />
      {q ? (
        <Animated.View key={q.id} entering={FadeInRight.duration(260)}>
          <GlassCard variant="solid">
            <QuestionView question={q} order={order.optionOrder[q.id]} response={responses[q.id]} onChange={(r) => setResponses((s) => ({ ...s, [q.id]: r }))} />
          </GlassCard>
        </Animated.View>
      ) : null}
      <View style={{ flexDirection: 'row', gap: spacing.md, marginTop: spacing.xl }}>
        <GlassButton title="Өткізу" variant="secondary" style={{ flex: 1 }} full onPress={() => (idx < set.length - 1 ? setIdx(idx + 1) : setDone(true))} />
        <GlassButton
          title={idx < set.length - 1 ? 'Келесі' : 'Аяқтау'}
          style={{ flex: 1 }}
          full
          disabled={!responses[q?.id ?? '']}
          onPress={() => (idx < set.length - 1 ? setIdx(idx + 1) : setDone(true))}
          testID="assessment-next"
        />
      </View>
      <GlassButton title="Диагностиканы өткізіп жіберу" variant="ghost" style={{ alignSelf: 'center', marginTop: spacing.md }} onPress={() => setDone(true)} />
    </Screen>
  );
}
