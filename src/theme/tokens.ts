/**
 * Centralised design tokens for TARIH 360: the only place where colours are defined.
 * «Терең көл» palette: deep blue-green surfaces (not black), a brighter turquoise panel for the next
 * step, sun gold for its button. Coral and green only carry meaning (mistakes, streak, success).
 * Minimal style: flat surfaces and hairline edges. One scheme for the whole app, see `scheme`.
 */
import { Platform } from 'react-native';
import type { CoverTheme, PersonKind } from '@/types/models';

/** Drives the status bar, native blur and native glass. Keep `userInterfaceStyle` in app.json equal. */
export const scheme: 'light' | 'dark' = 'dark';

const INK_RGB = '218,242,239';

/** Translucent text colour for hairlines, tracks and quiet fills on any surface. */
export function ink(opacity: number): string {
  return `rgba(${INK_RGB},${opacity})`;
}

export const colors = {
  bg: '#0E282C',
  bgSecondary: '#133337',
  surface: '#193E43',
  card: '#193E43',
  elevated: '#193E43',

  /** Turquoise: links, icons, chart marks, focus. */
  accent: '#6FD6CB',
  /** Text and icons on `soft.accent` surfaces. */
  accentStrong: '#CFF5EF',
  /** Solid fill of primary buttons and the floating action button; carries dark text. */
  accentFill: '#6FD6CB',
  /** Text and icons drawn on a solid accent fill. */
  onAccent: '#06231F',

  /** The one bright panel of a page: the next step, the exam, the predicted score. */
  hero: '#0E716E',
  onHero: '#FFFFFF',
  onHeroMuted: '#D2F1EC',
  heroTrack: 'rgba(255,255,255,0.22)',
  /** Sun gold: the main action on a hero panel. Always with dark text. */
  sun: '#FFC145',
  onSun: '#3A2600',
  flame: '#FF8A5C',

  text: '#EFF8F6',
  textSecondary: '#BCD4D2',
  /** ≥ 4.5:1 on the page background and on cards. */
  textMuted: '#9FBDBA',

  border: '#33605F',
  glassBorder: ink(0.1),
  glassHighlight: ink(0.16),

  success: '#A3E27F',
  error: '#FFA596',
  warning: '#FFCF70',
  /** Deep fills that carry white text. */
  successFill: '#2F7A36',
  errorFill: '#C2443A',
  onSolid: '#FFFFFF',

  /** Lakes and seas on the schematic maps. */
  water: '#0F4B63',
  waterEdge: '#3F8FA8',

  overlay: 'rgba(3,14,16,0.6)',
  videoBackdrop: '#000000',
  /** Uploaded slides are drawn on white, as in PowerPoint and PDF readers. */
  paper: '#FFFFFF',
  coverShade: 'rgba(8,24,28,0.35)',
} as const;

/** Quiet tinted fills behind text or an icon of the matching colour. */
export const soft = {
  accent: '#1B5353',
  sun: '#454834',
  coral: '#4F3F3F',
  success: '#2B5538',
  error: '#4F3F3F',
  warning: '#454834',
} as const;

/** RGB triplets of the accent colours, for translucent tints. */
const accentRgb = {
  accent: '111,214,203',
  accentStrong: '207,245,239',
} as const;

/** Translucent accent colour, e.g. `alpha('accent', 0.2)` → `rgba(111,214,203,0.2)`. */
export function alpha(key: keyof typeof accentRgb, opacity: number): string {
  return `rgba(${accentRgb[key]},${opacity})`;
}

/** One colour family per section of the app, so pages of different sections never look the same. */
export interface SectionTone {
  bg: string;
  card: string;
  accent: string;
  /** Text and icons on `soft`. */
  accentStrong: string;
  /** Text and icons on a solid `accent` fill. */
  onAccent: string;
  /** Quiet fill: the active capsule, highlighted cards. */
  soft: string;
  hero: string;
  onHeroMuted: string;
}

export const sectionTones = {
  /** Басты бет; sign-in, profile and the admin's pages too. */
  home: { bg: colors.bg, card: colors.card, accent: colors.accent, accentStrong: colors.accentStrong, onAccent: colors.onAccent, soft: soft.accent, hero: colors.hero, onHeroMuted: colors.onHeroMuted },
  /** Курс, the lesson's video. */
  course: { bg: '#101D35', card: '#1B2C4C', accent: '#8DBBFF', accentStrong: '#DCE9FF', onAccent: '#0A1A33', soft: '#27426F', hero: '#2B5BA8', onHeroMuted: '#DCE8FB' },
  /** Everything about tests. */
  tests: { bg: '#251B0C', card: '#392B16', accent: '#FFCB5C', accentStrong: '#FFEBC0', onAccent: '#2E1F00', soft: '#58421B', hero: '#7D540F', onHeroMuted: '#FBE8C4' },
  /** Нәтиже, the lesson's summary. */
  results: { bg: '#15240F', card: '#22381B', accent: '#ABDF7B', accentStrong: '#E2F6CF', onAccent: '#152A05', soft: '#365626', hero: '#3E7424', onHeroMuted: '#E0F2D3' },
  /** The lesson's slides. */
  slides: { bg: '#2A131B', card: '#40212C', accent: '#FFA3B8', accentStrong: '#FFE1E8', onAccent: '#3A0A18', soft: '#653244', hero: '#96395A', onHeroMuted: '#FBDFE7' },
} as const satisfies Record<string, SectionTone>;

