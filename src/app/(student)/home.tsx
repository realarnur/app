import { router } from 'expo-router';
import { Bell, CirclePlay, ClipboardList, Flame, Radio, RefreshCcw, Timer } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { openLesson } from '@/components/course/CourseBits';
import { GlassCard, GlassIconButton, ProgressBar } from '@/components/glass';
import { HeroCard } from '@/components/ui/HeroCard';
import { IconTile } from '@/components/ui/IconTile';
import { Avatar, SectionHeader } from '@/components/ui/primitives';
import { PressableScale } from '@/components/ui/PressableScale';
import { RowGroup } from '@/components/ui/RowGroup';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { DAY_MS, formatCountdown, greetingFor, relativeTime } from '@/domain/time';
import { useNow } from '@/hooks/useNow';
import { useStudentSummary } from '@/hooks/useStudent';
import { useTestOverview } from '@/hooks/useTests';
import { resumeActive, startDaily } from '@/services/testing';
import { useCommunity, useContent, useCurrentUser, useSettings, useStudentProfile, useUserProgress } from '@/store';
import { colors, spacing } from '@/theme/tokens';

/** Home answers one question: what should I do now? The next lesson, then today's short list. */
export default function Home() {
  const user = useCurrentUser();
  const userId = user?.id ?? '';
  const profile = useStudentProfile(user?.id);
  const now = useNow();
  const summary = useStudentSummary(userId, now);
  const tests = useTestOverview(userId, now);
  const progress = useUserProgress(userId);
  const modules = useContent((s) => s.modules);
  const liveLessons = useCommunity((s) => s.liveLessons);
  const homework = useCommunity((s) => s.homework);
  const submissions = useCommunity((s) => s.submissions);
  const notifications = useCommunity((s) => s.notifications);
  const dailyGoal = useSettings((s) => s.dailyGoalMin);

  const unread = notifications.filter((n) => n.userId === userId && !n.read).length;
  const groupId = profile?.groupId;
  /** Only a lesson that is on now or starts within a day belongs in today's list. */
  const nextLive = useMemo(
    () =>
      liveLessons
        .filter((l) => {
          const start = new Date(l.startsAt).getTime();
          return l.groupId === groupId && l.status === 'scheduled' && start + l.durationMin * 60_000 > now && start - now < DAY_MS;
        })
        .sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0],
    [liveLessons, groupId, now],
  );
  const pendingHw = useMemo(
    () =>
      homework
        .filter((h) => h.groupId === groupId && !submissions.some((s) => s.homeworkId === h.id && s.studentId === userId))
        .sort((a, b) => a.dueAt.localeCompare(b.dueAt)),
    [homework, submissions, groupId, userId],
  );

  const next = summary.next;
  const nextModule = next ? modules.find((m) => m.id === next.moduleId) : undefined;
  const p = next ? progress[next.id] : undefined;
  const sectionsDone = p ? [p.videoWatched, p.theoryRead, p.summaryRead, p.slidesViewed, p.testPassed].filter(Boolean).length : 0;

  const rows: React.ComponentProps<typeof RowGroup>['rows'] = [];
  if (tests.session) {
    rows.push({
      key: 'session',
      left: <IconTile icon={CirclePlay} tone="sun" />,
      title: 'Аяқталмаған тест',
      subtitle: `${Object.keys(tests.session.responses).length}/${tests.session.questionIds.length} жауап берілді`,
      onPress: resumeActive,
      testID: 'today-session',
    });
  }
  if (nextLive) {
    const start = new Date(nextLive.startsAt).getTime();
    rows.push({
      key: 'live',
      left: <IconTile icon={Radio} tone="coral" />,
      title: nextLive.title,
      subtitle: now >= start ? 'Тікелей эфир жүріп жатыр' : `${formatCountdown(start - now)} кейін басталады`,
      onPress: () => router.push(`/live/${nextLive.id}`),
      testID: 'today-live',
    });
  }
  if (pendingHw.length) {
    const h = pendingHw[0];
    const due = new Date(h.dueAt).getTime() < now ? 'Мерзімі өтті' : `Мерзімі: ${relativeTime(h.dueAt, now)}`;
    rows.push({
      key: 'homework',
      left: <IconTile icon={ClipboardList} />,
      title: pendingHw.length > 1 ? `Үй жұмысы: ${pendingHw.length} тапсырма` : h.title,
      subtitle: due,
      onPress: () => (pendingHw.length > 1 ? router.push('/homework') : router.push(`/homework/${h.id}`)),
      testID: 'today-homework',
    });
  }
  if (!tests.dailyDone && tests.pool) {
    rows.push({
      key: 'daily',
      left: <IconTile icon={Timer} tone="sun" />,
      title: 'Күнделікті тест',
      subtitle: `${Math.min(10, tests.pool)} сұрақ · 10 мин`,
      onPress: startDaily,
      testID: 'today-daily',
    });
  }
  if (tests.openMistakes) {
    rows.push({
      key: 'mistakes',
      left: <IconTile icon={RefreshCcw} tone="coral" />,
      title: 'Қатемен жұмыс',
      subtitle: `${tests.openMistakes} қатені түзету керек`,
      onPress: () => router.push('/mistakes'),
      testID: 'today-mistakes',
    });
  }

  return (
    <Screen noHeader tabBarSpace testID="home-screen">
      <View style={styles.topBar}>
        <PressableScale onPress={() => router.push('/profile')} accessibilityRole="button" accessibilityLabel="Профиль" style={styles.person} testID="home-profile">
          <Avatar name={user?.fullName ?? ''} color={user?.avatarColor} size={44} />
          <View style={{ flex: 1 }}>
            <Text variant="caption" tone="secondary">
              {greetingFor(now)}
            </Text>
            <Text variant="h3" numberOfLines={1}>
              {user?.displayName ?? 'Оқушы'}
            </Text>
          </View>
        </PressableScale>
        <GlassIconButton icon={Bell} label={`Хабарландырулар, ${unread} оқылмаған`} badge={unread} onPress={() => router.push('/notifications')} testID="home-bell" />
      </View>

      {next ? (
        <HeroCard
          eyebrow={sectionsDone ? 'Жалғастыру' : 'Келесі сабақ'}
          title={next.title}
          meta={`${nextModule ? `${nextModule.order}-модуль · ` : ''}${sectionsDone}/5 бөлім`}
          progress={sectionsDone / 5}
          action={{ label: sectionsDone ? 'Оқуды жалғастыру' : 'Сабақты бастау', onPress: () => openLesson(next, summary.access[next.id]), testID: 'continue-card' }}
        />
      ) : (
        <HeroCard
          eyebrow="Сабақ"
          title={summary.totalLessons === 0 ? 'Сабақтар әлі жүктелмеген' : 'Қолжетімді сабақтар аяқталды'}
          meta={summary.totalLessons === 0 ? 'Курс қосылғанда, бірінші сабақ осы жерде көрінеді.' : 'Келесі сабақ ашылғанша тест тапсырып, қайталаңыз.'}
          action={summary.totalLessons === 0 ? undefined : { label: 'Тестке өту', onPress: () => router.push('/tests') }}
        />
      )}

      <GlassCard style={{ marginTop: spacing.md }} onPress={() => router.push('/streak')} accessibilityLabel={`Бүгін ${summary.todayMinutes} / ${dailyGoal} минут, оқу сериясы ${summary.streak} күн`} testID="home-goal">
        <View style={styles.goalRow}>
          <Text variant="callout" weight="600" style={{ flex: 1 }}>
            Бүгін {summary.todayMinutes}/{dailyGoal} мин
          </Text>
          <Flame size={18} color={colors.flame} fill={summary.streak ? colors.flame : 'transparent'} />
          <Text variant="callout" weight="600">
            {summary.streak} күн
          </Text>
        </View>
        <ProgressBar value={summary.todayMinutes / Math.max(1, dailyGoal)} height={6} style={{ marginTop: spacing.md }} />
      </GlassCard>

      {rows.length ? <SectionHeader title="Бүгінге" /> : null}
      {rows.length ? <RowGroup rows={rows} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.xl },
  person: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  goalRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
});
