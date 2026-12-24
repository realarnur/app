/**
 * Glass bottom sheet with drag-to-dismiss. Animates in/out on the UI thread and stays
 * mounted until the exit animation completes.
 */
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBackClose } from '@/hooks/useBackClose';
import { useReduceMotion } from '@/theme/a11y';
import { colors, ink, layout, motion, radius, spacing } from '@/theme/tokens';
import { Text } from '../ui/Text';
import { GlassView } from './GlassView';

/** After this long a closed sheet is gone. iOS cannot open a dialog while another one is still closing. */
export const SHEET_CLOSED_MS = 320;

export interface GlassBottomSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children?: React.ReactNode;
  /** Max height as a fraction of the window (default 0.86). */
  maxHeightRatio?: number;
  scroll?: boolean;
  footer?: React.ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
}

export function GlassBottomSheet({
  visible,
  onClose,
  title,
  subtitle,
  children,
  maxHeightRatio = 0.86,
  scroll = true,
  footer,
  contentStyle,
}: GlassBottomSheetProps) {
  const { height: winH, width: winW } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const [mounted, setMounted] = useState(visible);
  useBackClose(visible, onClose);
  // Mount synchronously when opened (state adjusted during render, not in an effect).
  if (visible && !mounted) setMounted(true);
  const y = useSharedValue(winH);
  const backdrop = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      y.set(reduceMotion ? withTiming(0, { duration: 160 }) : withSpring(0, motion.springSoft));
      backdrop.set(withTiming(1, { duration: 200 }));
    } else if (mounted) {
      backdrop.set(withTiming(0, { duration: 180 }));
      y.set(
        withTiming(winH, { duration: 220 }, (done) => {
          if (done) runOnJS(setMounted)(false);
        }),
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const pan = Gesture.Pan()
    .activeOffsetY(8)
    .onUpdate((e) => {
      y.set(Math.max(0, e.translationY));
    })
    .onEnd((e) => {
      if (e.translationY > 120 || e.velocityY > 900) runOnJS(onClose)();
      else y.set(withSpring(0, motion.spring));
    });

  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  const backdropStyle = useAnimatedStyle(() => ({ opacity: backdrop.value }));
  const wide = winW >= layout.tabletBreakpoint;

  if (!mounted) return null;
  const body = scroll ? (
    <ScrollView contentContainerStyle={[{ paddingHorizontal: spacing.xl, paddingBottom: spacing.xl }, contentStyle]} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  ) : (
    <View style={[{ paddingHorizontal: spacing.xl, paddingBottom: spacing.xl }, contentStyle]}>{children}</View>
  );

  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <Animated.View style={[StyleSheet.absoluteFill, backdropStyle]}>
          <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]} onPress={onClose} accessibilityLabel="Жабу" accessibilityRole="button" />
        </Animated.View>
        <Animated.View
          style={[styles.sheetHost, { maxHeight: winH * maxHeightRatio, width: wide ? 560 : '100%' }, sheetStyle]}
          accessibilityViewIsModal
        >
          <GlassView material="panel" radius={radius.xl} style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
            <GestureDetector gesture={pan}>
              <View style={styles.grabArea} accessibilityRole="adjustable" accessibilityLabel="Парақты жабу үшін төмен сүйреңіз">
                <View style={styles.grabber} />
                {title ? (
                  <View style={{ alignSelf: 'stretch', paddingHorizontal: spacing.xl, paddingTop: spacing.sm }}>
                    <Text variant="h3" accessibilityRole="header">
                      {title}
                    </Text>
                    {subtitle ? (
                      <Text variant="caption" tone="secondary" style={{ marginTop: 2 }}>
                        {subtitle}
                      </Text>
                    ) : null}
                  </View>
                ) : null}
              </View>
            </GestureDetector>
            <View style={{ flexShrink: 1, paddingTop: spacing.md }}>{body}</View>
            {footer ? <View style={{ paddingHorizontal: spacing.xl, paddingTop: spacing.sm }}>{footer}</View> : null}
          </GlassView>
        </Animated.View>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  sheetHost: { position: 'absolute', bottom: 0, alignSelf: 'center' },
  sheet: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0, flexShrink: 1 },
  grabArea: { alignItems: 'center', paddingTop: spacing.sm, paddingBottom: spacing.xs },
  grabber: { width: 40, height: 5, borderRadius: 3, backgroundColor: ink(0.28) },
});
