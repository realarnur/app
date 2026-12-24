import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams } from 'expo-router';
import { Send } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { View } from 'react-native';
import { z } from 'zod';
import { LessonPicker } from '@/components/course/LessonPicker';
import { GlassButton } from '@/components/glass';
import { DateTimeChips } from '@/components/ui/DateTimeChips';
import { Chip, Row } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { uid } from '@/domain/random';
import { addDays, dayKey, dayKeyToDate, formatDateTime, fromAlmaty, toAlmaty } from '@/domain/time';
import { useTeacherGroups } from '@/hooks/useTeacher';
import { haptic } from '@/services/haptics';
import { goBackOr } from '@/services/session';
import { nowMs, useCommunity, useCurrentUserId } from '@/store';
import { toast } from '@/store/ui';
import { spacing } from '@/theme/tokens';

const schema = z.object({
  title: z.string().trim().min(5, 'Атауы кемінде 5 таңба').max(80, 'Тым ұзын'),
  description: z.string().trim().min(15, 'Сипаттама кемінде 15 таңба').max(1500, 'Тым ұзын'),
  groupId: z.string().min(1, 'Топты таңдаңыз'),
  lessonId: z.string().nullable(),
  dueAt: z.string(),
  maxGrade: z.number().int().min(1).max(100),
});
type Form = z.infer<typeof schema>;

function defaultDue(): string {
  const d = toAlmaty(dayKeyToDate(addDays(dayKey(nowMs()), 3)));
  return fromAlmaty(d.year, d.month, d.day, 23, 59).toISOString();
}

export default function HomeworkEdit() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const teacherId = useCurrentUserId();
  const groups = useTeacherGroups(teacherId);
  const existing = useCommunity((s) => s.homework.find((h) => h.id === id));
  const now = useMemo(() => nowMs(), []);
  const { control, handleSubmit, formState, setValue } = useForm<Form>({
    resolver: zodResolver(schema.refine((v) => v.dueAt === existing?.dueAt || new Date(v.dueAt).getTime() > nowMs(), { message: 'Мерзім болашақта болуы керек', path: ['dueAt'] })),
    defaultValues: existing
      ? { title: existing.title, description: existing.description, groupId: existing.groupId, lessonId: existing.lessonId, dueAt: existing.dueAt, maxGrade: existing.maxGrade }
      : { title: '', description: '', groupId: groups[0]?.id ?? '', lessonId: null, dueAt: defaultDue(), maxGrade: 10 },
  });
  const groupId = useWatch({ control, name: 'groupId' });
  const maxGrade = useWatch({ control, name: 'maxGrade' });

  const save = handleSubmit((v) => {
    const c = useCommunity.getState();
    const hw = {
      id: existing?.id ?? uid('hw'),
      title: v.title.trim(),
      description: v.description.trim(),
      lessonId: v.lessonId,
      groupId: v.groupId,
      teacherId,
      assignedAt: existing?.assignedAt ?? new Date(nowMs()).toISOString(),
      dueAt: v.dueAt,
      maxGrade: v.maxGrade,
    };
    c.upsertHomework(hw);
    const group = c.groups.find((g) => g.id === v.groupId);
    if (group)
      c.notifyMany(group.studentIds, {
        type: 'homework',
        title: existing ? 'Үй жұмысы жаңартылды' : 'Жаңа үй жұмысы',
        body: `«${hw.title}» — мерзімі ${formatDateTime(hw.dueAt)}`,
        route: `/homework/${hw.id}`,
      });
    haptic.success();
    toast(existing ? 'Тапсырма жаңартылды' : `Тапсырма ${group?.studentIds.length ?? 0} оқушыға жіберілді`, 'success');
    goBackOr('/teacher/work');
  });

  return (
    <Screen title={existing ? 'Үй жұмысын өңдеу' : 'Жаңа үй жұмысы'} largeTitle={false} nav={false}>
      <View style={{ gap: spacing.lg }}>
        <Controller control={control} name="title" render={({ field }) => <TextField label="Атауы" value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} error={formState.errors.title?.message} placeholder="Мысалы, тақырып атауы" testID="hwe-title" />} />
        <Controller control={control} name="description" render={({ field }) => <TextField label="Тапсырма мазмұны" multiline value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} error={formState.errors.description?.message} placeholder="Оқушылар не істеуі керек?" testID="hwe-desc" />} />
        <View>
          <Text variant="caption" tone="secondary" weight="600" style={{ marginBottom: spacing.sm }}>
            Топ
          </Text>
          <Row wrap>
            {groups.map((g) => (
              <Chip key={g.id} label={`${g.name} (${g.studentIds.length})`} selected={groupId === g.id} tone={groupId === g.id ? 'accent' : 'neutral'} onPress={() => setValue('groupId', g.id, { shouldValidate: true })} />
            ))}
          </Row>
          {formState.errors.groupId ? (
            <Text variant="caption" tone="error" style={{ marginTop: 4 }}>
              {groups.length ? formState.errors.groupId.message : 'Сізде әлі топ жоқ. Алдымен топ құрыңыз.'}
            </Text>
          ) : null}
        </View>
        <Controller control={control} name="lessonId" render={({ field }) => <LessonPicker label="Байланысты сабақ" value={field.value} onChange={field.onChange} />} />
        <Controller control={control} name="dueAt" render={({ field }) => <DateTimeChips label="Тапсыру мерзімі" value={field.value} onChange={field.onChange} now={now} error={formState.errors.dueAt?.message} />} />
        <View>
          <Text variant="caption" tone="secondary" weight="600" style={{ marginBottom: spacing.sm }}>
            Ең жоғары баға
          </Text>
          <Row wrap>
            {[5, 10, 20, 100].map((n) => (
              <Chip key={n} label={`${n}`} selected={maxGrade === n} tone={maxGrade === n ? 'accent' : 'neutral'} onPress={() => setValue('maxGrade', n)} />
            ))}
          </Row>
        </View>
      </View>
      <GlassButton title={existing ? 'Сақтау' : 'Тапсырма беру'} icon={Send} size="lg" full style={{ marginTop: spacing.xxl }} onPress={save} loading={formState.isSubmitting} testID="hwe-save" />
    </Screen>
  );
}
