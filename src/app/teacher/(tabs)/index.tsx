import { router } from 'expo-router';
import { AlertTriangle, Bell, BookOpenCheck, ClipboardCheck, ClipboardPlus, ListChecks, Megaphone, MessageCircle, Users, Video } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { View } from 'react-native';
import { BarList, ChartCard, ColumnChart } from '@/components/charts/charts';
import { GlassCard, GlassIconButton } from '@/components/glass';
import { LiveCard } from '@/components/live/LiveCard';
import { Grid } from '@/components/ui/Grid';
import { Avatar, ListRow, Row, SectionHeader, StatTile } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { formatDate, greetingFor, relativeTime } from '@/domain/time';
import { livePhase } from '@/hooks/useLive';
import { useNow } from '@/hooks/useNow';
import { moduleAverages, useStudentRows, useTeacherGroups } from '@/hooks/useTeacher';
import { useCommunity, useContent, useCurrentUser, useUserMap } from '@/store';
import { colors, spacing } from '@/theme/tokens';

export default function TeacherHome() {
  const user = useCurrentUser();
  const teacherId = user?.id ?? '';
  const now = useNow();
  const groups = useTeacherGroups(teacherId);
  const groupIds = useMemo(() => groups.map((g) => g.id), [groups]);
  const rows = useStudentRows(groupIds, now);
  const homework = useCommunity((s) => s.homework);
  const submissions = useCommunity((s) => s.submissions);
  const lives = useCommunity((s) => s.liveLessons);
  const notifications = useCommunity((s) => s.notifications);
  const modules = useContent((s) => s.modules);
  const users = useUserMap();

  const myHw = homework.filter((h) => h.teacherId === teacherId);
  const pending = submissions
    .filter((s) => s.grade == null && myHw.some((h) => h.id === s.homeworkId))
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  const upcoming = lives
    .filter((l) => l.teacherId === teacherId && ['upcoming', 'waiting', 'live'].includes(livePhase(l, now)))
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const atRisk = rows.filter((r) => r.atRisk);
  const avgAll = rows.filter((r) => r.avgPercent !== null);
  const groupAvg = avgAll.length ? Math.round(avgAll.reduce((s, r) => s + (r.avgPercent ?? 0), 0) / avgAll.length) : null;
  const unread = notifications.filter((n) => n.userId === teacherId && !n.read).length;
  const modAvg = moduleAverages(rows, modules.slice(0, 10).map((m) => m.id)).filter((m) => m.percent !== null);

  const actions = [
    { title: 'Үй жұмысы', icon: ClipboardPlus, route: '/teacher/homework-edit' },
    { title: 'Тікелей сабақ', icon: Video, route: '/teacher/live-edit' },
    { title: 'Тест құрастыру', icon: ListChecks, route: '/teacher/test-builder' },
    { title: 'Хабарландыру', icon: Megaphone, route: '/teacher/announce' },
    { title: 'Сабақтарды басқару', icon: BookOpenCheck, route: '/teacher/lessons' },
    { title: 'Хабарламалар', icon: MessageCircle, route: '/messages' },
  ];

  return (
    <Screen
      title={`${greetingFor(now)}, ${user?.displayName ?? ''}`}
      subtitle={`${formatDate(now, true)} · Мұғалім кабинеті`}
      back={false}
      tabBarSpace
      width="wide"
      headerRight={<GlassIconButton icon={Bell} label="Хабарландырулар" badge={unread} onPress={() => router.push('/notifications')} />}
    >
      <Grid columns={undefined}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>
          <StatTile label="Топтар" value={`${groups.length}`} hint={`${rows.length} оқушы`} icon={Users} />
          <StatTile label="Тексеруді күтуде" value={`${pending.length}`} hint="үй жұмысы" icon={ClipboardCheck} color={pending.length ? colors.warning : undefined} />
          <StatTile label="Орташа нәтиже" value={groupAvg === null ? '—' : `${groupAvg}%`} hint="барлық тест" icon={ListChecks} />
          <StatTile label="Назар аудару" value={`${atRisk.length}`} hint="оқушы" icon={AlertTriangle} color={atRisk.length ? colors.error : undefined} />
        </View>
      </Grid>

      <SectionHeader title="Жылдам әрекеттер" />
      <Grid columns={undefined}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {actions.map((a) => (
            <GlassCard key={a.title} padding={spacing.md} style={{ flexGrow: 1, flexBasis: 150 }} onPress={() => router.push(a.route as never)} accessibilityLabel={a.title}>
              <a.icon size={22} color={colors.lavender} />
              <Text variant="callout" weight="600" style={{ marginTop: spacing.sm }}>
                {a.title}
              </Text>
            </GlassCard>
          ))}
        </View>
      </Grid>

      <Grid style={{ marginTop: spacing.sm }}>
        <View>
          <SectionHeader title="Жақын тікелей сабақтар" action="Кесте" onAction={() => router.push('/teacher/schedule')} />
          {upcoming.length ? (
            <View style={{ gap: spacing.sm }}>
              {upcoming.slice(0, 2).map((l) => (
                <LiveCard key={l.id} live={l} now={now} userId={teacherId} groupName={groups.find((g) => g.id === l.groupId)?.name} onPress={() => router.push(`/teacher/live-edit?id=${l.id}`)} />
              ))}
            </View>
          ) : (
            <GlassCard>
              <Text variant="callout" tone="secondary">
                Жоспарланған сабақ жоқ.
              </Text>
            </GlassCard>
          )}
        </View>
        <View>
          <SectionHeader title="Тексеруді күтетін жұмыстар" action="Барлығы" onAction={() => router.push('/teacher/work')} />
          <GlassCard padding={spacing.sm}>
            {pending.length ? (
              pending.slice(0, 4).map((s) => {
                const h = myHw.find((x) => x.id === s.homeworkId);
                const st = users.get(s.studentId);
                return (
                  <ListRow
                    key={s.id}
                    title={st?.fullName ?? 'Оқушы'}
                    subtitle={`${h?.title ?? ''} · ${relativeTime(s.submittedAt, now)}${s.late ? ' · кешіктірілген' : ''}`}
                    left={<Avatar name={st?.fullName ?? '?'} color={st?.avatarColor} size={36} />}
                    chevron
                    onPress={() => router.push(`/teacher/homework/${s.homeworkId}?sub=${s.id}`)}
                  />
                );
              })
            ) : (
              <ListRow title="Барлық жұмыс тексерілді" icon={ClipboardCheck} iconColor={colors.success} />
            )}
          </GlassCard>
        </View>
      </Grid>

      <Grid style={{ marginTop: spacing.sm }}>
        <View>
          <SectionHeader title="Назар аудару қажет оқушылар" />
          <GlassCard padding={spacing.sm}>
            {atRisk.length ? (
              atRisk.slice(0, 5).map((r) => (
                <ListRow
                  key={r.user.id}
                  title={r.user.fullName}
                  subtitle={r.riskReason ?? ''}
                  left={<Avatar name={r.user.fullName} color={r.user.avatarColor} size={36} />}
                  right={<AlertTriangle size={16} color={colors.warning} />}
                  onPress={() => router.push(`/teacher/student/${r.user.id}`)}
                />
              ))
            ) : (
              <ListRow title="Барлық оқушы қалыпты қарқынмен оқуда" icon={Users} iconColor={colors.success} />
            )}
          </GlassCard>
        </View>
        <View>
          <SectionHeader title="Топтар бойынша нәтиже" />
          <ChartCard
            title="Топтың орташа тест нәтижесі"
            caption="Барлық тапсырылған тест, %"
            table={groups.map((g) => {
              const list = rows.filter((r) => r.groupId === g.id && r.avgPercent !== null);
              return [g.name, list.length ? `${Math.round(list.reduce((s, r) => s + (r.avgPercent ?? 0), 0) / list.length)}%` : '—'];
            })}
          >
            <ColumnChart
              accessibilityLabel="Топтардың орташа нәтижесі"
              max={100}
              format={(v) => `${Math.round(v)}%`}
              data={groups.map((g) => {
                const list = rows.filter((r) => r.groupId === g.id && r.avgPercent !== null);
                return { key: g.id, label: g.name.replace('ҰБТ-2027 · ', ''), value: list.length ? list.reduce((s, r) => s + (r.avgPercent ?? 0), 0) / list.length : 0 };
              })}
            />
          </ChartCard>
        </View>
      </Grid>

      {modAvg.length ? (
        <>
          <SectionHeader title="Тақырыптар бойынша (менің топтарым)" />
          <ChartCard title="Модульдер бойынша орташа нәтиже" caption="Әлсіз тақырыптар жоғарыда" table={modAvg.map((m) => [modules.find((x) => x.id === m.moduleId)?.title ?? m.moduleId, `${m.percent}% (${m.n} тест)`])}>
            <BarList
              rows={modAvg
                .sort((a, b) => (a.percent ?? 0) - (b.percent ?? 0))
                .map((m) => ({ key: m.moduleId, label: modules.find((x) => x.id === m.moduleId)?.title ?? m.moduleId, value: m.percent ?? 0, note: `${m.n} тест` }))}
            />
          </ChartCard>
        </>
      ) : null}
      <Row style={{ height: spacing.xl }} />
    </Screen>
  );
}
