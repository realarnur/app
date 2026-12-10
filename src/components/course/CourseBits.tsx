import { router } from 'expo-router';
import { CalendarClock, CheckCircle2, CirclePlay, Clock, Lock, PlayCircle } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { toast } from '@/store/ui';
import { formatDateTime } from '@/domain/time';
import type { LessonAccess } from '@/domain/unlocking';
import { colors, radius, spacing } from '@/theme/tokens';
import type { Lesson, LessonProgress, LessonStatus, Module } from '@/types/models';
import { GlassCard } from '../glass/GlassCard';
import { ProgressBar } from '../glass/GlassProgressIndicator';
import { ModuleCover } from '../illustrations/ModuleCover';
import { Chip, type ChipTone } from '../ui/primitives';
import { PressableScale } from '../ui/PressableScale';
import { Text } from '../ui/Text';

export const statusMeta: Record<LessonStatus, { label: string; tone: ChipTone; icon: typeof Lock }> = {
  available: { label: 'Қолжетімді', tone: 'violet', icon: PlayCircle },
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
      <View style={[styles.lessonIcon, { backgroundColor: status === 'completed' ? 'rgba(52,211,153,0.16)' : locked ? 'rgba(255,255,255,0.06)' : 'rgba(121,85,233,0.2)' }]}>
        <Icon size={18} color={status === 'completed' ? colors.success : locked ? colors.textMuted : colors.lavender} />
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

export function ModuleCard({ module, completion, locked, onPress, lessonCount }: { module: Module; completion: number; locked: boolean; onPress: () => void; lessonCount: number }) {
  return (
    <GlassCard onPress={onPress} padding={0} accessibilityLabel={`${module.order}-модуль. ${module.title}. ${completion}% аяқталды${locked ? '. Құлыпталған' : ''}`} testID={`module-${module.id}`}>
      <View style={{ height: 92, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, overflow: 'hidden' }}>
        <ModuleCover theme={module.cover} style={StyleSheet.absoluteFill} />
        <View style={styles.moduleBadge}>
          <Text variant="micro" color="#fff">
            {String(module.order).padStart(2, '0')}
          </Text>
        </View>
        {locked ? (
          <View style={styles.lockBadge}>
            <Lock size={14} color="#fff" />
          </View>
        ) : null}
      </View>
      <View style={{ padding: spacing.lg }}>
        <Text variant="callout" weight="700" numberOfLines={2}>
          {module.title}
        </Text>
        <Text variant="caption" tone="muted" style={{ marginTop: 2 }}>
          {module.period} · {lessonCount} сабақ
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.md }}>
          <ProgressBar value={completion / 100} height={6} style={{ flex: 1 }} />
          <Text variant="micro" tone="secondary">
            {completion}%
          </Text>
        </View>
      </View>
    </GlassCard>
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
  moduleBadge: {
    position: 'absolute',
    left: spacing.md,
    top: spacing.md,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(0,0,0,0.38)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  lockBadge: {
    position: 'absolute',
    right: spacing.md,
    top: spacing.md,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
});
