/**
 * Progress indicators: `ring` (SVG arc with glass track) and `bar` (liquid fill).
 * Animated with Reanimated; static under Reduce Motion.
 */
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedProps, useAnimatedStyle, useSharedValue, withTiming, Easing } from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Stop } from 'react-native-svg';
import { useReduceMotion } from '@/theme/a11y';
import { colors, radius } from '@/theme/tokens';
import { Text } from '../ui/Text';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export interface ProgressRingProps {
  /** 0..1 */
  value: number;
  size?: number;
  stroke?: number;
  color?: string;
  label?: string;
  sublabel?: string;
  children?: React.ReactNode;
  accessibilityLabel?: string;
}

export function ProgressRing({ value, size = 96, stroke = 9, color, label, sublabel, children, accessibilityLabel }: ProgressRingProps) {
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
  const gid = `ring-${size}-${stroke}-${color ?? 'v'}`.replace(/[^a-z0-9-]/gi, '');
  return (
    <View
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(v * 100) }}
    >
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Defs>
          <SvgGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={color ?? colors.accentPale} />
            <Stop offset="1" stopColor={color ?? colors.accent} />
          </SvgGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.09)" strokeWidth={stroke} fill="none" />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={`url(#${gid})`}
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
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export function ProgressBar({ value, height = 8, color, style, accessibilityLabel }: ProgressBarProps) {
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
      style={[{ height, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.08)', overflow: 'hidden' }, style]}
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(v * 100) }}
    >
      <Animated.View style={[{ height: '100%', borderRadius: radius.pill, overflow: 'hidden' }, fill]}>
        <LinearGradient
          colors={color ? [color, color] : [colors.accent, colors.accentLight]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: height / 2, backgroundColor: 'rgba(255,255,255,0.22)' }} />
      </Animated.View>
    </View>
  );
}

/** Convenience wrapper matching the design-system component name. */
export function GlassProgressIndicator(props: ({ kind: 'ring' } & ProgressRingProps) | ({ kind: 'bar' } & ProgressBarProps)) {
  if (props.kind === 'ring') return <ProgressRing {...props} />;
  return <ProgressBar {...props} />;
}
