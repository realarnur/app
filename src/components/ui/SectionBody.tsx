/**
 * Content of one section inside a page (Видео, Теория…): sets the section's colours and slides in
 * briefly. The motion is a CSS animation, so it runs off the main thread, and in a browser it
 * replays by itself whenever a kept section stops being `display: none`.
 */
import React from 'react';
import Animated from 'react-native-reanimated';
import { useReduceMotion } from '@/theme/a11y';
import { ToneProvider } from '@/theme/tone';
import type { ToneName } from '@/theme/tokens';

const SLIDE_IN = {
  animationName: { from: { opacity: 0, transform: [{ translateX: 18 }] }, to: { opacity: 1, transform: [{ translateX: 0 }] } },
  animationDuration: 200,
  animationTimingFunction: 'ease-out',
} as const;

export function SectionBody({ tone, children }: { tone: ToneName; children?: React.ReactNode }) {
  const reduceMotion = useReduceMotion();
  return (
    <ToneProvider name={tone}>
      <Animated.View style={reduceMotion ? null : SLIDE_IN}>{children}</Animated.View>
    </ToneProvider>
  );
}
