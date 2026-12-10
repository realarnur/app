import { router, useLocalSearchParams } from 'expo-router';
import { AlertTriangle, ClipboardList, MessageCircle, UserX } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { View } from 'react-native';
import { BarList, ChartCard, LineChart } from '@/components/charts/charts';
import { GlassButton, GlassCard } from '@/components/glass';
import { Grid } from '@/components/ui/Grid';
import { Avatar, Chip, EmptyState, ListRow, Notice, Row, SectionHeader, StatTile } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { goalTitle } from '@/data/goals';
import { homeworkState, homeworkStateMeta } from '@/domain/homework';
import { formatDate } from '@/domain/time';
import { useNow } from '@/hooks/useNow';
import { moduleAverages, useStudentRows } from '@/hooks/useTeacher';
import { useCommunity, useContent, useCurrentUserId } from '@/store';
import { colors, spacing } from '@/theme/tokens';

export default function StudentDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const teacherId = useCurrentUserId();
  const now = useNow();
  const all = useStudentRows('all', now);
  const row = all.find((r) => r.user.id === id);
  const groups = useCommunity((s) => s.groups);
  const homework = useCommunity((s) => s.homework);
  const submissions = useCommunity((s) => s.submissions);
  const modules = useContent((s) => s.modules);
  const trend = useMemo(() => (row ? row.attempts.slice(-10) : []), [row]);
  if (!row) return <Screen title="Оқушы"><EmptyState icon={UserX} title="Оқушы табылмады" /></Screen>;

  const group = groups.find((g) => g.id === row.groupId);
  const hw = homework.filter((h) => h.groupId === row.groupId);
  const modAvg = moduleAverages([row], modules.map((m) => m.id)).filter((m) => m.percent !== null);
  const message = () => {
    const cid = useCommunity.getState().ensureDirectConversation(teacherId, row.user.id, row.user.fullName);
    router.push(`/messages/${cid}`);
  };

  return (
    <Screen title={row.user.fullName} largeTitle={false} width="wide">
      <GlassCard variant="glass">
        <Row gap={spacing.lg}>
          <Avatar name={row.user.fullName} color={row.user.avatarColor} size={64} />
          <View style={{ flex: 1 }}>
            <Text variant="h2">{row.user.fullName}</Text>
            <Text variant="caption" tone="secondary">
              {group?.name ?? 'Топсыз'}
              {row.profile?.city ? ` · ${row.profile.city}` : ''}
              {row.profile?.school ? ` · ${row.profile.school}` : ''}
            </Text>
            <Row style={{ marginTop: spacing.sm }} wrap>
              {row.profile ? <Chip label={`${goalTitle(row.profile.goal)} · мақсат ${row.profile.targetScore}/20`} size="sm" /> : null}
              {row.atRisk ? <Chip label={row.riskReason ?? ''} icon={AlertTriangle} tone="warning" size="sm" /> : null}
              {!row.live ? <Chip label="Демо статистика" tone="muted" size="sm" /> : null}
            </Row>
          </View>
        </Row>
        <GlassButton title="Хабарлама жазу" icon={MessageCircle} variant="secondary" size="sm" style={{ marginTop: spacing.lg, alignSelf: 'flex-start' }} onPress={message} />
      </GlassCard>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, marginTop: spacing.md }}>
        <StatTile label="Орташа нәтиже" value={row.avgPercent === null ? '—' : `${row.avgPercent}%`} hint={`${row.attempts.length} тест`} />
        <StatTile label="Аяқталған сабақ" value={`${row.completed}`} hint={`${row.completionPct}%`} />
        <StatTile label="Осы аптада" value={`${row.active7} күн`} hint={row.lastActive ? `соңғы: ${formatDate(row.lastActive)}` : 'белсенділік жоқ'} />
      </View>
      <Grid style={{ marginTop: spacing.sm }}>
        <View>
          <SectionHeader title="Нәтиже динамикасы" />
          {trend.length >= 2 ? (
            <ChartCard title="Соңғы тесттер" caption="Әр тесттің пайызы" table={trend.map((a, i) => [`${i + 1}. ${formatDate(a.date)}`, `${a.percent}%`])}>
              <LineChart accessibilityLabel="Соңғы тесттердің нәтижесі" data={trend.map((a, i) => ({ key: `${i}`, label: formatDate(a.date).split(' ')[0], value: a.percent }))} reference={{ value: 80, label: '80%' }} />
            </ChartCard>
          ) : (
            <Notice tone="muted" text="Динамиканы көрсету үшін кемінде 2 тест қажет." />
          )}
        </View>
        <View>
          <SectionHeader title="Тақырыптар" />
          {modAvg.length ? (
            <ChartCard title="Модульдер бойынша нәтиже" table={modAvg.map((m) => [modules.find((x) => x.id === m.moduleId)?.title ?? '', `${m.percent}%`])}>
              <BarList rows={modAvg.map((m) => ({ key: m.moduleId, label: modules.find((x) => x.id === m.moduleId)?.title ?? '', value: m.percent ?? 0 }))} />
            </ChartCard>
          ) : (
            <Notice tone="muted" text="Тақырыптық деректер әзірге жоқ." />
          )}
        </View>
      </Grid>
      <SectionHeader title="Үй жұмыстары" />
      <GlassCard padding={spacing.sm}>
        {!hw.length ? <ListRow title="Үй жұмысы берілмеген" icon={ClipboardList} /> : null}
        {hw.map((h) => {
          const sub = submissions.find((s) => s.homeworkId === h.id && s.studentId === row.user.id);
          const st = homeworkState(h, sub, now);
          return (
            <ListRow
              key={h.id}
              title={h.title}
              subtitle={sub?.grade != null ? `Баға: ${sub.grade}/${h.maxGrade}` : homeworkStateMeta[st].label}
              icon={ClipboardList}
              iconColor={st === 'graded' ? colors.success : st === 'overdue' ? colors.error : colors.lavender}
              chevron={!!sub}
              onPress={sub ? () => router.push(`/teacher/homework/${h.id}?sub=${sub.id}`) : undefined}
            />
          );
        })}
      </GlassCard>
    </Screen>
  );
}
