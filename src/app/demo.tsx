import { router } from 'expo-router';
import { CalendarClock, CheckCheck, Clock, FastForward, GraduationCap, History, RotateCcw, Rewind, ShieldAlert, Unlock, UserCog, Users, Video } from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';
import { GlassButton, GlassCard } from '@/components/glass';
import { Chip, DemoBadge, ListRow, Notice, Row, SectionHeader } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { formatDateTime, formatWeekday } from '@/domain/time';
import { useNow } from '@/hooks/useNow';
import { DEMO_ACCOUNTS, homeFor, roleLabel } from '@/services/auth';
import { demoCompleteCourse, demoCompleteLesson, nextIncompleteLesson } from '@/services/demo';
import { resetDemoFlow } from '@/services/reset';
import { haptic } from '@/services/haptics';
import { resetTo } from '@/services/session';
import { useCommunity, useContent, useCurrentUser, useSession, useSettings } from '@/store';
import { confirm, toast } from '@/store/ui';
import { colors, spacing } from '@/theme/tokens';
import type { Role } from '@/types/models';

const H = 3_600_000;
const D = 24 * H;

export default function DemoPanel() {
  const user = useCurrentUser();
  const now = useNow(1000);
  const offset = useSettings((s) => s.timeOffsetMs);
  const { shiftTime, setTimeOffset } = useSettings.getState();
  const lives = useCommunity((s) => s.liveLessons);
  const lessons = useContent((s) => s.lessons);
  const nextLive = lives.filter((l) => l.status === 'scheduled' && new Date(l.startsAt).getTime() > now).sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0];
  const nextScheduledLesson = Object.values(lessons)
    .filter((l) => l.published && l.releaseAt && new Date(l.releaseAt).getTime() > now)
    .sort((a, b) => (a.releaseAt ?? '').localeCompare(b.releaseAt ?? ''))[0];

  const switchTo = (userId: string, role: Role) => {
    haptic.medium();
    useSession.getState().switchRole(userId, role);
    resetTo(homeFor(role));
  };
  const offsetLabel = () => {
    if (!offset) return 'Нақты уақыт';
    const sign = offset > 0 ? '+' : '−';
    const abs = Math.abs(offset);
    const min = Math.round(abs / 60_000);
    const d = Math.floor(min / 1440);
    const h = Math.floor((min % 1440) / 60);
    const parts = [d && `${d} күн`, h && `${h} сағ`, !d && min % 60 && `${min % 60} мин`].filter(Boolean);
    return parts.length ? sign + parts.join(' ') : 'Нақты уақыт';
  };
  const jumpTo = (iso: string, minutesBefore: number, label: string) => {
    const target = new Date(iso).getTime() - minutesBefore * 60_000;
    setTimeOffset(offset + (target - now));
    toast(label, 'info');
  };

  return (
    <Screen title="Демо басқару" headerRight={<DemoBadge label="Тек прототип" />}>
      <Notice icon={ShieldAlert} tone="warning" text="Бұл бет тек демонстрацияға арналған. Рөл ауыстыру — нақты қауіпсіздік механизмі емес; өндірістік нұсқада рөлдер серверде тексеріледі." />

      <SectionHeader title="Рөлді ауыстыру" />
      <GlassCard padding={spacing.sm}>
        {DEMO_ACCOUNTS.map((a) => (
          <ListRow
            key={a.userId}
            title={`${a.title}${user?.id === a.userId ? ' · ағымдағы' : ''}`}
            subtitle={a.description}
            icon={a.role === 'student' ? GraduationCap : a.role === 'teacher' ? Users : UserCog}
            iconColor={user?.id === a.userId ? colors.success : colors.accentStrong}
            chevron={user?.id !== a.userId}
            onPress={user?.id === a.userId ? undefined : () => switchTo(a.userId, a.role)}
            testID={`switch-${a.role}`}
          />
        ))}
      </GlassCard>
      {user ? (
        <Text variant="caption" tone="muted" style={{ marginTop: spacing.sm }}>
          Қазір: {user.fullName} ({roleLabel[user.role]})
        </Text>
      ) : null}

      <SectionHeader title="Уақыт симуляциясы" />
      <GlassCard variant="glass">
        <Row wrap style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ flexShrink: 1 }}>
            <Text variant="micro" tone="muted">
              СИМУЛЯЦИЯЛАНҒАН УАҚЫТ (АЛМАТЫ)
            </Text>
            <Text variant="h2" style={{ marginTop: 2 }}>
              {formatDateTime(now)}
            </Text>
            <Text variant="caption" tone="secondary">
              {formatWeekday(now)}
            </Text>
          </View>
          <Chip label={offsetLabel()} tone={offset ? 'warning' : 'success'} icon={Clock} />
        </Row>
        <Row wrap style={{ marginTop: spacing.lg }}>
          <GlassButton title="−1 күн" icon={Rewind} size="sm" variant="secondary" onPress={() => shiftTime(-D)} />
          <GlassButton title="+1 сағ" size="sm" variant="secondary" onPress={() => shiftTime(H)} />
          <GlassButton title="+1 күн" icon={FastForward} size="sm" variant="secondary" onPress={() => shiftTime(D)} testID="time-plus-day" />
          <GlassButton title="+7 күн" size="sm" variant="secondary" onPress={() => shiftTime(7 * D)} />
        </Row>
        <GlassButton title="Нақты уақытқа қайту" icon={History} size="sm" variant="ghost" style={{ marginTop: spacing.sm, alignSelf: 'flex-start' }} onPress={() => setTimeOffset(0)} disabled={!offset} />
      </GlassCard>
      <GlassCard padding={spacing.sm} style={{ marginTop: spacing.md }}>
        {nextLive ? (
          <ListRow
            title="Келесі тікелей сабаққа 5 мин қалғанға өту"
            subtitle={`«${nextLive.title}» · ${formatDateTime(nextLive.startsAt)}`}
            icon={Video}
            chevron
            onPress={() => {
              jumpTo(nextLive.startsAt, 5, 'Уақыт тікелей сабақтың алдына жылжытылды');
              router.push(`/live/${nextLive.id}`);
            }}
          />
        ) : null}
        {nextScheduledLesson?.releaseAt ? (
          <ListRow
            title="Жоспарланған сабақтың ашылу уақытына өту"
            subtitle={`«${nextScheduledLesson.title}» · ${formatDateTime(nextScheduledLesson.releaseAt)}`}
            icon={CalendarClock}
            chevron
            onPress={() => jumpTo(nextScheduledLesson.releaseAt!, -1, 'Сабақтың ашылу уақыты келді')}
          />
        ) : null}
      </GlassCard>
      <Text variant="caption" tone="muted" style={{ marginTop: spacing.sm }}>
        Уақыт сабақтардың ашылуына, кестеге, мерзімдерге, сериялар мен рейтингке әсер етеді.
      </Text>

      {user?.role === 'student' ? (
        <>
          <SectionHeader title="Оқу сценарийлері" />
          <GlassCard padding={spacing.sm}>
            <ListRow
              title="Келесі сабақты аяқтау (тест 90%)"
              subtitle="Бөлімдер белгіленіп, міндетті тест нақты бағалау жүйесімен тапсырылады"
              icon={Unlock}
              onPress={() => {
                const id = nextIncompleteLesson(user.id);
                if (!id) return toast('Барлық сабақ аяқталған', 'info');
                const ok = demoCompleteLesson(user.id, id, 90);
                toast(ok ? `«${lessons[id]?.title}» аяқталды` : 'Сабақ аяқталмады', ok ? 'success' : 'error');
              }}
              testID="demo-complete-next"
            />
            <ListRow
              title="Курсты толық аяқтау + ҰБТ сынағы 85%"
              subtitle="Сертификат сценарийін тексеру үшін"
              icon={CheckCheck}
              onPress={async () => {
                if (!(await confirm({ title: 'Курсты аяқтау', message: 'Барлық сабақ аяқталып, ҰБТ сынағының демо нәтижесі қосылады.', confirmLabel: 'Аяқтау' }))) return;
                const n = demoCompleteCourse(user.id);
                toast(`${n} сабақ аяқталды`, 'success');
              }}
            />
          </GlassCard>
        </>
      ) : null}

      <SectionHeader title="Деректер" />
      <GlassButton
        title="Демо деректерін қалпына келтіру"
        icon={RotateCcw}
        variant="danger"
        full
        onPress={async () => {
          if (await confirm({ title: 'Қалпына келтіру', message: 'Барлық деректер бастапқы демо күйіне оралады. Уақыт симуляциясы да тазаланады.', confirmLabel: 'Қалпына келтіру', destructive: true })) {
            await resetDemoFlow();
          }
        }}
        testID="demo-reset"
      />
    </Screen>
  );
}
