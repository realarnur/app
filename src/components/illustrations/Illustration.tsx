/**
 * Original stylised line illustrations for theory sections and image questions.
 * They are schematic drawings created for the prototype — not photographs or
 * reconstructions of real artefacts — and are always captioned as such.
 */
import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, Polygon, Rect, Stop } from 'react-native-svg';
import type { IllustrationKey } from '@/types/models';
import { colors, radius, soft, spacing } from '@/theme/tokens';
import { Text } from '../ui/Text';

export const illustrationTitles: Record<IllustrationKey, string> = {
  'golden-man': '«Алтын адам» (Есік қорғаны) — стильдендірілген сызба',
  petroglyph: 'Жартастағы таңбалар (петроглиф) — стильдендірілген сызба',
  balbal: 'Балбал тас — стильдендірілген сызба',
  yasawi: 'Қожа Ахмет Ясауи кесенесі — стильдендірілген сызба',
  tamga: 'Ру таңбасы (тамға) — стильдендірілген сызба',
  kurgan: 'Обалар (қорғандар) — стильдендірілген сызба',
  yurt: 'Киіз үй — стильдендірілген сызба',
  baiterek: '«Бәйтерек» монументі — стильдендірілген сызба',
  otrar: 'Отырар қаласының қорғаны — стильдендірілген сызба',
  horse: 'Жылқы қолға үйрету (Ботай) — стильдендірілген сызба',
  scroll: 'Қолжазба — стильдендірілген сызба',
  atom: 'Семей сынақ полигоны (атом белгісі) — стильдендірілген сызба',
};

