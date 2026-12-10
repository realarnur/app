import { router } from 'expo-router';
import { FileQuestion, Plus, Trash2 } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useAdminWide } from '@/components/admin/AdminShell';
import { GlassButton, GlassCard, GlassIconButton, GlassSearchBar } from '@/components/glass';
import { questionTypeLabel } from '@/components/quiz/QuestionView';
import { Chip, EmptyState, Row } from '@/components/ui/primitives';
import { PressableScale } from '@/components/ui/PressableScale';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { normalize } from '@/domain/search';
import { useContent } from '@/store';
import { confirm, toast } from '@/store/ui';
import { spacing } from '@/theme/tokens';
import type { QuestionType } from '@/types/models';

const TYPES: (QuestionType | 'all')[] = ['all', 'single', 'multiple', 'context', 'image', 'map', 'matching', 'ordering'];

export default function AdminQuestions() {
  const wide = useAdminWide();
  const questions = useContent((s) => s.questions);
  const modules = useContent((s) => s.modules);
  const [q, setQ] = useState('');
  const [mod, setMod] = useState<string | 'all'>('all');
  const [type, setType] = useState<QuestionType | 'all'>('all');
  const [limit, setLimit] = useState(40);
  const list = useMemo(() => {
    const nq = normalize(q);
    return Object.values(questions)
      .filter((x) => (mod === 'all' || x.moduleId === mod) && (type === 'all' || x.type === type) && (!nq || normalize(x.prompt).includes(nq)))
      .sort((a, b) => a.moduleId.localeCompare(b.moduleId) || a.id.localeCompare(b.id));
  }, [questions, q, mod, type]);
  const remove = async (id: string) => {
    if (!(await confirm({ title: 'Сұрақты жою', message: 'Сұрақ банктен және барлық тесттерден алынады.', confirmLabel: 'Жою', destructive: true }))) return;
    useContent.getState().deleteQuestion(id);
    toast('Сұрақ жойылды', 'info');
  };

  return (
    <Screen title="Сұрақтар банкі" subtitle={`${Object.keys(questions).length} сұрақ · 7 түр`} back={!wide} width="wide" headerRight={<GlassButton title="Сұрақ" icon={Plus} size="sm" onPress={() => router.push('/admin/question/new')} testID="admin-q-add" />}>
      <GlassSearchBar value={q} onChangeText={setQ} placeholder="Сұрақ мәтіні бойынша іздеу" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.xs, paddingTop: spacing.md }}>
        <Chip size="sm" label="Барлық модуль" selected={mod === 'all'} tone={mod === 'all' ? 'accent' : 'neutral'} onPress={() => setMod('all')} />
        {modules.map((m) => (
          <Chip key={m.id} size="sm" label={`${m.order}. ${m.title}`} selected={mod === m.id} tone={mod === m.id ? 'accent' : 'neutral'} onPress={() => setMod(m.id)} />
        ))}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.xs, paddingVertical: spacing.md }}>
        {TYPES.map((t) => (
          <Chip key={t} size="sm" label={t === 'all' ? 'Барлық түр' : questionTypeLabel[t]} selected={type === t} tone={type === t ? 'accent' : 'neutral'} onPress={() => setType(t)} />
        ))}
      </ScrollView>
      <Text variant="caption" tone="muted" style={{ marginBottom: spacing.sm }}>
        {list.length} сұрақ
      </Text>
      {!list.length ? <EmptyState icon={FileQuestion} title="Сұрақ табылмады" /> : null}
      <View style={{ gap: spacing.xs }}>
        {list.slice(0, limit).map((x) => (
          <GlassCard key={x.id} padding={spacing.md}>
            {/* Open and delete are sibling buttons: nesting buttons is invalid on web. */}
            <Row style={{ alignItems: 'flex-start' }} gap={spacing.md}>
              <PressableScale style={{ flex: 1 }} onPress={() => router.push(`/admin/question/${x.id}`)} accessibilityRole="button" accessibilityLabel={x.prompt}>
                <Text variant="callout" numberOfLines={2}>
                  {x.prompt}
                </Text>
                <Text variant="micro" tone="muted" style={{ marginTop: 4 }}>
                  {questionTypeLabel[x.type].toUpperCase()} · {modules.find((m) => m.id === x.moduleId)?.title.toUpperCase()} · {['ЖЕҢІЛ', 'ОРТАША', 'КҮРДЕЛІ'][x.difficulty - 1]}
                </Text>
              </PressableScale>
              <GlassIconButton icon={Trash2} label="Жою" size={32} onPress={() => remove(x.id)} />
            </Row>
          </GlassCard>
        ))}
      </View>
      {list.length > limit ? <GlassButton title={`Тағы көрсету (${list.length - limit})`} variant="ghost" style={{ alignSelf: 'center', marginTop: spacing.md }} onPress={() => setLimit((l) => l + 40)} /> : null}
    </Screen>
  );
}
