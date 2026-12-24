import { zodResolver } from '@hookform/resolvers/zod';
import { router, useLocalSearchParams } from 'expo-router';
import { BookOpen, ClipboardX, Clock, MessageSquareQuote, Paperclip, Send, X } from 'lucide-react-native';
import React from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { View } from 'react-native';
import { z } from 'zod';
import { GlassButton, GlassCard } from '@/components/glass';
import { Chip, EmptyState, ListRow, Notice, Row, SectionHeader } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { homeworkState, homeworkStateMeta } from '@/domain/homework';
import { formatCountdown, formatDateTime } from '@/domain/time';
import { useNow } from '@/hooks/useNow';
import { haptic } from '@/services/haptics';
import { goBackOr } from '@/services/session';
import { nowMs, useCommunity, useContent, useCurrentUser, useStudentProfile, useUserMap } from '@/store';
import { confirm, toast } from '@/store/ui';
import { colors, spacing } from '@/theme/tokens';

const schema = z.object({
  text: z.string().trim().min(20, 'Жауап кемінде 20 таңбадан тұруы керек').max(4000, 'Жауап тым ұзын (4000 таңбадан аспауы керек)'),
  attachmentName: z.string().nullable(),
});
type Form = z.infer<typeof schema>;

const DEMO_FILES = ['jumys.pdf', 'konspekt.docx', 'karta-suret.jpg'];