function Art({ k, c, c2 }: { k: IllustrationKey; c: string; c2: string }) {
  const s = { stroke: c, strokeWidth: 2.4, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  switch (k) {
    case 'golden-man':
      return (
        <G {...s}>
          <Path d="M100 22 L92 56 L108 56 Z" fill={c2} fillOpacity={0.25} />
          <Line x1="100" y1="14" x2="100" y2="22" />
          <Circle cx="100" cy="64" r="9" />
          <Path d="M84 76 L116 76 L122 120 L78 120 Z" fill={c2} fillOpacity={0.18} />
          {[84, 92, 100, 108, 116].map((y, i) => (
            <Line key={i} x1={82 + i * 0.6} y1={y} x2={118 - i * 0.6} y2={y} opacity={0.55} />
          ))}
          <Line x1="84" y1="78" x2="72" y2="104" />
          <Line x1="116" y1="78" x2="128" y2="104" />
          <Line x1="128" y1="96" x2="134" y2="122" stroke={c2} />
        </G>
      );
    case 'petroglyph':
      return (
        <G {...s}>
          <Rect x="30" y="18" width="140" height="104" rx="18" fill={c2} fillOpacity={0.08} stroke="none" />
          <Path d="M70 84 L70 66 Q92 60 118 66 L118 84 M70 66 L62 56 M118 66 L126 58 M64 52 Q58 34 66 24 M66 50 Q76 34 72 22" />
          <Line x1="74" y1="66" x2="74" y2="84" />
          <Line x1="112" y1="66" x2="112" y2="84" />
          <Circle cx="140" cy="40" r="10" />
          <Path d="M40 104 L60 96 L80 104" opacity={0.6} />
        </G>
      );
    case 'balbal':
      return (
        <G {...s}>
          <Path d="M82 120 L80 50 Q80 22 100 22 Q120 22 120 50 L118 120 Z" fill={c2} fillOpacity={0.14} />
          <Path d="M90 46 L96 48 M104 48 L110 46" />
          <Line x1="100" y1="50" x2="100" y2="62" />
          <Path d="M92 68 Q100 72 108 68" />
          <Path d="M88 84 Q100 92 112 84" opacity={0.6} />
          <Line x1="60" y1="122" x2="140" y2="122" />
        </G>
      );
    case 'yasawi':
      return (
        <G {...s}>
          <Rect x="48" y="58" width="104" height="62" fill={c2} fillOpacity={0.12} />
          <Path d="M84 120 L84 74 Q100 54 116 74 L116 120" />
          <Path d="M58 58 L58 40 L70 40 L70 58 M130 58 L130 40 L142 40 L142 58" />
          <Path d="M122 58 Q122 26 140 22 Q158 26 158 58" transform="translate(-20,0)" />
          <Line x1="40" y1="120" x2="160" y2="120" />
        </G>
      );
    case 'tamga':
      return (
        <G {...s} strokeWidth={4}>
          <Circle cx="100" cy="56" r="18" />
          <Line x1="100" y1="74" x2="100" y2="116" />
          <Line x1="82" y1="100" x2="118" y2="100" />
        </G>
      );
    case 'kurgan':
      return (
        <G {...s}>
          <Path d="M20 110 Q60 58 100 110" fill={c2} fillOpacity={0.14} />
          <Path d="M90 110 Q130 70 170 110" fill={c2} fillOpacity={0.1} />
          <Line x1="10" y1="110" x2="190" y2="110" />
          <Circle cx="150" cy="34" r="8" opacity={0.6} />
        </G>
      );
    case 'yurt':
      return (
        <G {...s}>
          <Path d="M50 116 L50 76 Q100 32 150 76 L150 116 Z" fill={c2} fillOpacity={0.14} />
          <Path d="M50 76 L150 76" />
          <Path d="M88 116 L88 88 L112 88 L112 116" />
          <Ellipse cx="100" cy="46" rx="10" ry="4" />
          {[60, 72, 128, 140].map((x) => (
            <Line key={x} x1={x} y1="80" x2={x} y2="112" opacity={0.45} />
          ))}
        </G>
      );
    case 'baiterek':
      return (
        <G {...s}>
          <Circle cx="100" cy="36" r="14" fill={c2} fillOpacity={0.3} />
          <Path d="M86 34 Q80 52 94 60 M114 34 Q120 52 106 60" />
          <Path d="M94 60 L96 118 M106 60 L104 118" />
          <Line x1="70" y1="118" x2="130" y2="118" />
        </G>
      );
    case 'otrar':
      return (
        <G {...s}>
          <Path d="M24 116 L24 72 L40 66 L40 56 L52 56 L52 66 L80 70 L96 52 L108 52 L108 70 L140 64 L140 54 L152 54 L152 66 L176 72 L176 116 Z" fill={c2} fillOpacity={0.12} />
          <Path d="M90 116 L90 92 Q102 82 114 92 L114 116" />
          <Line x1="14" y1="116" x2="186" y2="116" />
        </G>
      );
    case 'horse':
      return (
        <G {...s}>
          <Path d="M52 74 Q60 60 92 62 L124 62 Q138 44 142 34 L156 40 L150 50 Q148 66 138 78 L136 106 M124 64 L126 104 M64 76 L58 106 M76 78 L80 106 M52 74 Q44 82 42 96" />
          <Path d="M142 34 L144 26 L148 34" />
          <Line x1="30" y1="110" x2="170" y2="110" opacity={0.5} />
        </G>
      );
    case 'scroll':
      return (
        <G {...s}>
          <Path d="M50 30 L140 30 Q150 30 150 40 L150 110 L60 110 Q50 110 50 100 Z" fill={c2} fillOpacity={0.1} />
          <Ellipse cx="150" cy="110" rx="8" ry="6" />
          {[48, 60, 72, 84, 96].map((y, i) => (
            <Line key={y} x1="64" y1={y} x2={i % 2 ? 122 : 136} y2={y} opacity={0.6} />
          ))}
        </G>
      );
    case 'atom':
    default:
      return (
        <G {...s}>
          <Circle cx="100" cy="70" r="6" fill={c} />
          <Ellipse cx="100" cy="70" rx="46" ry="16" />
          <Ellipse cx="100" cy="70" rx="46" ry="16" transform="rotate(60 100 70)" />
          <Ellipse cx="100" cy="70" rx="46" ry="16" transform="rotate(-60 100 70)" />
        </G>
      );
  }
}

export function Illustration({
  name,
  height = 150,
  caption = true,
  style,
}: {
  name: IllustrationKey;
  height?: number;
  caption?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={style}>
      <View
        style={{ height, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}
        accessible
        accessibilityRole="image"
        accessibilityLabel={illustrationTitles[name]}
      >
        <Svg width="100%" height="100%" viewBox="0 0 200 140">
          <Defs>
            <LinearGradient id={`il-${name}`} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={colors.card} />
              <Stop offset="1" stopColor={soft.accent} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="200" height="140" fill={`url(#il-${name})`} />
          <Polygon points="0,140 200,140 200,128 0,132" fill={colors.accent} opacity={0.06} />
          <Art k={name} c={colors.accentStrong} c2={colors.accent} />
        </Svg>
      </View>
      {caption ? (
        <Text variant="micro" tone="muted" style={{ marginTop: spacing.xs }}>
          {illustrationTitles[name]}
        </Text>
      ) : null}
    </View>
  );
}
