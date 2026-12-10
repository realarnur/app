/**
 * Screen — standard page shell: ambient backdrop, floating GlassHeader, large title,
 * centred max-width content column and bottom spacing for the floating tab bar.
 */
import React from 'react';
import { RefreshControl, StyleSheet, View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { layout, spacing, tabBar } from '@/theme/tokens';
import { GlassHeader, HEADER_HEIGHT } from '../glass/GlassHeader';
import { RoleTabBar, useSubScreenTabs } from '../navigation/RoleTabBar';
import { AmbientBackground } from './AmbientBackground';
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
  /** Reserve space for the floating tab bar (tab roots: the navigator draws the bar). */
  tabBarSpace?: boolean;
  /**
   * Show the role's bottom menu on this sub-screen (default true). Turn it off on full-screen
   * flows where a stray tap would lose work: a running test, a chat thread, edit forms.
   */
  nav?: boolean;
  /** Max content width: 'reading' (720) | 'wide' (1180) | 'full'. */
  width?: 'reading' | 'wide' | 'full';
  contentStyle?: StyleProp<ViewStyle>;
  /** Sticky bottom area (action bars). */
  footer?: React.ReactNode;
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
  const showLarge = largeTitle ?? !!title;
  const navTabs = useSubScreenTabs(nav && !tabBarSpace);
  const barSpace = tabBarSpace || !!navTabs;
  const maxW = width === 'reading' ? layout.maxContentWidth : width === 'wide' ? 1180 : undefined;
  const hPad = winW >= layout.tabletBreakpoint ? spacing.xxl : spacing.lg;
  const top = noHeader ? insets.top + spacing.md : insets.top + HEADER_HEIGHT + (showLarge ? 0 : spacing.sm);
  const bottom = (barSpace ? tabBar.height + tabBar.bottomGap + spacing.xl : spacing.xxl) + insets.bottom + (footer ? 72 : 0);

  const inner = (
    <View style={[{ width: '100%', maxWidth: maxW, alignSelf: 'center', paddingHorizontal: hPad }, !scroll && { flex: 1 }, contentStyle]}>
      {showLarge && title ? (
        <View style={styles.titleBlock}>
          <Text variant="title" accessibilityRole="header">
            {title}
          </Text>
          {subtitle ? (
            <Text variant="callout" tone="secondary" style={{ marginTop: 4 }}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      ) : null}
      {children}
    </View>
  );

  return (
    <View style={styles.root} testID={testID}>
      <AmbientBackground />
      {scroll ? (
        <Animated.ScrollView
          onScroll={onScroll}
          scrollEventThrottle={16}
          contentContainerStyle={{ paddingTop: top, paddingBottom: bottom }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor="#A9B7CC" /> : undefined}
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
      {navTabs ? <RoleTabBar tabs={navTabs} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  titleBlock: { marginBottom: spacing.xl, marginTop: spacing.xs },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
