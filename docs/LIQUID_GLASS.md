# Liquid Glass design system

TARIH 360 follows the visual language of Apple's iOS 26 Liquid Glass: translucent, light-bending controls that float above content. It is applied to a **light-only** palette, «Көк пен күн» (2026-12-23, replaces Dusk Lilac): white surfaces on a cool pale base, deep turquoise as the main colour, sun gold for the one thing to do next, coral and green only for meaning.

This is an *interpretation* of that language. It does not copy Apple assets, and on platforms without native glass it degrades gracefully.

Source of truth: `src/theme/tokens.ts`, `src/components/glass/*`, `src/theme/a11y.ts`.

## Tokens

### Colour
| Token | Value | Use |
|---|---|---|
| `bg` / `bgSecondary` | `#F3F7F8` / `#E8F0F2` | Page background, map background |
| `surface` / `card` / `elevated` | `#FFFFFF` | Cards, fields, charts |
| `accent`, `accentFill` / `onAccent` | `#0B7285` / `#FFFFFF` | Links, icons, chart marks; solid buttons with white text |
| `accentStrong` | `#084C59` | Text and icons on pale turquoise |
| `hero` / `onHero` / `onHeroMuted` | `#0A4F5D` / `#FFFFFF` / `#BFE0E5` | `HeroCard`: at most one per screen |
| `sun` / `onSun` | `#FFC145` / `#3A2600` | The button on a hero panel, always with dark text |
| `text` / `textSecondary` / `textMuted` | `#12262B` / `#475E65` / `#5C7077` | Text hierarchy |
| `success` / `error` / `warning` | `#0B7A4B` / `#C2362B` / `#8F5600` | Status (always paired with an icon or a label) |
| `soft.*` | pale tints | Fill behind text or an icon of the matching strong colour (`Chip`, `IconTile`) |
| `ink(opacity)` | translucent dark | Hairlines, tracks, quiet fills |

### Glass materials
See `glass` in tokens: `chrome` (tab bar, headers), `control` (segmented controls, search), `panel` (sheets, dialogs) and `accent` (pale turquoise with dark text: active capsule, highlights). Each has a tint, an opaque fallback and an Android layer.

Every colour of the app is defined in `tokens.ts`, including module covers, period and person colours, avatars and the PDF styles; components never contain raw hex or `rgba(...)`. Outside it the palette only appears in `app.json`, and the demo users' saved avatar colours in `src/data` (old lilac ones are shown in the new palette by `avatarTint`, without touching stored data).

Contrast (WCAG): `textMuted` on `bg` 4.8:1, `accent` on `bg` 5.2:1, white on `accent` 5.6:1, `onSun` on `sun` 8.9:1, `onHeroMuted` on `hero` 6.6:1, `accentStrong` / `success` / `error` / `warning` on their soft tints 8.1 / 4.7 / 4.5 / 5.3:1.

### Minimal style
- Pages sit on a **flat** pale backdrop (`AmbientBackground` no longer draws light pools).
- Surfaces are flat: no specular sheen (`GlassView` `highlight` defaults to `false`), no top gradient on cards, hairline edges at 10 % ink.
- Buttons and the floating action button are **flat fills** (no gradient, glow or edge): the primary one is turquoise with white text. Secondary buttons are a 7 % ink pill.
- Student lists use `RowGroup` with a coloured `IconTile`; other list rows show a bare 20 pt line icon; stat tiles show the number with a small icon beside the label; section headers are muted semibold labels; notices are a faint panel with the colour only on warnings, errors and successes; chips have no border; progress bars and rings are a single flat colour.

### Type, spacing, radius, motion
- **Type scale:** hero 34/40, title 28/34, h2, h3, body 16/24, **reading 17/28** (long-form theory), callout 15/21, caption 13/18, micro 11/14. The font is the platform system font (SF Pro on iOS).
- **Spacing:** 2, 4, 8, 12, 16, 20, 24, 32, 48.
- **Radius:** 8, 12, 16, 22, 28, and pill.
- **Motion:** springs `spring` (18/220), `springSoft` (22/160), `springSnappy` (16/320); durations 160 / 260 / 520 ms. See **Motion** below for transitions.
- **Touch targets:** at least 44 pt (`touch.min`).
- **Layout:** reading width 720, wide 1180, tablet breakpoint 768, desktop breakpoint 1024, admin sidebar 260.

## Rendering strategy per platform

`GlassView` is the only material primitive, and every glass component uses it. The mode is chosen once per platform:

