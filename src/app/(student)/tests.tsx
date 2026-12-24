import { router, useLocalSearchParams } from 'expo-router';
import { BookOpenCheck, RefreshCcw, Timer, UserRoundPen } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { GlassBottomSheet } from '@/components/glass';
import { SHEET_CLOSED_MS } from '@/components/glass/GlassBottomSheet';
import { HeroCard } from '@/components/ui/HeroCard';
import { IconTile } from '@/components/ui/IconTile';
import { Divider, ListRow, SectionHeader } from '@/components/ui/primitives';
import { RowGroup } from '@/components/ui/RowGroup';
import { Screen } from '@/components/ui/Screen';
import { practicePool } from '@/domain/testQuestions';
import { formatTimeLimit } from '@/domain/time';
import { useNow } from '@/hooks/useNow';
import { useTestOverview } from '@/hooks/useTests';
import { resumeActive, startDaily, startTest, startTopic, startUnt } from '@/services/testing';
import { useContent, useCurrentUserId, useSettings } from '@/store';
import { spacing } from '@/theme/tokens';

/** Tests tab: the exam rehearsal first, then three ways to practise. Module exams open from the module page. */
export default function Tests() {
  const params = useLocalSearchParams<{ start?: string }>();
  const userId = useCurrentUserId();
  const now = useNow();
  const { session, answered, pool, dailyDone, openMistakes } = useTestOverview(userId, now);
  const modules = useContent((s) => s.modules);
  const lessons = useContent((s) => s.lessons);
  const questions = useContent((s) => s.questions);
  const tests = useContent((s) => s.tests);
  const untConfig = useSettings((s) => s.untConfig);
  const [topicsOpen, setTopicsOpen] = useState(false);

  useEffect(() => {
    if (params.start === 'daily') startDaily();
    else if (params.start === 'unt') startUnt();
    if (params.start) router.setParams({ start: undefined });
  }, [params.start]);

  const teacherTests = useMemo(() => Object.values(tests).filter((t) => t.kind === 'topic' && t.published && t.questionIds.length), [tests]);
  /** Only modules a topic test can really be built from. */
  const topics = useMemo(() => {
    const ready = new Set(practicePool(questions, lessons, modules).map((q) => q.moduleId));
    return modules.filter((m) => ready.has(m.id));
  }, [questions, lessons, modules]);

  return (
    <Screen title="Тест" back={false} tabBarSpace>
      {session ? (
        <HeroCard
          eyebrow="Аяқталмаған тест"
          title={session.title}
          meta={`${answered}/${session.questionIds.length} жауап берілді`}
          progress={answered / Math.max(1, session.questionIds.length)}
          action={{ label: 'Жалғастыру', onPress: resumeActive, testID: 'test-resume', exam: true }}
        />
      ) : (
        <HeroCard
          eyebrow="Демо формат"
          title="ҰБТ сынақ тесті"
          meta={`${Math.min(untConfig.questionCount, pool)} сұрақ · ${untConfig.timeLimitMin} мин`}
          action={{ label: 'Сынақты бастау', onPress: startUnt, testID: 'test-cat-unt', exam: true }}
        />
      )}

      <SectionHeader title="Жаттығу" />
      <RowGroup
        rows={[
          { key: 'daily', left: <IconTile icon={Timer} tone="sun" />, title: 'Күнделікті тест', subtitle: dailyDone ? 'Бүгін тапсырылды' : `${Math.min(10, pool)} сұрақ · 10 мин`, onPress: startDaily, testID: 'test-cat-daily' },
          { key: 'topic', left: <IconTile icon={BookOpenCheck} />, title: 'Тақырып бойынша', subtitle: 'Модульді таңдап, соны ғана қайталау', onPress: () => setTopicsOpen(true), testID: 'test-cat-topic' },
          { key: 'mistakes', left: <IconTile icon={RefreshCcw} tone="coral" />, title: 'Қатемен жұмыс', subtitle: openMistakes ? `${openMistakes} қатені түзету керек` : 'Түзетілмеген қате жоқ', onPress: () => router.push('/mistakes'), testID: 'test-cat-mistakes' },
          ...(session ? [{ key: 'unt', left: <IconTile icon={Timer} tone="success" />, title: 'ҰБТ сынақ тесті', subtitle: `${Math.min(untConfig.questionCount, pool)} сұрақ · ${untConfig.timeLimitMin} мин · демо формат`, onPress: startUnt, testID: 'test-cat-unt' }] : []),
        ]}
      />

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

      <GlassBottomSheet visible={topicsOpen} onClose={() => setTopicsOpen(false)} title="Тақырып бойынша" subtitle={topics.length ? 'Модульді таңдаңыз' : 'Сұрағы бар модуль әзірге жоқ'}>
        {topics.map((m, i) => (
          <View key={m.id}>
            {i ? <Divider inset={spacing.xs} /> : null}
            <ListRow
              title={`${m.order}. ${m.title}`}
              subtitle={m.period}
              onPress={() => {
                setTopicsOpen(false);
                setTimeout(() => startTopic(m.id), SHEET_CLOSED_MS);
              }}
            />
          </View>
        ))}
      </GlassBottomSheet>
    </Screen>
  );
}
