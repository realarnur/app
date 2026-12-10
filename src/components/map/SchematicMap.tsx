/**
 * Schematic historical map (react-native-svg). Equirectangular projection with a cos(48°)
 * correction. Supports pinch-zoom, pan, double-tap reset, zoom buttons, tappable regions
 * and markers. Boundaries are illustrative — the UI always says so.
 */
import { Minus, Plus, Maximize2 } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Circle, G, Path, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { KZ_OUTLINE, MAP_VIEW, WATER } from '@/data/maps';
import type { HistoricalMap, MapMarker } from '@/types/models';
import { colors, fonts, motion, radius, spacing } from '@/theme/tokens';
import { useReduceMotion } from '@/theme/a11y';
import { GlassIconButton } from '../glass/GlassIconButton';

const K = 20;
const COS = Math.cos((48 * Math.PI) / 180);
export const MAP_W = (MAP_VIEW.maxLon - MAP_VIEW.minLon) * COS * K;
export const MAP_H = (MAP_VIEW.maxLat - MAP_VIEW.minLat) * K;

export const project = (lon: number, lat: number): [number, number] => [(lon - MAP_VIEW.minLon) * COS * K, (MAP_VIEW.maxLat - lat) * K];
const toPoints = (poly: [number, number][]) => poly.map(([lo, la]) => project(lo, la).map((n) => n.toFixed(1)).join(',')).join(' ');
const centroid = (poly: [number, number][]): [number, number] => {
  const [sx, sy] = poly.reduce(([ax, ay], [lo, la]) => [ax + lo, ay + la], [0, 0]);
  return project(sx / poly.length, sy / poly.length);
};

export const markerKindLabel: Record<MapMarker['kind'], string> = { city: 'Қала', event: 'Оқиға орны', site: 'Ескерткіш' };

function MarkerShape({ m, active, mystery }: { m: MapMarker; active: boolean; mystery?: boolean }) {
  const [x, y] = project(m.lon, m.lat);
  const fill = mystery ? colors.warning : active ? '#FFFFFF' : colors.lavender;
  const r = active || mystery ? 6.5 : 4.8;
  if (m.kind === 'event') {
    return <Polygon points={`${x},${y - r - 1} ${x + r + 1},${y} ${x},${y + r + 1} ${x - r - 1},${y}`} fill={fill} stroke={colors.bg} strokeWidth={2} />;
  }
  if (m.kind === 'site') {
    return <Polygon points={`${x},${y - r - 1} ${x + r + 1},${y + r} ${x - r - 1},${y + r}`} fill={fill} stroke={colors.bg} strokeWidth={2} />;
  }
  return <Circle cx={x} cy={y} r={r} fill={fill} stroke={colors.bg} strokeWidth={2} />;
}

export interface SchematicMapProps {
  map: HistoricalMap;
  selectedRegionId?: string | null;
  selectedMarkerId?: string | null;
  onSelectRegion?: (id: string) => void;
  onSelectMarker?: (id: string) => void;
  /** Map-question mode: highlight one marker as "?" and hide all marker labels. */
  mysteryMarkerId?: string;
  showLabels?: boolean;
  interactive?: boolean;
  height?: number;
  style?: StyleProp<ViewStyle>;
}

