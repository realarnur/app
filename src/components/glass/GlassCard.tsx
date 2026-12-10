/**
 * GlassCard — content container.
 *  • `translucent` (default): see-through surface with luminous edge, no blur (cheap in lists).
 *  • `glass`: full Liquid Glass material (use sparingly: hero / floating panels).
 *  • `solid`: opaque surface for long reading text.
 *  • `accent`: violet-tinted glass for highlighted / primary content.
 */
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, radius as R, spacing } from '@/theme/tokens';
import { useReduceTransparency } from '@/theme/a11y';
import { PressableScale } from '../ui/PressableScale';
import { GlassView } from './GlassView';

export type GlassCardVariant = 'translucent' | 'glass' | 'solid' | 'accent';

export interface GlassCardProps {
  variant?: GlassCardVariant;
  padding?: number;
  radius?: number;
  onPress?: () => void;
  onLongPress?: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
}

export function GlassCard({
  variant = 'translucent',
  padding = spacing.lg,
  radius = R.lg,
  onPress,
  onLongPress,
  disabled,
  style,
  children,
  accessibilityLabel,
  accessibilityHint,
  testID,
}: GlassCardProps) {
  const reduceTransparency = useReduceTransparency();
  let body: React.ReactNode;

  if (variant === 'glass' || variant === 'accent') {
    body = (
      <GlassView material={variant === 'accent' ? 'accent' : 'panel'} radius={radius} style={[{ padding }, onPress ? null : style]}>
        {children}
      </GlassView>
    );
  } else {
    const solid = variant === 'solid' || reduceTransparency;
    body = (
      <View
        style={[
          styles.base,
          { borderRadius: radius, padding, backgroundColor: solid ? colors.card : 'rgba(255,255,255,0.045)' },
          onPress ? null : style,
        ]}
      >
        {!solid ? (
          <LinearGradient
            pointerEvents="none"
            colors={['rgba(255,255,255,0.07)', 'rgba(255,255,255,0)']}
            style={[StyleSheet.absoluteFill, { borderRadius: radius, height: 64, zIndex: -1 }]}
          />
        ) : null}
        {children}
      </View>
    );
  }

  if (!onPress && !onLongPress) return body;
  return (
    <PressableScale
      testID={testID}
      onPress={onPress}
      onLongPress={onLongPress}
      disabled={disabled}
      style={style}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
    >
      {body}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    overflow: 'hidden',
    zIndex: 0,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.glassBorder,
  },
});
