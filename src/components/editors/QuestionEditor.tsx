/**
 * Question editor shared by the teacher and admin screens.
 * Supports single / multiple choice, context (source passage), matching and chronological ordering.
 */
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowDown, ArrowUp, CheckCircle2, Circle, Plus, Save, Square, SquareCheck, X } from 'lucide-react-native';
import React from 'react';
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { ScrollView, View } from 'react-native';
import { z } from 'zod';
import { LessonPicker } from '@/components/course/LessonPicker';
import { GlassButton, GlassCard, GlassIconButton, GlassSegmentedControl } from '@/components/glass';
import { Chip, Row, SectionHeader } from '@/components/ui/primitives';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { uid } from '@/domain/random';
import { useContent } from '@/store';
import { colors, spacing } from '@/theme/tokens';
import type { Difficulty, Question } from '@/types/models';

export type EditableType = 'single' | 'multiple' | 'context' | 'matching' | 'ordering';
const TYPES: { key: EditableType; label: string }[] = [
  { key: 'single', label: 'Бір жауап' },
  { key: 'multiple', label: 'Көп жауап' },
  { key: 'context', label: 'Дереккөз' },
  { key: 'matching', label: 'Сәйкестендіру' },
  { key: 'ordering', label: 'Хронология' },
];

const item = z.object({ id: z.string(), text: z.string() });
const pair = z.object({ id: z.string(), left: z.string(), right: z.string() });
const schema = z
  .object({
    type: z.enum(['single', 'multiple', 'context', 'matching', 'ordering']),
    moduleId: z.string().min(1, 'Модульді таңдаңыз'),
    lessonId: z.string().nullable(),
    difficulty: z.number().int().min(1).max(3),
    prompt: z.string().trim().min(8, 'Сұрақ мәтіні кемінде 8 таңба'),
    context: z.string(),
    options: z.array(item),
    correct: z.array(z.string()),
    pairs: z.array(pair),
    orderItems: z.array(item),
    explanation: z.string().trim().min(10, 'Түсіндірме кемінде 10 таңба'),
    points: z.number().int().min(1).max(5),
  })
  .superRefine((v, ctx) => {
    if (v.type === 'single' || v.type === 'multiple' || v.type === 'context') {
      const filled = v.options.filter((o) => o.text.trim());
      if (filled.length < 3) ctx.addIssue({ code: 'custom', path: ['options'], message: 'Кемінде 3 жауап нұсқасын толтырыңыз' });
      const correct = v.correct.filter((c) => filled.some((o) => o.id === c));
      if (v.type !== 'multiple' && correct.length !== 1) ctx.addIssue({ code: 'custom', path: ['correct'], message: 'Бір дұрыс жауапты белгілеңіз' });
      if (v.type === 'multiple' && correct.length < 2) ctx.addIssue({ code: 'custom', path: ['correct'], message: 'Кемінде 2 дұрыс жауапты белгілеңіз' });
      if (v.type === 'context' && v.context.trim().length < 20) ctx.addIssue({ code: 'custom', path: ['context'], message: 'Дереккөз мәтіні кемінде 20 таңба' });
    }
    if (v.type === 'matching' && v.pairs.filter((p) => p.left.trim() && p.right.trim()).length < 3)
      ctx.addIssue({ code: 'custom', path: ['pairs'], message: 'Кемінде 3 толық жұп қажет' });
    if (v.type === 'ordering' && v.orderItems.filter((p) => p.text.trim()).length < 3)
      ctx.addIssue({ code: 'custom', path: ['orderItems'], message: 'Кемінде 3 элемент қажет' });
  });
export type QuestionForm = z.infer<typeof schema>;

const blankOptions = () => Array.from({ length: 4 }, () => ({ id: uid('o'), text: '' }));

