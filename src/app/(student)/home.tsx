import { router } from 'expo-router';
import {
  Bell,
  BookMarked,
  Brain,
  CalendarDays,
  ChevronRight,
  ClipboardList,
  Flame,
  GalleryVerticalEnd,
  Hourglass,
  Layers,
  Map as MapIcon,
  Medal,
  Radio,
  Search,
  Sparkles,
  Target,
  Timer,
  TrendingUp,
  Trophy,
} from 'lucide-react-native';
import React, { useMemo } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { openLesson, LessonStatusChip } from '@/components/course/CourseBits';
import { GlassCard, GlassIconButton, GlassView, ProgressBar, ProgressRing } from '@/components/glass';
import { ModuleCover } from '@/components/illustrations/ModuleCover';
import { Avatar, Chip, Notice, SectionHeader, StatTile } from '@/components/ui/primitives';
import { PressableScale } from '@/components/ui/PressableScale';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { performanceByModule, strongWeak, untTargetProgress } from '@/domain/analytics';
import { formatCountdown, formatDateTime, formatTime, greetingFor, relativeTime } from '@/domain/time';
import { useNow } from '@/hooks/useNow';
import { useLeaderboard, useStudentSummary } from '@/hooks/useStudent';
import { useCommunity, useContent, useCurrentUser, useSettings, useStudentProfile, useUserAttempts, useUserProgress } from '@/store';
import { colors, layout, radius, spacing } from '@/theme/tokens';

// `label` is the on-screen text when it differs from `title` (a soft hyphen lets a long word
// break cleanly on narrow phones instead of leaving one letter on the second line).
const QUICK: { title: string; label?: string; icon: typeof Timer; route: string }[] = [
  { title: 'Күнделікті тест', icon: Timer, route: '/tests?start=daily' },
  { title: 'ҰБТ сынақ', icon: Trophy, route: '/tests?start=unt' },
  { title: 'Флеш-карта', icon: Layers, route: '/flashcards' },
  { title: 'Атлас', icon: MapIcon, route: '/atlas' },
  { title: 'ЖИ талдау', icon: Sparkles, route: '/ai' },
  { title: 'Хронология', icon: GalleryVerticalEnd, route: '/timeline' },
  { title: 'Энциклопедия', label: 'Энцикло\u00ADпедия', icon: BookMarked, route: '/encyclopedia' },
  { title: 'Кесте', icon: CalendarDays, route: '/schedule' },
];

