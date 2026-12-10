import { router } from 'expo-router';
import { ClipboardList, Clock, ListChecks, Plus } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { GlassCard, GlassFloatingActionButton, GlassSegmentedControl, ProgressBar } from '@/components/glass';
import { Grid } from '@/components/ui/Grid';
import { Chip, EmptyState, Row } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { formatDateTime } from '@/domain/time';
import { useNow } from '@/hooks/useNow';
import { useTeacherGroups } from '@/hooks/useTeacher';
import { useCommunity, useContent, useCurrentUserId } from '@/store';
import { spacing } from '@/theme/tokens';

type Tab = 'homework' | 'tests';

export default function TeacherWork() {
  const teacherId = useCurrentUserId();
  const now = useNow();
  const groups = useTeacherGroups(teacherId);
  const homework = useCommunity((s) => s.homework);
  const submissions = useCommunity((s) => s.submissions);
  const tests = useContent((s) => s.tests);
  const [tab, setTab] = useState<Tab>('homework');
  const mine = useMemo(() => homework.filter((h) => h.teacherId === teacherId).sort((a, b) => b.assignedAt.localeCompare(a.assignedAt)), [homework, teacherId]);
  const myTests = useMemo(() => Object.values(tests).filter((t) => t.createdBy === teacherId), [tests, teacherId]);

  return (
    <View style={{ flex: 1 }}>
      <Screen title="Тапсырмалар" subtitle="Үй жұмыстары мен тесттер" back={false} tabBarSpace width="wide">
        <GlassSegmentedControl<Tab>
          segments={[
            { key: 'homework', label: `Үй жұмыстары · ${mine.length}`, icon: ClipboardList },
            { key: 'tests', label: `Менің тесттерім · ${myTests.length}`, icon: ListChecks },
          ]}
          value={tab}
          onChange={setTab}
          style={{ marginBottom: spacing.lg }}
        />
        {tab === 'homework' ? (
          <>
            {!mine.length ? <EmptyState icon={ClipboardList} title="Үй жұмысы жоқ" message="Төмендегі батырма арқылы жаңа тапсырма беріңіз." /> : null}
            <Grid>
              {mine.map((h) => {
                const group = groups.find((g) => g.id === h.groupId);
                const subs = submissions.filter((s) => s.homeworkId === h.id);
                const ungraded = subs.filter((s) => s.grade == null).length;
                const total = group?.studentIds.length ?? 0;
                const overdue = new Date(h.dueAt).getTime() < now;
                return (
                  <GlassCard key={h.id} onPress={() => router.push(`/teacher/homework/${h.id}`)} accessibilityLabel={h.title}>
                    <Text variant="callout" weight="700">
                      {h.title}
                    </Text>
                    <Text variant="caption" tone="secondary">
                      {group?.name ?? 'Топ жойылған'}
                    </Text>
                    <Row style={{ marginTop: spacing.md, justifyContent: 'space-between' }}>
                      <Text variant="caption" tone="secondary">
                        Тапсырғандар
                      </Text>
                      <Text variant="caption" weight="700">
                        {subs.length}/{total}
                      </Text>
                    </Row>
                    <ProgressBar value={total ? subs.length / total : 0} height={6} style={{ marginTop: 4 }} />
                    <Row style={{ marginTop: spacing.md }} wrap>
                      <Chip label={formatDateTime(h.dueAt)} icon={Clock} size="sm" tone={overdue ? 'muted' : 'neutral'} />
                      {ungraded ? <Chip label={`${ungraded} тексерілмеген`} tone="warning" size="sm" /> : subs.length ? <Chip label="Барлығы бағаланды" tone="success" size="sm" /> : null}
                    </Row>
                  </GlassCard>
                );
              })}
            </Grid>
          </>
        ) : (
          <>
            {!myTests.length ? <EmptyState icon={ListChecks} title="Тест жоқ" message="Сұрақтар банкінен өз тестіңізді құрастырыңыз." /> : null}
            <Grid>
              {myTests.map((t) => (
                <GlassCard key={t.id} onPress={() => router.push(`/teacher/test-builder?id=${t.id}`)} accessibilityLabel={t.title}>
                  <Text variant="callout" weight="700">
                    {t.title}
                  </Text>
                  <Row style={{ marginTop: spacing.sm }} wrap>
                    <Chip label={`${t.questionIds.length} сұрақ`} size="sm" />
                    <Chip label={t.timeLimitSec ? `${Math.round(t.timeLimitSec / 60)} мин` : 'Уақытсыз'} size="sm" />
                    <Chip label={`Өту шегі ${t.passingScore}%`} size="sm" />
                    <Chip label={t.published ? 'Жарияланған' : 'Жоба'} tone={t.published ? 'success' : 'muted'} size="sm" />
                  </Row>
                </GlassCard>
              ))}
            </Grid>
          </>
        )}
      </Screen>
      <GlassFloatingActionButton
        icon={Plus}
        label={tab === 'homework' ? 'Үй жұмысы' : 'Тест'}
        extended
        aboveTabBar
        onPress={() => router.push(tab === 'homework' ? '/teacher/homework-edit' : '/teacher/test-builder')}
      />
    </View>
  );
}