export function SchematicMap({
  map,
  selectedRegionId,
  selectedMarkerId,
  onSelectRegion,
  onSelectMarker,
  mysteryMarkerId,
  showLabels = true,
  interactive = true,
  height = 260,
  style,
}: SchematicMapProps) {
  const reduceMotion = useReduceMotion();
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const savedTx = useSharedValue(0);
  const savedTy = useSharedValue(0);

  const animate = (v: number) => (reduceMotion ? withTiming(v, { duration: 120 }) : withSpring(v, motion.springSoft));

  const gesture = useMemo(() => {
    const pinch = Gesture.Pinch()
      .onUpdate((e) => {
        scale.value = Math.max(1, Math.min(5, savedScale.value * e.scale));
      })
      .onEnd(() => {
        savedScale.value = scale.value;
      });
    const pan = Gesture.Pan()
      .minDistance(6)
      .onUpdate((e) => {
        tx.value = savedTx.value + e.translationX;
        ty.value = savedTy.value + e.translationY;
      })
      .onEnd(() => {
        savedTx.value = tx.value;
        savedTy.value = ty.value;
      });
    const doubleTap = Gesture.Tap()
      .numberOfTaps(2)
      .onEnd(() => {
        scale.value = withTiming(1);
        tx.value = withTiming(0);
        ty.value = withTiming(0);
        savedScale.value = 1;
        savedTx.value = 0;
        savedTy.value = 0;
      });
    return Gesture.Simultaneous(pinch, pan, doubleTap);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const content = useAnimatedStyle(() => ({ transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: scale.value }] }));

  const zoom = (factor: number) => {
    const next = Math.max(1, Math.min(5, savedScale.value * factor));
    savedScale.value = next;
    scale.value = animate(next);
    if (next === 1) {
      savedTx.value = 0;
      savedTy.value = 0;
      tx.value = animate(0);
      ty.value = animate(0);
    }
  };
  const resetView = () => {
    savedScale.value = 1;
    savedTx.value = 0;
    savedTy.value = 0;
    scale.value = animate(1);
    tx.value = animate(0);
    ty.value = animate(0);
  };

  const svg = (
    <Svg width="100%" height="100%" viewBox={`0 0 ${MAP_W.toFixed(0)} ${MAP_H.toFixed(0)}`} preserveAspectRatio="xMidYMid meet">
      <Rect x={0} y={0} width={MAP_W} height={MAP_H} fill="#0C0C12" />
      {/* graticule */}
      <G stroke="rgba(255,255,255,0.05)" strokeWidth={0.8}>
        {[50, 55, 60, 65, 70, 75, 80, 85].map((lon) => {
          const [x] = project(lon, 0);
          return <Path key={`lo${lon}`} d={`M${x},0 L${x},${MAP_H}`} />;
        })}
        {[40, 45, 50, 55].map((lat) => {
          const [, y] = project(0, lat);
          return <Path key={`la${lat}`} d={`M0,${y} L${MAP_W},${y}`} />;
        })}
      </G>
      <Polygon points={toPoints(KZ_OUTLINE)} fill="rgba(255,255,255,0.035)" stroke="rgba(255,255,255,0.28)" strokeWidth={1.2} strokeDasharray="4 3" />
      {Object.entries(WATER).map(([k, poly]) => (
        <Polygon key={k} points={toPoints(poly)} fill="#16304A" stroke="#2B5A85" strokeWidth={1} />
      ))}
      {map.regions.map((r) => {
        const active = selectedRegionId === r.id;
        return (
          <Polygon
            key={r.id}
            points={toPoints(r.polygon)}
            fill={r.color}
            fillOpacity={active ? 0.5 : 0.24}
            stroke={r.color}
            strokeOpacity={active ? 1 : 0.7}
            strokeWidth={active ? 2.4 : 1.4}
            onPress={onSelectRegion ? () => onSelectRegion(r.id) : undefined}
          />
        );
      })}
      {showLabels
        ? map.regions.map((r) => {
            const [x, y] = centroid(r.polygon);
            return (
              <SvgText key={`t-${r.id}`} x={x} y={y} fontSize={10.5} fontWeight="700" fill="#FFFFFF" fillOpacity={0.85} textAnchor="middle" fontFamily={fonts.family} pointerEvents="none">
                {r.name.length > 22 ? `${r.name.slice(0, 21)}…` : r.name}
              </SvgText>
            );
          })
        : null}
      {map.markers.map((m) => {
        const [x, y] = project(m.lon, m.lat);
        const mystery = m.id === mysteryMarkerId;
        if (mysteryMarkerId && !mystery) return null;
        return (
          <G key={m.id} onPress={onSelectMarker ? () => onSelectMarker(m.id) : undefined}>
            {/* generous invisible hit target */}
            <Circle cx={x} cy={y} r={14} fill="transparent" />
            {mystery ? <Circle cx={x} cy={y} r={14} fill={colors.warning} fillOpacity={0.18} /> : null}
            <MarkerShape m={m} active={selectedMarkerId === m.id} mystery={mystery} />
            {showLabels && !mysteryMarkerId ? (
              <SvgText x={x + 8} y={y - 7} fontSize={10} fill={colors.text} fontFamily={fonts.family} stroke={colors.bg} strokeWidth={0.4}>
                {m.name}
              </SvgText>
            ) : null}
            {mystery ? (
              <SvgText x={x} y={y - 18} fontSize={14} fontWeight="800" fill={colors.warning} textAnchor="middle" fontFamily={fonts.family}>
                ?
              </SvgText>
            ) : null}
          </G>
        );
      })}
    </Svg>
  );

  return (
    <View style={[styles.frame, { height }, style]} accessibilityLabel={`${map.title} — схемалық карта`}>
      {interactive ? (
        <GestureDetector gesture={gesture}>
          <Animated.View style={[StyleSheet.absoluteFill, content]}>{svg}</Animated.View>
        </GestureDetector>
      ) : (
        <View style={StyleSheet.absoluteFill}>{svg}</View>
      )}
      {interactive ? (
        <View style={styles.controls}>
          <GlassIconButton icon={Plus} label="Үлкейту" size={36} onPress={() => zoom(1.5)} />
          <GlassIconButton icon={Minus} label="Кішірейту" size={36} onPress={() => zoom(1 / 1.5)} />
          <GlassIconButton icon={Maximize2} label="Бастапқы көрініс" size={36} onPress={resetView} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { borderRadius: radius.lg, overflow: 'hidden', backgroundColor: '#0C0C12', borderWidth: 1, borderColor: colors.border },
  controls: { position: 'absolute', right: spacing.sm, top: spacing.sm, gap: spacing.sm },
});
