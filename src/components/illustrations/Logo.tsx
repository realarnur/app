import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { colors, soft } from '@/theme/tokens';
import { Text } from '../ui/Text';

/** TARIH 360 mark: an orbit ring (360°) around a stylised shanyrak crown. */
export function LogoMark({ size = 72 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityLabel="TARIH 360 логотипі">
      <Defs>
        <LinearGradient id="lg-ring" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={colors.sun} />
          <Stop offset="1" stopColor={colors.accent} />
        </LinearGradient>
      </Defs>
      <Circle cx="50" cy="50" r="44" fill={soft.accent} />
      <Circle cx="50" cy="50" r="36" fill="none" stroke="url(#lg-ring)" strokeWidth={5} strokeLinecap="round" strokeDasharray="200 26" transform="rotate(-70 50 50)" />
      <Circle cx="50" cy="50" r="13" fill="none" stroke={colors.accentStrong} strokeWidth={3} />
      <Path d="M50 37 L50 63 M37 50 L63 50 M41 41 L59 59 M59 41 L41 59" stroke={colors.accentStrong} strokeWidth={2.2} strokeLinecap="round" />
      <Circle cx="80" cy="25" r="4" fill={colors.flame} />
    </Svg>
  );
}

export function Wordmark({ size = 'lg' }: { size?: 'md' | 'lg' }) {
  const fs = size === 'lg' ? 34 : 22;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline' }} accessibilityRole="header" accessibilityLabel="TARIH 360">
      <Text weight="800" style={{ fontSize: fs, lineHeight: fs * 1.15, letterSpacing: 2 }}>
        TARIH
      </Text>
      <Text weight="800" color={colors.accent} style={{ fontSize: fs, lineHeight: fs * 1.15, letterSpacing: 1, marginLeft: 8 }}>
        360
      </Text>
    </View>
  );
}
