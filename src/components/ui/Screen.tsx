/**
 * Screen — standard page shell: ambient backdrop, floating GlassHeader, large title,
 * centred max-width content column and bottom spacing for the floating tab bar (drawn once by
 * `GlobalTabBar` above every page).
 */
import React, { isValidElement, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Platform, RefreshControl, StyleSheet, View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { useRoute } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSession } from '@/store';
import { useReduceMotion } from '@/theme/a11y';
import { ToneProvider } from '@/theme/tone';
import { colors, layout, spacing, tabBar, type ToneName } from '@/theme/tokens';
import { GlassHeader, HEADER_HEIGHT } from '../glass/GlassHeader';
import { useRoleTabs } from '../navigation/GlobalTabBar';
import { toneForRoute } from '../navigation/roleTabs';
import { AmbientBackground } from './AmbientBackground';
import { appear, rise } from './enter';
import { Text } from './Text';

export interface ScreenProps {
  title?: string;
  subtitle?: string;
  /** Show a large title at the top of the content (default true when `title` is set). */
  largeTitle?: boolean;
  back?: boolean;
  onBack?: () => void;
  headerRight?: React.ReactNode;
  headerLeft?: React.ReactNode;
  /** Hide the header entirely (e.g. tab roots with their own top bar). */
  noHeader?: boolean;
  scroll?: boolean;
  /** Reserve space for the floating tab bar even for roles without one. */
  tabBarSpace?: boolean;
  /**
   * Whether the role's bottom menu shows on this page (default true), i.e. whether to keep room for
   * it. Pages that pass `false` must also be listed in `hidesTabBar` (roleTabs.ts), which is what
   * actually hides the shared bar.
   */
  nav?: boolean;
  /** Max content width: 'reading' (720) | 'wide' (1180) | 'full'. */
  width?: 'reading' | 'wide' | 'full';
  contentStyle?: StyleProp<ViewStyle>;
  /** Sticky bottom area (action bars). */
  footer?: React.ReactNode;
  /** Colours of the page; by default those of the tab it belongs to. */
  tone?: ToneName;
  /** When this value changes (another section of the same page), the page returns to its top. */
  scrollKey?: string;
  onRefresh?: () => void;
  refreshing?: boolean;
  children?: React.ReactNode;
  testID?: string;
}

export function Screen({
  title,
  subtitle,
  largeTitle,
  back = true,
  onBack,
  headerRight,
  headerLeft,
  noHeader,
  scroll = true,
  tabBarSpace,
  nav = true,
  width = 'reading',
  contentStyle,
  footer,
  tone,
  scrollKey,
  onRefresh,
  refreshing,
  children,
  testID,
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  const { width: winW } = useWindowDimensions();
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });
  const scrollRef = useRef<Animated.ScrollView>(null);
  const lastKey = useRef(scrollKey);
  useLayoutEffect(() => {
    if (lastKey.current === scrollKey) return;
    lastKey.current = scrollKey;
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [scrollKey]);
  const showLarge = largeTitle ?? !!title;
  const reduceMotion = useReduceMotion();
  // The first time a page opens its blocks rise in one after another; anything that appears later
  // (a new card, the next question) just fades in.
  // On the web the page itself already fades and slides in; moving every block as well, and then
  // re-rendering the page to stop it, made opening a page stutter on phones.
  const animate = scroll && !reduceMotion && Platform.OS !== 'web';
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const t = setTimeout(() => setSettled(true), 800);
    return () => clearTimeout(t);
  }, []);
  const offset = showLarge && title ? 1 : 0;
  const blocks = animate
    ? React.Children.toArray(children).map((child, i) => (
        <Animated.View key={isValidElement(child) && child.key != null ? child.key : i} entering={settled ? appear : rise(i + offset)}>
          {child}
        </Animated.View>
      ))
    : children;
  const roleTabs = useRoleTabs();
  const role = useSession((s) => s.role);
  const route = useRoute();
  const toneName = tone ?? toneForRoute(roleTabs ? (role ?? undefined) : undefined, route.name);
  const barSpace = !!tabBarSpace || (nav && !!roleTabs);
  const maxW = width === 'reading' ? layout.maxContentWidth : width === 'wide' ? 1180 : undefined;
  const hPad = winW >= layout.tabletBreakpoint ? spacing.xxl : spacing.lg;
  const top = noHeader ? insets.top + spacing.md : insets.top + HEADER_HEIGHT + (showLarge ? 0 : spacing.sm);
  const bottom = (barSpace ? tabBar.height + tabBar.bottomGap + spacing.xl : spacing.xxl) + insets.bottom + (footer ? 72 : 0);

  const inner = (
    <View style={[{ width: '100%', maxWidth: maxW, alignSelf: 'center', paddingHorizontal: hPad }, !scroll && { flex: 1 }, contentStyle]}>
      {showLarge && title ? (
        <Animated.View style={styles.titleBlock} entering={animate && !settled ? rise(0) : undefined}>
          <Text variant="title" accessibilityRole="header">
            {title}
          </Text>
          {subtitle ? (
            <Text variant="callout" tone="secondary" style={{ marginTop: 4 }}>
              {subtitle}
            </Text>
          ) : null}
        </Animated.View>
      ) : null}
      {blocks}
    </View>
  );

  return (
    <ToneProvider name={toneName}>
    <View style={styles.root} testID={testID}>
      <AmbientBackground />
      {scroll ? (
        <Animated.ScrollView
          ref={scrollRef}
          onScroll={onScroll}
          scrollEventThrottle={16}
          contentContainerStyle={{ paddingTop: top, paddingBottom: bottom }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.accent} /> : undefined}
        >
          {inner}
        </Animated.ScrollView>
      ) : (
        <View style={{ flex: 1, paddingTop: top, paddingBottom: footer ? bottom : 0 }}>{inner}</View>
      )}
      {!noHeader ? (
        <GlassHeader
          title={title}
          back={back}
          onBack={onBack}
          right={headerRight}
          left={headerLeft}
          scrollY={scroll ? scrollY : undefined}
          alwaysShowTitle={!showLarge}
        />
      ) : null}
      {footer ? (
        <View
          pointerEvents="box-none"
          style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.md) + (barSpace ? tabBar.height + tabBar.bottomGap : 0) }]}
        >
          <View style={{ width: '100%', maxWidth: maxW, alignSelf: 'center', paddingHorizontal: hPad }}>{footer}</View>
        </View>
      ) : null}
    </View>
    </ToneProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  titleBlock: { marginBottom: spacing.xl, marginTop: spacing.xs },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