export default function HomeworkDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const user = useCurrentUser();
  const profile = useStudentProfile(user?.id);
  const users = useUserMap();
  const hw = useCommunity((s) => s.homework.find((h) => h.id === id));
  const sub = useCommunity((s) => s.submissions.find((x) => x.homeworkId === id && x.studentId === user?.id));
  const lessons = useContent((s) => s.lessons);
  const now = useNow();
  const { control, handleSubmit, formState, setValue } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { text: sub?.text ?? '', attachmentName: sub?.attachmentName ?? null },
  });
  const attachment = useWatch({ control, name: 'attachmentName' });
  // A link may lead to another group's task; one's own earlier work stays readable after a move.
  const mine = !!sub || (!!profile?.groupId && hw?.groupId === profile.groupId);
  if (!hw || !user || !mine) return <Screen title="Үй жұмысы"><EmptyState icon={ClipboardX} title="Тапсырма табылмады" /></Screen>;

  const state = homeworkState(hw, sub, now);
  const meta = homeworkStateMeta[state];
  const due = new Date(hw.dueAt).getTime();
  const lesson = hw.lessonId ? lessons[hw.lessonId] : undefined;
  const editable = state !== 'graded';

  const submit = handleSubmit(async (values) => {
    const late = nowMs() > due;
    if (late) {
      const ok = await confirm({ title: 'Мерзімі өтті', message: 'Жұмыс кешіктірілген деп белгіленеді. Жіберуді жалғастырасыз ба?', confirmLabel: 'Жіберу' });
      if (!ok) return;
    }
    useCommunity.getState().submitHomework({
      homeworkId: hw.id,
      studentId: user.id,
      text: values.text.trim(),
      attachmentName: values.attachmentName,
      submittedAt: new Date(nowMs()).toISOString(),
      late,
    });
    useCommunity.getState().notify({
      userId: hw.teacherId,
      type: 'homework',
      title: 'Жаңа жұмыс тапсырылды',
      body: `${user.fullName} «${hw.title}» жұмысын жіберді.`,
      route: `/teacher/homework/${hw.id}`,
    });
    haptic.success();
    toast(sub ? 'Жауап жаңартылды' : 'Жұмыс мұғалімге жіберілді', 'success');
    goBackOr('/homework');
  });

  return (
    <Screen title="Үй жұмысы" largeTitle={false}>
      <Text variant="title">{hw.title}</Text>
      <Row style={{ marginTop: spacing.md }} wrap>
        <Chip label={meta.label} tone={meta.tone} />
        <Chip label={state === 'todo' ? `${formatCountdown(due - now)} қалды` : formatDateTime(hw.dueAt)} icon={Clock} tone="muted" />
        <Chip label={`Ең жоғары баға: ${hw.maxGrade}`} tone="muted" />
      </Row>
      <GlassCard variant="solid" style={{ marginTop: spacing.lg }}>
        <Text variant="reading">{hw.description}</Text>
        <Text variant="caption" tone="muted" style={{ marginTop: spacing.md }}>
          Берген: {users.get(hw.teacherId)?.fullName ?? 'Мұғалім'} · {formatDateTime(hw.assignedAt)}
        </Text>
      </GlassCard>
      {lesson ? (
        <GlassCard padding={spacing.sm} style={{ marginTop: spacing.md }}>
          <ListRow title={lesson.title} subtitle="Байланысты сабақ" icon={BookOpen} chevron onPress={() => router.push(`/lesson/${lesson.id}`)} />
        </GlassCard>
      ) : null}

      {state === 'graded' && sub ? (
        <>
          <SectionHeader title="Мұғалім бағасы" />
          <GlassCard variant="accent">
            <Row style={{ justifyContent: 'space-between' }}>
              <Text variant="hero" tone="success">
                {sub.grade}/{hw.maxGrade}
              </Text>
              <MessageSquareQuote size={28} color={colors.accentStrong} />
            </Row>
            {sub.feedback ? (
              <Text variant="body" style={{ marginTop: spacing.sm }}>
                {sub.feedback}
              </Text>
            ) : null}
            {sub.gradedAt ? (
              <Text variant="caption" tone="muted" style={{ marginTop: spacing.sm }}>
                Бағаланды: {formatDateTime(sub.gradedAt)}
              </Text>
            ) : null}
          </GlassCard>
        </>
      ) : null}

      <SectionHeader title={sub ? 'Сіздің жауабыңыз' : 'Жауап жазу'} />
      {editable ? (
        <View style={{ gap: spacing.md }}>
          <Controller
            control={control}
            name="text"
            render={({ field }) => (
              <TextField
                label="Жауап мәтіні"
                multiline
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={formState.errors.text?.message}
                helper={`${field.value.trim().length} таңба`}
                placeholder="Жауабыңызды осында жазыңыз…"
                testID="hw-text"
              />
            )}
          />
          {attachment ? (
            <Row>
              <Chip label={attachment} icon={Paperclip} tone="accent" />
              <Chip label="Алып тастау" icon={X} tone="muted" size="sm" onPress={() => setValue('attachmentName', null)} />
            </Row>
          ) : (
            <GlassButton
              title="Файл тіркеу (демо)"
              icon={Paperclip}
              variant="secondary"
              onPress={() => setValue('attachmentName', DEMO_FILES[Math.floor(Math.random() * DEMO_FILES.length)])}
            />
          )}
          <Notice tone="muted" text="Демо: файл құрылғыдан жүктелмейді, тек оның атауы сақталады. Өндірістік нұсқада файл қауіпсіз бұлттық қоймаға жүктеледі." />
          <GlassButton title={sub ? 'Жауапты жаңарту' : 'Мұғалімге жіберу'} icon={Send} size="lg" full loading={formState.isSubmitting} onPress={submit} testID="hw-submit" />
          {sub ? (
            <Text variant="caption" tone="muted" align="center">
              Соңғы жіберілген: {formatDateTime(sub.submittedAt)}
              {sub.late ? ' · кешіктірілген' : ''}
            </Text>
          ) : null}
        </View>
      ) : sub ? (
        <GlassCard variant="solid">
          <Text variant="reading">{sub.text}</Text>
          {sub.attachmentName ? <Chip label={sub.attachmentName} icon={Paperclip} style={{ marginTop: spacing.md }} /> : null}
        </GlassCard>
      ) : null}
    </Screen>
  );
}
