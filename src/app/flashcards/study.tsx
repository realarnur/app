import { useLocalSearchParams } from 'expo-router';
import { Check, PartyPopper, RotateCcw, X } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { interpolate, runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { GlassButton, GlassView, ProgressBar } from '@/components/glass';
import { EmptyState } from '@/components/ui/primitives';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { flashcardCategories } from '@/data/flashcards';
import { buildDeck, type DeckMode } from '@/domain/srs';
import { haptic } from '@/services/haptics';
import { goBackOr } from '@/services/session';
import { nowMs, useContent, useCurrentUserId, useLearning } from '@/store';
import { useReduceMotion } from '@/theme/a11y';
import { colors, motion, radius, spacing } from '@/theme/tokens';
import type { Flashcard } from '@/types/models';

export default function Study() {
  const { category = 'all', mode = 'due' } = useLocalSearchParams<{ category?: string; mode?: DeckMode }>();
  const userId = useCurrentUserId();
  const cards = useContent((s) => s.flashcards);
  const reviewCard = useLearning((s) => s.reviewCard);
  const reduceMotion = useReduceMotion();
  // Deck is fixed when the session opens so reviewing does not reshuffle it.
  const deck = useMemo<Flashcard[]>(() => {
    const prog = useLearning.getState().cards[userId] ?? {};
    const pool = category === 'all' ? cards : cards.filter((c) => c.category === category);
    return buildDeck(pool, prog, mode as DeckMode, nowMs()).slice(0, 30);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState(0);
  const x = useSharedValue(0);
  const flip = useSharedValue(1);
  const title = category === 'all' ? 'Барлық санат' : flashcardCategories.find((c) => c.id === category)?.title ?? '';
  const card = deck[i];

  const answer = (knew: boolean) => {
    if (!card) return;
    if (knew) haptic.success();
    else haptic.warning();
    reviewCard(userId, card.id, knew);
    if (knew) setKnown((k) => k + 1);
    setFlipped(false);
    x.value = 0;
    setI((n) => n + 1);
  };

  const toggleFlip = () => {
    haptic.selection();
    if (reduceMotion) {
      setFlipped((f) => !f);
      return;
    }
    flip.value = withTiming(0, { duration: 130 }, (done) => {
      if (done) {
        runOnJS(setFlipped)(!flipped);
        flip.value = withTiming(1, { duration: 150 });
      }
    });
  };

  const pan = Gesture.Pan()
    .activeOffsetX([-12, 12])
    .onUpdate((e) => {
      x.value = e.translationX;
    })
    .onEnd((e) => {
      if (Math.abs(e.translationX) > 110 || Math.abs(e.velocityX) > 900) {
        const knew = e.translationX > 0;
        x.value = withTiming(knew ? 600 : -600, { duration: 180 }, () => runOnJS(answer)(knew));
      } else x.value = withSpring(0, motion.spring);
    });
  const tap = Gesture.Tap().onEnd(() => runOnJS(toggleFlip)());
  const gesture = Gesture.Exclusive(pan, tap);

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { rotate: `${interpolate(x.value, [-300, 300], [-12, 12])}deg` }, { scaleX: flip.value }],
  }));
  const knowStyle = useAnimatedStyle(() => ({ opacity: interpolate(x.value, [0, 120], [0, 1], 'clamp') }));
  const againStyle = useAnimatedStyle(() => ({ opacity: interpolate(x.value, [-120, 0], [1, 0], 'clamp') }));

  if (!deck.length) {
    return (
      <Screen title={title}>
        <EmptyState icon={RotateCcw} title="Карта жоқ" message="Бұл режимде қайталайтын карта табылмады." action={<GlassButton title="Артқа" onPress={() => goBackOr('/flashcards')} />} />
      </Screen>
    );
  }

  if (!card) {
    return (
      <Screen title={title}>
        <EmptyState
          icon={PartyPopper}
          title="Сессия аяқталды!"
          message={`${deck.length} картаның ${known}-ін білдіңіз. Келесі қайталау уақыты автоматты түрде жоспарланды.`}
          action={<GlassButton title="Флеш-карталарға оралу" onPress={() => goBackOr('/flashcards')} />}
        />
      </Screen>
    );
  }

  return (
    <Screen title={title} largeTitle={false} scroll={false}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.lg }}>
        <ProgressBar value={i / deck.length} style={{ flex: 1 }} accessibilityLabel={`${i + 1}-карта, барлығы ${deck.length}`} />
        <Text variant="caption" tone="secondary">
          {i + 1}/{deck.length}
        </Text>
      </View>
      <View style={{ flex: 1, justifyContent: 'center', minHeight: 340 }}>
        <GestureDetector gesture={gesture}>
          <Animated.View style={cardStyle} accessible accessibilityRole="button" accessibilityLabel={flipped ? `Жауабы: ${card.back}` : `Сұрақ: ${card.front}. Аудару үшін екі рет түртіңіз`} accessibilityHint="Оңға — білемін, солға — қайталау қажет">
            <GlassView material={flipped ? 'accent' : 'panel'} radius={radius.xl} style={styles.card}>
              <Text variant="micro" tone={flipped ? 'primary' : 'lavender'}>
                {flipped ? 'ЖАУАБЫ' : 'СҰРАҚ'}
              </Text>
              <Text variant={flipped ? 'h2' : 'hero'} align="center" style={{ marginTop: spacing.lg }}>
                {flipped ? card.back : card.front}
              </Text>
              <Text variant="caption" tone="muted" style={{ position: 'absolute', bottom: spacing.lg }}>
                {flipped ? 'Оңға/солға сырғытыңыз' : 'Аудару үшін басыңыз'}
              </Text>
            </GlassView>
            <Animated.View style={[styles.stamp, styles.stampKnow, knowStyle]} pointerEvents="none">
              <Text variant="callout" weight="800" tone="success">
                БІЛЕМІН
              </Text>
            </Animated.View>
            <Animated.View style={[styles.stamp, styles.stampAgain, againStyle]} pointerEvents="none">
              <Text variant="callout" weight="800" tone="error">
                ҚАЙТАЛАУ
              </Text>
            </Animated.View>
          </Animated.View>
        </GestureDetector>
      </View>
      <View style={{ flexDirection: 'row', gap: spacing.md, marginTop: spacing.xl, marginBottom: spacing.xxl }}>
        <GlassButton title="Қайталау қажет" icon={X} variant="secondary" style={{ flex: 1.4 }} full onPress={() => answer(false)} testID="fc-again" />
        <GlassButton title="Білемін" icon={Check} variant="success" style={{ flex: 1 }} full onPress={() => answer(true)} testID="fc-know" />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { minHeight: 320, padding: spacing.xxl, alignItems: 'center', justifyContent: 'center' },
  stamp: { position: 'absolute', top: spacing.xl, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, borderWidth: 2 },
  stampKnow: { left: spacing.xl, borderColor: colors.success, transform: [{ rotate: '-10deg' }] },
  stampAgain: { right: spacing.xl, borderColor: colors.error, transform: [{ rotate: '10deg' }] },
});
