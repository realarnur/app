/**
 * Floating pill-shaped Liquid Glass tab bar with a morphing selection capsule. It is drawn once
 * for the whole app by `GlobalTabBar` (components/navigation).
 *
 * The capsule's leading edge travels on a snappier spring than its trailing edge, so it
 * stretches towards the new tab and then contracts — the "liquid" morph. With Reduce Motion
 * the capsule glides without the stretch, and the icon "pop" is skipped.
 */
import type { LucideIcon } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useReduceMotion } from '@/theme/a11y';
import { useTone } from '@/theme/tone';
import { colors, fade, motion, radius, shadows, tabBar } from '@/theme/tokens';
import { Text } from '../ui/Text';
import { GlassView } from './GlassView';

export interface TabMeta {
  label: string;
  icon: LucideIcon;
  badge?: number;
}

export interface TabBarItem extends TabMeta {
  key: string;
  accessibilityLabel?: string;
  testID?: string;
}

const PAD = 6;
const MAX_WIDTH = 540;

/**
 * The bar itself, without navigator wiring. `activeIndex` -1 hides the capsule.
 * `onSelect` fires for every press, including the highlighted item.
 */
export function TabBarView({
  items,
  activeIndex,
  onSelect,
  onLongPress,
  bottomInset,
}: {
  items: TabBarItem[];
  activeIndex: number;
  onSelect: (index: number) => void;
  onLongPress?: (index: number) => void;
  bottomInset: number;
}) {
  const reduceMotion = useReduceMotion();
  const tone = useTone();
  const { width: screenW } = useWindowDimensions();
  const shown = activeIndex >= 0;
  const idx = Math.max(0, activeIndex);
  const [barW, setBarW] = useState(Math.min(MAX_WIDTH, screenW - tabBar.horizontal * 2));
  const itemW = (barW - PAD * 2) / Math.max(1, items.length);

  const left = useSharedValue(PAD + idx * itemW);
  const right = useSharedValue(PAD + (idx + 1) * itemW);
  const prevIdx = useRef(idx);

  useEffect(() => {
    const l = PAD + idx * itemW;
    const r = l + itemW;
    if (reduceMotion) {
      left.set(withTiming(l, { duration: 120 }));
      right.set(withTiming(r, { duration: 120 }));
    } else {
      const movingRight = idx >= prevIdx.current;
      left.set(withSpring(l, movingRight ? motion.springSoft : motion.springSnappy));
      right.set(withSpring(r, movingRight ? motion.springSnappy : motion.springSoft));
    }
    prevIdx.current = idx;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, itemW, reduceMotion]);

  const capsule = useAnimatedStyle(() => ({ left: left.value, width: Math.max(24, right.value - left.value) }));
  const bottom = Math.max(bottomInset, 8) + tabBar.bottomGap - (bottomInset > 0 ? 8 : 0);

  return (
    <View pointerEvents="box-none" style={[styles.host, { bottom }]}>
      <GlassView
        material="chrome"
        radius={radius.pill}
        style={[styles.bar, { width: Math.min(MAX_WIDTH, screenW - tabBar.horizontal * 2) }]}
        onLayout={(e) => setBarW(e.nativeEvent.layout.width)}
        accessibilityRole="tablist"
      >
        {shown ? (
          <Animated.View pointerEvents="none" style={[styles.capsuleWrap, capsule]}>
            <View style={[StyleSheet.absoluteFill, styles.capsule, { backgroundColor: tone.soft, borderColor: fade(tone.accent, 0.45) }]} />
          </Animated.View>
        ) : null}
        {items.map((item, i) => (
          <TabButton
            key={item.key}
            item={item}
            focused={shown && i === activeIndex}
            reduceMotion={reduceMotion}
            onPress={() => onSelect(i)}
            onLongPress={onLongPress ? () => onLongPress(i) : undefined}
          />
        ))}
      </GlassView>
    </View>
  );
}

/**
 * One tab. When it becomes the selected tab its icon dips and springs back ("pop") and lifts a
 * point; the label brightens. Pressing dims the whole item briefly.
 */
function TabButton({
  item,
  focused,
  reduceMotion,
  onPress,
  onLongPress,
}: {
  item: TabBarItem;
  focused: boolean;
  reduceMotion: boolean;
  onPress: () => void;
  onLongPress?: () => void;
}) {
  const tone = useTone();
  const Icon = item.icon;
  const pop = useSharedValue(1);
  const lift = useSharedValue(focused ? 1 : 0);
  const mounted = useRef(false);

  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    if (reduceMotion) {
      lift.set(withTiming(focused ? 1 : 0, { duration: 120 }));
      return;
    }
    lift.set(withSpring(focused ? 1 : 0, motion.springSnappy));
    if (focused) pop.set(withSequence(withTiming(0.82, { duration: 90 }), withSpring(1, motion.springSnappy)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focused, reduceMotion]);

  const iconStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -1.5 * lift.value }, { scale: pop.value }] }));
  const labelStyle = useAnimatedStyle(() => ({ opacity: 0.9 + 0.1 * lift.value }));

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      aria-selected={focused}
      accessibilityLabel={item.accessibilityLabel ?? item.label}
      testID={item.testID}
      style={({ pressed }) => [styles.item, pressed ? styles.pressed : null]}
    >
      <Animated.View style={iconStyle}>
        <Icon size={22} color={focused ? tone.accentStrong : colors.textSecondary} strokeWidth={focused ? 2.3 : 1.9} />
        {item.badge ? (
          <View style={styles.badge}>
            <Text variant="micro" color={colors.onSolid} style={{ fontSize: 9, lineHeight: 12 }}>
              {item.badge > 9 ? '9+' : item.badge}
            </Text>
          </View>
        ) : null}
      </Animated.View>
      <Animated.View style={labelStyle}>
        <Text variant="micro" numberOfLines={1} color={focused ? tone.accentStrong : colors.textSecondary} style={{ marginTop: 3, fontSize: 10.5, letterSpacing: 0.1 }}>
          {item.label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  host: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  bar: {
    height: tabBar.height,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: PAD,
    boxShadow: shadows.floating,
  },
  capsule: { borderRadius: radius.pill, borderWidth: 1 },
  capsuleWrap: { position: 'absolute', top: PAD, bottom: PAD, borderRadius: radius.pill, overflow: 'hidden' },
  item: { flex: 1, height: '100%', alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.6 },
  badge: {
    position: 'absolute',
    top: -4,
    right: -9,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 3,
    borderRadius: 8,
    backgroundColor: colors.errorFill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.bgSecondary,
  },
});
