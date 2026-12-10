import { useLocalSearchParams } from 'expo-router';
import { CalendarX } from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';
import { GlassCard } from '@/components/glass';
import { BookmarkButton, EventRow, ModuleLink, PersonRow } from '@/components/ui/DetailBits';
import { Chip, EmptyState, SectionHeader } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { periodTitle } from '@/data/periods';
import { useContent } from '@/store';
import { periodColors, spacing } from '@/theme/tokens';

export default function EventScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const events = useContent((s) => s.events);
  const persons = useContent((s) => s.persons);
  const sorted = [...events].sort((a, b) => a.year - b.year);
  const idx = sorted.findIndex((e) => e.id === id);
  const event = sorted[idx];
  if (!event) return <Screen title="Оқиға"><EmptyState icon={CalendarX} title="Оқиға табылмады" /></Screen>;
  const people = event.personIds.map((pid) => persons.find((p) => p.id === pid)).filter((p): p is NonNullable<typeof p> => !!p);
  const neighbours = [sorted[idx - 1], sorted[idx + 1]].filter((e): e is NonNullable<typeof e> => !!e);

  return (
    <Screen title="Оқиға" headerRight={<BookmarkButton kind="event" refId={event.id} />} largeTitle={false}>
      <Text variant="hero" color={periodColors[event.period]}>
        {event.dateLabel}
      </Text>
      <Text variant="title" style={{ marginTop: spacing.sm }}>
        {event.title}
      </Text>
      <Chip label={periodTitle(event.period)} size="sm" style={{ marginTop: spacing.md }} />
      <GlassCard variant="solid" style={{ marginTop: spacing.xl }}>
        <Text variant="reading">{event.description}</Text>
      </GlassCard>
      {people.length ? (
        <>
          <SectionHeader title="Қатысқан тұлғалар" />
          <View style={{ gap: spacing.sm }}>
            {people.map((p) => (
              <PersonRow key={p.id} person={p} />
            ))}
          </View>
        </>
      ) : null}
      <SectionHeader title="Хронологиядағы көршілері" />
      <View style={{ gap: spacing.sm }}>
        {neighbours.map((e) => (
          <EventRow key={e.id} event={e} />
        ))}
      </View>
      <ModuleLink moduleId={event.moduleId} />
    </Screen>
  );
}
