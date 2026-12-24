import { useLocalSearchParams } from 'expo-router';
import { FileQuestion } from 'lucide-react-native';
import React from 'react';
import { QuestionEditor } from '@/components/editors/QuestionEditor';
import { EmptyState, Notice } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { haptic } from '@/services/haptics';
import { goBackOr } from '@/services/session';
import { useContent } from '@/store';
import { toast } from '@/store/ui';
import { spacing } from '@/theme/tokens';

export default function TeacherQuestionEdit() {
  const { id, module } = useLocalSearchParams<{ id?: string; module?: string }>();
  const question = useContent((s) => (id ? s.questions[id] : undefined));
  if (id && !question)
    return (
      <Screen title="Сұрақ" nav={false}>
        <EmptyState icon={FileQuestion} title="Сұрақ табылмады" message="Ол жойылған болуы мүмкін." />
      </Screen>
    );
  return (
    <Screen title={question ? 'Сұрақты өңдеу' : 'Жаңа сұрақ'} largeTitle={false} nav={false}>
      <Notice tone="muted" style={{ marginBottom: spacing.lg }} text="Сұрақ ортақ сұрақтар банкіне қосылады және тест құрастырушыда қолжетімді болады." />
      <QuestionEditor
        question={question}
        defaultModuleId={module}
        saveLabel={question ? 'Сақтау' : 'Банкке қосу'}
        onSave={(q) => {
          useContent.getState().upsertQuestion(q);
          haptic.success();
          toast(question ? 'Сұрақ жаңартылды' : 'Сұрақ банкке қосылды', 'success');
          goBackOr('/teacher/work');
        }}
      />
    </Screen>
  );
}
