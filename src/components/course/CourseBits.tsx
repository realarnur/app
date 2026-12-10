import { router } from 'expo-router';
import { CalendarClock, CheckCircle2, CirclePlay, Clock, Lock, PlayCircle } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { toast } from '@/store/ui';
import { formatDateTime } from '@/domain/time';
import type { LessonAccess } from '@/domain/unlocking';
import { alpha, colors, radius, spacing } from '@/theme/tokens';
import type { Lesson, LessonProgress, LessonStatus } from '@/types/models';
import { Chip, type ChipTone } from '../ui/primitives';
import { PressableScale } from '../ui/PressableScale';
import { Text } from '../ui/Text';

export const statusMeta: Record<LessonStatus, { label: string; tone: ChipTone; icon: typeof Lock }> = {
  available: { label: 'Қолжетімді', tone: 'accent', icon: PlayCircle },
  in_progress: { label: 'Орындалуда', tone: 'warning', icon: CirclePlay },
  completed: { label: 'Аяқталды', tone: 'success', icon: CheckCircle2 },
  locked: { label: 'Құлыпталған', tone: 'muted', icon: Lock },
  scheduled: { label: 'Жақында ашылады', tone: 'neutral', icon: CalendarClock },
};

export function LessonStatusChip({ status }: { status: LessonStatus }) {
  const m = statusMeta[status];
  return <Chip label={m.label} tone={m.tone} icon={m.icon} size="sm" />;
}

/** Opens a lesson, or explains why it is locked. */
export function openLesson(lesson: Lesson, access: LessonAccess | undefined) {
  if (!access || access.status === 'locked' || access.status === 'scheduled') {
    toast(access?.reason ?? 'Сабақ әлі қолжетімсіз.', 'info');
    return;
  }
  router.push(`/lesson/${lesson.id}`);
}

export function LessonRow({
  lesson,
  access,
  progress,
  index,
}: {
  lesson: Lesson;
  access?: LessonAccess;
  progress?: LessonProgress;
  index: number;
}) {
  const status = access?.status ?? 'locked';
  const locked = status === 'locked' || status === 'scheduled';
  const m = statusMeta[status];
  const Icon = m.icon;
  return (
    <PressableScale
      onPress={() => openLesson(lesson, access)}
      accessibilityRole="button"
      accessibilityLabel={`${index}-сабақ. ${lesson.title}. ${m.label}${locked && access?.reason ? `. ${access.reason}` : ''}`}
      style={[styles.lessonRow, locked && { opacity: 0.72 }]}
      pressedScale={0.985}
      testID={`lesson-row-${lesson.id}`}
    >
      <View style={[styles.lessonIcon, { backgroundColor: status === 'completed' ? 'rgba(52,211,153,0.16)' : locked ? 'rgba(255,255,255,0.06)' : alpha('accent', 0.2) }]}>
        <Icon size={18} color={status === 'completed' ? colors.success : locked ? colors.textMuted : colors.accentPale} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text variant="callout" weight="600" numberOfLines={2}>
          {index}. {lesson.title}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: 4, flexWrap: 'wrap' }}>
          <LessonStatusChip status={status} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Clock size={12} color={colors.textMuted} />
            <Text variant="micro" tone="muted">
              {lesson.durationMin} мин
            </Text>
          </View>
          {progress?.bestScore != null ? (
            <Text variant="micro" tone={progress.testPassed ? 'success' : 'warning'}>
              Тест: {progress.bestScore}%
            </Text>
          ) : null}
          {lesson.full ? <Chip label="Толық сабақ" size="sm" tone="neutral" /> : null}
        </View>
        {status === 'scheduled' && access?.releaseAt ? (
          <Text variant="micro" tone="secondary" style={{ marginTop: 4 }}>
            Ашылады: {formatDateTime(access.releaseAt)} (Алматы)
          </Text>
        ) : null}
        {status === 'locked' && access?.reason ? (
          <Text variant="micro" tone="muted" style={{ marginTop: 4 }} numberOfLines={3}>
            {access.reason}
          </Text>
        ) : null}
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  lessonRow: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: 'rgba(255,255,255,0.09)',
  },
  lessonIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
