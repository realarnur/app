import { router } from 'expo-router';
import { Bookmark, BookOpen, CalendarClock, Landmark, ScrollText, Trash2, Users } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { View } from 'react-native';
import { GlassCard, GlassIconButton } from '@/components/glass';
import { EmptyState, ListRow, SectionHeader } from '@/components/ui/primitives';
import { MotionItem } from '@/components/ui/MotionItem';
import { Screen } from '@/components/ui/Screen';
import { useTerms } from '@/hooks/useTerms';
import { useContent, useCurrentUserId, useLearning } from '@/store';
import { colors, spacing } from '@/theme/tokens';
import type { BookmarkKind } from '@/types/models';

const META: Record<BookmarkKind, { title: string; icon: typeof BookOpen }> = {
  lesson: { title: 'Сабақтар', icon: BookOpen },
  person: { title: 'Тұлғалар', icon: Users },
  event: { title: 'Оқиғалар', icon: CalendarClock },
  state: { title: 'Мемлекеттер', icon: Landmark },
  term: { title: 'Терминдер', icon: ScrollText },
};
const EMPTY_IDS: string[] = [];

export default function Favorites() {
  const userId = useCurrentUserId();
  const all = useLearning((s) => s.bookmarks);
  const timeline = useLearning((s) => s.bookmarkedTimeline[userId] ?? EMPTY_IDS);
  const toggle = useLearning((s) => s.toggleBookmark);
  const lessons = useContent((s) => s.lessons);
  const persons = useContent((s) => s.persons);
  const events = useContent((s) => s.events);
  const states = useContent((s) => s.states);
  const terms = useTerms();
  const mine = useMemo(() => all.filter((b) => b.userId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [all, userId]);

  const resolve = (kind: BookmarkKind, id: string): { title: string; subtitle: string; route: string } | null => {
    switch (kind) {
      case 'lesson': {
        const l = lessons[id];
        return l ? { title: l.title, subtitle: `${l.durationMin} мин`, route: `/lesson/${l.id}` } : null;
      }
      case 'person': {
        const p = persons.find((x) => x.id === id);
        return p ? { title: p.name, subtitle: p.years, route: `/encyclopedia/person/${id}` } : null;
      }
      case 'event': {
        const e = events.find((x) => x.id === id);
        return e ? { title: e.title, subtitle: e.dateLabel, route: `/encyclopedia/event/${id}` } : null;
      }
      case 'state': {
        const s = states.find((x) => x.id === id);
        return s ? { title: s.name, subtitle: s.years, route: `/encyclopedia/state/${id}` } : null;
      }
      case 'term': {
        const t = terms.find((x) => x.id === id) ?? Object.values(lessons).flatMap((l) => l.terms).find((x) => x.id === id);
        return t ? { title: t.term, subtitle: 'Термин', route: `/encyclopedia/term/${id}` } : null;
      }
    }
  };

  const kinds = (Object.keys(META) as BookmarkKind[]).map((k) => ({ kind: k, items: mine.filter((b) => b.kind === k && resolve(b.kind, b.refId)) })).filter((g) => g.items.length);

  return (
    <Screen title="Таңдаулылар">
      <GlassCard onPress={() => router.push('/timeline')} padding={spacing.sm}>
        <ListRow title="Хронологиядағы белгіленген даталар" subtitle={`${timeline.length} оқиға`} icon={CalendarClock} chevron />
      </GlassCard>
      {!kinds.length ? (
        <EmptyState icon={Bookmark} title="Әзірге бос" message="Сабақтың, тұлғаның немесе терминнің жанындағы бетбелгі белгішесін басып, осында сақтаңыз." />
      ) : null}
      {kinds.map((g) => (
        <View key={g.kind}>
          <SectionHeader title={`${META[g.kind].title} · ${g.items.length}`} />
          <GlassCard padding={spacing.sm}>
            {g.items.map((b) => {
              const r = resolve(b.kind, b.refId);
              if (!r) return null;
              return (
                <MotionItem key={b.id}>
                  <ListRow
                    title={r.title}
                    subtitle={r.subtitle}
                    icon={META[g.kind].icon}
                    iconColor={colors.accentStrong}
                    onPress={() => router.push(r.route as never)}
                    right={<GlassIconButton icon={Trash2} label="Таңдаулылардан алу" size={34} onPress={() => toggle(userId, b.kind, b.refId)} />}
                  />
                </MotionItem>
              );
            })}
          </GlassCard>
        </View>
      ))}
    </Screen>
  );
}
