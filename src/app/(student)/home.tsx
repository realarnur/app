import { router } from 'expo-router';
import { Bell, ChevronRight, ClipboardList, Flame, Radio, Search, Target } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { openLesson } from '@/components/course/CourseBits';
import { GlassCard, GlassIconButton, ProgressBar, ProgressRing } from '@/components/glass';
import { Avatar, SectionHeader } from '@/components/ui/primitives';
import { PressableScale } from '@/components/ui/PressableScale';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { formatCountdown, formatDateTime, greetingFor, relativeTime } from '@/domain/time';
import { useNow } from '@/hooks/useNow';
import { useStudentSummary } from '@/hooks/useStudent';
import { useCommunity, useContent, useCurrentUser, useSettings, useStudentProfile, useUserProgress } from '@/store';
import { colors, spacing } from '@/theme/tokens';

export default function Home() {
  const user = useCurrentUser();
  const profile = useStudentProfile(user?.id);
  const now = useNow(1000);
  const userId = user?.id ?? '';
  const summary = useStudentSummary(userId, now);
  const progress = useUserProgress(userId);
  const modules = useContent((s) => s.modules);
  const liveLessons = useCommunity((s) => s.liveLessons);
  const homework = useCommunity((s) => s.homework);
  const submissions = useCommunity((s) => s.submissions);
  const notifications = useCommunity((s) => s.notifications);
  const dailyGoal = useSettings((s) => s.dailyGoalMin);

  const unread = notifications.filter((n) => n.userId === userId && !n.read).length;
  const groupId = profile?.groupId;
  const nextLive = useMemo(
    () =>
      liveLessons
        .filter((l) => l.groupId === groupId && l.status === 'scheduled' && new Date(l.startsAt).getTime() + l.durationMin * 60_000 > now)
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
  const nextProgress = next ? progress[next.id] : undefined;
  const sectionsDone = nextProgress ? [nextProgress.videoWatched, nextProgress.theoryRead, nextProgress.summaryRead, nextProgress.slidesViewed, nextProgress.testPassed].filter(Boolean).length : 0;
  const goalRatio = Math.min(1, summary.todayMinutes / Math.max(1, dailyGoal));

  const header = (
    <View style={styles.topBar}>
      <PressableScale onPress={() => router.push('/profile')} accessibilityRole="button" accessibilityLabel="Профиль">
        <Avatar name={user?.fullName ?? ''} color={user?.avatarColor} size={44} />
      </PressableScale>
      <View style={{ flex: 1 }}>
        <Text variant="caption" tone="secondary">
          {greetingFor(now)},
        </Text>
        <Text variant="h2" numberOfLines={1}>
          {user?.displayName ?? 'Оқушы'}
        </Text>
      </View>
      <GlassIconButton icon={Search} label="Іздеу" onPress={() => router.push('/search')} testID="home-search" />
      <GlassIconButton icon={Bell} label={`Хабарландырулар, ${unread} оқылмаған`} badge={unread} onPress={() => router.push('/notifications')} testID="home-bell" />
    </View>
  );

  const continueCard = next ? (
    <GlassCard variant="glass" onPress={() => openLesson(next, summary.access[next.id])} accessibilityLabel={`Оқуды жалғастыру: ${next.title}`} testID="continue-card">
      <View style={{ flexDirection: 'row', gap: spacing.lg, alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <Text variant="micro" tone="muted">
            ОҚУДЫ ЖАЛҒАСТЫРУ
          </Text>
          <Text variant="h3" style={{ marginTop: 4 }} numberOfLines={2}>
            {next.title}
          </Text>
          <Text variant="caption" tone="secondary" style={{ marginTop: 2 }} numberOfLines={1}>
            {nextModule ? `${nextModule.order}-модуль · ` : ''}
            {sectionsDone}/5 бөлім
          </Text>
        </View>
        <ProgressRing value={sectionsDone / 5} size={56} stroke={6} label={`${Math.round((sectionsDone / 5) * 100)}%`} />
      </View>
    </GlassCard>
  ) : (
    <GlassCard variant="glass">
      <Text variant="h3">{summary.totalLessons === 0 ? 'Сабақтар әлі жүктелмеген' : 'Қолжетімді сабақтар аяқталды'}</Text>
      <Text variant="callout" tone="secondary" style={{ marginTop: 4 }}>
        {summary.totalLessons === 0 ? 'Курс қосылғанда, бірінші сабақ осы жерде көрінеді.' : 'Келесі сабақ ашылғанша тест тапсырып, қайталаңыз.'}
      </Text>
    </GlassCard>
  );

  const todayRow = (
    <View style={styles.row2}>
      <GlassCard style={{ flex: 1 }} onPress={() => router.push('/streak')} accessibilityLabel={`Оқу сериясы ${summary.streak} күн`}>
        <View style={styles.tileHead}>
          <Flame size={18} color={colors.warning} />
          <Text variant="caption" tone="secondary">
            Серия
          </Text>
        </View>
        <Text variant="title" style={{ marginTop: spacing.sm }}>
          {summary.streak} <Text variant="callout" tone="secondary">күн</Text>
        </Text>
      </GlassCard>
      <GlassCard style={{ flex: 1 }} accessibilityLabel={`Бүгін: ${summary.todayMinutes} / ${dailyGoal} минут`}>
        <View style={styles.tileHead}>
          <Target size={18} color={colors.accentLight} />
          <Text variant="caption" tone="secondary">
            Бүгін
          </Text>
        </View>
        <Text variant="title" style={{ marginTop: spacing.sm }}>
          {summary.todayMinutes}
          <Text variant="callout" tone="secondary">
            /{dailyGoal} мин
          </Text>
        </Text>
        <ProgressBar value={goalRatio} height={5} style={{ marginTop: 6 }} />
      </GlassCard>
    </View>
  );

  const liveStart = nextLive ? new Date(nextLive.startsAt).getTime() : 0;
  const liveNow = nextLive ? now >= liveStart - 10 * 60_000 : false;
  const liveCard = nextLive ? (
    <GlassCard variant={liveNow ? 'accent' : 'translucent'} onPress={() => router.push(`/live/${nextLive.id}`)} accessibilityLabel={`Тікелей сабақ: ${nextLive.title}`}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <Radio size={20} color={liveNow ? '#fff' : colors.error} />
        <View style={{ flex: 1 }}>
          <Text variant="callout" weight="700" numberOfLines={1}>
            {nextLive.title}
          </Text>
          <Text variant="caption" tone={liveNow ? 'primary' : 'secondary'} style={{ fontVariant: ['tabular-nums'] }}>
            {now >= liveStart ? 'Тікелей эфир жүріп жатыр' : `${formatDateTime(nextLive.startsAt)} · ${formatCountdown(liveStart - now)}`}
          </Text>
        </View>
        <ChevronRight size={18} color={liveNow ? '#fff' : colors.textMuted} />
      </View>
    </GlassCard>
  ) : null;

  const hwBlock = pendingHw.length ? (
    <>
      <SectionHeader title="Үй жұмысы" action="Барлығы" onAction={() => router.push('/homework')} />
      <View style={{ gap: spacing.sm }}>
        {pendingHw.slice(0, 2).map((h) => {
          const overdue = new Date(h.dueAt).getTime() < now;
          return (
            <GlassCard key={h.id} onPress={() => router.push(`/homework/${h.id}`)} padding={spacing.md}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
                <ClipboardList size={20} color={overdue ? colors.error : colors.accentPale} />
                <View style={{ flex: 1 }}>
                  <Text variant="callout" weight="600" numberOfLines={1}>
                    {h.title}
                  </Text>
                  <Text variant="caption" tone={overdue ? 'error' : 'secondary'}>
                    {overdue ? 'Мерзімі өтті' : `Мерзімі: ${relativeTime(h.dueAt, now)}`}
                  </Text>
                </View>
              </View>
            </GlassCard>
          );
        })}
      </View>
    </>
  ) : null;

  return (
    <Screen noHeader tabBarSpace testID="home-screen">
      {header}
      {continueCard}
      <View style={{ height: spacing.md }} />
      {todayRow}
      {liveCard ? <View style={{ marginTop: spacing.md }}>{liveCard}</View> : null}
      {hwBlock}
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.xl },
  row2: { flexDirection: 'row', gap: spacing.md },
  tileHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
