import type { LucideIcon } from 'lucide-react-native';
import React from 'react';
import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { haptic } from '@/services/haptics';
import { colors, ink, radius, spacing, touch } from '@/theme/tokens';
import { PressableScale } from '../ui/PressableScale';
import { Text } from '../ui/Text';

export type GlassButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success' | 'sun';
export type GlassButtonSize = 'sm' | 'md' | 'lg';

export interface GlassButtonProps {
  title: string;
  onPress?: () => void;
  variant?: GlassButtonVariant;
  size?: GlassButtonSize;
  icon?: LucideIcon;
  iconRight?: LucideIcon;
  loading?: boolean;
  disabled?: boolean;
  full?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
  testID?: string;
}

const heights: Record<GlassButtonSize, number> = { sm: 36, md: touch.min + 4, lg: 56 };

export function GlassButton({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  icon: Icon,
  iconRight: IconRight,
  loading,
  disabled,
  full,
  style,
  accessibilityHint,
  testID,
}: GlassButtonProps) {
  const h = heights[size];
  const fg = variant === 'primary' ? colors.onAccent : variant === 'sun' ? colors.onSun : variant === 'danger' || variant === 'success' ? colors.onSolid : variant === 'ghost' ? colors.accentStrong : colors.text;
  const iconSize = size === 'sm' ? 16 : 18;
  const content = (
    <View style={[styles.row, { height: h, paddingHorizontal: size === 'sm' ? spacing.md : spacing.xl }]}>
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {Icon ? <Icon size={iconSize} color={fg} strokeWidth={2.2} /> : null}
          <Text variant={size === 'sm' ? 'caption' : 'callout'} weight="600" color={fg} numberOfLines={1}>
            {title}
          </Text>
          {IconRight ? <IconRight size={iconSize} color={fg} strokeWidth={2.2} /> : null}
        </>
      )}
    </View>
  );

  let surface: React.ReactNode;
  if (variant === 'primary' || variant === 'danger' || variant === 'success' || variant === 'sun') {
    // Flat fill: no gradient, sheen or glow.
    const fill = FILL[variant];
    surface = <View style={[styles.pill, { borderRadius: radius.pill, backgroundColor: fill }]}>{content}</View>;
  } else if (variant === 'secondary') {
    surface = <View style={[styles.pill, styles.secondary, { borderRadius: radius.pill }]}>{content}</View>;
  } else {
    surface = content;
  }

  return (
    <PressableScale
      testID={testID}
      onPress={() => {
        if (disabled || loading) return;
        haptic.light();
        onPress?.();
      }}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      style={[full ? { alignSelf: 'stretch' } : { alignSelf: 'flex-start' }, style]}
    >
      {surface}
    </PressableScale>
  );
}

/** Flat fills: deep enough for white text (≥ 4.5:1), except sun gold, which carries dark text. */
const FILL = { primary: colors.accentFill, danger: colors.errorFill, success: colors.successFill, sun: colors.sun } as const;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  pill: { overflow: 'hidden' },
  secondary: { backgroundColor: ink(0.07) },
});
