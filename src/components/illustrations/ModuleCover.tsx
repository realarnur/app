/**
 * Original, abstract module cover art (SVG). Each cover combines a period-tinted gradient
 * with a simple geometric motif. Decorative only — not historical imagery.
 */
import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Polygon, Rect, Stop } from 'react-native-svg';
import type { CoverTheme } from '@/types/models';

const palette: Record<CoverTheme, [string, string, string]> = {
  stone: ['#3B3226', '#1A1714', '#C4A574'],
  bronze: ['#4A3020', '#1C1410', '#D49A6A'],
  saka: ['#4D3A12', '#18130A', '#E8C76A'],
  turkic: ['#123548', '#0B141C', '#7DD3FC'],
  silk: ['#3E2A4E', '#140F1C', '#E9B8F5'],
  mongol: ['#3A2430', '#150E12', '#F0A6B8'],
  khanate: ['#2A3342', '#0D1016', '#E9E5F6'],
  jungar: ['#2F3446', '#0F1118', '#A5B4FC'],
  empire: ['#462424', '#160C0C', '#FCA5A5'],
  uprising: ['#4A2A14', '#170D06', '#FDBA74'],
  xx: ['#2B3A3A', '#0D1414', '#99F6E4'],
  alash: ['#1F3A5C', '#0B1220', '#93C5FD'],
  soviet: ['#4A1F1F', '#160A0A', '#F87171'],
  war: ['#3D2A1A', '#140E08', '#FBBF24'],
  postwar: ['#25304A', '#0C0F18', '#A5B4FC'],
  independence: ['#14435A', '#081820', '#67E8F9'],
};

