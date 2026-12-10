import { router } from 'expo-router';
import { Bookmark, BookmarkCheck } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { GlassCard, GlassIconButton, GlassSearchBar } from '@/components/glass';
import { Chip, EmptyState } from '@/components/ui/primitives';
import { PressableScale } from '@/components/ui/PressableScale';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { PERIODS } from '@/data/periods';
import { normalize } from '@/domain/search';
import { haptic } from '@/services/haptics';
import { useContent, useCurrentUserId, useLearning } from '@/store';
import { useReduceMotion } from '@/theme/a11y';
import { colors, periodColors, spacing } from '@/theme/tokens';
import type { PeriodId } from '@/types/models';

const EMPTY: string[] = [];

export default function Timeline() {
  const userId = useCurrentUserId();
  const events = useContent((s) => s.events);
  const marked = useLearning((s) => s.bookmarkedTimeline[userId] ?? EMPTY);
  const toggle = useLearning((s) => s.toggleTimelineBookmark);
  const reduceMotion = useReduceMotion();
  const [period, setPeriod] = useState<PeriodId | 'all' | 'saved'>('all');
  const [q, setQ] = useState('');

  const groups = useMemo(() => {
    const nq = normalize(q);
    const list = [...events]
      .filter((e) => (period === 'all' ? true : period === 'saved' ? marked.includes(e.id) : e.period === period))
      .filter((e) => !nq || normalize(`${e.title} ${e.dateLabel} ${e.description}`).includes(nq))
      .sort((a, b) => a.year - b.year);
    return PERIODS.map((p) => ({ period: p, items: list.filter((e) => e.period === p.id) })).filter((g) => g.items.length);
  }, [events, period, marked, q]);

  return (
    <Screen title="Хронология" subtitle={`${events.length} маңызды оқиға · ежелгі дәуірден бүгінге дейін`}>
      <GlassSearchBar value={q} onChangeText={setQ} placeholder="Оқиға немесе жыл бойынша іздеу" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingVertical: spacing.md }}>
        <Chip label="Барлығы" selected={period === 'all'} tone={period === 'all' ? 'violet' : 'neutral'} onPress={() => setPeriod('all')} />
        <Chip label={`Белгіленгендер · ${marked.length}`} icon={BookmarkCheck} selected={period === 'saved'} tone={period === 'saved' ? 'violet' : 'neutral'} onPress={() => setPeriod('saved')} />
        {PERIODS.map((p) => (
          <Chip key={p.id} label={p.title} selected={period === p.id} tone={period === p.id ? 'violet' : 'neutral'} onPress={() => setPeriod(p.id)} />
        ))}
      </ScrollView>

      {!groups.length ? (
        <EmptyState icon={Bookmark} title="Оқиға табылмады" message={period === 'saved' ? 'Оқиғаның жанындағы белгіні басып, маңызды даталарды сақтаңыз.' : 'Басқа сүзгіні таңдаңыз.'} />
      ) : null}

      {groups.map((g) => {
        const tint = periodColors[g.period.id];
        return (
          <View key={g.period.id} style={{ marginTop: spacing.lg }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm, marginBottom: spacing.md }}>
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: tint }} />
              <Text variant="h3">{g.period.title}</Text>
              <Text variant="caption" tone="muted">
                {g.period.span}
              </Text>
            </View>
            <View>
              <View style={[styles.rail, { backgroundColor: tint + '55' }]} />
              {g.items.map((e, idx) => {
                const on = marked.includes(e.id);
                return (
                  <Animated.View key={e.id} entering={reduceMotion ? undefined : FadeInDown.delay(Math.min(idx, 8) * 30).duration(260)} style={styles.item}>
                    <View style={[styles.dot, { borderColor: tint, backgroundColor: on ? tint : colors.bg }]} />
                    <GlassCard style={{ flex: 1 }} padding={spacing.md}>
                      {/* Open and bookmark are sibling buttons: nesting buttons is invalid on web. */}
                      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm }}>
                        <PressableScale style={{ flex: 1 }} onPress={() => router.push(`/encyclopedia/event/${e.id}`)} accessibilityRole="button" accessibilityLabel={`${e.dateLabel}: ${e.title}`}>
                          <Text variant="caption" weight="700" color={tint}>
                            {e.dateLabel}
                          </Text>
                          <Text variant="callout" weight="600" style={{ marginTop: 2 }}>
                            {e.title}
                          </Text>
                          <Text variant="caption" tone="secondary" numberOfLines={2} style={{ marginTop: 4 }}>
                            {e.description}
                          </Text>
                        </PressableScale>
                        <GlassIconButton
                          icon={on ? BookmarkCheck : Bookmark}
                          label={on ? 'Белгіні алу' : 'Белгілеу'}
                          size={34}
                          active={on}
                          onPress={() => {
                            haptic.light();
                            toggle(userId, e.id);
                          }}
                        />
                      </View>
                    </GlassCard>
                  </Animated.View>
                );
              })}
            </View>
          </View>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  rail: { position: 'absolute', left: 6, top: 8, bottom: 8, width: 2, borderRadius: 1 },
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.sm },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 2.5 },
});
