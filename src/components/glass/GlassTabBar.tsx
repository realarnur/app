/**
 * Floating pill-shaped Liquid Glass tab bar with a morphing selection capsule.
 *
 * The capsule's leading edge travels on a snappier spring than its trailing edge, so it
 * stretches towards the new tab and then contracts — the "liquid" morph. With Reduce Motion
 * the capsule jumps without the stretch.
 */
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import type { LucideIcon } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { haptic } from '@/services/haptics';
import { useReduceMotion } from '@/theme/a11y';
import { colors, motion, radius, tabBar } from '@/theme/tokens';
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
            <GlassView material="accent" radius={radius.pill} style={StyleSheet.absoluteFill} />
          </Animated.View>
        ) : null}
        {items.map((item, i) => {
          const focused = shown && i === activeIndex;
          const Icon = item.icon;
          return (
            <Pressable
              key={item.key}
              onPress={() => onSelect(i)}
              onLongPress={onLongPress ? () => onLongPress(i) : undefined}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              aria-selected={focused}
              accessibilityLabel={item.accessibilityLabel ?? item.label}
              testID={item.testID}
              style={styles.item}
            >
              <View>
                <Icon size={22} color={focused ? '#FFFFFF' : colors.textSecondary} strokeWidth={focused ? 2.4 : 2} />
                {item.badge ? (
                  <View style={styles.badge}>
                    <Text variant="micro" color="#fff" style={{ fontSize: 9, lineHeight: 12 }}>
                      {item.badge > 9 ? '9+' : item.badge}
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text
                variant="micro"
                numberOfLines={1}
                color={focused ? '#FFFFFF' : colors.textSecondary}
                style={{ marginTop: 3, fontSize: 10.5, letterSpacing: 0.1 }}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </GlassView>
    </View>
  );
}

/** Tab bar for an expo-router Tabs navigator. */
export function GlassTabBar({ state, descriptors, emitter, navigateToTab, insets, meta }: BottomTabBarProps & { meta: Record<string, TabMeta> }) {
  const routes = state.routes.filter((r) => meta[r.name]);
  const activeName = state.routes[state.index]?.name;
  const activeIdx = Math.max(0, routes.findIndex((r) => r.name === activeName));
  const items: TabBarItem[] = routes.map((r) => ({
    key: r.key,
    ...meta[r.name],
    accessibilityLabel: descriptors[r.key]?.options?.tabBarAccessibilityLabel,
    testID: `tab-${r.name}`,
  }));
  return (
    <TabBarView
      items={items}
      activeIndex={activeIdx}
      bottomInset={insets.bottom}
      onSelect={(i) => {
        const route = routes[i];
        const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
        if (i !== activeIdx && !event.defaultPrevented) {
          haptic.selection();
          navigateToTab(route.key);
        }
      }}
      onLongPress={(i) => emitter.emit({ type: 'tabLongPress', target: routes[i].key })}
    />
  );
}

const styles = StyleSheet.create({
  host: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  bar: {
    height: tabBar.height,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: PAD,
    boxShadow: '0px 12px 32px rgba(0,0,0,0.45)',
  },
  capsuleWrap: { position: 'absolute', top: PAD, bottom: PAD, borderRadius: radius.pill, overflow: 'hidden' },
  item: { flex: 1, height: '100%', alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute',
    top: -4,
    right: -9,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 3,
    borderRadius: 8,
    backgroundColor: colors.error,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.bgSecondary,
  },
});
