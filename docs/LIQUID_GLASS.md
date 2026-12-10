# Liquid Glass design system

TARIH 360 follows the visual language of Apple's iOS 26 Liquid Glass: translucent, light-bending controls that float above content. It is applied to a **Graphite, dark-only** palette: near-black surfaces, neutral greys and one muted steel-blue accent (chosen by the owner on 2026-12-10 over the earlier violet, sky-blue, copper and gold options).

This is an *interpretation* of that language. It does not copy Apple assets, and on platforms without native glass it degrades gracefully.

Source of truth: `src/theme/tokens.ts`, `src/components/glass/*`, `src/theme/a11y.ts`.

## Tokens

### Colour
| Token | Value | Use |
|---|---|---|
| `bg` | `#0A0A0B` | App background |
| `bgSecondary` | `#111113` | Secondary background, navigation chrome |
| `surface` | `#17171A` | Grouped surfaces |
| `card` | `#1D1D21` | Solid cards |
| `elevated` | `#232328` | Raised solid surfaces |
| `accent` | `#7C8DA6` | Primary accent: active tab capsule, CTAs |
| `accentLight` | `#A9B7CC` | Icons, links, focus, chart marks |
| `accentPale` | `#D3DBE7` | Accent text on tinted chips |
| `accentDeep` | `#4A5870` | Deep accent (gradients) |
| `text` / `textSecondary` / `textMuted` | `#F5F5F7` / `#A1A1AA` / `#71717A` | Text hierarchy |
| `border` | `#34343A` | Hairlines on solid surfaces |
| `glassBorder` | `rgba(255,255,255,0.12)` | Luminous glass edge |
| `glassSurface` | `rgba(255,255,255,0.06)` | Glass fill |
| `glassHighlight` | `rgba(255,255,255,0.18)` | Specular top highlight |
| `success` / `error` / `warning` | `#34D399` / `#F87171` / `#FBBF24` | Status (always paired with an icon and a label, never colour alone) |

### Glass materials (`glass` in tokens)
| Material | Tint | Fallback (opaque) | Blur | Used for |
|---|---|---|---|---|
| `chrome` | `rgba(28,28,31,0.52)` | `rgba(24,24,27,0.94)` | 28 | Tab bar, headers, toolbars |
| `control` | `rgba(255,255,255,0.07)` | `rgba(38,38,43,0.96)` | 20 | Buttons, segmented controls, search |
| `panel` | `rgba(22,22,25,0.74)` | `rgba(22,22,25,0.98)` | 36 | Sheets, modals |
| `accent` | `alpha('accent', 0.34)` | `alpha('accentFallback', 0.96)` | 22 | Active capsule, primary FAB |

Translucent accent tints are never written as raw `rgba(...)` in screens: use `alpha('accent' | 'accentLight' | 'accentPale' | 'accentFallback', opacity)` from `theme/tokens`. To change the accent, edit the hex values and `accentRgb` in `tokens.ts`, plus the primary button gradient in `GlassButton.tsx`.

Contrast (WCAG): `accentLight` on `bg` 9.7:1, `accentPale` on `card` 12:1, white text on the primary button gradient 4.0–6.6:1.

### Type, spacing, radius, motion
- **Type scale:** hero 34/40, title 28/34, h2, h3, body 16/24, **reading 17/28** (long-form theory), callout 15/21, caption 13/18, micro 11/14. The font is the platform system font (SF Pro on iOS).
- **Spacing:** 2, 4, 8, 12, 16, 20, 24, 32, 48.
- **Radius:** 8, 12, 16, 22, 28, and pill.
- **Motion:** springs `spring` (18/220), `springSoft` (22/160), `springSnappy` (16/320); durations 160 / 260 / 520 ms.
- **Touch targets:** at least 44 pt (`touch.min`).
- **Layout:** reading width 720, wide 1180, tablet breakpoint 768, desktop breakpoint 1024, admin sidebar 260.

## Rendering strategy per platform

`GlassView` is the only material primitive, and every glass component uses it. The mode is chosen once per platform:

| Platform | Mode | Implementation |
|---|---|---|
| iOS 26+ (Liquid Glass API available) | `native` | `GlassView` from **expo-glass-effect** (interactive variant on touchable controls) |
| iOS < 26 | `blur` | **expo-blur** `BlurView` (`systemChromeMaterialDark`) + material tint + specular gradient + luminous edge |
| Web (backdrop-filter supported) | `backdrop` | CSS `backdrop-filter: blur() saturate()` + tint + highlight + edge |
| Web (no backdrop-filter) | `solid` | Opaque fallback colour |
| Android | `layered` | Translucent tint layers + highlight + edge, **no real-time blur** (keeps scrolling smooth on mid-range devices) |
| Any platform with Reduce Transparency | `solid` | Opaque surfaces everywhere |

Layering detail (web): the glass container has `zIndex: 0` and its background layers sit at `zIndex: -1`. This keeps SVG icons and text above the blur.

## Components (`src/components/glass`)

| Component | Notes |
|---|---|
| `GlassView` | Material primitive (above) |
| `GlassCard` | Variants: `translucent`, `glass`, `solid`, `accent`; optional `onPress` with pressable scale |
| `GlassButton` | Variants: `primary`, `secondary`, `ghost`, `danger`, `success`; sizes; loading and disabled states |
| `GlassIconButton` | Circular control with label (a11y), badge and active state |
| `GlassSegmentedControl` | Sliding glass thumb; equal segments or scrollable |
| `GlassSearchBar` | Search field with clear button |
| `GlassTabBar` | Floating pill tab bar with a **morphing capsule**: the leading edge springs faster than the trailing edge, so the capsule stretches towards the new tab and contracts. Reduce Motion switches it to a short timing animation |
| `GlassBottomSheet` | Drag-to-dismiss sheet (Pan gesture), backdrop, optional footer; 560 px wide from the tablet breakpoint |
| `GlassModal` | Centred modal panel |
| `GlassHeader` | Translucent navigation header |
| `GlassFloatingActionButton` | Accent glass FAB; extended (icon + label) variant; can sit above the tab bar |
| `ProgressBar` / `ProgressRing` | Progress indicators (SVG ring) |

## Readability rules

- **Long text never sits directly on glass.** Theory, summaries, chat bubbles and editors use `GlassCard variant="solid"` or the `panel` material.
- Text uses only the text tokens. Accent and status colours are used for marks and icons, not for paragraphs.
- Charts (`components/charts`): thin columns and 2 px lines, recessive grids, one axis, direct labels only where useful. Each chart has a **table view** (`ChartCard table={…}`) and an `accessibilityLabel`.

## Accessibility

- **Reduce Motion** (system or in-app override in Баптаулар → Қолжетімділік): springs become short timings, the tab-bar stretch and decorative loops are disabled, and layout animations are skipped.
- **Reduce Transparency** (system or override): every glass surface becomes solid.
- Every icon-only control has an `accessibilityLabel`. Toggles, tabs and segmented controls expose roles and states. Status always shows an icon and text.
- Lesson reading text can be resized from the theory view (Мәтін өлшемі −/+).
