/**
 * Page backdrop: a flat fill in the section's colour, easing over when the section changes. Kept as a component so every page (and the transitions
 * between them) share one background; nothing decorative competes with the content.
 */
import React from 'react';
import { Platform, StyleSheet, View, type ViewStyle } from 'react-native';
import { useTone } from '@/theme/tone';

const EASE = Platform.OS === 'web' ? ({ transitionProperty: 'background-color', transitionDuration: '220ms' } as unknown as ViewStyle) : null;

export function AmbientBackground() {
  const tone = useTone();
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, EASE, { backgroundColor: tone.bg }]} />;
}
