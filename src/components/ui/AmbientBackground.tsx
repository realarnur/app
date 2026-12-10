/**
 * Page backdrop: a flat near-black fill. Kept as a component so every page (and the transitions
 * between them) share one background; nothing decorative competes with the content.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors } from '@/theme/tokens';

export function AmbientBackground() {
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: colors.bg }]} />;
}
