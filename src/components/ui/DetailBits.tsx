import { router } from 'expo-router';
import { Bookmark, BookmarkCheck, BookOpen, ChevronRight } from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';
import { GlassCard, GlassIconButton } from '@/components/glass';
import { Portrait } from '@/components/illustrations/Portrait';
import { useBookmark } from '@/hooks/useBookmark';
import { useContent } from '@/store';
import { colors, spacing } from '@/theme/tokens';
import type { BookmarkKind, HistoricalEvent, HistoricalPerson } from '@/types/models';
import { Row, SectionHeader } from './primitives';
import { Text } from './Text';

export function BookmarkButton({ kind, refId }: { kind: BookmarkKind; refId: string }) {
  const { saved, toggle } = useBookmark(kind, refId);
  return <GlassIconButton icon={saved ? BookmarkCheck : Bookmark} label={saved ? 'Таңдаулылардан алу' : 'Таңдаулыларға қосу'} active={saved} onPress={toggle} testID="bookmark" />;
}

export function PersonRow({ person }: { person: HistoricalPerson }) {
  return (
    <GlassCard padding={spacing.md} onPress={() => router.push(`/encyclopedia/person/${person.id}`)} accessibilityLabel={`${person.name}, ${person.years}`}>
      <Row gap={spacing.md}>
        <Portrait name={person.name} kind={person.kind} size={44} />
        <View style={{ flex: 1 }}>
          <Text variant="callout" weight="700">
            {person.name}
          </Text>
          <Text variant="caption" tone="secondary" numberOfLines={1}>
            {person.years} · {person.summary}
          </Text>
        </View>
        <ChevronRight size={18} color={colors.textMuted} />
      </Row>
    </GlassCard>
  );
}

export function EventRow({ event }: { event: HistoricalEvent }) {
  return (
    <GlassCard padding={spacing.md} onPress={() => router.push(`/encyclopedia/event/${event.id}`)} accessibilityLabel={`${event.dateLabel}: ${event.title}`}>
      <Text variant="caption" tone="accentStrong" weight="700">
        {event.dateLabel}
      </Text>
      <Text variant="callout" weight="600" style={{ marginTop: 2 }}>
        {event.title}
      </Text>
    </GlassCard>
  );
}

/** Link to the course module that covers the topic. */
export function ModuleLink({ moduleId }: { moduleId: string }) {
  const mod = useContent((s) => s.modules.find((m) => m.id === moduleId));
  if (!mod) return null;
  return (
    <>
      <SectionHeader title="Курстағы тақырып" />
      <GlassCard padding={spacing.md} onPress={() => router.push(`/module/${mod.id}`)} accessibilityLabel={`Модуль: ${mod.title}`}>
        <Row gap={spacing.md}>
          <BookOpen size={20} color={colors.accentStrong} />
          <View style={{ flex: 1 }}>
            <Text variant="micro" tone="muted">
              {mod.order}-МОДУЛЬ
            </Text>
            <Text variant="callout" weight="600">
              {mod.title}
            </Text>
          </View>
          <ChevronRight size={18} color={colors.textMuted} />
        </Row>
      </GlassCard>
    </>
  );
}
