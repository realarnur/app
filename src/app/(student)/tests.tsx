import { router, useLocalSearchParams } from 'expo-router';
import { Award, BookOpenCheck, ChevronRight, CirclePlay, History, Lock, RefreshCcw, Shuffle, Timer, Trophy, UserRoundPen } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { GlassBottomSheet, GlassButton, GlassCard } from '@/components/glass';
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
  const recent = attempts.slice(-4).reverse();
  const dailyDone = attempts.some((a) => a.kind === 'daily' && a.testId.endsWith(new Date(now).toISOString().slice(0, 10)));

  const categories = [
    { key: 'daily', title: 'Күнделікті тест', text: `${Math.min(10, pool)} сұрақ · 10 мин${dailyDone ? ' · бүгін тапсырылды' : ''}`, icon: Timer, onPress: startDaily, accent: !dailyDone },
    { key: 'unt', title: 'ҰБТ сынақ тесті', text: `${Math.min(untConfig.questionCount, pool)} сұрақ · ${untConfig.timeLimitMin} мин · демо формат`, icon: Trophy, onPress: startUnt },
    { key: 'topic', title: 'Тақырыптық тест', text: 'Модуль бойынша барлық сұрақтар', icon: BookOpenCheck, onPress: () => setSheet('topic') },
    { key: 'exam', title: 'Модульдік емтихан', text: 'Модуль аяқталғаннан кейін ашылады', icon: Award, onPress: () => setSheet('exam') },
    { key: 'mistakes', title: 'Қатемен жұмыс', text: openMistakes ? `${openMistakes} түзетілмеген қате` : 'Қателер жоқ', icon: RefreshCcw, onPress: () => router.push('/mistakes') },
    { key: 'mixed', title: 'Аралас тест', text: `${Math.min(15, pool)} сұрақ барлық модульдерден`, icon: Shuffle, onPress: () => startMixed() },
  ];

  return (
    <Screen title="Тест" subtitle="Білімді тексер, қателермен жұмыс жаса" back={false} tabBarSpace>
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

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>
        {categories.map((c) => {
          const Icon = c.icon;
          return (
            <GlassCard key={c.key} variant={c.accent ? 'glass' : 'translucent'} onPress={c.onPress} style={{ flexGrow: 1, flexBasis: 280 }} accessibilityLabel={`${c.title}. ${c.text}`} testID={`test-cat-${c.key}`}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
                <View style={{ width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(121,85,233,0.2)' }}>
                  <Icon size={22} color={colors.lavender} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text variant="callout" weight="700">
                    {c.title}
                  </Text>
                  <Text variant="caption" tone="secondary" style={{ marginTop: 2 }}>
                    {c.text}
                  </Text>
                </View>
                <ChevronRight size={18} color={colors.textMuted} />
              </View>
            </GlassCard>
          );
        })}
      </View>
      <Notice style={{ marginTop: spacing.md }} tone="neutral" text="ҰБТ сынақ тесті — дайындыққа арналған демо формат. Ресми ҰБТ құрылымы мен бағалау ережелері ретінде ұсынылмайды." />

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

      <SectionHeader title="Соңғы нәтижелер" action="Тест тарихы" onAction={() => router.push('/history')} />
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
      <GlassButton title="Толық тест тарихы" icon={History} variant="secondary" full style={{ marginTop: spacing.lg }} onPress={() => router.push('/history')} />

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