export type ToneName = keyof typeof sectionTones;

/** A `#RRGGBB` token with opacity. */
export function fade(hex: string, opacity: number): string {
  return `rgba(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',')},${opacity})`;
}

/**
 * Buttons that start something, the most important ones on a page: a lighter rim and a halo set
 * them apart from every other button. Gold starts a lesson, coral starts a test.
 */
export const startButtons = {
  sun: { fill: colors.sun, rim: '#FFE7AE', halo: '0px 0px 0px 4px rgba(255,193,69,0.24)', on: colors.onSun },
  exam: { fill: '#FF9468', rim: '#FFD3BF', halo: '0px 0px 0px 4px rgba(255,148,104,0.26)', on: '#381204' },
} as const;

export const shadows = {
  floating: '0px 8px 24px rgba(3,14,16,0.35)',
} as const;

/** Adaptive glass tints: different materials use different opacities on purpose. */
export const glass = {
  /** Floating chrome (tab bar, toolbars): most translucent. `GlassView` tints it with the section's card colour. */
  chrome: { tint: 'rgba(25,62,67,0.88)', fallback: '#193E43', layered: '#193E43', blur: 28 },
  /** Interactive controls (buttons, segmented). */
  control: { tint: ink(0.08), fallback: '#244C50', layered: ink(0.1), blur: 20 },
  /** Panels (sheets, modals): denser for readability. */
  panel: { tint: 'rgba(25,62,67,0.96)', fallback: '#193E43', layered: '#193E43', blur: 36 },
  /** Accent glass: a tinted surface with pale text, used for the active capsule and highlights. */
  accent: { tint: soft.accent, fallback: soft.accent, layered: soft.accent, blur: 22 },
} as const;

/** Avatar colours offered to new accounts and in the admin's user editor. */
export const avatarColors = ['#4FB3E0', '#E9A23B', '#FF8A5C', '#5CC08A', '#8FA8F0', '#E98BB0', '#C9B36A'] as const;

/** Avatars saved with an earlier lilac palette are shown in the current one; stored data is untouched. */
const legacyAvatar: Record<string, string> = { '#B3A8D9': '#4FB3E0', '#CEC6EA': '#8FA8F0', '#E9E5F6': '#E9A23B' };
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

/** Light enough to be read as text on cards (≥ 4.5:1). */
export const periodColors: Record<string, string> = {
  ancient: '#E3C27A',
  turkic: '#6FD6CB',
  medieval: '#A9BDF7',
  khanate: '#F0A8D2',
  empire: '#FFA596',
  soviet: '#FFB482',
  independent: '#A3E27F',
};

export const personColors: Record<PersonKind, string> = {
  khan: '#6FD6CB',
  ruler: '#F0A8D2',
  batyr: '#FFA596',
  biy: '#E3C27A',
  political: '#A9BDF7',
  scientist: '#A3E27F',
  poet: '#F5A3BE',
  hero: '#FFB482',
};

/** Module covers stay deep and saturated: [gradient start, gradient end, motif]. White text sits on them. */
export const coverColors: Record<CoverTheme, [string, string, string]> = {
  stone: ['#3B3226', '#1A1714', '#C4A574'],
  bronze: ['#4A3020', '#1C1410', '#D49A6A'],
  saka: ['#4D3A12', '#18130A', '#E8C76A'],
  turkic: ['#123548', '#0B141C', '#7DD3FC'],
  silk: ['#3E2A4E', '#140F1C', '#E9B8F5'],
  mongol: ['#3A2430', '#150E12', '#F0A6B8'],
  khanate: ['#0E716E', '#08191C', '#D2F1EC'],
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

/** Printed lesson notes and the certificate (HTML → PDF): always dark ink on white paper. */
export const print = {
  text: '#12282B',
  heading: '#0B5553',
  accent: '#0E716E',
  muted: '#4E6664',
  line: '#CFDEDC',
  fact: '#E0F3F0',
} as const;
