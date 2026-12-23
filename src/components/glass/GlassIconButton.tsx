import type { LucideIcon } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { haptic } from '@/services/haptics';
import { useTone } from '@/theme/tone';
import { colors, radius } from '@/theme/tokens';
import { PressableScale } from '../ui/PressableScale';
import { Text } from '../ui/Text';
import { GlassView } from './GlassView';

export interface GlassIconButtonProps {
  icon: LucideIcon;
  onPress?: () => void;
  label: string;
  size?: number;
  active?: boolean;
  badge?: number | boolean;
  color?: string;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  testID?: string;
}

/** Circular glass control (header actions, map zoom, player controls). */
export function GlassIconButton({ icon: Icon, onPress, label, size = 42, active, badge, color, style, disabled, testID }: GlassIconButtonProps) {
  const tone = useTone();
  return (
    <PressableScale
      testID={testID}
      onPress={() => {
        haptic.light();
        onPress?.();
      }}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={style}
      pressedScale={0.92}
    >
      <GlassView material={active ? 'accent' : 'control'} radius={radius.pill} interactive style={[styles.btn, { width: size, height: size }]}>
        <Icon size={Math.round(size * 0.45)} color={color ?? (active ? tone.accentStrong : colors.text)} strokeWidth={2.2} />
      </GlassView>
      {badge ? (
        <View style={[styles.badge, { borderColor: tone.bg }]}>
          {typeof badge === 'number' ? (
            <Text variant="micro" color={colors.onSolid} style={{ fontSize: 9, lineHeight: 12 }}>
              {badge > 9 ? '9+' : badge}
            </Text>
          ) : null}
        </View>
      ) : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  btn: { alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 3,
    backgroundColor: colors.errorFill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
});
