import { useLocalSearchParams } from 'expo-router';
import { Crown, Landmark, MapPinned } from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';
import { GlassCard } from '@/components/glass';
import { BookmarkButton, EventRow, ModuleLink } from '@/components/ui/DetailBits';
import { Chip, EmptyState, SectionHeader, StatTile } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { periodTitle } from '@/data/periods';
import { useContent } from '@/store';
import { spacing } from '@/theme/tokens';

export default function StateScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const states = useContent((s) => s.states);
  const events = useContent((s) => s.events);
  const state = states.find((s) => s.id === id);
  if (!state) return <Screen title="Мемлекет"><EmptyState icon={Landmark} title="Мемлекет табылмады" /></Screen>;
  const related = events.filter((e) => e.moduleId === state.moduleId).sort((a, b) => a.year - b.year).slice(0, 5);
  return (
    <Screen title={state.name} largeTitle={false} headerRight={<BookmarkButton kind="state" refId={state.id} />}>
      <Text variant="title">{state.name}</Text>
      <Text variant="callout" tone="accentStrong" style={{ marginTop: 4 }}>
        {state.years}
      </Text>
      <Chip label={periodTitle(state.period)} size="sm" style={{ marginTop: spacing.md }} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, marginTop: spacing.xl }}>
        {state.capital ? <StatTile label="Астанасы" value={state.capital} icon={MapPinned} /> : null}
        {state.founder ? <StatTile label="Негізін қалаушы" value={state.founder} icon={Crown} /> : null}
      </View>
      <GlassCard variant="solid" style={{ marginTop: spacing.lg }}>
        <Text variant="reading">{state.description}</Text>
      </GlassCard>
      {related.length ? (
        <>
          <SectionHeader title="Кезеңнің оқиғалары" />
          <View style={{ gap: spacing.sm }}>
            {related.map((e) => (
              <EventRow key={e.id} event={e} />
            ))}
          </View>
        </>
      ) : null}
      <ModuleLink moduleId={state.moduleId} />
    </Screen>
  );
}
