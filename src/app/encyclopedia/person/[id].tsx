import { useLocalSearchParams } from 'expo-router';
import { UserX } from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';
import { GlassCard } from '@/components/glass';
import { personKindLabel, Portrait } from '@/components/illustrations/Portrait';
import { BookmarkButton, EventRow, ModuleLink, PersonRow } from '@/components/ui/DetailBits';
import { Chip, EmptyState, Row, SectionHeader } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { useContent } from '@/store';
import { colors, spacing } from '@/theme/tokens';

export default function PersonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const persons = useContent((s) => s.persons);
  const events = useContent((s) => s.events);
  const person = persons.find((p) => p.id === id);
  if (!person) return <Screen title="Тұлға"><EmptyState icon={UserX} title="Тұлға табылмады" /></Screen>;
  const related = person.relatedIds.map((rid) => persons.find((p) => p.id === rid)).filter((p): p is NonNullable<typeof p> => !!p);
  const relatedEvents = events.filter((e) => e.personIds.includes(person.id));

  return (
    <Screen title={person.name} largeTitle={false} headerRight={<BookmarkButton kind="person" refId={person.id} />}>
      <View style={{ alignItems: 'center', marginBottom: spacing.xl }}>
        <Portrait name={person.name} kind={person.kind} size={112} />
        <Text variant="title" align="center" style={{ marginTop: spacing.lg }}>
          {person.name}
        </Text>
        <Text variant="callout" tone="accentStrong" style={{ marginTop: 4 }}>
          {person.years}
        </Text>
        <Row style={{ marginTop: spacing.md }}>
          <Chip label={personKindLabel[person.kind]} tone="accent" size="sm" />
          <Chip label={person.period} size="sm" />
        </Row>
        <Text variant="caption" tone="muted" style={{ marginTop: spacing.sm }}>
          Түпнұсқа портрет қосылмаған · монограмма көрсетілген
        </Text>
      </View>
      <GlassCard variant="solid">
        <Text variant="reading">{person.summary}</Text>
      </GlassCard>
      <SectionHeader title="Өмірбаяны" />
      <GlassCard variant="solid">
        {person.biography.map((p, i) => (
          <Text key={i} variant="reading" style={{ marginBottom: i < person.biography.length - 1 ? spacing.md : 0 }}>
            {p}
          </Text>
        ))}
      </GlassCard>
      {person.dates.length ? (
        <>
          <SectionHeader title="Маңызды даталар" />
          <GlassCard variant="solid">
            {person.dates.map((d, i) => (
              <Row key={i} style={{ alignItems: 'flex-start', paddingVertical: 6 }} gap={spacing.md}>
                <Text variant="callout" weight="700" tone="accentStrong" style={{ width: 92 }}>
                  {d.year}
                </Text>
                <Text variant="callout" style={{ flex: 1 }}>
                  {d.text}
                </Text>
              </Row>
            ))}
          </GlassCard>
        </>
      ) : null}
      <SectionHeader title="Тарихи маңызы" />
      <GlassCard variant="accent">
        <Text variant="body">{person.significance}</Text>
      </GlassCard>
      {relatedEvents.length ? (
        <>
          <SectionHeader title="Байланысты оқиғалар" />
          <View style={{ gap: spacing.sm }}>
            {relatedEvents.map((e) => (
              <EventRow key={e.id} event={e} />
            ))}
          </View>
        </>
      ) : null}
      {related.length ? (
        <>
          <SectionHeader title="Байланысты тұлғалар" />
          <View style={{ gap: spacing.sm }}>
            {related.map((p) => (
              <PersonRow key={p.id} person={p} />
            ))}
          </View>
        </>
      ) : null}
      <ModuleLink moduleId={person.moduleId} />
      <View style={{ height: spacing.xxl }} />
      <Text variant="caption" color={colors.textMuted} align="center">
        Мәтін оқу мақсатында қысқартылған.
      </Text>
    </Screen>
  );
}