function Motif({ theme, c }: { theme: CoverTheme; c: string }) {
  const s = { stroke: c, strokeWidth: 2.2, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  switch (theme) {
    case 'stone':
      return (
        <G {...s}>
          <Polygon points="196,30 232,96 168,104" />
          <Polygon points="244,58 268,112 222,112" opacity={0.6} />
          <Line x1="186" y1="62" x2="210" y2="70" opacity={0.6} />
        </G>
      );
    case 'bronze':
      return (
        <G {...s}>
          <Path d="M220 70 m-34 0 a34 34 0 1 0 68 0 a34 34 0 1 0 -68 0" />
          <Path d="M220 70 m-20 0 a20 20 0 1 1 40 0 a14 14 0 1 1 -28 0 a8 8 0 1 1 16 0" opacity={0.7} />
        </G>
      );
    case 'saka':
      return (
        <G {...s}>
          <Circle cx="220" cy="66" r="22" />
          {Array.from({ length: 12 }).map((_, i) => {
            const a = (i / 12) * Math.PI * 2;
            return <Line key={i} x1={220 + Math.cos(a) * 30} y1={66 + Math.sin(a) * 30} x2={220 + Math.cos(a) * 42} y2={66 + Math.sin(a) * 42} />;
          })}
          <Circle cx="220" cy="66" r="9" fill={c} opacity={0.5} />
        </G>
      );
    case 'turkic':
      return (
        <G {...s}>
          <Path d="M186 40 L186 100 M186 70 L206 50 M222 40 L222 100 L242 80 M258 40 L270 100 M258 100 L270 40" />
        </G>
      );
    case 'silk':
      return (
        <G {...s}>
          <Path d="M150 96 Q185 70 220 92 T290 88" />
          <Path d="M150 112 Q190 92 230 108 T300 104" opacity={0.6} />
          <Circle cx="248" cy="44" r="10" />
        </G>
      );
    case 'mongol':
      return (
        <G {...s}>
          <Path d="M196 30 Q240 70 196 110" />
          <Line x1="196" y1="30" x2="196" y2="110" opacity={0.6} />
          <Line x1="180" y1="70" x2="262" y2="70" />
          <Path d="M252 62 L264 70 L252 78" />
        </G>
      );
    case 'khanate':
      return (
        <G {...s}>
          <Circle cx="220" cy="70" r="38" />
          <Circle cx="220" cy="70" r="14" />
          <Line x1="182" y1="70" x2="258" y2="70" />
          <Line x1="220" y1="32" x2="220" y2="108" />
          <Line x1="193" y1="43" x2="247" y2="97" />
          <Line x1="247" y1="43" x2="193" y2="97" />
        </G>
      );
    case 'jungar':
      return (
        <G {...s}>
          <Path d="M160 110 L196 54 L218 84 L240 44 L282 110" />
          <Path d="M232 58 L240 44 L248 58" opacity={0.6} />
        </G>
      );
    case 'empire':
      return (
        <G {...s}>
          <Path d="M176 108 L176 60 L188 60 L188 50 L200 50 L200 60 L240 60 L240 50 L252 50 L252 60 L264 60 L264 108 Z" />
          <Rect x="210" y="80" width="20" height="28" />
        </G>
      );
    case 'uprising':
      return (
        <G {...s}>
          <Path d="M220 112 C190 102 192 72 210 56 C210 72 220 74 224 66 C230 52 226 40 222 30 C252 46 262 82 246 100 C242 108 232 112 220 112 Z" />
        </G>
      );
    case 'xx':
      return (
        <G {...s}>
          <Line x1="160" y1="104" x2="290" y2="104" />
          <Line x1="160" y1="112" x2="290" y2="112" />
          {Array.from({ length: 8 }).map((_, i) => (
            <Line key={i} x1={166 + i * 16} y1="100" x2={166 + i * 16} y2="116" opacity={0.6} />
          ))}
          <Circle cx="222" cy="58" r="22" />
          <Circle cx="222" cy="58" r="8" />
        </G>
      );
    case 'alash':
      return (
        <G {...s}>
          <Path d="M178 60 L220 48 L262 60 L262 108 L220 96 L178 108 Z" />
          <Line x1="220" y1="48" x2="220" y2="96" />
          <Path d="M220 22 l4 9 10 1 -8 6 3 10 -9 -5 -9 5 3 -10 -8 -6 10 -1 z" />
        </G>
      );
    case 'soviet':
      return (
        <G {...s}>
          <Path d="M170 110 L170 70 L196 82 L196 70 L222 82 L222 50 L234 50 L234 110 Z" />
          <Line x1="250" y1="110" x2="250" y2="40" />
          <Path d="M250 40 Q262 30 274 40" opacity={0.6} />
        </G>
      );
    case 'war':
      return (
        <G {...s}>
          <Path d="M220 26 l11 26 28 2 -22 18 7 27 -24 -15 -24 15 7 -27 -22 -18 28 -2 z" />
          <Line x1="178" y1="112" x2="262" y2="112" />
        </G>
      );
    case 'postwar':
      return (
        <G {...s}>
          <Path d="M220 106 L220 64 M220 30 C232 44 234 60 228 74 L212 74 C206 60 208 44 220 30 Z" />
          <Path d="M212 74 L202 90 L212 86 M228 74 L238 90 L228 86" />
          <Circle cx="264" cy="40" r="3" fill={c} />
          <Circle cx="178" cy="54" r="2" fill={c} />
        </G>
      );
    case 'independence':
    default:
      return (
        <G {...s}>
          <Circle cx="220" cy="46" r="16" />
          <Line x1="220" y1="62" x2="220" y2="112" />
          <Path d="M204 112 L220 84 L236 112" />
          <Path d="M168 70 Q194 56 212 66 M272 70 Q246 56 228 66" opacity={0.7} />
        </G>
      );
  }
}

export function ModuleCover({ theme, style, compact }: { theme: CoverTheme; style?: StyleProp<ViewStyle>; compact?: boolean }) {
  const [a, b, c] = palette[theme] ?? palette.khanate;
  const id = `mc-${theme}`;
  return (
    <View style={[{ overflow: 'hidden' }, style]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width="100%" height="100%" viewBox="0 0 300 140" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <LinearGradient id={`${id}-bg`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={a} />
            <Stop offset="1" stopColor={b} />
          </LinearGradient>
          <LinearGradient id={`${id}-glow`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.14} />
            <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="300" height="140" fill={`url(#${id}-bg)`} />
        <Circle cx="230" cy="70" r="70" fill={c} opacity={0.08} />
        {!compact ? <Motif theme={theme} c={c} /> : <G transform="translate(-80,0)"><Motif theme={theme} c={c} /></G>}
        <Rect x="0" y="0" width="300" height="140" fill={`url(#${id}-glow)`} />
      </Svg>
    </View>
  );
}

export const coverAccent = (theme: CoverTheme) => (palette[theme] ?? palette.khanate)[2];
