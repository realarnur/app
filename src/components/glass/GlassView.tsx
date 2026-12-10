/**
 * GlassView — the single Liquid Glass material primitive used by every glass component.
 *
 * Rendering strategy (chosen once per platform, see docs/LIQUID_GLASS.md):
 *  • iOS 26+ with the Liquid Glass API → native `GlassView` from expo-glass-effect.
 *  • older iOS → expo-blur `BlurView` (system dark chrome material) + tint, highlight and edge.
 *  • web → CSS `backdrop-filter` (blur + saturate) + tint, highlight and edge;
 *          solid fallback when the browser does not support backdrop-filter.
 *  • Android → layered translucent approximation (no real-time blur, for performance).
 *  • Reduce Transparency (system or in-app) → opaque solid surface everywhere.
 */
import { BlurView } from 'expo-blur';
import { GlassView as NativeGlassView, isGlassEffectAPIAvailable } from 'expo-glass-effect';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';
import { alpha, colors, glass, type GlassMaterial } from '@/theme/tokens';
import { useReduceTransparency } from '@/theme/a11y';

export type GlassMode = 'native' | 'blur' | 'backdrop' | 'layered' | 'solid';

function detectBackdropSupport(): boolean {
  if (Platform.OS !== 'web') return false;
  try {
    const css = (globalThis as { CSS?: { supports?: (p: string, v: string) => boolean } }).CSS;
    return !!css?.supports && (css.supports('backdrop-filter', 'blur(4px)') || css.supports('-webkit-backdrop-filter', 'blur(4px)'));
  } catch {
    return false;
  }
}

function detectNativeGlass(): boolean {
  if (Platform.OS !== 'ios') return false;
  try {
    return isGlassEffectAPIAvailable();
  } catch {
    return false;
  }
}

const NATIVE_GLASS = detectNativeGlass();
const BACKDROP = detectBackdropSupport();

/** The material mode this device renders, for the design-system debug panel and docs. */
export function platformGlassMode(reduceTransparency = false): GlassMode {
  if (reduceTransparency) return 'solid';
  if (Platform.OS === 'ios') return NATIVE_GLASS ? 'native' : 'blur';
  if (Platform.OS === 'web') return BACKDROP ? 'backdrop' : 'solid';
  return 'layered';
}

export interface GlassViewProps extends ViewProps {
  material?: GlassMaterial;
  radius?: number;
  /** iOS native glass reacts to touches. */
  interactive?: boolean;
  /** Specular top highlight (default false: the minimal style keeps surfaces flat). */
  highlight?: boolean;
  /** Hairline luminous edge (default true). */
  bordered?: boolean;
  /** Override the tint colour of the material. */
  tint?: string;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

export function GlassView({
  material = 'control',
  radius = 0,
  interactive = false,
  highlight = false,
  bordered = true,
  tint,
  style,
  children,
  ...rest
}: GlassViewProps) {
  const reduceTransparency = useReduceTransparency();
  const mode = platformGlassMode(reduceTransparency);
  const spec = glass[material];
  const shape: ViewStyle = { borderRadius: radius };

  if (mode === 'native') {
    return (
      <NativeGlassView
        glassEffectStyle="regular"
        tintColor={tint ?? (material === 'accent' ? alpha('accent', 0.45) : undefined)}
        colorScheme="dark"
        isInteractive={interactive}
        style={[shape, style]}
        {...rest}
      >
        {children}
      </NativeGlassView>
    );
  }

  const layers: React.ReactNode[] = [];
  if (mode === 'blur') {
    layers.push(
      <BlurView key="blur" tint="systemChromeMaterialDark" intensity={Math.min(100, spec.blur * 2.4)} style={StyleSheet.absoluteFill} />,
      <View key="tint" style={[StyleSheet.absoluteFill, { backgroundColor: tint ?? spec.tint }]} />,
    );
  } else if (mode === 'backdrop') {
    const filter = `blur(${spec.blur}px) saturate(170%)`;
    layers.push(
      <View
        key="backdrop"
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: tint ?? spec.tint },
          // react-native-web forwards these to CSS.
          { backdropFilter: filter, WebkitBackdropFilter: filter } as unknown as ViewStyle,
        ]}
      />,
    );
  } else if (mode === 'layered') {
    // Android: denser tint + gradient sheen simulates depth without a blur pass.
    layers.push(
      <View key="base" style={[StyleSheet.absoluteFill, { backgroundColor: material === 'accent' ? spec.fallback : layeredTint(material) }]} />,
    );
  } else {
    layers.push(<View key="solid" style={[StyleSheet.absoluteFill, { backgroundColor: spec.fallback }]} />);
  }

  return (
    <View style={[shape, styles.clip, style]} {...rest}>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.under]}>
        {layers}
      </View>
      {highlight && mode !== 'solid' ? (
        <LinearGradient
          pointerEvents="none"
          colors={[colors.glassHighlight, 'rgba(255,255,255,0.03)', 'rgba(255,255,255,0)']}
          locations={[0, 0.35, 1]}
          style={[StyleSheet.absoluteFill, styles.under, { height: '70%' }]}
        />
      ) : null}
      {children}
      {bordered ? <View pointerEvents="none" style={[StyleSheet.absoluteFill, shape, styles.edge, mode === 'solid' && styles.edgeSolid]} /> : null}
    </View>
  );
}

function layeredTint(material: GlassMaterial): string {
  switch (material) {
    case 'chrome':
      return 'rgba(30,30,33,0.90)';
    case 'panel':
      return 'rgba(24,24,27,0.96)';
    default:
      return 'rgba(46,46,52,0.78)';
  }
}

const styles = StyleSheet.create({
  // zIndex 0 creates a stacking context so the layers (zIndex -1) always paint beneath
  // children — on web a bare <svg> child is not positioned and would otherwise sit under them.
  clip: { overflow: 'hidden', zIndex: 0 },
  under: { zIndex: -1 },
  edge: { borderWidth: StyleSheet.hairlineWidth * 2, borderColor: colors.glassBorder },
  edgeSolid: { borderColor: colors.border },
});
