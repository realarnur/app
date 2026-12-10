import { router } from 'expo-router';
import { CalendarClock, CircleHelp, Download, Flag, Landmark, Layers, ScrollText, Shuffle, Users } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { GlassButton, GlassCard, GlassSegmentedControl, ProgressBar } from '@/components/glass';
import { Chip, Notice, SectionHeader } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { flashcardCategories } from '@/data/flashcards';
import { buildDeck, isDifficult, isDue, isMastered, type DeckMode } from '@/domain/srs';
import { useNow } from '@/hooks/useNow';
import { saveOffline } from '@/services/offline';
import { useContent, useCurrentUserId, useLearning } from '@/store';
import { toast } from '@/store/ui';
import { colors, spacing } from '@/theme/tokens';
import type { FlashcardCategory, FlashcardProgress } from '@/types/models';

const icons: Record<FlashcardCategory, typeof Layers> = { dates: CalendarClock, persons: Users, states: Landmark, terms: ScrollText, events: Flag };
const EMPTY: Record<string, FlashcardProgress> = {};

export default function FlashcardsHome() {
  const userId = useCurrentUserId();
  const now = useNow();
  const cards = useContent((s) => s.flashcards);
  const progress = useLearning((s) => s.cards[userId] ?? EMPTY);
  const [mode, setMode] = useState<DeckMode>('due');

  const stats = useMemo(() => {
    const due = cards.filter((c) => isDue(progress[c.id], now)).length;
    const mastered = cards.filter((c) => isMastered(progress[c.id])).length;
    const hard = cards.filter((c) => isDifficult(progress[c.id])).length;
    return { due, mastered, hard };
  }, [cards, progress, now]);

  const open = (category: FlashcardCategory | 'all') => {
    const deck = buildDeck(category === 'all' ? cards : cards.filter((c) => c.category === category), progress, mode, now);
    if (!deck.length) {
      toast(mode === 'due' ? 'Қайталау уақыты келген карта жоқ — «Барлығы» режимін таңдаңыз' : 'Бұл режимде карта жоқ', 'info');
      return;
    }
    router.push(`/flashcards/study?category=${category}&mode=${mode}`);
  };

  return (
    <Screen title="Флеш-карталар" subtitle="Аралықпен қайталау (Leitner жүйесі)">
      <GlassCard variant="glass">
        <View style={{ flexDirection: 'row', gap: spacing.lg }}>
          <View style={{ flex: 1 }}>
            <Text variant="title">{stats.due}</Text>
            <Text variant="caption" tone="secondary">
              бүгін қайталау
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text variant="title">{stats.mastered}</Text>
            <Text variant="caption" tone="secondary">
              меңгерілген
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text variant="title">{stats.hard}</Text>
            <Text variant="caption" tone="secondary">
              қиын
            </Text>
          </View>
        </View>
        <ProgressBar value={stats.mastered / Math.max(1, cards.length)} style={{ marginTop: spacing.md }} accessibilityLabel="Меңгерілген карталар үлесі" />
        <GlassButton title="Барлық санат бойынша бастау" icon={Shuffle} full style={{ marginTop: spacing.lg }} onPress={() => open('all')} testID="fc-start-all" />
      </GlassCard>

      <SectionHeader title="Режим" />
      <GlassSegmentedControl<DeckMode>
        segments={[
          { key: 'due', label: 'Уақыты келген' },
          { key: 'all', label: 'Барлығы' },
          { key: 'difficult', label: 'Қиын' },
          { key: 'random', label: 'Кездейсоқ' },
        ]}
        value={mode}
        onChange={setMode}
        scrollable
      />

      <SectionHeader title="Санаттар" />
      <View style={{ gap: spacing.md }}>
        {flashcardCategories.map((c) => {
          const list = cards.filter((x) => x.category === c.id);
          const Icon = icons[c.id];
          const mastered = list.filter((x) => isMastered(progress[x.id])).length;
          const due = list.filter((x) => isDue(progress[x.id], now)).length;
          return (
            <GlassCard key={c.id} onPress={() => open(c.id)} accessibilityLabel={`${c.title}, ${list.length} карта`} testID={`fc-cat-${c.id}`}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
                <View style={{ width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(121,85,233,0.2)' }}>
                  <Icon size={22} color={colors.lavender} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text variant="callout" weight="700">
                    {c.title}
                  </Text>
                  <Text variant="caption" tone="secondary">
                    {c.hint} · {list.length} карта
                  </Text>
                  <ProgressBar value={mastered / Math.max(1, list.length)} height={5} style={{ marginTop: 8 }} />
                </View>
                {due ? <Chip label={`${due}`} tone="violet" size="sm" /> : null}
              </View>
            </GlassCard>
          );
        })}
      </View>
      <GlassButton
        title="Карталарды офлайн сақтау"
        icon={Download}
        variant="secondary"
        full
        style={{ marginTop: spacing.xl }}
        onPress={async () => {
          await saveOffline({ userId, kind: 'flashcards', refId: 'all', title: 'Флеш-карталар жиынтығы', payload: cards });
          toast('Флеш-карталар офлайн сақталды', 'success');
        }}
      />
      <Notice
        icon={CircleHelp}
        style={{ marginTop: spacing.lg }}
        tone="neutral"
        text="«Білемін» картаны келесі қорапқа жылжытады (1, 3, 7, 14, 30 күннен кейін қайталау). «Қайталау қажет» оны бастапқы қорапқа қайтарады."
      />
    </Screen>
  );
}
