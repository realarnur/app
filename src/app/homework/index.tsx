import { router } from 'expo-router';
import { ClipboardCheck, Clock } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { GlassCard, GlassSegmentedControl } from '@/components/glass';
import { Chip, EmptyState, Row } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { homeworkState, homeworkStateMeta, type HomeworkState } from '@/domain/homework';
import { formatCountdown, formatDateTime } from '@/domain/time';
import { useNow } from '@/hooks/useNow';
import { useCommunity, useContent, useCurrentUserId, useStudentProfile } from '@/store';
import { spacing } from '@/theme/tokens';

type Filter = 'active' | 'done' | 'all';

export default function HomeworkList() {
  const userId = useCurrentUserId();
  const profile = useStudentProfile(userId);
  const homework = useCommunity((s) => s.homework);
  const submissions = useCommunity((s) => s.submissions);
  const lessons = useContent((s) => s.lessons);
  const now = useNow();
  const [filter, setFilter] = useState<Filter>('active');

  const rows = useMemo(() => {
    return homework
      .filter((h) => h.groupId === profile?.groupId)
      .map((h) => {
        const sub = submissions.find((s) => s.homeworkId === h.id && s.studentId === userId);
        return { h, sub, state: homeworkState(h, sub, now) };
      })
      .sort((a, b) => a.h.dueAt.localeCompare(b.h.dueAt));
  }, [homework, submissions, profile, userId, now]);

  const isActive = (s: HomeworkState) => s === 'todo' || s === 'overdue';
  const visible = rows.filter((r) => (filter === 'all' ? true : filter === 'active' ? isActive(r.state) : !isActive(r.state)));
  const activeCount = rows.filter((r) => isActive(r.state)).length;

  return (
    <Screen title="Үй жұмыстары" subtitle={profile?.groupId ? `${activeCount} белсенді тапсырма` : 'Сіз әлі топқа қосылмағансыз'}>
      <GlassSegmentedControl<Filter>
        segments={[
          { key: 'active', label: `Белсенді · ${activeCount}` },
          { key: 'done', label: 'Тапсырылған' },
          { key: 'all', label: 'Барлығы' },
        ]}
        value={filter}
        onChange={setFilter}
      />
      <View style={{ gap: spacing.md, marginTop: spacing.lg }}>
        {!visible.length ? <EmptyState icon={ClipboardCheck} title="Тапсырма жоқ" message={filter === 'active' ? 'Барлық тапсырма орындалды. Жарайсыз!' : 'Бұл бөлімде әзірге ештеңе жоқ.'} /> : null}
        {visible.map(({ h, sub, state }) => {
          const meta = homeworkStateMeta[state];
          const due = new Date(h.dueAt).getTime();
          return (
            <GlassCard key={h.id} onPress={() => router.push(`/homework/${h.id}`)} accessibilityLabel={`${h.title}, ${meta.label}`}>
              <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Text variant="callout" weight="700" style={{ flex: 1 }}>
                  {h.title}
                </Text>
                {state === 'graded' && sub?.grade != null ? (
                  <Text variant="h3" tone="success">
                    {sub.grade}/{h.maxGrade}
                  </Text>
                ) : null}
              </Row>
              {h.lessonId && lessons[h.lessonId] ? (
                <Text variant="caption" tone="lavender" style={{ marginTop: 2 }}>
                  {lessons[h.lessonId].title}
                </Text>
              ) : null}
              <Text variant="caption" tone="secondary" numberOfLines={2} style={{ marginTop: spacing.xs }}>
                {h.description}
              </Text>
              <Row style={{ marginTop: spacing.sm }} wrap>
                <Chip label={meta.label} tone={meta.tone} size="sm" />
                <Chip
                  label={state === 'todo' ? `${formatCountdown(due - now)} қалды` : `Мерзімі: ${formatDateTime(h.dueAt)}`}
                  icon={Clock}
                  size="sm"
                  tone={state === 'todo' && due - now < 86_400_000 ? 'warning' : 'muted'}
                />
                {sub?.late ? <Chip label="Кешіктірілген" tone="warning" size="sm" /> : null}
              </Row>
            </GlassCard>
          );
        })}
      </View>
    </Screen>
  );
}
