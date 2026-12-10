import { router, useLocalSearchParams } from 'expo-router';
import { CheckCircle2, ClipboardX, Clock, Paperclip, Pencil, Save, Trash2 } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { GlassBottomSheet, GlassButton, GlassCard, GlassIconButton } from '@/components/glass';
import { Avatar, Chip, EmptyState, ListRow, Row, SectionHeader } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { formatDateTime, relativeTime } from '@/domain/time';
import { useNow } from '@/hooks/useNow';
import { haptic } from '@/services/haptics';
import { goBackOr } from '@/services/session';
import { useCommunity, useContent, useUserMap } from '@/store';
import { confirm, toast } from '@/store/ui';
import { colors, spacing } from '@/theme/tokens';
import type { HomeworkSubmission } from '@/types/models';

export default function GradeHomework() {
  const { id, sub: subParam } = useLocalSearchParams<{ id: string; sub?: string }>();
  const hw = useCommunity((s) => s.homework.find((h) => h.id === id));
  const group = useCommunity((s) => s.groups.find((g) => g.id === hw?.groupId));
  const all = useCommunity((s) => s.submissions);
  const lessons = useContent((s) => s.lessons);
  const users = useUserMap();
  const now = useNow();
  const subs = useMemo(() => all.filter((s) => s.homeworkId === id).sort((a, b) => Number(a.grade != null) - Number(b.grade != null) || b.submittedAt.localeCompare(a.submittedAt)), [all, id]);
  const [open, setOpen] = useState<HomeworkSubmission | null>(null);
  const [grade, setGrade] = useState<number | null>(null);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (subParam) {
      const s = subs.find((x) => x.id === subParam);
      if (s) openSub(s);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subParam]);

  if (!hw) return <Screen title="Үй жұмысы"><EmptyState icon={ClipboardX} title="Тапсырма табылмады" /></Screen>;
  const missing = (group?.studentIds ?? []).filter((sid) => !subs.some((s) => s.studentId === sid));

  function openSub(s: HomeworkSubmission) {
    setOpen(s);
    setGrade(s.grade);
    setFeedback(s.feedback ?? '');
  }
  const save = () => {
    if (!open || grade === null || !hw) return;
    useCommunity.getState().gradeSubmission(open.id, grade, feedback.trim());
    useCommunity.getState().notify({
      userId: open.studentId,
      type: 'homework',
      title: 'Үй жұмысы бағаланды',
      body: `«${hw.title}»: ${grade}/${hw.maxGrade}`,
      route: `/homework/${hw.id}`,
    });
    haptic.success();
    toast('Баға сақталды, оқушыға хабарланды', 'success');
    setOpen(null);
  };
  const remove = async () => {
    if (!(await confirm({ title: 'Үй жұмысын жою', message: 'Тапсырма және барлық жауаптар жойылады.', confirmLabel: 'Жою', destructive: true }))) return;
    useCommunity.getState().deleteHomework(hw.id);
    toast('Жойылды', 'info');
    goBackOr('/teacher/work');
  };
  const gradeOptions = hw.maxGrade <= 10 ? Array.from({ length: hw.maxGrade + 1 }, (_, i) => i) : [0, 20, 40, 50, 60, 70, 80, 90, 100].filter((n) => n <= hw.maxGrade);

  return (
    <Screen
      title={hw.title}
      largeTitle={false}
      headerRight={
        <Row>
          <GlassIconButton icon={Pencil} label="Өңдеу" onPress={() => router.push(`/teacher/homework-edit?id=${hw.id}`)} />
          <GlassIconButton icon={Trash2} label="Жою" onPress={remove} />
        </Row>
      }
    >
      <Text variant="title">{hw.title}</Text>
      <Row style={{ marginTop: spacing.sm }} wrap>
        <Chip label={group?.name ?? '—'} size="sm" />
        <Chip label={formatDateTime(hw.dueAt)} icon={Clock} size="sm" />
        {hw.lessonId && lessons[hw.lessonId] ? <Chip label={lessons[hw.lessonId].title} size="sm" tone="accent" /> : null}
      </Row>
      <GlassCard variant="solid" style={{ marginTop: spacing.lg }}>
        <Text variant="body">{hw.description}</Text>
      </GlassCard>

      <SectionHeader title={`Жауаптар · ${subs.length}/${group?.studentIds.length ?? 0}`} />
      <GlassCard padding={spacing.sm}>
        {!subs.length ? <ListRow title="Әзірге ешкім тапсырмады" icon={ClipboardX} /> : null}
        {subs.map((s) => {
          const st = users.get(s.studentId);
          return (
            <ListRow
              key={s.id}
              title={st?.fullName ?? 'Оқушы'}
              subtitle={`${relativeTime(s.submittedAt, now)}${s.late ? ' · кешіктірілген' : ''}${s.attachmentName ? ' · файл бар' : ''}`}
              left={<Avatar name={st?.fullName ?? '?'} color={st?.avatarColor} size={36} />}
              right={s.grade != null ? <Chip label={`${s.grade}/${hw.maxGrade}`} tone="success" size="sm" /> : <Chip label="Бағалау" tone="warning" size="sm" />}
              onPress={() => openSub(s)}
            />
          );
        })}
      </GlassCard>
      {missing.length ? (
        <>
          <SectionHeader title={`Тапсырмағандар · ${missing.length}`} />
          <GlassCard padding={spacing.sm}>
            {missing.map((sid) => {
              const st = users.get(sid);
              return <ListRow key={sid} title={st?.fullName ?? sid} left={<Avatar name={st?.fullName ?? '?'} color={st?.avatarColor} size={32} />} />;
            })}
          </GlassCard>
          <GlassButton
            title="Тапсырмағандарға еске салу"
            variant="secondary"
            full
            style={{ marginTop: spacing.md }}
            onPress={() => {
              useCommunity.getState().notifyMany(missing, { type: 'homework', title: 'Үй жұмысын тапсыруды ұмытпаңыз', body: `«${hw.title}» — мерзімі ${formatDateTime(hw.dueAt)}`, route: `/homework/${hw.id}` });
              toast(`${missing.length} оқушыға еске салынды`, 'success');
            }}
          />
        </>
      ) : null}

      <GlassBottomSheet visible={!!open} onClose={() => setOpen(null)} title={open ? users.get(open.studentId)?.fullName : ''} subtitle={open ? `Тапсырылды: ${formatDateTime(open.submittedAt)}${open.late ? ' · кешіктірілген' : ''}` : ''} maxHeightRatio={0.9}>
        {open ? (
          <View style={{ gap: spacing.md }}>
            <GlassCard variant="solid">
              <Text variant="reading">{open.text}</Text>
              {open.attachmentName ? <Chip label={`${open.attachmentName} (демо)`} icon={Paperclip} style={{ marginTop: spacing.md }} /> : null}
            </GlassCard>
            <Text variant="callout" weight="600">
              Баға (ең жоғары {hw.maxGrade})
            </Text>
            <Row wrap>
              {gradeOptions.map((n) => (
                <Chip key={n} label={`${n}`} selected={grade === n} tone={grade === n ? 'accent' : 'neutral'} onPress={() => setGrade(n)} />
              ))}
            </Row>
            <TextField label="Пікір" multiline value={feedback} onChangeText={setFeedback} placeholder="Оқушыға кері байланыс…" />
            <GlassButton title={open.grade != null ? 'Бағаны жаңарту' : 'Бағалау'} icon={open.grade != null ? Save : CheckCircle2} full disabled={grade === null} onPress={save} testID="grade-save" />
            {grade === null ? (
              <Text variant="caption" color={colors.textMuted} align="center">
                Алдымен бағаны таңдаңыз
              </Text>
            ) : null}
          </View>
        ) : null}
      </GlassBottomSheet>
    </Screen>
  );
}
