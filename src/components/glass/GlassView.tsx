/**
 * GlassView — the single Liquid Glass material primitive used by every glass component.
 *
 * Rendering strategy (chosen once per platform, see docs/LIQUID_GLASS.md):
 *  • iOS 26+ with the Liquid Glass API → native `GlassView` from expo-glass-effect.
 *  • older iOS → expo-blur `BlurView` (system chrome material) + tint, highlight and edge.
 *  • web → CSS `backdrop-filter` (blur, plus saturate in a light scheme) + tint, highlight and edge;
 *          only on floating chrome and panels, where something passes underneath. Touch browsers get
 *          the Android approximation instead: blurring on every frame makes phones stutter.
 *          Solid fallback when the browser does not support backdrop-filter.
 *  • Android → layered translucent approximation (no real-time blur, for performance).
 *  • Reduce Transparency (system or in-app) → opaque solid surface everywhere.
 */
import { BlurView } from 'expo-blur';
import { GlassView as NativeGlassView, isGlassEffectAPIAvailable } from 'expo-glass-effect';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';
import { useTone } from '@/theme/tone';
import { colors, fade, glass, scheme, type GlassMaterial, type SectionTone } from '@/theme/tokens';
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

/** Phones and tablets, where a live backdrop blur costs frames while pages scroll and slide. */
function detectTouchBrowser(): boolean {
  return Platform.OS === 'web' && typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
}

const TOUCH_BROWSER = detectTouchBrowser();
const NATIVE_GLASS = detectNativeGlass();
const BACKDROP = detectBackdropSupport();

/** The material mode this device renders, for the design-system debug panel and docs. */
export function platformGlassMode(reduceTransparency = false): GlassMode {
  if (reduceTransparency) return 'solid';
  if (Platform.OS === 'ios') return NATIVE_GLASS ? 'native' : 'blur';
  if (TOUCH_BROWSER) return 'layered';
  if (Platform.OS === 'web') return BACKDROP ? 'backdrop' : 'solid';
  return 'layered';
}

/** Chrome, panels and accent surfaces take the colours of the section they are in. */
function toned(material: GlassMaterial, tone: SectionTone) {
  if (material === 'accent') return { tint: tone.soft, layered: tone.soft, fallback: tone.soft };
  return { tint: fade(tone.card, material === 'chrome' ? 0.88 : 0.96), layered: tone.card, fallback: tone.card };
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
  const tone = useTone();
  const base = material === 'control' ? spec : toned(material, tone);
  const shape: ViewStyle = { borderRadius: radius };

  if (mode === 'native') {
    return (
      <NativeGlassView
        glassEffectStyle="regular"
        tintColor={tint ?? (material === 'accent' ? fade(tone.accent, 0.22) : undefined)}
        colorScheme={scheme}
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
      <BlurView key="blur" tint={scheme === 'dark' ? 'systemChromeMaterialDark' : 'systemChromeMaterialLight'} intensity={Math.min(100, spec.blur * 2.4)} style={StyleSheet.absoluteFill} />,
      <View key="tint" style={[StyleSheet.absoluteFill, { backgroundColor: tint ?? base.tint }]} />,
    );
  } else if (mode === 'backdrop') {
    // Extra saturation turns dark blue surfaces neon at the capsule corners, so only a light scheme gets it.
    const filter = material === 'control' || material === 'accent' ? 'none' : `blur(${spec.blur}px)${scheme === 'light' ? ' saturate(170%)' : ''}`;
    layers.push(
      <View
        key="backdrop"
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: tint ?? base.tint },
          // react-native-web forwards these to CSS.
          { backdropFilter: filter, WebkitBackdropFilter: filter } as unknown as ViewStyle,
        ]}
      />,
    );
  } else if (mode === 'layered') {
    // Android and touch browsers: denser tint + gradient sheen simulates depth without a blur pass.
    layers.push(
      <View key="base" style={[StyleSheet.absoluteFill, { backgroundColor: base.layered }]} />,
    );
  } else {
    layers.push(<View key="solid" style={[StyleSheet.absoluteFill, { backgroundColor: base.fallback }]} />);
  }

  return (
    <View style={[shape, styles.clip, style]} {...rest}>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.under]}>
        {layers}
      </View>
      {highlight && mode !== 'solid' ? (
        <LinearGradient
          pointerEvents="none"
          colors={[colors.glassHighlight, 'transparent']}
          style={[StyleSheet.absoluteFill, styles.under, { height: '70%' }]}
        />
      ) : null}
      {children}
      {bordered ? <View pointerEvents="none" style={[StyleSheet.absoluteFill, shape, styles.edge, mode === 'solid' && styles.edgeSolid]} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // zIndex 0 creates a stacking context so the layers (zIndex -1) always paint beneath
  // children — on web a bare <svg> child is not positioned and would otherwise sit under them.
  clip: { overflow: 'hidden', zIndex: 0 },
  under: { zIndex: -1 },
  edge: { borderWidth: StyleSheet.hairlineWidth * 2, borderColor: colors.glassBorder },
  edgeSolid: { borderColor: colors.border },
});
