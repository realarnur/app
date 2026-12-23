/**
 * Centralised design tokens for TARIH 360: the only place where colours are defined.
 * «Көк пен күн» palette: a light, airy base with deep turquoise as the main colour and sun gold for
 * the one thing to do next. Coral and green only carry meaning (mistakes, streak, success).
 * Minimal style: flat white surfaces and hairline edges. Light mode only.
 */
import { Platform } from 'react-native';
import type { CoverTheme, PersonKind } from '@/types/models';

const INK_RGB = '18,38,43';

/** Translucent ink for hairlines, tracks and quiet fills on light surfaces. */
export function ink(opacity: number): string {
  return `rgba(${INK_RGB},${opacity})`;
}

export const colors = {
  bg: '#F3F7F8',
  bgSecondary: '#E8F0F2',
  surface: '#FFFFFF',
  card: '#FFFFFF',
  elevated: '#FFFFFF',

  /** Turquoise: links, icons, chart marks, focus, solid fills with white text. */
  accent: '#0B7285',
  /** Text and icons on pale turquoise surfaces. */
  accentStrong: '#084C59',
  /** Solid fill of primary buttons and the floating action button. */
  accentFill: '#0B7285',
  /** Text and icons drawn on a solid accent fill. */
  onAccent: '#FFFFFF',

  /** The one dark panel of a page: the next step, the exam, the predicted score. */
  hero: '#0A4F5D',
  onHero: '#FFFFFF',
  onHeroMuted: '#BFE0E5',
  heroTrack: 'rgba(255,255,255,0.18)',
  /** Sun gold: the main action on a hero panel. Always with dark text. */
  sun: '#FFC145',
  onSun: '#3A2600',
  flame: '#EE6C3A',

  text: '#12262B',
  textSecondary: '#475E65',
  /** ≥ 4.5:1 on the page background and on white. */
  textMuted: '#5C7077',

  border: '#D5E0E3',
  glassBorder: ink(0.1),
  glassHighlight: 'rgba(255,255,255,0.7)',

  success: '#0B7A4B',
  error: '#C2362B',
  warning: '#8F5600',
  /** Deep fills that carry white text. */
  successFill: '#0B7A4B',
  errorFill: '#C2362B',
  onSolid: '#FFFFFF',

  /** Lakes and seas on the schematic maps. */
  water: '#CDE7F2',
  waterEdge: '#86BDD3',

  overlay: ink(0.45),
  videoBackdrop: '#000000',
  coverShade: 'rgba(8,24,28,0.35)',
} as const;

/** Pale fills behind text or an icon of the matching strong colour. */
export const soft = {
  accent: '#DCEFF2',
  sun: '#FFF0CC',
  coral: '#FDE6DC',
  success: '#DFF3E8',
  error: '#FBE5E2',
  warning: '#FFF0CC',
} as const;

/** RGB triplets of the accent colours, for translucent tints. */
const accentRgb = {
  accent: '11,114,133',
  accentStrong: '8,76,89',
} as const;

/** Translucent accent colour, e.g. `alpha('accent', 0.2)` → `rgba(11,114,133,0.2)`. */
export function alpha(key: keyof typeof accentRgb, opacity: number): string {
  return `rgba(${accentRgb[key]},${opacity})`;
}

export const shadows = {
  floating: `0px 8px 24px ${ink(0.12)}`,
} as const;

/** Adaptive glass tints: different materials use different opacities on purpose. */
export const glass = {
  /** Floating chrome (tab bar, toolbars): most translucent. */
  chrome: { tint: 'rgba(255,255,255,0.82)', fallback: 'rgba(255,255,255,0.98)', layered: 'rgba(255,255,255,0.96)', blur: 28 },
  /** Interactive controls (buttons, segmented). */
  control: { tint: ink(0.05), fallback: '#E8F0F2', layered: '#E8F0F2', blur: 20 },
  /** Panels (sheets, modals): denser for readability. */
  panel: { tint: 'rgba(255,255,255,0.94)', fallback: '#FFFFFF', layered: '#FFFFFF', blur: 36 },
  /** Accent glass: pale turquoise with dark text, used for the active capsule and highlights. */
  accent: { tint: soft.accent, fallback: soft.accent, layered: soft.accent, blur: 22 },
} as const;

