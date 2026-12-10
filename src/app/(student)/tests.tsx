import { router, useLocalSearchParams } from 'expo-router';
import { Award, BookOpenCheck, ChevronRight, CirclePlay, Lock, RefreshCcw, Shuffle, Timer, Trophy, UserRoundPen } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { GlassBottomSheet, GlassCard } from '@/components/glass';
import { Chip, Divider, ListRow, Notice, SectionHeader } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { moduleCompletion } from '@/domain/unlocking';
import { relativeTime } from '@/domain/time';
import { useNow } from '@/hooks/useNow';
import { resumeActive, startDaily, startMixed, startTest, startTopic, startUnt, testKindLabel } from '@/services/testing';
import { useContent, useCurrentUserId, useLearning, useSettings, useUserAttempts, useUserProgress } from '@/store';
import { colors, spacing } from '@/theme/tokens';

export default function Tests() {
  const params = useLocalSearchParams<{ start?: string }>();
  const userId = useCurrentUserId();
  const now = useNow();
  const session = useLearning((s) => s.sessions[userId] ?? null);
  const mistakes = useLearning((s) => s.mistakes);
  const modules = useContent((s) => s.modules);
  const tests = useContent((s) => s.tests);
  const questions = useContent((s) => s.questions);
  const lessons = useContent((s) => s.lessons);
  // Labels show what a generated test will really contain while the question bank is still small.
  const pool = useMemo(() => Object.values(questions).filter((q) => !q.lessonId || lessons[q.lessonId]?.published !== false).length, [questions, lessons]);
  const untConfig = useSettings((s) => s.untConfig);
  const attempts = useUserAttempts(userId);
  const progress = useUserProgress(userId);
  const [sheet, setSheet] = useState<'topic' | 'exam' | null>(null);

  useEffect(() => {
    if (params.start === 'daily') startDaily();
    else if (params.start === 'unt') startUnt();
    if (params.start) router.setParams({ start: undefined });
  }, [params.start]);

  const openMistakes = mistakes.filter((m) => m.userId === userId && !m.resolved).length;
  const teacherTests = useMemo(() => Object.values(tests).filter((t) => t.kind === 'topic' && t.published), [tests]);
  const recent = attempts.slice(-3).reverse();
  const dailyDone = attempts.some((a) => a.kind === 'daily' && a.testId.endsWith(new Date(now).toISOString().slice(0, 10)));

  const categories = [
    { key: 'daily', title: 'Күнделікті тест', text: `${Math.min(10, pool)} сұрақ · 10 мин${dailyDone ? ' · бүгін тапсырылды' : ''}`, icon: Timer, onPress: startDaily },
    { key: 'unt', title: 'ҰБТ сынақ тесті', text: `${Math.min(untConfig.questionCount, pool)} сұрақ · ${untConfig.timeLimitMin} мин · демо формат`, icon: Trophy, onPress: startUnt },
    { key: 'topic', title: 'Тақырыптық тест', text: 'Модуль бойынша барлық сұрақтар', icon: BookOpenCheck, onPress: () => setSheet('topic') },
    { key: 'exam', title: 'Модульдік емтихан', text: 'Модуль аяқталғаннан кейін ашылады', icon: Award, onPress: () => setSheet('exam') },
    { key: 'mistakes', title: 'Қатемен жұмыс', text: openMistakes ? `${openMistakes} түзетілмеген қате` : 'Қателер жоқ', icon: RefreshCcw, onPress: () => router.push('/mistakes') },
    { key: 'mixed', title: 'Аралас тест', text: `${Math.min(15, pool)} сұрақ барлық модульдерден`, icon: Shuffle, onPress: () => startMixed() },
  ];

  return (
    <Screen title="Тест" back={false} tabBarSpace>
      {session ? (
        <GlassCard variant="accent" onPress={resumeActive} style={{ marginBottom: spacing.lg }} accessibilityLabel={`Аяқталмаған тестті жалғастыру: ${session.title}`}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
            <CirclePlay size={24} color="#fff" />
            <View style={{ flex: 1 }}>
              <Text variant="micro" color="#fff">
                АЯҚТАЛМАҒАН ТЕСТ
              </Text>
              <Text variant="callout" weight="700" numberOfLines={1}>
                {session.title}
              </Text>
              <Text variant="caption">
                {Object.keys(session.responses).length}/{session.questionIds.length} жауап · жалғастыру үшін басыңыз
              </Text>
            </View>
            <ChevronRight size={20} color="#fff" />
          </View>
        </GlassCard>
      ) : null}

      <GlassCard padding={spacing.sm}>
        {categories.map((c, i) => (
          <View key={c.key}>
            {i ? <Divider inset={56} /> : null}
            <ListRow icon={c.icon} title={c.title} subtitle={c.text} onPress={c.onPress} style={{ paddingHorizontal: spacing.sm }} testID={`test-cat-${c.key}`} />
          </View>
        ))}
      </GlassCard>

      {teacherTests.length ? (
        <>
          <SectionHeader title="Мұғалім тесттері" />
          <GlassCard padding={spacing.sm}>
            {teacherTests.map((t, i) => (
              <View key={t.id}>
                {i ? <Divider inset={56} /> : null}
                <ListRow icon={UserRoundPen} title={t.title} subtitle={`${t.questionIds.length} сұрақ · ${Math.round(t.timeLimitSec / 60)} мин`} onPress={() => startTest(t.id)} style={{ paddingHorizontal: spacing.sm }} />
              </View>
            ))}
          </GlassCard>
        </>
      ) : null}

      <SectionHeader title="Соңғы нәтижелер" action="Тарих" onAction={() => router.push('/history')} />
      {recent.length ? (
        <GlassCard padding={spacing.sm}>
          {recent.map((a, i) => (
            <View key={a.id}>
              {i ? <Divider inset={spacing.sm} /> : null}
              <ListRow
                title={a.title}
                subtitle={`${testKindLabel[a.kind]} · ${relativeTime(a.finishedAt, now)}`}
                right={<Chip label={`${a.percent}%`} tone={a.passed ? 'success' : 'error'} size="sm" />}
                onPress={() => router.push(`/quiz/result/${a.id}`)}
                style={{ paddingHorizontal: spacing.sm }}
              />
            </View>
          ))}
        </GlassCard>
      ) : (
        <Notice text="Әзірге тест тапсырылмаған. Күнделікті тесттен бастаңыз!" />
      )}

      <GlassBottomSheet visible={sheet === 'topic'} onClose={() => setSheet(null)} title="Тақырыптық тест" subtitle="Модульді таңдаңыз">
        {modules.map((m, i) => (
          <View key={m.id}>
            {i ? <Divider /> : null}
            <ListRow
              title={`${m.order}. ${m.title}`}
              subtitle={m.period}
              onPress={() => {
                setSheet(null);
                startTopic(m.id);
              }}
            />
          </View>
        ))}
      </GlassBottomSheet>
      <GlassBottomSheet visible={sheet === 'exam'} onClose={() => setSheet(null)} title="Модульдік емтихан" subtitle="Модульдің барлық сабақтары аяқталғанда ашылады">
        {modules.map((m, i) => {
          const done = moduleCompletion(m, progress) === 100;
          const best = attempts.filter((a) => a.testId === m.examTestId).reduce<number | null>((b, a) => (b == null || a.percent > b ? a.percent : b), null);
          return (
            <View key={m.id}>
              {i ? <Divider /> : null}
              <ListRow
                icon={done ? Award : Lock}
                iconColor={done ? colors.violetLiquid : colors.textMuted}
                title={`${m.order}. ${m.title}`}
                subtitle={done ? (best != null ? `Үздік нәтиже: ${best}%` : 'Тапсыруға дайын') : `Аяқталды: ${moduleCompletion(m, progress)}%`}
                onPress={
                  done
                    ? () => {
                        setSheet(null);
                        startTest(m.examTestId);
                      }
                    : undefined
                }
              />
            </View>
          );
        })}
      </GlassBottomSheet>
    </Screen>
  );
}