function toForm(q: Question | undefined, moduleId: string, lessonId: string | null): QuestionForm {
  if (!q)
    return {
      type: 'single',
      moduleId,
      lessonId,
      difficulty: 2,
      prompt: '',
      context: '',
      options: blankOptions(),
      correct: [],
      pairs: Array.from({ length: 3 }, () => ({ id: uid('p'), left: '', right: '' })),
      orderItems: Array.from({ length: 4 }, () => ({ id: uid('i'), text: '' })),
      explanation: '',
      points: 1,
    };
  const editable: EditableType = q.type === 'image' || q.type === 'map' ? 'single' : q.type;
  return {
    type: editable,
    moduleId: q.moduleId,
    lessonId: q.lessonId ?? null,
    difficulty: q.difficulty,
    prompt: q.prompt,
    context: q.context ?? '',
    options: q.options?.length ? q.options.map((o) => ({ ...o })) : blankOptions(),
    correct: q.correctOptionIds ?? [],
    pairs: q.pairs?.length ? q.pairs.map((p) => ({ ...p })) : Array.from({ length: 3 }, () => ({ id: uid('p'), left: '', right: '' })),
    orderItems: q.orderItems?.length ? q.orderItems.map((o) => ({ ...o })) : Array.from({ length: 4 }, () => ({ id: uid('i'), text: '' })),
    explanation: q.explanation,
    points: q.points,
  };
}

export function formToQuestion(v: QuestionForm, base: Question | undefined): Question {
  const id = base?.id ?? uid('q');
  const common = {
    id,
    type: v.type,
    moduleId: v.moduleId,
    lessonId: v.lessonId ?? undefined,
    difficulty: v.difficulty as Difficulty,
    prompt: v.prompt.trim(),
    explanation: v.explanation.trim(),
    points: v.points,
    // keep image / map metadata of an existing question
    illustration: base?.illustration,
    map: base?.map,
  } satisfies Partial<Question>;
  if (v.type === 'matching') return { ...common, pairs: v.pairs.filter((p) => p.left.trim() && p.right.trim()).map((p) => ({ ...p, left: p.left.trim(), right: p.right.trim() })) };
  if (v.type === 'ordering') return { ...common, orderItems: v.orderItems.filter((o) => o.text.trim()).map((o) => ({ ...o, text: o.text.trim() })) };
  const options = v.options.filter((o) => o.text.trim()).map((o) => ({ ...o, text: o.text.trim() }));
  return {
    ...common,
    type: base && (base.type === 'image' || base.type === 'map') && v.type === 'single' ? base.type : v.type,
    context: v.type === 'context' ? v.context.trim() : undefined,
    options,
    correctOptionIds: v.correct.filter((c) => options.some((o) => o.id === c)),
  };
}

