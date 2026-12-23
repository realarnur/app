import { zodResolver } from '@hookform/resolvers/zod';
import { router, useLocalSearchParams } from 'expo-router';
import { Eye, FilePlus2, Plus, Save, Trash2, X } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { View } from 'react-native';
import { z } from 'zod';
import { GlassButton, GlassCard, GlassIconButton } from '@/components/glass';
import { DateTimeChips } from '@/components/ui/DateTimeChips';
import { Chip, ListRow, Notice, Row, SectionHeader } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { ToggleRow } from '@/components/ui/ToggleRow';
import { makeLesson } from '@/data/lessonFactory';
import { uid } from '@/domain/random';
import { goBackOr } from '@/services/session';
import { nowMs, useContent, useSettings } from '@/store';
import { confirm, toast } from '@/store/ui';
import { spacing } from '@/theme/tokens';
import type { KeyDate, Lesson } from '@/types/models';

const schema = z.object({
  title: z.string().trim().min(5, 'Атауы кемінде 5 таңба').max(120),
  intro: z.string().trim().min(10, 'Кіріспе кемінде 10 таңба'),
  durationMin: z.number().int().min(5).max(180),
  published: z.boolean(),
  full: z.boolean(),
  passingScore: z.number().nullable(),
  releaseAt: z.string().nullable(),
  sections: z.array(z.object({ id: z.string(), heading: z.string().trim().min(2, 'Тақырыпша қажет'), body: z.string().trim().min(10, 'Мәтін кемінде 10 таңба') })).min(1, 'Кемінде бір теория бөлімі'),
  essentials: z.string(),
  dates: z.string(),
  examTips: z.string(),
  slides: z.array(z.object({ id: z.string(), title: z.string(), bullets: z.string() })),
  terms: z.string(),
});
type Form = z.infer<typeof schema>;

const lines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean);
const splitDash = (s: string) => {
  const m = s.split(/\s[—–-]\s/);
  return m.length >= 2 ? [m[0].trim(), m.slice(1).join(' — ').trim()] : [s.trim(), ''];
};