export default function Home() {
  const user = useCurrentUser();
  const profile = useStudentProfile(user?.id);
  const now = useNow(1000);
  const { width } = useWindowDimensions();
  const wide = width >= layout.desktopBreakpoint;
  const userId = user?.id ?? '';
  const summary = useStudentSummary(userId, now);
  const attempts = useUserAttempts(userId);
  const progress = useUserProgress(userId);
  const modules = useContent((s) => s.modules);
  const lessons = useContent((s) => s.lessons);
  const liveLessons = useCommunity((s) => s.liveLessons);
  const homework = useCommunity((s) => s.homework);
  const submissions = useCommunity((s) => s.submissions);
  const notifications = useCommunity((s) => s.notifications);
  const users = useCommunity((s) => s.users);
  const dailyGoal = useSettings((s) => s.dailyGoalMin);
  const board = useLeaderboard('week', now);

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
  const perf = useMemo(() => performanceByModule(attempts, modules), [attempts, modules]);
  const { weak } = strongWeak(perf);
  const myRank = board.find((b) => b.userId === userId);
  const lastAttempt = attempts[attempts.length - 1];
  const target = untTargetProgress(summary.avgPercent, profile?.targetScore ?? 15);
  const next = summary.next;
  const nextModule = next ? modules.find((m) => m.id === next.moduleId) : undefined;
  const nextProgress = next ? progress[next.id] : undefined;
  const sectionsDone = nextProgress ? [nextProgress.videoWatched, nextProgress.theoryRead, nextProgress.summaryRead, nextProgress.slidesViewed, nextProgress.testPassed].filter(Boolean).length : 0;
  const goalRatio = Math.min(1, summary.todayMinutes / Math.max(1, dailyGoal));

  const header = (
    <View style={styles.topBar}>
      <PressableScale onPress={() => router.push('/profile')} accessibilityRole="button" accessibilityLabel="Профиль">
        <Avatar name={user?.fullName ?? ''} color={user?.avatarColor} size={46} ring />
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
    <GlassCard variant="glass" padding={0} onPress={() => openLesson(next, summary.access[next.id])} accessibilityLabel={`Оқуды жалғастыру: ${next.title}`} testID="continue-card">
      <View style={{ height: 110, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, overflow: 'hidden' }}>
        {nextModule ? <ModuleCover theme={nextModule.cover} style={StyleSheet.absoluteFill} /> : null}
        <View style={styles.coverLabel}>
          <Text variant="micro" color="#fff">
            ОҚУДЫ ЖАЛҒАСТЫРУ
          </Text>
        </View>
      </View>
      <View style={{ padding: spacing.lg, flexDirection: 'row', gap: spacing.lg, alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <Text variant="caption" tone="lavender" numberOfLines={1}>
            {nextModule ? `${nextModule.order}-модуль · ${nextModule.title}` : ''}
          </Text>
          <Text variant="h3" style={{ marginTop: 4 }} numberOfLines={2}>
            {next.title}
          </Text>
          <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm, alignItems: 'center' }}>
            <LessonStatusChip status={summary.access[next.id]?.status ?? 'available'} />
            <Text variant="micro" tone="muted">
              {sectionsDone}/5 бөлім · {next.durationMin} мин
            </Text>
          </View>
        </View>
        <ProgressRing value={sectionsDone / 5} size={64} stroke={7} label={`${Math.round((sectionsDone / 5) * 100)}%`} />
      </View>
    </GlassCard>
  ) : (
    <GlassCard variant="glass">
      <Text variant="h3">{summary.totalLessons === 0 ? 'Сабақтар әлі жүктелмеген' : 'Барлық қолжетімді сабақтар аяқталды 🎉'}</Text>
      <Text variant="callout" tone="secondary" style={{ marginTop: 4 }}>
        {summary.totalLessons === 0
          ? 'Курс материалдары қосылғанда, бірінші сабақ осы жерде көрінеді.'
          : 'Келесі сабақтар ашылғанша қайталау мен тесттерге көңіл бөліңіз.'}
      </Text>
    </GlassCard>
  );

  const todayRow = (
    <View style={styles.row2}>
      <GlassCard style={{ flex: 1 }} onPress={() => router.push('/streak')} accessibilityLabel={`Оқу сериясы ${summary.streak} күн`}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <Flame size={20} color={colors.warning} />
          <Text variant="caption" tone="secondary">
            Оқу сериясы
          </Text>
        </View>
        <Text variant="title" style={{ marginTop: spacing.sm }}>
          {summary.streak} <Text variant="callout" tone="secondary">күн</Text>
        </Text>
        <Text variant="micro" tone="muted">
          Рекорд: {summary.longest} күн
        </Text>
      </GlassCard>
      <GlassCard style={{ flex: 1 }} accessibilityLabel={`Бүгінгі мақсат: ${summary.todayMinutes} / ${dailyGoal} минут`}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <Target size={20} color={colors.violetLiquid} />
          <Text variant="caption" tone="secondary">
            Бүгінгі мақсат
          </Text>
        </View>
        <Text variant="title" style={{ marginTop: spacing.sm }}>
          {summary.todayMinutes}
          <Text variant="callout" tone="secondary">
            /{dailyGoal} мин
          </Text>
        </Text>
        <ProgressBar value={goalRatio} height={6} style={{ marginTop: 6 }} />
      </GlassCard>
    </View>
  );

  const liveStart = nextLive ? new Date(nextLive.startsAt).getTime() : 0;
  const liveNow = nextLive ? now >= liveStart - 10 * 60_000 : false;
  const teacher = nextLive ? users.find((u) => u.id === nextLive.teacherId) : undefined;
  const liveCard = nextLive ? (
    <GlassCard variant={liveNow ? 'accent' : 'translucent'} onPress={() => router.push(`/live/${nextLive.id}`)} accessibilityLabel={`Тікелей сабақ: ${nextLive.title}`}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <Radio size={18} color={liveNow ? '#fff' : colors.error} />
        <Text variant="micro" color={liveNow ? '#fff' : colors.error}>
          {now >= liveStart ? 'ТІКЕЛЕЙ ЭФИР ЖҮРІП ЖАТЫР' : 'КЕЛЕСІ ТІКЕЛЕЙ САБАҚ'}
        </Text>
      </View>
      <Text variant="h3" style={{ marginTop: spacing.sm }}>
        {nextLive.title}
      </Text>
      <Text variant="caption" tone={liveNow ? 'primary' : 'secondary'} style={{ marginTop: 2 }}>
        {teacher?.displayName} · {formatDateTime(nextLive.startsAt)} (Алматы)
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Hourglass size={14} color={colors.textSecondary} />
          <Text variant="callout" weight="700" style={{ fontVariant: ['tabular-nums'] }}>
            {now >= liveStart ? 'Басталды' : formatCountdown(liveStart - now)}
          </Text>
        </View>
        {/* The whole card is the button; a nested button is invalid on web. */}
        <Chip label={liveNow ? 'Қосылу' : 'Толығырақ'} tone={liveNow ? 'success' : 'violet'} icon={ChevronRight} />
      </View>
    </GlassCard>
  ) : null;

  const quick = (
    <View style={styles.quickGrid}>
      {QUICK.map((q) => {
        const Icon = q.icon;
        return (
          <PressableScale key={q.title} onPress={() => router.push(q.route as never)} style={styles.quickItem} accessibilityRole="button" accessibilityLabel={q.title}>
            <GlassView material="control" radius={18} style={styles.quickIcon}>
              <Icon size={22} color={colors.lavender} />
            </GlassView>
            <Text variant="micro" tone="secondary" align="center" numberOfLines={2} style={{ marginTop: 6, fontSize: 11 }}>
              {q.label ?? q.title}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );

  const overview = (
    <>
      <SectionHeader title="Прогресс" action="Талдау" onAction={() => router.push('/analytics')} />
      <View style={styles.statsWrap}>
        <StatTile icon={BookMarked} label="Курс аяқталды" value={`${summary.completionPct}%`} hint={`${summary.completed}/${summary.totalLessons} сабақ`} />
        <StatTile icon={TrendingUp} label="Орташа нәтиже" value={summary.avgPercent == null ? '—' : `${summary.avgPercent}%`} hint={`${attempts.length} тест`} color={colors.success} />
        <StatTile icon={Target} label="Болжамды ҰБТ балы" value={`${target.projected}/20`} hint={`Мақсат: ${profile?.targetScore ?? 15}`} color={colors.warning} />
        <StatTile icon={Medal} label="Апталық рейтинг" value={myRank ? `#${myRank.rank}` : '—'} hint={`${board.length} оқушы ішінде`} color={colors.gold} />
      </View>
    </>
  );

  const hwBlock = (
    <>
      <SectionHeader title="Үй жұмысы" action="Барлығы" onAction={() => router.push('/homework')} />
      {pendingHw.length ? (
        <View style={{ gap: spacing.sm }}>
          {pendingHw.slice(0, 2).map((h) => {
            const overdue = new Date(h.dueAt).getTime() < now;
            return (
              <GlassCard key={h.id} onPress={() => router.push(`/homework/${h.id}`)} padding={spacing.md}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
                  <ClipboardList size={20} color={overdue ? colors.error : colors.lavender} />
                  <View style={{ flex: 1 }}>
                    <Text variant="callout" weight="600" numberOfLines={1}>
                      {h.title}
                    </Text>
                    <Text variant="caption" tone={overdue ? 'error' : 'secondary'}>
                      {overdue ? 'Мерзімі өтті' : `Мерзімі: ${relativeTime(h.dueAt, now)}`} · {formatDateTime(h.dueAt)}
                    </Text>
                  </View>
                </View>
              </GlassCard>
            );
          })}
        </View>
      ) : (
        <Notice tone="success" text="Барлық үй жұмыстары тапсырылды. Жарайсың!" />
      )}
    </>
  );

  const weakBlock = (
    <>
      <SectionHeader title="Назар аудару керек тақырыптар" action="ЖИ кеңесі" onAction={() => router.push('/ai')} />
      {weak.length ? (
        <View style={{ gap: spacing.sm }}>
          {weak.slice(0, 3).map((w) => (
            <GlassCard key={w.moduleId} onPress={() => router.push(`/module/${w.moduleId}`)} padding={spacing.md}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
                <Brain size={20} color={colors.warning} />
                <View style={{ flex: 1 }}>
                  <Text variant="callout" weight="600" numberOfLines={1}>
                    {w.title}
                  </Text>
                  <Text variant="caption" tone="secondary">
                    Дұрыс жауап: {w.percent}% · {w.total} сұрақ
                  </Text>
                </View>
                <Chip label="Әлсіз" tone="warning" size="sm" />
              </View>
            </GlassCard>
          ))}
        </View>
      ) : (
        <Notice text="Әлсіз тақырыптар әзірге анықталмады. Көбірек тест тапсырған сайын талдау нақтыланады." />
      )}
    </>
  );

  const recent = lastAttempt ? (
    <>
      <SectionHeader title="Соңғы нәтиже" action="Тарих" onAction={() => router.push('/history')} />
      <GlassCard onPress={() => router.push(`/quiz/result/${lastAttempt.id}`)}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.lg }}>
          <ProgressRing value={lastAttempt.percent / 100} size={58} stroke={6} label={`${lastAttempt.percent}%`} />
          <View style={{ flex: 1 }}>
            <Text variant="callout" weight="600" numberOfLines={2}>
              {lastAttempt.title}
            </Text>
            <Text variant="caption" tone="secondary" style={{ marginTop: 2 }}>
              {lastAttempt.correctCount}/{lastAttempt.questionIds.length} дұрыс · {relativeTime(lastAttempt.finishedAt, now)}
            </Text>
          </View>
          <Chip label={lastAttempt.passed ? 'Өтті' : 'Өтпеді'} tone={lastAttempt.passed ? 'success' : 'error'} size="sm" />
        </View>
      </GlassCard>
    </>
  ) : null;

  const left = (
    <>
      {continueCard}
      <View style={{ height: spacing.md }} />
      {todayRow}
      {liveCard ? <View style={{ marginTop: spacing.md }}>{liveCard}</View> : null}
      <SectionHeader title="Жылдам әрекеттер" />
      {quick}
    </>
  );
  const right = (
    <>
      {overview}
      {hwBlock}
      {weakBlock}
      {recent}
      <Text variant="micro" tone="muted" align="center" style={{ marginTop: spacing.xxl }}>
        {Object.keys(lessons).length} сабақ · уақыт Алматы бойынша · {formatTime(now)}
      </Text>
    </>
  );

  return (
    <Screen noHeader tabBarSpace width={wide ? 'wide' : 'reading'} testID="home-screen">
      {header}
      {wide ? (
        <View style={{ flexDirection: 'row', gap: spacing.xxl, alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>{left}</View>
          <View style={{ flex: 1 }}>{right}</View>
        </View>
      ) : (
        <>
          {left}
          {right}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.xl },
  coverLabel: {
    position: 'absolute',
    left: spacing.md,
    bottom: spacing.md,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(0,0,0,0.4)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  row2: { flexDirection: 'row', gap: spacing.md },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.lg },
  quickItem: { width: '25%', alignItems: 'center', paddingHorizontal: 2 },
  quickIcon: { width: 58, height: 58, alignItems: 'center', justifyContent: 'center' },
  statsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
});