export function QuestionEditor({
  question,
  defaultModuleId,
  defaultLessonId,
  onSave,
  saveLabel = 'Сақтау',
}: {
  question?: Question;
  defaultModuleId?: string;
  defaultLessonId?: string;
  onSave: (q: Question) => void;
  saveLabel?: string;
}) {
  const modules = useContent((s) => s.modules);
  const { control, handleSubmit, setValue, formState } = useForm<QuestionForm>({
    resolver: zodResolver(schema),
    defaultValues: toForm(question, defaultModuleId ?? modules[0]?.id ?? '', defaultLessonId ?? null),
  });
  // keyName 'key': by default useFieldArray puts its own generated `id` on each field, hiding the
  // option's real id — then the «correct answer» saved an id no option has and validation always failed.
  const options = useFieldArray({ control, name: 'options', keyName: 'key' });
  const pairs = useFieldArray({ control, name: 'pairs', keyName: 'key' });
  const order = useFieldArray({ control, name: 'orderItems', keyName: 'key' });
  const type = useWatch({ control, name: 'type' });
  const moduleId = useWatch({ control, name: 'moduleId' });
  const correct = useWatch({ control, name: 'correct' });
  const difficulty = useWatch({ control, name: 'difficulty' });
  const points = useWatch({ control, name: 'points' });
  const errors = formState.errors;
  const choice = type === 'single' || type === 'multiple' || type === 'context';

  const toggleCorrect = (id: string) => {
    if (type === 'multiple') setValue('correct', correct.includes(id) ? correct.filter((c) => c !== id) : [...correct, id], { shouldValidate: formState.isSubmitted });
    else setValue('correct', [id], { shouldValidate: formState.isSubmitted });
  };

  return (
    <View>
      <Text variant="caption" tone="secondary" weight="600" style={{ marginBottom: spacing.sm }}>
        Сұрақ түрі
      </Text>
      <GlassSegmentedControl<EditableType> segments={TYPES} value={type} onChange={(k) => setValue('type', k)} scrollable size="sm" />
      {question && (question.type === 'image' || question.type === 'map') ? (
        <Text variant="caption" tone="muted" style={{ marginTop: spacing.sm }}>
          Сурет/карта байланысы сақталады.
        </Text>
      ) : null}

      <SectionHeader title="Тақырып" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.xs }}>
        {modules.map((m) => (
          <Chip key={m.id} size="sm" label={`${m.order}. ${m.title}`} selected={moduleId === m.id} tone={moduleId === m.id ? 'accent' : 'neutral'} onPress={() => setValue('moduleId', m.id)} />
        ))}
      </ScrollView>
      <View style={{ marginTop: spacing.md }}>
        <Controller control={control} name="lessonId" render={({ field }) => <LessonPicker label="Сабақ (міндетті емес)" value={field.value} onChange={field.onChange} />} />
      </View>
      <Row style={{ marginTop: spacing.md }} wrap>
        <Text variant="caption" tone="secondary" weight="600">
          Күрделілігі:
        </Text>
        {[1, 2, 3].map((d) => (
          <Chip key={d} size="sm" label={['Жеңіл', 'Орташа', 'Күрделі'][d - 1]} selected={difficulty === d} tone={difficulty === d ? 'accent' : 'neutral'} onPress={() => setValue('difficulty', d)} />
        ))}
        <Text variant="caption" tone="secondary" weight="600" style={{ marginLeft: spacing.md }}>
          Ұпай:
        </Text>
        {[1, 2, 3].map((p) => (
          <Chip key={p} size="sm" label={`${p}`} selected={points === p} tone={points === p ? 'accent' : 'neutral'} onPress={() => setValue('points', p)} />
        ))}
      </Row>

      <SectionHeader title="Мазмұны" />
      <View style={{ gap: spacing.md }}>
        {type === 'context' ? (
          <Controller control={control} name="context" render={({ field }) => <TextField label="Тарихи дереккөз / үзінді" multiline value={field.value} onChangeText={field.onChange} error={errors.context?.message} />} />
        ) : null}
        <Controller control={control} name="prompt" render={({ field }) => <TextField label="Сұрақ" multiline value={field.value} onChangeText={field.onChange} error={errors.prompt?.message} testID="qe-prompt" />} />
      </View>

      {choice ? (
        <>
          <SectionHeader title={type === 'multiple' ? 'Жауаптар (бірнеше дұрыс)' : 'Жауаптар (бір дұрыс)'} />
          <View style={{ gap: spacing.sm }}>
            {options.fields.map((f, i) => {
              const on = correct.includes(f.id);
              const Icon = type === 'multiple' ? (on ? SquareCheck : Square) : on ? CheckCircle2 : Circle;
              return (
                <Row key={f.key} gap={spacing.sm}>
                  <GlassIconButton icon={Icon} label={on ? 'Дұрыс жауап' : 'Дұрыс деп белгілеу'} active={on} color={on ? colors.success : undefined} size={40} onPress={() => toggleCorrect(f.id)} />
                  <View style={{ flex: 1 }}>
                    <Controller control={control} name={`options.${i}.text`} render={({ field }) => <TextField value={field.value} onChangeText={field.onChange} placeholder={`${String.fromCharCode(65 + i)} нұсқасы`} />} />
                  </View>
                  {options.fields.length > 3 ? <GlassIconButton icon={X} label="Нұсқаны жою" size={34} onPress={() => options.remove(i)} /> : null}
                </Row>
              );
            })}
            {options.fields.length < 6 ? <GlassButton title="Нұсқа қосу" icon={Plus} variant="ghost" size="sm" style={{ alignSelf: 'flex-start' }} onPress={() => options.append({ id: uid('o'), text: '' })} /> : null}
            {errors.options?.message || errors.options?.root?.message ? <ErrorText text={errors.options?.message ?? errors.options?.root?.message ?? ''} /> : null}
            {errors.correct?.message ? <ErrorText text={errors.correct.message} /> : null}
          </View>
        </>
      ) : null}

      {type === 'matching' ? (
        <>
          <SectionHeader title="Сәйкестендіру жұптары" />
          <View style={{ gap: spacing.sm }}>
            {pairs.fields.map((f, i) => (
              <GlassCard key={f.key} padding={spacing.sm} variant="solid">
                <Row gap={spacing.sm}>
                  <View style={{ flex: 1, gap: spacing.xs }}>
                    <Controller control={control} name={`pairs.${i}.left`} render={({ field }) => <TextField value={field.value} onChangeText={field.onChange} placeholder="Сол жақ (мысалы, тұлға)" />} />
                    <Controller control={control} name={`pairs.${i}.right`} render={({ field }) => <TextField value={field.value} onChangeText={field.onChange} placeholder="Оң жақ (мысалы, оқиға)" />} />
                  </View>
                  {pairs.fields.length > 3 ? <GlassIconButton icon={X} label="Жұпты жою" size={34} onPress={() => pairs.remove(i)} /> : null}
                </Row>
              </GlassCard>
            ))}
            {pairs.fields.length < 6 ? <GlassButton title="Жұп қосу" icon={Plus} variant="ghost" size="sm" style={{ alignSelf: 'flex-start' }} onPress={() => pairs.append({ id: uid('p'), left: '', right: '' })} /> : null}
            {errors.pairs?.message || errors.pairs?.root?.message ? <ErrorText text={errors.pairs?.message ?? errors.pairs?.root?.message ?? ''} /> : null}
          </View>
        </>
      ) : null}

      {type === 'ordering' ? (
        <>
          <SectionHeader title="Дұрыс хронологиялық рет" />
          <Text variant="caption" tone="muted" style={{ marginBottom: spacing.sm }}>
            Элементтерді ДҰРЫС ретпен енгізіңіз — оқушыға олар араласып көрсетіледі.
          </Text>
          <View style={{ gap: spacing.sm }}>
            {order.fields.map((f, i) => (
              <Row key={f.key} gap={spacing.sm}>
                <Text variant="callout" weight="700" tone="accentStrong" style={{ width: 20 }}>
                  {i + 1}
                </Text>
                <View style={{ flex: 1 }}>
                  <Controller control={control} name={`orderItems.${i}.text`} render={({ field }) => <TextField value={field.value} onChangeText={field.onChange} placeholder="Оқиға" />} />
                </View>
                <GlassIconButton icon={ArrowUp} label="Жоғары" size={32} disabled={i === 0} onPress={() => order.move(i, i - 1)} />
                <GlassIconButton icon={ArrowDown} label="Төмен" size={32} disabled={i === order.fields.length - 1} onPress={() => order.move(i, i + 1)} />
                {order.fields.length > 3 ? <GlassIconButton icon={X} label="Жою" size={32} onPress={() => order.remove(i)} /> : null}
              </Row>
            ))}
            {order.fields.length < 7 ? <GlassButton title="Элемент қосу" icon={Plus} variant="ghost" size="sm" style={{ alignSelf: 'flex-start' }} onPress={() => order.append({ id: uid('i'), text: '' })} /> : null}
            {errors.orderItems?.message || errors.orderItems?.root?.message ? <ErrorText text={errors.orderItems?.message ?? errors.orderItems?.root?.message ?? ''} /> : null}
          </View>
        </>
      ) : null}

      <SectionHeader title="Түсіндірме" />
      <Controller control={control} name="explanation" render={({ field }) => <TextField label="Дұрыс жауаптың түсіндірмесі" multiline value={field.value} onChangeText={field.onChange} error={errors.explanation?.message} testID="qe-explanation" />} />
      <GlassButton title={saveLabel} icon={Save} size="lg" full style={{ marginTop: spacing.xxl }} onPress={handleSubmit((v) => onSave(formToQuestion(v, question)))} testID="qe-save" />
    </View>
  );
}

function ErrorText({ text }: { text: string }) {
  return (
    <Text variant="caption" tone="error">
      {text}
    </Text>
  );
}
