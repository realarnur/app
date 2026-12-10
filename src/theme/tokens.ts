/**
 * Centralised design tokens for TARIH 360.
 * Graphite · black · violet · soft lavender — dark mode only.
 */
import { Platform } from 'react-native';

export const colors = {
  bg: '#08080C',
  bgSecondary: '#101014',
  surface: '#15151D',
  card: '#1D1D25',
  elevated: '#20202B',

  violet: '#7955E9',
  violetLiquid: '#A78BFA',
  lavender: '#C4B5FD',
  violetDeep: '#4C2FB8',

  text: '#F5F5F7',
  textSecondary: '#A1A1AA',
  textMuted: '#71717A',

  border: '#30303A',
  glassBorder: 'rgba(255,255,255,0.12)',
  glassSurface: 'rgba(255,255,255,0.06)',
  glassHighlight: 'rgba(255,255,255,0.18)',

  success: '#34D399',
  error: '#F87171',
  warning: '#FBBF24',

  gold: '#E8C76A',
  silver: '#C9CED6',
  bronze: '#D49A6A',

  overlay: 'rgba(4,4,8,0.62)',
} as const;

/** Adaptive glass tints: different materials use different opacities on purpose. */
export const glass = {
  /** Floating chrome (tab bar, toolbars): most translucent. */
  chrome: { tint: 'rgba(28,28,38,0.52)', fallback: 'rgba(24,24,33,0.94)', blur: 28 },
  /** Interactive controls (buttons, segmented). */
  control: { tint: 'rgba(255,255,255,0.07)', fallback: 'rgba(38,38,50,0.96)', blur: 20 },
  /** Panels (sheets, modals, AI panels): denser for readability. */
  panel: { tint: 'rgba(22,22,30,0.74)', fallback: 'rgba(22,22,30,0.98)', blur: 36 },
  /** Accent glass: violet-tinted, used for the active capsule / primary CTA. */
  accent: { tint: 'rgba(121,85,233,0.34)', fallback: 'rgba(92,64,190,0.96)', blur: 22 },
} as const;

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

export const periodColors: Record<string, string> = {
  ancient: '#C4A574',
  turkic: '#7DD3FC',
  medieval: '#A78BFA',
  khanate: '#F0ABFC',
  empire: '#FCA5A5',
  soviet: '#FDBA74',
  independent: '#6EE7B7',
};
