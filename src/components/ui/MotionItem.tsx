/**
 * Wrapper for an item in a list the user edits (notifications, saved items, mistakes): it fades
 * in when added, fades out when removed, and its neighbours glide into the freed space.
 */
import React from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { LinearTransition } from 'react-native-reanimated';
import { useReduceMotion } from '@/theme/a11y';
import { appear, vanish } from './enter';

const glide = LinearTransition.duration(240);

export function MotionItem({ children, style }: { children?: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const reduceMotion = useReduceMotion();
  return (
    <Animated.View style={style} entering={reduceMotion ? undefined : appear} exiting={reduceMotion ? undefined : vanish} layout={reduceMotion ? undefined : glide}>
      {children}
    </Animated.View>
  );
}
