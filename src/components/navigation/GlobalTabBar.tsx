/**
 * The role's bottom menu, drawn once above the whole app (student and teacher accounts only).
 *
 * Because it lives outside the navigators, it stays still while pages slide and fade beneath it;
 * only the selection capsule glides to the new tab. On pages that hide it (a running test, chat,
 * edit forms) it slides down out of the way and comes back when you leave.
 *
 * A tap on another tab closes every page above the tabs and opens that tab.
 */
import { router, usePathname } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TabBarView } from '@/components/glass';
import { haptic } from '@/services/haptics';
import { useCurrentUser, useSession } from '@/store';
import { useReduceMotion } from '@/theme/a11y';
import { ToneProvider } from '@/theme/tone';
import { motion, tabBar } from '@/theme/tokens';
import { activeTabIndex, hidesTabBar, tabsForRole, type RoleTab } from './roleTabs';

/** The signed-in role's tabs, or null (signed out, admin, or still signing up). */
export function useRoleTabs(): RoleTab[] | null {
  const user = useCurrentUser();
  const done = useSession((s) => s.authStage === 'done');
  return done ? tabsForRole(user?.role) : null;
}

export function GlobalTabBar() {
  const tabs = useRoleTabs();
  const user = useCurrentUser();
  const path = usePathname();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const visible = !!tabs && !hidesTabBar(path);
  // Keep the last highlighted tab while the bar slides away, so the capsule does not jump.
  const current = visible ? activeTabIndex(user?.role, path) : null;
  const [kept, setKept] = useState(current ?? -1);
  if (current !== null && current !== kept) setKept(current);
  const index = current ?? kept;

  // Once it has slid away it is removed from layout, so it cannot be reached or read out.
  const [gone, setGone] = useState(!visible);
  if (visible && gone) setGone(false);
  const shown = useSharedValue(visible ? 1 : 0);
  useEffect(() => {
    const to = visible ? 1 : 0;
    const finish = (done?: boolean) => {
      'worklet';
      if (done && !visible) runOnJS(setGone)(true);
    };
    shown.set(reduceMotion ? withTiming(to, { duration: 120 }, finish) : withSpring(to, motion.springSoft, finish));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, reduceMotion]);
  const hideBy = tabBar.height + tabBar.bottomGap + insets.bottom + 24;
  const style = useAnimatedStyle(() => ({
    opacity: Math.min(1, shown.value * 1.4),
    transform: [{ translateY: (1 - shown.value) * hideBy }],
  }));

  const items = useMemo(() => (tabs ?? []).map((t) => ({ key: t.name, label: t.label, icon: t.icon, testID: `tab-${t.name}` })), [tabs]);
  if (!tabs || gone) return null;
  const onTab = tabs.some((t) => t.href === path);

  return (
    <Animated.View pointerEvents={visible ? 'box-none' : 'none'} aria-hidden={!visible} style={[styles.dock, { height: hideBy }, style]}>
      <ToneProvider name={tabs[index]?.tone ?? 'home'}>
      <TabBarView
        items={items}
        activeIndex={index}
        bottomInset={insets.bottom}
        onSelect={(i) => {
          const tab = tabs[i];
          if (onTab && tab.href === path) return;
          haptic.selection();
          if (onTab) router.navigate(tab.href as never);
          else router.dismissTo(tab.href as never);
        }}
      />
      </ToneProvider>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // Only as tall as the bar, so the page above it stays clickable.
  dock: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
