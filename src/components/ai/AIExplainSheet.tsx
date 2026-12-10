/** Bottom sheet with a (simulated) AI explanation of a mistake. */
import { router } from 'expo-router';
import { BookOpen, Sparkles } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { aiService, type KnowledgeBase, type MistakeExplanation } from '@/services/ai';
import { useContent } from '@/store';
import { colors, spacing } from '@/theme/tokens';
import type { Question, TestResponse } from '@/types/models';
import { GlassBottomSheet } from '../glass/GlassBottomSheet';
import { GlassButton } from '../glass/GlassButton';
import { DemoBadge } from '../ui/primitives';
import { Text } from '../ui/Text';

export function useKnowledgeBase(): KnowledgeBase {
  const questions = useContent((s) => s.questions);
  const lessons = useContent((s) => s.lessons);
  const modules = useContent((s) => s.modules);
  const persons = useContent((s) => s.persons);
  const events = useContent((s) => s.events);
  return useMemo(() => ({ questions, lessons, modules, persons, events }), [questions, lessons, modules, persons, events]);
}

export function AIExplainSheet({ question, response, onClose }: { question: Question | null; response?: TestResponse; onClose: () => void }) {
  const kb = useKnowledgeBase();
  // The explanation is tagged with the question it belongs to, so switching questions never shows a stale one.
  const [result, setResult] = useState<{ questionId: string; data: MistakeExplanation } | null>(null);
  const data = question && result?.questionId === question.id ? result.data : null;
  useEffect(() => {
    if (!question) return;
    let alive = true;
    aiService.explainMistake(question, response, kb).then((d) => alive && setResult({ questionId: question.id, data: d }));
    return () => {
      alive = false;
    };
  }, [question, response, kb]);
  const lesson = data?.revisionLessonId ? kb.lessons[data.revisionLessonId] : undefined;

  return (
    <GlassBottomSheet visible={!!question} onClose={onClose} title="ЖИ түсіндірмесі" subtitle="Қатенің себебі және қайталау ұсынысы">
      <View style={{ flexDirection: 'row', marginBottom: spacing.md }}>
        <DemoBadge label="Симуляцияланған ЖИ · нақты модель қосылмаған" />
      </View>
      {!data ? (
        <View style={{ alignItems: 'center', paddingVertical: spacing.xxl, gap: spacing.sm }}>
          <ActivityIndicator color={colors.violetLiquid} />
          <Text variant="caption" tone="secondary">
            Талдау жасалуда…
          </Text>
        </View>
      ) : (
        <View style={{ gap: spacing.lg }}>
          <View>
            <Text variant="micro" tone="error">
              СІЗДІҢ ЖАУАБЫҢЫЗ
            </Text>
            <Text variant="callout" style={{ marginTop: 2 }}>
              {data.yourAnswer}
            </Text>
          </View>
          <View>
            <Text variant="micro" tone="success">
              ДҰРЫС ЖАУАП
            </Text>
            <Text variant="callout" weight="600" style={{ marginTop: 2 }}>
              {data.correctAnswer}
            </Text>
          </View>
          <View>
            <Text variant="micro" tone="lavender">
              НЕГЕ ҚАТЕ
            </Text>
            <Text variant="callout" tone="secondary" style={{ marginTop: 2 }}>
              {data.whyWrong}
            </Text>
          </View>
          <View>
            <Text variant="micro" tone="lavender">
              НЕГЕ ДҰРЫС
            </Text>
            <Text variant="callout" tone="secondary" style={{ marginTop: 2 }}>
              {data.whyCorrect}
            </Text>
          </View>
          {data.facts.length ? (
            <View style={{ gap: 6 }}>
              <Text variant="micro" tone="lavender">
                ЕСТЕ САҚТАҢЫЗ
              </Text>
              {data.facts.map((f, i) => (
                <View key={i} style={{ flexDirection: 'row', gap: spacing.sm }}>
                  <Sparkles size={14} color={colors.violetLiquid} style={{ marginTop: 3 }} />
                  <Text variant="callout" style={{ flex: 1 }}>
                    {f}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
          {lesson ? (
            <GlassButton
              title={`Қайталау: ${lesson.title}`}
              icon={BookOpen}
              variant="secondary"
              full
              onPress={() => {
                onClose();
                router.push(`/lesson/${lesson.id}?section=theory`);
              }}
            />
          ) : null}
        </View>
      )}
    </GlassBottomSheet>
  );
}
