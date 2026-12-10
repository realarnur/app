/**
 * GlassHeader — floating navigation header. Fully transparent at the top of a screen and
 * materialises into chrome glass as content scrolls beneath it.
 */
import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { spacing } from '@/theme/tokens';
import { Text } from '../ui/Text';
import { GlassIconButton } from './GlassIconButton';
import { GlassView } from './GlassView';

export const HEADER_HEIGHT = 56;

export interface GlassHeaderProps {
  title?: string;
  back?: boolean;
  onBack?: () => void;
  right?: React.ReactNode;
  left?: React.ReactNode;
  scrollY?: SharedValue<number>;
  /** Show the compact title immediately (screens without a large title). */
  alwaysShowTitle?: boolean;
}

export function goBackOr(fallback: string = '/') {
  if (router.canGoBack()) router.back();
  else router.replace(fallback as never);
}

export function GlassHeader({ title, back = true, onBack, right, left, scrollY, alwaysShowTitle }: GlassHeaderProps) {
  const insets = useSafeAreaInsets();
  const bg = useAnimatedStyle(() => ({
    opacity: scrollY ? interpolate(scrollY.value, [0, 36], [0, 1], 'clamp') : 1,
  }));
  const titleStyle = useAnimatedStyle(() => ({
    opacity: alwaysShowTitle || !scrollY ? 1 : interpolate(scrollY.value, [30, 70], [0, 1], 'clamp'),
    transform: [{ translateY: alwaysShowTitle || !scrollY ? 0 : interpolate(scrollY.value, [30, 70], [6, 0], 'clamp') }],
  }));

  return (
    <View pointerEvents="box-none" style={[styles.host, { paddingTop: insets.top, height: insets.top + HEADER_HEIGHT }]}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, bg]}>
        <GlassView material="chrome" style={StyleSheet.absoluteFill} bordered={false} highlight={false} />
        <View style={styles.hairline} />
      </Animated.View>
      <View style={styles.row} pointerEvents="box-none">
        <View style={styles.side}>
          {left ?? (back ? <GlassIconButton icon={ChevronLeft} label="Артқа" size={40} onPress={onBack ?? (() => goBackOr())} testID="header-back" /> : null)}
        </View>
        <Animated.View style={[styles.center, titleStyle]} pointerEvents="none">
          {title ? (
            <Text variant="callout" weight="700" numberOfLines={1} accessibilityRole="header">
              {title}
            </Text>
          ) : null}
        </Animated.View>
        <View style={[styles.side, styles.right]}>{right}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 20 },
  row: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, gap: spacing.sm },
  side: { minWidth: 40, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  right: { justifyContent: 'flex-end' },
  center: { flex: 1, alignItems: 'center' },
  hairline: { position: 'absolute', left: 0, right: 0, bottom: 0, height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.10)' },
});
