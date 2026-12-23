/**
 * Glass segmented control with the same morphing capsule as the tab bar.
 * `scrollable` lets many segments (e.g. the five lesson sections) scroll horizontally on narrow screens.
 */
import type { LucideIcon } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type LayoutRectangle, type ScrollViewInstance, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { haptic } from '@/services/haptics';
import { useReduceMotion } from '@/theme/a11y';
import { useTone } from '@/theme/tone';
import { colors, fade, motion, radius, sectionTones, spacing, type ToneName } from '@/theme/tokens';
import { Text } from '../ui/Text';
import { GlassView } from './GlassView';

export interface Segment<K extends string> {
  key: K;
  label: string;
  icon?: LucideIcon;
  /** Colours of the section this segment opens; the page's own by default. */
  tone?: ToneName;
  /** Small completion tick / dot. */
  done?: boolean;
}

export interface GlassSegmentedControlProps<K extends string> {
  segments: Segment<K>[];
  value: K;
  onChange: (key: K) => void;
  scrollable?: boolean;
  size?: 'sm' | 'md';
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

const PAD = 4;

export function GlassSegmentedControl<K extends string>({
  segments,
  value,
  onChange,
  scrollable,
  size = 'md',
  style,
  accessibilityLabel,
}: GlassSegmentedControlProps<K>) {
  const reduceMotion = useReduceMotion();
  const layouts = useRef<Record<string, LayoutRectangle>>({});
  const [measured, setMeasured] = useState(0);
  const left = useSharedValue(0);
  const right = useSharedValue(0);
  const prevX = useRef(0);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const h = size === 'sm' ? 34 : 42;

  useEffect(() => {
    const l = layouts.current[value];
    if (!l) return;
    const target = { l: l.x, r: l.x + l.width };
    if (reduceMotion || measured <= segments.length) {
      left.value = withTiming(target.l, { duration: measured <= segments.length ? 0 : 120 });
      right.value = withTiming(target.r, { duration: measured <= segments.length ? 0 : 120 });
    } else {
      const movingRight = target.l >= prevX.current;
      left.value = withSpring(target.l, movingRight ? motion.springSoft : motion.springSnappy);
      right.value = withSpring(target.r, movingRight ? motion.springSnappy : motion.springSoft);
    }
    prevX.current = target.l;
    if (scrollable) scrollRef.current?.scrollTo({ x: Math.max(0, l.x - 40), animated: !reduceMotion });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, measured, reduceMotion]);

  const capsule = useAnimatedStyle(() => ({ left: left.value, width: Math.max(0, right.value - left.value) }));

  const pageTone = useTone();
  const activeTone = segments.find((s) => s.key === value)?.tone;
  const tone = activeTone ? sectionTones[activeTone] : pageTone;

  const row = (
    <View style={[styles.row, { height: h }, !scrollable && { flex: 1 }]} accessibilityRole="tablist" accessibilityLabel={accessibilityLabel}>
      <Animated.View pointerEvents="none" style={[styles.capsule, capsule]}>
        <View style={[StyleSheet.absoluteFill, styles.fill, { backgroundColor: tone.soft, borderColor: fade(tone.accent, 0.45) }]} />
      </Animated.View>
      {segments.map((s) => {
        const active = s.key === value;
        const Icon = s.icon;
        return (
          <Pressable
            key={s.key}
            onLayout={(e) => {
              layouts.current[s.key] = e.nativeEvent.layout;
              setMeasured((m) => m + 1);
            }}
            onPress={() => {
              if (!active) {
                haptic.selection();
                onChange(s.key);
              }
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={s.label}
            style={[styles.seg, !scrollable && { flex: 1 }, { paddingHorizontal: scrollable ? spacing.md : spacing.xs }]}
          >
            {Icon ? <Icon size={size === 'sm' ? 14 : 16} color={active ? tone.accentStrong : colors.textSecondary} strokeWidth={2.2} /> : null}
            <Text variant="caption" weight={active ? '700' : '500'} color={active ? tone.accentStrong : colors.textSecondary} numberOfLines={1}>
              {s.label}
            </Text>
            {s.done ? <View style={styles.dot} /> : null}
          </Pressable>
        );
      })}
    </View>
  );

  return (
    <GlassView material="control" radius={radius.pill} style={[{ padding: PAD }, style]}>
      {scrollable ? (
        <ScrollView ref={scrollRef} horizontal showsHorizontalScrollIndicator={false}>
          {row}
        </ScrollView>
      ) : (
        <View style={{ flexDirection: 'row' }}>{row}</View>
      )}
    </GlassView>
  );
}

const styles = StyleSheet.create({
  fill: { borderRadius: radius.pill, borderWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  capsule: { position: 'absolute', top: 0, bottom: 0 },
  seg: { height: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.success },
});
