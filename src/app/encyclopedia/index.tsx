import { router } from 'expo-router';
import { Landmark, ScrollText, Users, CalendarClock, SearchX } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { GlassCard, GlassSearchBar, GlassSegmentedControl } from '@/components/glass';
import { personKindLabel } from '@/components/illustrations/Portrait';
import { EventRow, PersonRow } from '@/components/ui/DetailBits';
import { Chip, EmptyState } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { periodTitle } from '@/data/periods';
import { normalize } from '@/domain/search';
import { useTerms } from '@/hooks/useTerms';
import { useContent } from '@/store';
import { spacing } from '@/theme/tokens';
import type { PersonKind } from '@/types/models';

type Tab = 'persons' | 'events' | 'states' | 'terms';

export default function Encyclopedia() {
  const persons = useContent((s) => s.persons);
  const events = useContent((s) => s.events);
  const states = useContent((s) => s.states);
  const terms = useTerms();
  const [tab, setTab] = useState<Tab>('persons');
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<PersonKind | 'all'>('all');
  const nq = normalize(q);
  const match = (s: string) => !nq || normalize(s).includes(nq);

  const list = useMemo(() => {
    switch (tab) {
      case 'persons':
        return persons.filter((p) => (kind === 'all' || p.kind === kind) && match(`${p.name} ${p.summary} ${p.years}`));
      case 'events':
        return [...events].sort((a, b) => a.year - b.year).filter((e) => match(`${e.title} ${e.dateLabel} ${e.description}`));
      case 'states':
        return states.filter((s) => match(`${s.name} ${s.description} ${s.capital ?? ''}`));
      case 'terms':
        return terms.filter((t) => match(`${t.term} ${t.definition}`));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, persons, events, states, terms, kind, nq]);

  const kinds = useMemo(() => [...new Set(persons.map((p) => p.kind))], [persons]);

  return (
    <Screen title="Энциклопедия" subtitle="Тұлғалар, оқиғалар, мемлекеттер және терминдер">
      <GlassSegmentedControl<Tab>
        segments={[
          { key: 'persons', label: 'Тұлғалар', icon: Users },
          { key: 'events', label: 'Оқиғалар', icon: CalendarClock },
          { key: 'states', label: 'Мемлекеттер', icon: Landmark },
          { key: 'terms', label: 'Терминдер', icon: ScrollText },
        ]}
        value={tab}
        onChange={(k) => {
          setTab(k);
          setQ('');
        }}
        scrollable
      />
      <GlassSearchBar value={q} onChangeText={setQ} placeholder="Сүзу…" style={{ marginTop: spacing.md }} />
      {tab === 'persons' ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingTop: spacing.md }}>
          <Chip label="Барлығы" selected={kind === 'all'} tone={kind === 'all' ? 'violet' : 'neutral'} onPress={() => setKind('all')} />
          {kinds.map((k) => (
            <Chip key={k} label={personKindLabel[k]} selected={kind === k} tone={kind === k ? 'violet' : 'neutral'} onPress={() => setKind(k)} />
          ))}
        </ScrollView>
      ) : null}
      <Text variant="caption" tone="muted" style={{ marginTop: spacing.md, marginBottom: spacing.sm }}>
        {list.length} жазба
      </Text>
      {!list.length ? <EmptyState icon={SearchX} title="Ештеңе табылмады" message="Сұранысты өзгертіп көріңіз." /> : null}
      <View style={{ gap: spacing.sm }}>
        {tab === 'persons' && (list as typeof persons).map((p) => <PersonRow key={p.id} person={p} />)}
        {tab === 'events' && (list as typeof events).map((e) => <EventRow key={e.id} event={e} />)}
        {tab === 'states' &&
          (list as typeof states).map((s) => (
            <GlassCard key={s.id} padding={spacing.md} onPress={() => router.push(`/encyclopedia/state/${s.id}`)} accessibilityLabel={`${s.name}, ${s.years}`}>
              <Text variant="callout" weight="700">
                {s.name}
              </Text>
              <Text variant="caption" tone="secondary">
                {s.years} · {periodTitle(s.period)}
                {s.capital ? ` · астанасы ${s.capital}` : ''}
              </Text>
            </GlassCard>
          ))}
        {tab === 'terms' &&
          (list as typeof terms).map((t) => (
            <GlassCard key={t.id} padding={spacing.md} onPress={() => router.push(`/encyclopedia/term/${t.id}`)} accessibilityLabel={t.term}>
              <Text variant="callout" weight="700">
                {t.term}
              </Text>
              <Text variant="caption" tone="secondary" numberOfLines={2}>
                {t.definition}
              </Text>
            </GlassCard>
          ))}
      </View>
    </Screen>
  );
}
