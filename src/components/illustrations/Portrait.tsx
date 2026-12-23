/**
 * Monogram portrait for historical persons. No authentic portraits are bundled with the
 * prototype, so a decorative ornamental monogram is shown and labelled as such.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';
import type { PersonKind } from '@/types/models';
import { colors, personColors } from '@/theme/tokens';
import { initials } from '../ui/primitives';
import { Text } from '../ui/Text';

export const personKindLabel: Record<PersonKind, string> = {
  khan: 'Хан',
  ruler: 'Билеуші',
  batyr: 'Батыр',
  biy: 'Би',
  political: 'Саяси қайраткер',
  scientist: 'Ғалым',
  poet: 'Ақын, ойшыл',
  hero: 'Қаһарман',
};

export function Portrait({ name, kind, size = 64 }: { name: string; kind: PersonKind; size?: number }) {
  const c = personColors[kind] ?? colors.accent;
  const id = `pt-${kind}-${size}`;
  return (
    <View
      style={{ width: size, height: size }}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${name} — монограмма (түпнұсқа портрет қосылмаған)`}
    >
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={c} stopOpacity={0.35} />
            <Stop offset="1" stopColor={colors.card} stopOpacity={1} />
          </LinearGradient>
        </Defs>
        <Circle cx="50" cy="50" r="48" fill={`url(#${id})`} stroke={c} strokeOpacity={0.6} strokeWidth={1.5} />
        <G stroke={c} strokeOpacity={0.45} strokeWidth={1.4} fill="none">
          {/* Ornamental "қошқар мүйіз"-inspired corners (decorative) */}
          <Path d="M24 30 q-6 -10 4 -12 q8 0 4 8" />
          <Path d="M76 30 q6 -10 -4 -12 q-8 0 -4 8" />
          <Path d="M24 70 q-6 10 4 12 q8 0 4 -8" />
          <Path d="M76 70 q6 10 -4 12 q-8 0 -4 -8" />
        </G>
      </Svg>
      <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
        <Text weight="700" color={colors.text} style={{ fontSize: size * 0.3, lineHeight: size * 0.38 }}>
          {initials(name)}
        </Text>
      </View>
    </View>
  );
}