/** Avatar colours offered to new accounts and in the admin's user editor. */
export const avatarColors = ['#0B7285', '#E0912F', '#EE6C3A', '#2F8F5B', '#3E6FB0', '#B4476A', '#7A6A3A'] as const;

/** Avatars saved with an earlier lilac palette are shown in the current one; stored data is untouched. */
const legacyAvatar: Record<string, string> = { '#B3A8D9': '#0B7285', '#CEC6EA': '#3E6FB0', '#E9E5F6': '#E0912F' };
export const avatarTint = (saved: string): string => legacyAvatar[saved.toUpperCase()] ?? saved;

export type GlassMaterial = keyof typeof glass;

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 48,
} as const;

export const radius = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 22,
  xl: 28,
  pill: 999,
} as const;

const systemFont = Platform.select({
  ios: 'System',
  android: 'sans-serif',
  default:
    '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
});

export const fonts = {
  family: systemFont,
};

export const type = {
  hero: { fontSize: 34, lineHeight: 40, fontWeight: '700' as const, letterSpacing: -0.6 },
  title: { fontSize: 28, lineHeight: 34, fontWeight: '700' as const, letterSpacing: -0.4 },
  h2: { fontSize: 22, lineHeight: 28, fontWeight: '700' as const, letterSpacing: -0.3 },
  h3: { fontSize: 18, lineHeight: 24, fontWeight: '600' as const, letterSpacing: -0.2 },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400' as const },
  reading: { fontSize: 17, lineHeight: 28, fontWeight: '400' as const },
  callout: { fontSize: 15, lineHeight: 21, fontWeight: '500' as const },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '500' as const },
  micro: { fontSize: 11, lineHeight: 14, fontWeight: '600' as const, letterSpacing: 0.4 },
} as const;

export const motion = {
  spring: { damping: 18, stiffness: 220, mass: 0.9 },
  springSoft: { damping: 22, stiffness: 160, mass: 1 },
  springSnappy: { damping: 16, stiffness: 320, mass: 0.7 },
  fast: 160,
  base: 260,
  slow: 520,
} as const;

/** Minimum comfortable touch target (Apple HIG 44pt). */
export const touch = { min: 44 } as const;

/** Floating tab bar geometry, used to pad scroll content beneath it. */
export const tabBar = { height: 66, bottomGap: 10, horizontal: 16 } as const;

export const layout = {
  maxContentWidth: 720,
  desktopBreakpoint: 1024,
  tabletBreakpoint: 768,
  sidebarWidth: 260,
} as const;

/** Dark enough to be read as text on white (≥ 4.5:1). */
export const periodColors: Record<string, string> = {
  ancient: '#80601F',
  turkic: '#0B7285',
  medieval: '#3E63A0',
  khanate: '#9A3F74',
  empire: '#B23A33',
  soviet: '#A64B12',
  independent: '#0B7A4B',
};

export const personColors: Record<PersonKind, string> = {
  khan: '#0B7285',
  ruler: '#9A3F74',
  batyr: '#B23A33',
  biy: '#80601F',
  political: '#3E63A0',
  scientist: '#0B7A4B',
  poet: '#B4476A',
  hero: '#A64B12',
};

/** Module covers stay deep and saturated: [gradient start, gradient end, motif]. White text sits on them. */
export const coverColors: Record<CoverTheme, [string, string, string]> = {
  stone: ['#3B3226', '#1A1714', '#C4A574'],
  bronze: ['#4A3020', '#1C1410', '#D49A6A'],
  saka: ['#4D3A12', '#18130A', '#E8C76A'],
  turkic: ['#123548', '#0B141C', '#7DD3FC'],
  silk: ['#3E2A4E', '#140F1C', '#E9B8F5'],
  mongol: ['#3A2430', '#150E12', '#F0A6B8'],
  khanate: ['#0A4F5D', '#0B1A1F', '#BFE0E5'],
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

/** Printed lesson notes and the certificate (HTML → PDF). */
export const print = {
  text: colors.text,
  heading: colors.accentStrong,
  accent: colors.accent,
  muted: colors.textSecondary,
  line: colors.border,
  fact: soft.accent,
} as const;
