import { router, useLocalSearchParams } from 'expo-router';
import { BookOpen, ScrollText } from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';
import { GlassButton, GlassCard } from '@/components/glass';
import { BookmarkButton, ModuleLink } from '@/components/ui/DetailBits';
import { EmptyState, SectionHeader } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { useTerms } from '@/hooks/useTerms';
import { useContent } from '@/store';
import { spacing } from '@/theme/tokens';

export default function TermScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const terms = useTerms();
  const lessons = useContent((s) => s.lessons);
  // Look up across every lesson so ids of de-duplicated terms still resolve.
  const term =
    terms.find((t) => t.id === id) ??
    Object.values(lessons)
      .flatMap((l) => l.terms.map((t) => ({ ...t, lessonId: l.id })))
      .find((t) => t.id === id);
  if (!term) return <Screen title="Термин"><EmptyState icon={ScrollText} title="Термин табылмады" /></Screen>;
  const lesson = lessons[term.lessonId];
  const similar = terms.filter((t) => t.moduleId === term.moduleId && t.id !== term.id).slice(0, 6);
  return (
    <Screen title="Термин" largeTitle={false} headerRight={<BookmarkButton kind="term" refId={term.id} />}>
      <Text variant="title">{term.term}</Text>
      <GlassCard variant="solid" style={{ marginTop: spacing.lg }}>
        <Text variant="reading">{term.definition}</Text>
      </GlassCard>
      {lesson ? (
        <GlassButton title={`Сабақ: ${lesson.title}`} icon={BookOpen} variant="secondary" full style={{ marginTop: spacing.lg }} onPress={() => router.push(`/lesson/${lesson.id}?section=theory`)} />
      ) : null}
      {similar.length ? (
        <>
          <SectionHeader title="Осы тақырыптың басқа терминдері" />
          <View style={{ gap: spacing.sm }}>
            {similar.map((t) => (
              <GlassCard key={t.id} padding={spacing.md} onPress={() => router.replace(`/encyclopedia/term/${t.id}`)}>
                <Text variant="callout" weight="700">
                  {t.term}
                </Text>
                <Text variant="caption" tone="secondary" numberOfLines={1}>
                  {t.definition}
                </Text>
              </GlassCard>
            ))}
          </View>
        </>
      ) : null}
      <ModuleLink moduleId={term.moduleId} />
    </Screen>
  );
}