export default function AdminLessonEdit() {
  const { id, module } = useLocalSearchParams<{ id: string; module?: string }>();
  const isNew = id === 'new';
  const lesson = useContent((s) => (isNew ? undefined : s.lessons[id]));
  const modules = useContent((s) => s.modules);
  const tests = useContent((s) => s.tests);
  const questions = useContent((s) => s.questions);
  const rules = useSettings((s) => s.unlockRules);
  const moduleId = lesson?.moduleId ?? module ?? modules[0]?.id ?? '';
  const mod = modules.find((m) => m.id === moduleId);
  const now = useMemo(() => nowMs(), []);
  const test = lesson ? tests[lesson.testId] : undefined;

  const { control, handleSubmit, formState, setValue } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: lesson?.title ?? '',
      intro: lesson?.intro ?? '',
      durationMin: lesson?.durationMin ?? 20,
      published: lesson?.published ?? false,
      full: lesson?.full ?? false,
      passingScore: lesson?.passingScore ?? null,
      releaseAt: lesson?.releaseAt ?? null,
      sections: lesson?.theory.map((t) => ({ id: t.id, heading: t.heading, body: t.paragraphs.join('\n\n') })) ?? [{ id: uid('th'), heading: '', body: '' }],
      essentials: lesson?.summary.essentials.join('\n') ?? '',
      dates: lesson?.summary.dates.map((d) => `${d.year} — ${d.text}`).join('\n') ?? '',
      examTips: lesson?.summary.examTips.join('\n') ?? '',
      slides: lesson?.slides.map((s) => ({ id: s.id, title: s.title, bullets: s.bullets.join('\n') })) ?? [],
      terms: lesson?.terms.map((t) => `${t.term} — ${t.definition}`).join('\n') ?? '',
    },
  });
  const sections = useFieldArray({ control, name: 'sections' });
  const slides = useFieldArray({ control, name: 'slides' });
  const releaseAt = useWatch({ control, name: 'releaseAt' });
  const passing = useWatch({ control, name: 'passingScore' });
  const duration = useWatch({ control, name: 'durationMin' });
  if (!isNew && !lesson) return <Screen title="Сабақ" />;

  const save = handleSubmit((v) => {
    const lessonId = lesson?.id ?? uid('l');
    const dates: KeyDate[] = lines(v.dates).map((l) => {
      const [year, text] = splitDash(l);
      return { year, text };
    });
    const base: Lesson =
      lesson ??
      makeLesson({
        id: lessonId,
        moduleId,
        order: (mod?.lessonIds.length ?? 0) + 1,
        title: v.title,
        durationMin: v.durationMin,
        intro: v.intro,
        theory: [],
        summary: { essentials: [], dates: [], events: [], causeEffect: [], examTips: [] },
        slides: [],
        personIds: [],
        terms: [],
      });
    const next: Lesson = {
      ...base,
      title: v.title.trim(),
      intro: v.intro.trim(),
      durationMin: v.durationMin,
      published: v.published,
      full: v.full,
      passingScore: v.passingScore,
      releaseAt: v.releaseAt,
      theory: v.sections.map((s, i) => ({
        ...(base.theory.find((t) => t.id === s.id) ?? {}),
        id: s.id || `th-${i}`,
        heading: s.heading.trim(),
        paragraphs: s.body
          .split(/\n\s*\n/)
          .map((p) => p.trim())
          .filter(Boolean),
      })),
      summary: { ...base.summary, essentials: lines(v.essentials), dates, examTips: lines(v.examTips) },
      slides: v.slides.filter((s) => s.title.trim()).map((s) => ({ id: s.id, title: s.title.trim(), bullets: lines(s.bullets) })),
      terms: lines(v.terms).map((l, i) => {
        const [term, definition] = splitDash(l);
        return { id: base.terms[i]?.id ?? uid('term'), term, definition, moduleId };
      }),
    };
    useContent.getState().upsertLesson(next);
    toast(isNew ? 'Сабақ қосылды' : 'Сабақ сақталды', 'success');
    if (isNew) router.replace(`/admin/lesson/${next.id}`);
    else goBackOr('/admin/course');
  });
  const remove = async () => {
    if (!lesson) return;
    if (!(await confirm({ title: 'Сабақты жою', message: `«${lesson.title}» және оның міндетті тесті жойылады. Оқушылардың прогресі тарихта қалады.`, confirmLabel: 'Жою', destructive: true }))) return;
    useContent.getState().deleteLesson(lesson.id);
    toast('Сабақ жойылды', 'info');
    goBackOr('/admin/course');
  };

  return (
    <Screen
      title={isNew ? 'Жаңа сабақ' : 'Сабақты өңдеу'}
      largeTitle={false}
      width="wide"
      headerRight={
        lesson ? (
          <Row>
            <GlassIconButton icon={Eye} label="Оқушы ретінде қарау" onPress={() => router.push(`/lesson/${lesson.id}`)} />
            <GlassIconButton icon={Trash2} label="Жою" onPress={remove} />
          </Row>
        ) : undefined
      }
    >
      <Text variant="caption" tone="accentStrong">
        {mod ? `${mod.order}-модуль · ${mod.title}` : ''}
      </Text>
      <View style={{ gap: spacing.lg, marginTop: spacing.md }}>
        <Controller control={control} name="title" render={({ field }) => <TextField label="Атауы" value={field.value} onChangeText={field.onChange} error={formState.errors.title?.message} testID="al-title" />} />
        <Controller control={control} name="intro" render={({ field }) => <TextField label="Кіріспе" multiline value={field.value} onChangeText={field.onChange} error={formState.errors.intro?.message} />} />
        <View>
          <Text variant="caption" tone="secondary" weight="600" style={{ marginBottom: spacing.sm }}>
            Ұзақтығы
          </Text>
          <Row wrap>
            {[10, 15, 20, 25, 30, 40, 45].map((n) => (
              <Chip key={n} size="sm" label={`${n} мин`} selected={duration === n} tone={duration === n ? 'accent' : 'neutral'} onPress={() => setValue('durationMin', n)} />
            ))}
          </Row>
        </View>
      </View>

      <SectionHeader title="Қолжетімділік" />
      <GlassCard>
        <Controller control={control} name="published" render={({ field }) => <ToggleRow title="Жарияланған" value={field.value} onChange={field.onChange} />} />
        <Controller control={control} name="full" render={({ field }) => <ToggleRow title="Толық әзірленген сабақ" subtitle="Курс бетінде «толық» белгісімен көрсетіледі" value={field.value} onChange={field.onChange} />} />
        <Text variant="caption" tone="secondary" weight="600" style={{ marginTop: spacing.md }}>
          Өту шегі
        </Text>
        <Row wrap style={{ marginTop: spacing.xs }}>
          {[null, 60, 70, 80, 90].map((n) => (
            <Chip key={String(n)} size="sm" label={n === null ? `Әдепкі (${rules.defaultPassingScore}%)` : `${n}%`} selected={passing === n} tone={passing === n ? 'accent' : 'neutral'} onPress={() => setValue('passingScore', n)} />
          ))}
        </Row>
        <ToggleRow title="Ашылу уақытын белгілеу" value={releaseAt !== null} onChange={(v) => setValue('releaseAt', v ? new Date(now + 86_400_000).toISOString() : null)} />
        {releaseAt ? <DateTimeChips label="Ашылады" value={releaseAt} onChange={(iso) => setValue('releaseAt', iso)} now={now} days={30} /> : null}
      </GlassCard>

      <SectionHeader title="Толық теория" />
      <Text variant="caption" tone="muted" style={{ marginBottom: spacing.sm }}>
        Абзацтарды бос жолмен бөліңіз.
      </Text>
      <View style={{ gap: spacing.md }}>
        {sections.fields.map((f, i) => (
          <GlassCard key={f.id} variant="solid" padding={spacing.md}>
            <Row style={{ justifyContent: 'space-between', marginBottom: spacing.sm }}>
              <Text variant="micro" tone="muted">
                {i + 1}-БӨЛІМ
              </Text>
              {sections.fields.length > 1 ? <GlassIconButton icon={X} label="Бөлімді жою" size={30} onPress={() => sections.remove(i)} /> : null}
            </Row>
            <View style={{ gap: spacing.sm }}>
              <Controller control={control} name={`sections.${i}.heading`} render={({ field }) => <TextField label="Тақырыпша" value={field.value} onChangeText={field.onChange} error={formState.errors.sections?.[i]?.heading?.message} />} />
              <Controller control={control} name={`sections.${i}.body`} render={({ field }) => <TextField label="Мәтін" multiline value={field.value} onChangeText={field.onChange} error={formState.errors.sections?.[i]?.body?.message} inputStyle={{ minHeight: 140 }} />} />
            </View>
          </GlassCard>
        ))}
        <GlassButton title="Бөлім қосу" icon={Plus} variant="ghost" size="sm" style={{ alignSelf: 'flex-start' }} onPress={() => sections.append({ id: uid('th'), heading: '', body: '' })} />
      </View>

      <SectionHeader title="Қысқаша конспект" />
      <View style={{ gap: spacing.md }}>
        <Controller control={control} name="essentials" render={({ field }) => <TextField label="Негізгі тұжырымдар (әр жол — бір тұжырым)" multiline value={field.value} onChangeText={field.onChange} />} />
        <Controller control={control} name="dates" render={({ field }) => <TextField label="Маңызды даталар (1465 — оқиға)" multiline value={field.value} onChangeText={field.onChange} />} />
        <Controller control={control} name="examTips" render={({ field }) => <TextField label="ҰБТ кеңестері" multiline value={field.value} onChangeText={field.onChange} />} />
        <Controller control={control} name="terms" render={({ field }) => <TextField label="Терминдер (термин — анықтама)" multiline value={field.value} onChangeText={field.onChange} />} />
      </View>

      <SectionHeader title="Презентация слайдтары" />
      <View style={{ gap: spacing.md }}>
        {slides.fields.map((f, i) => (
          <GlassCard key={f.id} variant="solid" padding={spacing.md}>
            <Row style={{ justifyContent: 'space-between', marginBottom: spacing.sm }}>
              <Text variant="micro" tone="muted">
                {i + 1}-СЛАЙД
              </Text>
              <GlassIconButton icon={X} label="Слайдты жою" size={30} onPress={() => slides.remove(i)} />
            </Row>
            <View style={{ gap: spacing.sm }}>
              <Controller control={control} name={`slides.${i}.title`} render={({ field }) => <TextField label="Тақырып" value={field.value} onChangeText={field.onChange} />} />
              <Controller control={control} name={`slides.${i}.bullets`} render={({ field }) => <TextField label="Тармақтар (әр жол — бір тармақ)" multiline value={field.value} onChangeText={field.onChange} />} />
            </View>
          </GlassCard>
        ))}
        <GlassButton title="Слайд қосу" icon={Plus} variant="ghost" size="sm" style={{ alignSelf: 'flex-start' }} onPress={() => slides.append({ id: uid('sl'), title: '', bullets: '' })} />
      </View>

      {lesson ? (
        <>
          <SectionHeader title={`Міндетті тест · ${test?.questionIds.length ?? 0} сұрақ`} action="Сұрақ қосу" onAction={() => router.push(`/admin/question/new?lesson=${lesson.id}&module=${lesson.moduleId}`)} />
          <GlassCard padding={spacing.sm}>
            {(test?.questionIds ?? []).map((qid) => (questions[qid] ? <ListRow key={qid} title={questions[qid].prompt} chevron onPress={() => router.push(`/admin/question/${qid}`)} /> : null))}
            {!test?.questionIds.length ? <ListRow title="Тестте сұрақ жоқ — оқушы сабақты аяқтай алмайды" icon={FilePlus2} onPress={() => router.push(`/admin/question/new?lesson=${lesson.id}&module=${lesson.moduleId}`)} /> : null}
          </GlassCard>
        </>
      ) : (
        <Notice style={{ marginTop: spacing.lg }} tone="muted" text="Сабақты сақтағаннан кейін оның міндетті тестіне сұрақ қосуға болады." />
      )}
      {formState.errors.sections?.message || formState.errors.sections?.root?.message ? <Notice tone="error" style={{ marginTop: spacing.md }} text={formState.errors.sections?.message ?? formState.errors.sections?.root?.message ?? ''} /> : null}
      <GlassButton title="Сақтау" icon={Save} size="lg" full style={{ marginTop: spacing.xxl }} onPress={save} testID="al-save" />
    </Screen>
  );
}