| Platform | Mode | Implementation |
|---|---|---|
| iOS 26+ (Liquid Glass API available) | `native` | `GlassView` from **expo-glass-effect** (interactive variant on touchable controls) |
| iOS < 26 | `blur` | **expo-blur** `BlurView` (`systemChromeMaterialLight`) + material tint + edge (specular gradient only where `highlight` is set) |
| Web (backdrop-filter supported) | `backdrop` | CSS `backdrop-filter: blur() saturate()` + tint + edge |
| Web (no backdrop-filter) | `solid` | Opaque fallback colour |
| Android | `layered` | Translucent tint layers + edge, **no real-time blur** (keeps scrolling smooth on mid-range devices) |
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
| `GlassTabBar` (`TabBarView`) | Floating pill tab bar with a **morphing capsule**: the leading edge springs faster than the trailing edge, so the capsule stretches towards the new tab and contracts. The newly selected icon dips and springs back and lifts a point; the label brightens. Drawn once for the whole app by `GlobalTabBar`. Reduce Motion switches it to a short timing animation |
| `GlassBottomSheet` | Drag-to-dismiss sheet (Pan gesture), backdrop, optional footer; 560 px wide from the tablet breakpoint |
| `GlassModal` | Centred modal panel |
| `GlassHeader` | Translucent navigation header |
| `GlassFloatingActionButton` | Flat accent FAB that pops in; extended (icon + label) variant; can sit above the tab bar |
| `ProgressBar` / `ProgressRing` | Flat progress indicators (SVG ring) that fill from zero when they appear |

## Motion

| Where | What moves | Code |
|---|---|---|
| Opening a page | The new page fades in while sliding 28 pt from the right; the page underneath dims and recedes slightly. A running test rises from the bottom instead; switching area (sign-in, role homes, onboarding) cross-fades with a slight zoom. Going back reverses it. | `components/navigation/AppStack.tsx` (native stack on iOS/Android) and `AppStack.web.tsx` (JavaScript stack on the web, where the native stack has no transitions) |
| Switching tabs | The old tab fades out drifting 14 pt away, then the new one fades in from its side of the bar. The other tabs are rendered in the background, one at a time, shortly after the first screen appears, so a switch never waits for a page to be built | `components/navigation/tabTransitions.ts`, `usePreloadTabs.ts` |
| Bottom menu | One bar above every student and teacher page, so pages move underneath it while it stays still; the capsule glides to the new tab; on a running test, chat or edit form the bar slides down out of the way | `components/navigation/GlobalTabBar.tsx` |
| Page content | Blocks rise in one after another (25 pt, 35 ms apart, at most 6 steps) the first time a page opens; content that appears later fades in | `Screen` + `components/ui/enter.ts` |
| Numbers | Stat tiles count up to their value (whole numbers only) | `components/ui/CountUp.tsx` |
| Lists you edit | Removed notifications, saved items, downloads and mistakes fade out and the rest glide up | `components/ui/MotionItem.tsx` |
| Test questions | The next question slides in from the right, the previous one from the left; a picked answer letter pops | `app/quiz/index.tsx`, `QuestionView` |
| Touch and pointer | Every tappable surface squishes slightly while pressed and dims a little under a mouse pointer; on the web colour changes on buttons, tabs, checkboxes and fields ease over 180 ms | `PressableScale`, `theme/webMotion.ts` |
| Sheets, dialogs, toasts | Sheets spring up and can be dragged down; toasts drop in from the top | existing glass components |

Cards on the web are transparent: if a page takes a moment to render, the previous page stays visible (dimmed) instead of a blank screen; every page draws its own opaque backdrop.

## Readability rules

- **Long text never sits directly on glass.** Theory, summaries, chat bubbles and editors use `GlassCard variant="solid"` or the `panel` material.
- Text uses only the text tokens. Accent and status colours are used for marks and icons, not for paragraphs.
- Charts (`components/charts`): thin columns and 2 px lines, recessive grids, one axis, direct labels only where useful. Each chart has a **table view** (`ChartCard table={…}`) and an `accessibilityLabel`.

## Accessibility

- **Reduce Motion** (system or in-app override in Баптаулар → Қолжетімділік): page and tab transitions become a 120 ms cross-fade, springs become short timings, the tab-bar stretch, icon pop, content stagger, count-up and list animations are skipped, and web colour transitions are off.
- **Reduce Transparency** (system or override): every glass surface becomes solid.
- Every icon-only control has an `accessibilityLabel`. Toggles, tabs and segmented controls expose roles and states. Status always shows an icon and text.
- Lesson reading text can be resized from the theory view (Мәтін өлшемі −/+).
