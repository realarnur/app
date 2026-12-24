import { zodResolver } from '@hookform/resolvers/zod';
import { router, useLocalSearchParams } from 'expo-router';
import { Ban, DoorOpen, Save, Trash2 } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { View } from 'react-native';
import { z } from 'zod';
import { LessonPicker } from '@/components/course/LessonPicker';
import { GlassButton, GlassIconButton } from '@/components/glass';
import { DateTimeChips } from '@/components/ui/DateTimeChips';
import { Chip, Notice, Row } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { uid } from '@/domain/random';
import { addDays, dayKey, dayKeyToDate, formatDateTime, fromAlmaty, toAlmaty } from '@/domain/time';
import { dropLiveReminders, livePhase, phaseMeta } from '@/hooks/useLive';
import { useTeacherGroups } from '@/hooks/useTeacher';
import { haptic } from '@/services/haptics';
import { goBackOr } from '@/services/session';
import { nowMs, useCommunity, useCurrentUserId } from '@/store';
import { confirm, toast } from '@/store/ui';
import { spacing } from '@/theme/tokens';
import type { LiveLesson } from '@/types/models';

const schema = z.object({
  title: z.string().trim().min(5, 'Атауы кемінде 5 таңба').max(90),
  description: z.string().trim().max(600),
  groupId: z.string().min(1, 'Топты таңдаңыз'),
  lessonId: z.string().nullable(),
  startsAt: z.string(),
  durationMin: z.number().int().min(15).max(240),
  meetingUrl: z
    .string()
    .trim()
    .refine((v) => v === '' || /^https:\/\/[^\s]+$/.test(v), 'Сілтеме https:// деп басталуы керек'),
});
type Form = z.infer<typeof schema>;

