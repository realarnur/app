import { router } from 'expo-router';
import { CalendarClock, CheckCircle2, CirclePlay, Lock, PlayCircle } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { toast } from '@/store/ui';
import { formatDateTime } from '@/domain/time';
import type { LessonAccess } from '@/domain/unlocking';
import { useTone } from '@/theme/tone';
import { colors, ink, soft, spacing } from '@/theme/tokens';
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
  const section = useTone();
  const status = access?.status ?? 'locked';
  const locked = status === 'locked' || status === 'scheduled';
  const m = statusMeta[status];
  const Icon = m.icon;
  // One line under the title: the reason a lesson is locked is explained on tap (openLesson).
  const detail =
    status === 'scheduled' && access?.releaseAt
      ? `Ашылады: ${formatDateTime(access.releaseAt)}`
      : status === 'locked'
        ? 'Алдыңғы сабақтан кейін ашылады'
        : progress?.bestScore != null
          ? `${lesson.durationMin} мин · тест ${progress.bestScore}%`
          : `${lesson.durationMin} мин`;
  return (
    <PressableScale
      onPress={() => openLesson(lesson, access)}
      accessibilityRole="button"
      accessibilityLabel={`${index}-сабақ. ${lesson.title}. ${m.label}${locked && access?.reason ? `. ${access.reason}` : ''}`}
      style={[styles.lessonRow, locked && { opacity: 0.75 }]}
      pressedScale={0.985}
      testID={`lesson-row-${lesson.id}`}
    >
      <View style={[styles.lessonIcon, { backgroundColor: status === 'completed' ? soft.success : locked ? ink(0.06) : section.soft }]}>
        <Icon size={18} color={status === 'completed' ? colors.success : locked ? colors.textMuted : section.accentStrong} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text variant="callout" weight="600" numberOfLines={2}>
          {index}. {lesson.title}
        </Text>
        <Text variant="caption" tone={status === 'completed' ? 'success' : 'secondary'} style={{ marginTop: 2 }}>
          {detail}
        </Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  lessonRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.sm, minHeight: 60 },
  lessonIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
