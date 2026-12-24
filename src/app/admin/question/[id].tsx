import { useLocalSearchParams } from 'expo-router';
import { FileQuestion, Trash2 } from 'lucide-react-native';
import React from 'react';
import { QuestionEditor } from '@/components/editors/QuestionEditor';
import { GlassIconButton } from '@/components/glass';
import { EmptyState } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { haptic } from '@/services/haptics';
import { goBackOr } from '@/services/session';
import { useContent } from '@/store';
import { confirm, toast } from '@/store/ui';

export default function AdminQuestionEdit() {
  const { id, lesson, module } = useLocalSearchParams<{ id: string; lesson?: string; module?: string }>();
  const isNew = id === 'new';
  const question = useContent((s) => (isNew ? undefined : s.questions[id]));
  if (!isNew && !question)
    return (
      <Screen title="Сұрақ">
        <EmptyState icon={FileQuestion} title="Сұрақ табылмады" message="Ол жойылған болуы мүмкін." />
      </Screen>
    );
  const remove = async () => {
    if (!question) return;
    if (!(await confirm({ title: 'Сұрақты жою', message: 'Сұрақ банктен және тесттерден алынады.', confirmLabel: 'Жою', destructive: true }))) return;
    useContent.getState().deleteQuestion(question.id);
    toast('Жойылды', 'info');
    goBackOr('/admin/questions');
  };
  return (
    <Screen title={isNew ? 'Жаңа сұрақ' : 'Сұрақты өңдеу'} largeTitle={false} width="reading" headerRight={question ? <GlassIconButton icon={Trash2} label="Жою" onPress={remove} /> : undefined}>
      <QuestionEditor
        question={question}
        defaultModuleId={module}
        defaultLessonId={lesson}
        onSave={(q) => {
          useContent.getState().upsertQuestion(q);
          haptic.success();
          toast(isNew ? 'Сұрақ қосылды' : 'Сұрақ сақталды', 'success');
          goBackOr('/admin/questions');
        }}
      />
    </Screen>
  );
}
