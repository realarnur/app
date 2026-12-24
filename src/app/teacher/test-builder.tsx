import { zodResolver } from '@hookform/resolvers/zod';
import { router, useLocalSearchParams } from 'expo-router';
import { CheckSquare, Eye, FilePlus2, ListChecks, Save, Square, Trash2 } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { ScrollView, View } from 'react-native';
import { z } from 'zod';
import { GlassBottomSheet, GlassButton, GlassCard, GlassIconButton, GlassSearchBar } from '@/components/glass';
import { QuestionView, questionTypeLabel } from '@/components/quiz/QuestionView';
import { Chip, EmptyState, Notice, Row, SectionHeader } from '@/components/ui/primitives';
import { PressableScale } from '@/components/ui/PressableScale';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { ToggleRow } from '@/components/ui/ToggleRow';
import { uid } from '@/domain/random';
import { normalize } from '@/domain/search';
import { useTeacherGroups } from '@/hooks/useTeacher';
import { haptic } from '@/services/haptics';
import { goBackOr } from '@/services/session';
import { useCommunity, useContent, useCurrentUserId } from '@/store';
import { confirm, toast } from '@/store/ui';
import { colors, spacing } from '@/theme/tokens';
import type { Question, Test } from '@/types/models';

const schema = z.object({
  title: z.string().trim().min(5, 'Атауы кемінде 5 таңба').max(80),
  questionIds: z.array(z.string()).min(3, 'Кемінде 3 сұрақ таңдаңыз').max(40, 'Ең көбі 40 сұрақ'),
  timeLimitMin: z.number().int().min(0).max(120),
  passingScore: z.number().int().min(30).max(100),
  shuffleQuestions: z.boolean(),
  shuffleOptions: z.boolean(),
  published: z.boolean(),
});
type Form = z.infer<typeof schema>;

