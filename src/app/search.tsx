import { router } from 'expo-router';
import { BookOpen, CalendarClock, Clock, Landmark, ScrollText, SearchX, Users } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { GlassCard, GlassSearchBar } from '@/components/glass';
import { Chip, EmptyState, ListRow, Row, SectionHeader } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { search, type SearchCategory, type SearchResult } from '@/domain/search';
import { useTerms } from '@/hooks/useTerms';
import { useContent, useCurrentUserId, useLearning } from '@/store';
import { colors, spacing } from '@/theme/tokens';

const CATS: { key: SearchCategory; label: string; icon: typeof BookOpen }[] = [
  { key: 'lesson', label: 'Сабақтар', icon: BookOpen },
  { key: 'person', label: 'Тұлғалар', icon: Users },
  { key: 'event', label: 'Даталар', icon: CalendarClock },
  { key: 'state', label: 'Мемлекеттер', icon: Landmark },
  { key: 'term', label: 'Терминдер', icon: ScrollText },
];
const EMPTY: string[] = [];
const SUGGESTED = ['Абылай хан', '1465', 'Алаш', 'Тәуке', 'Отырар', 'Желтоқсан'];

export default function SearchScreen() {
  const userId = useCurrentUserId();
  const lessonsMap = useContent((s) => s.lessons);
  const persons = useContent((s) => s.persons);
  const events = useContent((s) => s.events);
  const states = useContent((s) => s.states);
  const terms = useTerms();
  const recent = useLearning((s) => s.recentSearches[userId] ?? EMPTY);
  const { addRecentSearch, clearRecentSearches } = useLearning.getState();
  const [q, setQ] = useState('');
  const [cats, setCats] = useState<SearchCategory[]>([]);

  const corpus = useMemo(
    () => ({ lessons: Object.values(lessonsMap).filter((l) => l.published), persons, events, states, terms }),
    [lessonsMap, persons, events, states, terms],
  );
  const results = useMemo(() => search(corpus, q, cats), [corpus, q, cats]);
  const grouped = CATS.map((c) => ({ ...c, items: results.filter((r) => r.category === c.key) })).filter((g) => g.items.length);

  const open = (r: SearchResult) => {
    if (q.trim().length >= 2) addRecentSearch(userId, q.trim());
    router.push(r.route as never);
  };
  const toggleCat = (c: SearchCategory) => setCats((cur) => (cur.includes(c) ? cur.filter((x) => x !== c) : [...cur, c]));

  return (
    <Screen title="Іздеу" largeTitle={false}>
      <GlassSearchBar
        value={q}
        onChangeText={setQ}
        autoFocus
        placeholder="Сабақ, тұлға, дата, термин…"
        returnKeyType="search"
        onSubmitEditing={() => q.trim().length >= 2 && addRecentSearch(userId, q.trim())}
        testID="search-input"
      />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingVertical: spacing.md }}>
        {CATS.map((c) => (
          <Chip key={c.key} label={c.label} icon={c.icon} selected={cats.includes(c.key)} tone={cats.includes(c.key) ? 'violet' : 'neutral'} onPress={() => toggleCat(c.key)} />
        ))}
      </ScrollView>

      {!q.trim() ? (
        <>
          {recent.length ? (
            <>
              <SectionHeader title="Соңғы іздеулер" action="Тазалау" onAction={() => clearRecentSearches(userId)} />
              <GlassCard padding={spacing.sm}>
                {recent.map((r) => (
                  <ListRow key={r} title={r} icon={Clock} onPress={() => setQ(r)} />
                ))}
              </GlassCard>
            </>
          ) : null}
          <SectionHeader title="Ұсынылатын сұраулар" />
          <Row wrap>
            {SUGGESTED.map((s) => (
              <Chip key={s} label={s} onPress={() => setQ(s)} />
            ))}
          </Row>
        </>
      ) : !results.length ? (
        <EmptyState icon={SearchX} title="Нәтиже жоқ" message="Басқа сөзді немесе жылды енгізіп көріңіз. Іздеу «ё/е» және бас әріптерді ажыратпайды." />
      ) : (
        <>
          <Text variant="caption" tone="muted">
            {results.length} нәтиже
          </Text>
          {grouped.map((g) => (
            <View key={g.key}>
              <SectionHeader title={`${g.label} · ${g.items.length}`} />
              <GlassCard padding={spacing.sm}>
                {g.items.slice(0, 12).map((r) => (
                  <ListRow key={r.category + r.id} title={r.title} subtitle={r.subtitle} icon={g.icon} iconColor={colors.lavender} chevron onPress={() => open(r)} />
                ))}
              </GlassCard>
            </View>
          ))}
        </>
      )}
    </Screen>
  );
}
