import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { colors } from '@/theme/tokens';
import { Text } from '../ui/Text';

/** TARIH 360 mark: an orbit ring (360°) around a stylised shanyrak crown. */
export function LogoMark({ size = 72 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityLabel="TARIH 360 логотипі">
      <Defs>
        <LinearGradient id="lg-ring" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#D3DBE7" />
          <Stop offset="1" stopColor="#7C8DA6" />
        </LinearGradient>
        <LinearGradient id="lg-core" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.22} />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0.02} />
        </LinearGradient>
      </Defs>
      <Circle cx="50" cy="50" r="44" fill="url(#lg-core)" stroke="rgba(255,255,255,0.18)" strokeWidth={1} />
      <Circle cx="50" cy="50" r="36" fill="none" stroke="url(#lg-ring)" strokeWidth={5} strokeLinecap="round" strokeDasharray="200 26" transform="rotate(-70 50 50)" />
      <Circle cx="50" cy="50" r="13" fill="none" stroke={colors.accentPale} strokeWidth={3} />
      <Path d="M50 37 L50 63 M37 50 L63 50 M41 41 L59 59 M59 41 L41 59" stroke={colors.accentPale} strokeWidth={2.2} strokeLinecap="round" />
      <Circle cx="80" cy="25" r="4" fill="#D3DBE7" />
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
      <Text weight="800" color={colors.accentLight} style={{ fontSize: fs, lineHeight: fs * 1.15, letterSpacing: 1, marginLeft: 8 }}>
        360
      </Text>
    </View>
  );
}
