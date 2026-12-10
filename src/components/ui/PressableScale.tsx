import React from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useReduceMotion } from '@/theme/a11y';
import { motion } from '@/theme/tokens';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export interface PressableScaleProps extends Omit<PressableProps, 'style'> {
  style?: StyleProp<ViewStyle>;
  /** Scale while pressed (default 0.97). */
  pressedScale?: number;
  children?: React.ReactNode;
}

/**
 * Pressable with a soft spring "squish" while pressed, and (with a mouse) a gentle dim on hover,
 * so every tappable surface answers the pointer. Reduce Motion keeps the dim and drops the squish.
 */
export function PressableScale({ style, pressedScale = 0.97, onPressIn, onPressOut, onHoverIn, onHoverOut, children, disabled, ...rest }: PressableScaleProps) {
  const reduceMotion = useReduceMotion();
  const scale = useSharedValue(1);
  const dim = useSharedValue(0);
  const base = disabled ? 0.5 : 1;
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }], opacity: base * (1 - 0.14 * dim.value) }), [base]);
  return (
    <AnimatedPressable
      {...rest}
      disabled={disabled}
      accessibilityState={{ disabled: !!disabled, ...(rest.accessibilityState ?? {}) }}
      onPressIn={(e) => {
        if (!reduceMotion) scale.set(withSpring(pressedScale, motion.springSnappy));
        dim.set(withTiming(1, { duration: 90 }));
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        scale.set(withSpring(1, motion.springSnappy));
        dim.set(withTiming(0, { duration: motion.fast }));
        onPressOut?.(e);
      }}
      onHoverIn={(e) => {
        if (!disabled) dim.set(withTiming(0.6, { duration: motion.fast }));
        onHoverIn?.(e);
      }}
      onHoverOut={(e) => {
        dim.set(withTiming(0, { duration: motion.fast }));
        onHoverOut?.(e);
      }}
      style={[style, animated]}
    >
      {children}
    </AnimatedPressable>
  );
}
