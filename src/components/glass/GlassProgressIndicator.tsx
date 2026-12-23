/**
 * Progress indicators: `ring` (SVG arc) and `bar`, both flat single-colour fills on a faint track.
 * They fill from zero when they appear (Reanimated); static under Reduce Motion.
 */
import React, { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedProps, useAnimatedStyle, useSharedValue, withTiming, Easing } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { useReduceMotion } from '@/theme/a11y';
import { useTone } from '@/theme/tone';
import { ink, radius } from '@/theme/tokens';
import { Text } from '../ui/Text';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const TRACK = ink(0.07);

export interface ProgressRingProps {
  /** 0..1 */
  value: number;
  size?: number;
  stroke?: number;
  color?: string;
  /** Unfilled part; override on dark panels. */
  trackColor?: string;
  label?: string;
  sublabel?: string;
  children?: React.ReactNode;
  accessibilityLabel?: string;
}

export function ProgressRing({ value, size = 96, stroke = 9, color, trackColor = TRACK, label, sublabel, children, accessibilityLabel }: ProgressRingProps) {
  const tone = useTone();
  const reduceMotion = useReduceMotion();
  const v = Math.max(0, Math.min(1, value || 0));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const progress = useSharedValue(reduceMotion ? v : 0);
  useEffect(() => {
    progress.value = reduceMotion ? v : withTiming(v, { duration: 900, easing: Easing.out(Easing.cubic) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v, reduceMotion]);
  const animatedProps = useAnimatedProps(() => ({ strokeDashoffset: c * (1 - progress.value) }));
  return (
    <View
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(v * 100) }}
    >
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={trackColor} strokeWidth={stroke} fill="none" />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color ?? tone.accent}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${c} ${c}`}
          animatedProps={animatedProps}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      {children ?? (
        <View style={{ alignItems: 'center' }}>
          {label ? (
            <Text variant={size >= 90 ? 'h2' : 'callout'} weight="700">
              {label}
            </Text>
          ) : null}
          {sublabel ? (
            <Text variant="micro" tone="secondary">
              {sublabel}
            </Text>
          ) : null}
        </View>
      )}
    </View>
  );
}

export interface ProgressBarProps {
  value: number;
  height?: number;
  color?: string;
  /** Unfilled part; override on dark panels. */
  trackColor?: string;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export function ProgressBar({ value, height = 8, color, trackColor = TRACK, style, accessibilityLabel }: ProgressBarProps) {
  const tone = useTone();
  const reduceMotion = useReduceMotion();
  const v = Math.max(0, Math.min(1, value || 0));
  const w = useSharedValue(reduceMotion ? v : 0);
  useEffect(() => {
    w.value = reduceMotion ? v : withTiming(v, { duration: 700, easing: Easing.out(Easing.cubic) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v, reduceMotion]);
  const fill = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));
  return (
    <View
      style={[{ height, borderRadius: radius.pill, backgroundColor: trackColor, overflow: 'hidden' }, style]}
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(v * 100) }}
    >
      <Animated.View style={[{ height: '100%', borderRadius: radius.pill, backgroundColor: color ?? tone.accent }, fill]} />
    </View>
  );
}

/** Convenience wrapper matching the design-system component name. */
export function GlassProgressIndicator(props: ({ kind: 'ring' } & ProgressRingProps) | ({ kind: 'bar' } & ProgressBarProps)) {
  if (props.kind === 'ring') return <ProgressRing {...props} />;
  return <ProgressBar {...props} />;
}
