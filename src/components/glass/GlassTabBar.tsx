/**
 * Floating pill-shaped Liquid Glass tab bar with a morphing selection capsule.
 *
 * The capsule's leading edge travels on a snappier spring than its trailing edge, so it
 * stretches towards the new tab and then contracts — the "liquid" morph. With Reduce Motion
 * the capsule jumps without the stretch.
 */
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import type { LucideIcon } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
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

const PAD = 6;
const MAX_WIDTH = 540;

export function GlassTabBar({ state, descriptors, emitter, navigateToTab, insets, meta }: BottomTabBarProps & { meta: Record<string, TabMeta> }) {
  const reduceMotion = useReduceMotion();
  const { width: screenW } = useWindowDimensions();
  const routes = state.routes.filter((r) => meta[r.name]);
  const activeName = state.routes[state.index]?.name;
  const activeIdx = Math.max(0, routes.findIndex((r) => r.name === activeName));
  const [barW, setBarW] = useState(Math.min(MAX_WIDTH, screenW - tabBar.horizontal * 2));
  const itemW = (barW - PAD * 2) / Math.max(1, routes.length);

  const left = useSharedValue(PAD + activeIdx * itemW);
  const right = useSharedValue(PAD + (activeIdx + 1) * itemW);
  const [prevIdx, setPrevIdx] = useState(activeIdx);

  useEffect(() => {
    const l = PAD + activeIdx * itemW;
    const r = l + itemW;
    if (reduceMotion) {
      left.value = withTiming(l, { duration: 120 });
      right.value = withTiming(r, { duration: 120 });
    } else {
      const movingRight = activeIdx >= prevIdx;
      left.value = withSpring(l, movingRight ? motion.springSoft : motion.springSnappy);
      right.value = withSpring(r, movingRight ? motion.springSnappy : motion.springSoft);
    }
    setPrevIdx(activeIdx);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIdx, itemW, reduceMotion]);

  const capsule = useAnimatedStyle(() => ({ left: left.value, width: Math.max(24, right.value - left.value) }));
  const bottom = Math.max(insets.bottom, 8) + tabBar.bottomGap - (insets.bottom > 0 ? 8 : 0);

  return (
    <View pointerEvents="box-none" style={[styles.host, { bottom }]}>
      <GlassView
        material="chrome"
        radius={radius.pill}
        style={[styles.bar, { width: Math.min(MAX_WIDTH, screenW - tabBar.horizontal * 2) }]}
        onLayout={(e) => setBarW(e.nativeEvent.layout.width)}
        accessibilityRole="tablist"
      >
        <Animated.View pointerEvents="none" style={[styles.capsuleWrap, capsule]}>
          <GlassView material="accent" radius={radius.pill} style={StyleSheet.absoluteFill} />
        </Animated.View>
        {routes.map((route, i) => {
          const focused = i === activeIdx;
          const m = meta[route.name];
          const Icon = m.icon;
          const opts = descriptors[route.key]?.options;
          const onPress = () => {
            const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) {
              haptic.selection();
              navigateToTab(route.key);
            }
          };
          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={opts?.tabBarAccessibilityLabel ?? m.label}
              testID={`tab-${route.name}`}
              style={styles.item}
            >
              <View>
                <Icon size={22} color={focused ? '#FFFFFF' : colors.textSecondary} strokeWidth={focused ? 2.4 : 2} />
                {m.badge ? (
                  <View style={styles.badge}>
                    <Text variant="micro" color="#fff" style={{ fontSize: 9, lineHeight: 12 }}>
                      {m.badge > 9 ? '9+' : m.badge}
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
                {m.label}
              </Text>
            </Pressable>
          );
        })}
      </GlassView>
    </View>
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
  capsuleWrap: { position: 'absolute', top: PAD, bottom: PAD },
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
