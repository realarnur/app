/** Centered glass dialog panel over a dimmed backdrop. */
import React from 'react';
import { Modal, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeIn, FadeOut, ZoomIn } from 'react-native-reanimated';
import { useBackClose } from '@/hooks/useBackClose';
import { useReduceMotion } from '@/theme/a11y';
import { colors, radius, spacing } from '@/theme/tokens';
import { GlassView } from './GlassView';

export interface GlassModalProps {
  visible: boolean;
  onClose: () => void;
  children?: React.ReactNode;
  dismissable?: boolean;
  maxWidth?: number;
  style?: StyleProp<ViewStyle>;
}

export function GlassModal({ visible, onClose, children, dismissable = true, maxWidth = 420, style }: GlassModalProps) {
  const reduceMotion = useReduceMotion();
  useBackClose(visible, onClose);
  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      {visible ? (
        <View style={styles.root}>
          <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(140)} style={StyleSheet.absoluteFill}>
            <Pressable
              style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]}
              onPress={dismissable ? onClose : undefined}
              accessibilityLabel="Жабу"
              accessibilityRole="button"
            />
          </Animated.View>
          <Animated.View
            entering={reduceMotion ? FadeIn.duration(120) : ZoomIn.springify().damping(18).stiffness(240)}
            style={{ width: '100%', maxWidth }}
            accessibilityViewIsModal
          >
            <GlassView material="panel" radius={radius.xl} style={[{ padding: spacing.xxl }, style]}>
              {children}
            </GlassView>
          </Animated.View>
        </View>
      ) : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
});