export default function LiveEdit() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const teacherId = useCurrentUserId();
  const groups = useTeacherGroups(teacherId);
  const existing = useCommunity((s) => s.liveLessons.find((l) => l.id === id));
  const now = useMemo(() => nowMs(), []);
  const tomorrow = toAlmaty(dayKeyToDate(addDays(dayKey(now), 1)));
  const { control, handleSubmit, formState, setValue } = useForm<Form>({
    resolver: zodResolver(schema.refine((v) => v.startsAt === existing?.startsAt || new Date(v.startsAt).getTime() > nowMs(), { message: 'Уақыт болашақта болуы керек', path: ['startsAt'] })),
    defaultValues: existing
      ? { title: existing.title, description: existing.description, groupId: existing.groupId, lessonId: existing.lessonId ?? null, startsAt: existing.startsAt, durationMin: existing.durationMin, meetingUrl: existing.meetingUrl ?? '' }
      : { title: '', description: '', groupId: groups[0]?.id ?? '', lessonId: null, startsAt: fromAlmaty(tomorrow.year, tomorrow.month, tomorrow.day, 18, 0).toISOString(), durationMin: 60, meetingUrl: '' },
  });
  const groupId = useWatch({ control, name: 'groupId' });
  const duration = useWatch({ control, name: 'durationMin' });
  const phase = existing ? livePhase(existing, nowMs()) : null;

  const save = handleSubmit((v) => {
    const c = useCommunity.getState();
    const moved = !!existing && existing.startsAt !== v.startsAt;
    const live = {
      id: existing?.id ?? uid('live'),
      title: v.title.trim(),
      description: v.description.trim(),
      teacherId,
      groupId: v.groupId,
      startsAt: v.startsAt,
      durationMin: v.durationMin,
      meetingUrl: v.meetingUrl.trim() || null,
      // Saving brings a cancelled lesson back, and a finished one that was moved to a new time too.
      status: existing?.status === 'completed' && !moved ? ('completed' as const) : ('scheduled' as const),
      lessonId: v.lessonId ?? undefined,
    };
    c.upsertLive(live);
    if (moved) void dropLiveReminders(live.id);
    const group = c.groups.find((g) => g.id === v.groupId);
    if (group)
      c.notifyMany(group.studentIds, {
        type: 'live',
        title: moved ? 'Тікелей сабақ уақыты өзгерді' : existing ? 'Тікелей сабақ жаңартылды' : 'Жаңа тікелей сабақ',
        body: `«${live.title}» — ${formatDateTime(live.startsAt)}`,
        route: `/live/${live.id}`,
      });
    haptic.success();
    toast(existing ? 'Сабақ жаңартылды, оқушыларға хабарланды' : 'Сабақ кестеге қосылды', 'success');
    goBackOr('/teacher/schedule');
  });
  /** Students who planned to come learn that the lesson will not happen. */
  const tellStudents = (l: LiveLesson) => {
    void dropLiveReminders(l.id);
    const c = useCommunity.getState();
    const group = c.groups.find((g) => g.id === l.groupId);
    if (group) c.notifyMany(group.studentIds, { type: 'live', title: 'Тікелей сабақ болмайды', body: `«${l.title}» (${formatDateTime(l.startsAt)}) бас тартылды.`, route: '/schedule' });
  };
  const open = phase === 'upcoming' || phase === 'waiting' || phase === 'live';
  const cancel = async () => {
    if (!existing) return;
    if (!(await confirm({ title: 'Сабақтан бас тарту', message: 'Оқушыларға сабақтың болмайтыны туралы хабарланады.', confirmLabel: 'Бас тарту', destructive: true }))) return;
    useCommunity.getState().cancelLive(existing.id);
    tellStudents(existing);
    toast('Сабақтан бас тартылды', 'info');
    goBackOr('/teacher/schedule');
  };
  const remove = async () => {
    if (!existing) return;
    if (!(await confirm({ title: 'Жою', message: 'Сабақ кестеден толық жойылады.', confirmLabel: 'Жою', destructive: true }))) return;
    useCommunity.getState().deleteLive(existing.id);
    if (open) tellStudents(existing);
    toast('Жойылды', 'info');
    goBackOr('/teacher/schedule');
  };

  return (
    <Screen title={existing ? 'Тікелей сабақты өңдеу' : 'Жаңа тікелей сабақ'} largeTitle={false} nav={false} headerRight={existing ? <GlassIconButton icon={Trash2} label="Жою" onPress={remove} /> : undefined}>
      {existing && phase ? (
        <Row style={{ marginBottom: spacing.lg }}>
          <Chip label={phaseMeta[phase].label} tone={phaseMeta[phase].tone} />
          <GlassButton title="Күту бөлмесі" icon={DoorOpen} size="sm" variant="ghost" onPress={() => router.push(`/live/${existing.id}`)} />
        </Row>
      ) : null}
      <View style={{ gap: spacing.lg }}>
        <Controller control={control} name="title" render={({ field }) => <TextField label="Тақырып" value={field.value} onChangeText={field.onChange} error={formState.errors.title?.message} placeholder="Мысалы, тақырып атауы" testID="le-title" />} />
        <Controller control={control} name="description" render={({ field }) => <TextField label="Сипаттама" multiline value={field.value} onChangeText={field.onChange} error={formState.errors.description?.message} />} />
        <View>
          <Text variant="caption" tone="secondary" weight="600" style={{ marginBottom: spacing.sm }}>
            Топ
          </Text>
          <Row wrap>
            {groups.map((g) => (
              <Chip key={g.id} label={g.name} selected={groupId === g.id} tone={groupId === g.id ? 'accent' : 'neutral'} onPress={() => setValue('groupId', g.id, { shouldValidate: true })} />
            ))}
          </Row>
          {formState.errors.groupId ? (
            <Text variant="caption" tone="error" style={{ marginTop: 4 }}>
              {groups.length ? formState.errors.groupId.message : 'Сізде әлі топ жоқ. Алдымен топ құрыңыз.'}
            </Text>
          ) : null}
        </View>
        <Controller control={control} name="startsAt" render={({ field }) => <DateTimeChips label="Басталу уақыты" value={field.value} onChange={field.onChange} now={now} error={formState.errors.startsAt?.message} />} />
        <View>
          <Text variant="caption" tone="secondary" weight="600" style={{ marginBottom: spacing.sm }}>
            Ұзақтығы
          </Text>
          <Row wrap>
            {[30, 45, 60, 90, 120].map((n) => (
              <Chip key={n} label={`${n} мин`} selected={duration === n} tone={duration === n ? 'accent' : 'neutral'} onPress={() => setValue('durationMin', n)} />
            ))}
          </Row>
        </View>
        <Controller control={control} name="lessonId" render={({ field }) => <LessonPicker label="Байланысты сабақ" value={field.value} onChange={field.onChange} />} />
        <Controller
          control={control}
          name="meetingUrl"
          render={({ field }) => <TextField label="Бейнеконференция сілтемесі (міндетті емес)" value={field.value} onChangeText={field.onChange} autoCapitalize="none" keyboardType="url" placeholder="https://…" error={formState.errors.meetingUrl?.message} />}
        />
        <Notice tone="muted" text="Прототипте бейнебайланыс қызметі қосылмаған. Сілтеме көрсетілсе, оқушы «Қосылу» батырмасын басқанда ол сыртқы қолданбада ашылады." />
      </View>
      <GlassButton title={existing ? 'Сақтау' : 'Кестеге қосу'} icon={Save} size="lg" full style={{ marginTop: spacing.xxl }} onPress={save} testID="le-save" />
      {existing && open ? <GlassButton title="Сабақтан бас тарту" icon={Ban} variant="danger" full style={{ marginTop: spacing.md }} onPress={cancel} /> : null}
    </Screen>
  );
}
