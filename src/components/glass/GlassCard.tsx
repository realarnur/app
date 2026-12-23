/**
 * GlassCard — content container.
 *  • `translucent` (default) and `solid`: flat white surface with a hairline edge, no blur.
 *  • `glass`: full Liquid Glass material (use sparingly: hero / floating panels).
 *  • `accent`: pale accent surface for highlighted / primary content.
 */
import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTone } from '@/theme/tone';
import { colors, radius as R, spacing } from '@/theme/tokens';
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
  const tone = useTone();
  let body: React.ReactNode;

  if (variant === 'glass' || variant === 'accent') {
    body = (
      <GlassView material={variant === 'accent' ? 'accent' : 'panel'} radius={radius} style={[{ padding }, onPress ? null : style]}>
        {children}
      </GlassView>
    );
  } else {
    body = (
      <View
        style={[
          styles.base,
          { borderRadius: radius, padding, backgroundColor: tone.card },
          onPress ? null : style,
        ]}
      >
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