export default function TestBuilder() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const teacherId = useCurrentUserId();
  const groups = useTeacherGroups(teacherId);
  const modules = useContent((s) => s.modules);
  const questions = useContent((s) => s.questions);
  // Lesson and module tests are kept by the app itself; only the teacher's own kind is edited here.
  const existing = useContent((s) => (id && s.tests[id]?.kind === 'topic' ? s.tests[id] : undefined));
  const [moduleFilter, setModuleFilter] = useState<string | 'all'>(existing?.moduleId ?? 'all');
  const [q, setQ] = useState('');
  const [preview, setPreview] = useState<Question | null>(null);
  const { control, handleSubmit, formState, setValue } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: existing
      ? { title: existing.title, questionIds: existing.questionIds, timeLimitMin: Math.round(existing.timeLimitSec / 60), passingScore: existing.passingScore, shuffleQuestions: existing.shuffleQuestions, shuffleOptions: existing.shuffleOptions, published: existing.published }
      : { title: '', questionIds: [], timeLimitMin: 15, passingScore: 70, shuffleQuestions: true, shuffleOptions: true, published: true },
  });
  const selected = useWatch({ control, name: 'questionIds' });
  const timeLimit = useWatch({ control, name: 'timeLimitMin' });
  const passing = useWatch({ control, name: 'passingScore' });

  const pool = useMemo(() => {
    const nq = normalize(q);
    return Object.values(questions).filter((x) => (moduleFilter === 'all' || x.moduleId === moduleFilter) && (!nq || normalize(x.prompt).includes(nq)));
  }, [questions, moduleFilter, q]);
  const toggle = (qid: string) => setValue('questionIds', selected.includes(qid) ? selected.filter((x) => x !== qid) : [...selected, qid], { shouldValidate: formState.isSubmitted });

  if (id && !existing)
    return (
      <Screen title="Тест" nav={false}>
        <EmptyState icon={ListChecks} title="Тест табылмады" message="Ол жойылған болуы мүмкін." />
      </Screen>
    );

  const save = handleSubmit((v) => {
    const qs = v.questionIds.map((x) => questions[x]).filter(Boolean);
    const modulesUsed = [...new Set(qs.map((x) => x.moduleId))];
    const test: Test = {
      id: existing?.id ?? uid('t'),
      kind: 'topic',
      title: v.title.trim(),
      questionIds: v.questionIds,
      timeLimitSec: v.timeLimitMin * 60,
      passingScore: v.passingScore,
      shuffleQuestions: v.shuffleQuestions,
      shuffleOptions: v.shuffleOptions,
      moduleId: modulesUsed.length === 1 ? modulesUsed[0] : undefined,
      published: v.published,
      createdBy: existing?.createdBy ?? teacherId,
    };
    useContent.getState().upsertTest(test);
    if (v.published && !existing?.published) {
      const ids = [...new Set(groups.flatMap((g) => g.studentIds))];
      useCommunity.getState().notifyMany(ids, { type: 'lesson', title: 'Жаңа тест жарияланды', body: `«${test.title}» — ${test.questionIds.length} сұрақ`, route: '/tests' });
    }
    haptic.success();
    toast(v.published ? 'Тест жарияланды — оқушылар «Тест» бөлімінде көреді' : 'Тест жоба ретінде сақталды', 'success');
    goBackOr('/teacher/work');
  });
  const remove = async () => {
    if (!existing) return;
    if (!(await confirm({ title: 'Тестті жою', message: `«${existing.title}» жойылсын ба? Тапсырылған нәтижелер тарихта қалады.`, confirmLabel: 'Жою', destructive: true }))) return;
    useContent.getState().deleteTest(existing.id);
    toast('Тест жойылды', 'info');
    goBackOr('/teacher/work');
  };

  return (
    <Screen title={existing ? 'Тестті өңдеу' : 'Тест құрастыру'} largeTitle={false} width="wide" nav={false} headerRight={existing ? <GlassIconButton icon={Trash2} label="Тестті жою" onPress={remove} /> : undefined}>
      <Controller control={control} name="title" render={({ field }) => <TextField label="Тест атауы" value={field.value} onChangeText={field.onChange} error={formState.errors.title?.message} placeholder="Мысалы, тақырып атауы" testID="tb-title" />} />
      <SectionHeader title="Баптаулар" />
      <GlassCard>
        <Text variant="caption" tone="secondary" weight="600">
          Уақыт шегі
        </Text>
        <Row wrap style={{ marginTop: spacing.sm }}>
          {[0, 10, 15, 20, 30, 45].map((n) => (
            <Chip key={n} size="sm" label={n ? `${n} мин` : 'Шексіз'} selected={timeLimit === n} tone={timeLimit === n ? 'accent' : 'neutral'} onPress={() => setValue('timeLimitMin', n)} />
          ))}
        </Row>
        <Text variant="caption" tone="secondary" weight="600" style={{ marginTop: spacing.lg }}>
          Өту шегі
        </Text>
        <Row wrap style={{ marginTop: spacing.sm }}>
          {[50, 60, 70, 80, 90].map((n) => (
            <Chip key={n} size="sm" label={`${n}%`} selected={passing === n} tone={passing === n ? 'accent' : 'neutral'} onPress={() => setValue('passingScore', n)} />
          ))}
        </Row>
        <Controller control={control} name="shuffleQuestions" render={({ field }) => <ToggleRow title="Сұрақтарды араластыру" value={field.value} onChange={field.onChange} />} />
        <Controller control={control} name="shuffleOptions" render={({ field }) => <ToggleRow title="Жауап нұсқаларын араластыру" value={field.value} onChange={field.onChange} />} />
        <Controller control={control} name="published" render={({ field }) => <ToggleRow title="Оқушыларға жариялау" subtitle="Өшірулі болса — жоба ретінде сақталады" value={field.value} onChange={field.onChange} />} />
      </GlassCard>

      <SectionHeader title={`Сұрақтар · таңдалды ${selected.length}`} action="Жаңа сұрақ" onAction={() => router.push(`/teacher/question-edit${moduleFilter !== 'all' ? `?module=${moduleFilter}` : ''}`)} />
      {formState.errors.questionIds ? <Notice tone="error" text={formState.errors.questionIds.message ?? ''} style={{ marginBottom: spacing.md }} /> : null}
      <GlassSearchBar value={q} onChangeText={setQ} placeholder="Сұрақ мәтіні бойынша іздеу" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.xs, paddingVertical: spacing.md }}>
        <Chip size="sm" label="Барлық модуль" selected={moduleFilter === 'all'} tone={moduleFilter === 'all' ? 'accent' : 'neutral'} onPress={() => setModuleFilter('all')} />
        {modules.map((m) => (
          <Chip key={m.id} size="sm" label={`${m.order}. ${m.title}`} selected={moduleFilter === m.id} tone={moduleFilter === m.id ? 'accent' : 'neutral'} onPress={() => setModuleFilter(m.id)} />
        ))}
      </ScrollView>
      <Row style={{ marginBottom: spacing.sm }}>
        <GlassButton title="Көрсетілгеннің бәрін таңдау" size="sm" variant="ghost" onPress={() => setValue('questionIds', [...new Set([...selected, ...pool.map((x) => x.id)])].slice(0, 40))} />
        {selected.length ? <GlassButton title="Тазалау" size="sm" variant="ghost" onPress={() => setValue('questionIds', [])} /> : null}
      </Row>
      <View style={{ gap: spacing.xs }}>
        {pool.slice(0, 60).map((x) => {
          const on = selected.includes(x.id);
          return (
            <GlassCard key={x.id} padding={spacing.md} variant={on ? 'accent' : 'translucent'}>
              {/* Select and preview are sibling buttons: nesting buttons is invalid on web. */}
              <Row style={{ alignItems: 'flex-start' }} gap={spacing.md}>
                <PressableScale
                  style={{ flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md }}
                  onPress={() => toggle(x.id)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={x.prompt}
                >
                  {on ? <CheckSquare size={20} color={colors.success} /> : <Square size={20} color={colors.textMuted} />}
                  <View style={{ flex: 1 }}>
                    <Text variant="callout" numberOfLines={2}>
                      {x.prompt}
                    </Text>
                    <Text variant="micro" tone="muted" style={{ marginTop: 4 }}>
                      {questionTypeLabel[x.type].toUpperCase()} · {['ЖЕҢІЛ', 'ОРТАША', 'КҮРДЕЛІ'][x.difficulty - 1]} · {x.points} ҰПАЙ
                    </Text>
                  </View>
                </PressableScale>
                <GlassIconButton icon={Eye} label="Алдын ала қарау" size={32} onPress={() => setPreview(x)} />
              </Row>
            </GlassCard>
          );
        })}
        {pool.length > 60 ? (
          <Text variant="caption" tone="muted" align="center">
            Алғашқы 60 сұрақ көрсетілген — сүзгіні нақтылаңыз
          </Text>
        ) : null}
      </View>
      <GlassButton title={existing ? 'Сақтау' : 'Тестті сақтау'} icon={existing ? Save : FilePlus2} size="lg" full style={{ marginTop: spacing.xxl }} onPress={save} testID="tb-save" />

      <GlassBottomSheet visible={!!preview} onClose={() => setPreview(null)} title="Алдын ала қарау" maxHeightRatio={0.9}>
        {preview ? <QuestionView question={preview} response={undefined} onChange={() => undefined} review /> : null}
      </GlassBottomSheet>
    </Screen>
  );
}
