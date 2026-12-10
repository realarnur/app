/**
 * Fixed ambient backdrop: graphite base with soft violet light pools. It gives the
 * translucent glass surfaces something to refract without competing with content.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { colors } from '@/theme/tokens';

export function AmbientBackground({ intensity = 1 }: { intensity?: number }) {
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: colors.bg }]}>
      <Svg width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <RadialGradient id="g1" cx="12%" cy="4%" rx="70%" ry="45%" fx="12%" fy="4%">
            <Stop offset="0" stopColor="#7955E9" stopOpacity={0.30 * intensity} />
            <Stop offset="1" stopColor="#7955E9" stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="g2" cx="100%" cy="38%" rx="55%" ry="40%" fx="100%" fy="38%">
            <Stop offset="0" stopColor="#A78BFA" stopOpacity={0.13 * intensity} />
            <Stop offset="1" stopColor="#A78BFA" stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="g3" cx="20%" cy="100%" rx="70%" ry="35%" fx="20%" fy="100%">
            <Stop offset="0" stopColor="#4C2FB8" stopOpacity={0.22 * intensity} />
            <Stop offset="1" stopColor="#4C2FB8" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#g1)" />
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#g2)" />
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#g3)" />
      </Svg>
    </View>
  );
}
