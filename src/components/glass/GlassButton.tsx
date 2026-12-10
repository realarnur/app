import { LinearGradient } from 'expo-linear-gradient';
import type { LucideIcon } from 'lucide-react-native';
import React from 'react';
import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { haptic } from '@/services/haptics';
import { alpha, colors, radius, spacing, touch } from '@/theme/tokens';
import { PressableScale } from '../ui/PressableScale';
import { Text } from '../ui/Text';
import { GlassView } from './GlassView';

export type GlassButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';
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
  const fg = variant === 'primary' || variant === 'danger' || variant === 'success' ? '#FFFFFF' : variant === 'ghost' ? colors.accentPale : colors.text;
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
  if (variant === 'primary' || variant === 'danger' || variant === 'success') {
    const grad: [string, string] =
      variant === 'primary' ? ['#6F819C', '#4E5E77'] : variant === 'danger' ? ['#F87171', '#DC4C4C'] : ['#34D399', '#16A37A'];
    surface = (
      <View style={[styles.shadow, { borderRadius: radius.pill }]}>
      <View style={[styles.pill, { borderRadius: radius.pill }]}>
        <LinearGradient colors={grad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(255,255,255,0.32)', 'rgba(255,255,255,0)']}
          style={[StyleSheet.absoluteFill, { height: '55%' }]}
        />
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.primaryEdge, { borderRadius: radius.pill }]} />
        {content}
      </View>
      </View>
    );
  } else if (variant === 'secondary') {
    surface = (
      <GlassView material="control" radius={radius.pill} interactive>
        {content}
      </GlassView>
    );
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

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  shadow: { boxShadow: `0px 8px 22px ${alpha('accent', 0.38)}` },
  pill: { overflow: 'hidden' },
  primaryEdge: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)' },
});
