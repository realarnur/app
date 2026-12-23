# Implementation status — TARIH 360

Last updated: 2026-12-10. Every status below was checked against the code and the QA runs described in [docs/TESTING.md](docs/TESTING.md).

Legend:
- **Done**: implemented and exercised (typecheck + tests and/or the browser QA).
- **Done · simulated**: works end-to-end with a local stand-in for a real service, and is labelled in the UI.
- **Done · not device-verified**: implemented, but its native-only code path could not be run here (no iOS/Android simulators were available, see below).
- **Not done**: missing.

## Phase plan used for this build

| # | Phase | Status |
|---|---|---|
| 1 | Project setup, architecture, typed data models, design tokens | Done |
| 2 | Liquid Glass design system, floating morphing tab bar, a11y modes | Done (web verified; native glass not device-verified) |
| 3 | Kazakh demo datasets and seed builder | Done |
| 4 | Splash, onboarding, auth (phone/SMS, Google), profile | Done · simulated |
| 5 | Student home, course, modules, lessons (5 sections), unlocking, time simulation | Done |
| 6 | Test engine (7 types), test modes, ҰБТ demo, results, review, mistakes | Done |
| 7 | Atlas, timeline, encyclopedia, search | Done |
| 8 | Schedule & waiting room, homework, ranking, streak, certificate, offline, favourites, messages, notifications, analytics, profile, settings | Done (messaging/notifications local) |
| 9 | Teacher and admin roles | Done |
| 10 | Tests, lint, web export, browser QA at several widths | Done (web only) |
| 11 | Documentation | Done |

## Requirements checklist

### Platform & stack
| Item | Status | Notes |
|---|---|---|
| Expo SDK 58, React Native 0.88, TypeScript (strict), Expo Router | Done | Routes in `src/app` |
| Zustand + AsyncStorage persistence | Done | 5 stores, versioned seed, migration = reseed |
| React Hook Form + Zod | Done | All create/edit forms (profile, homework, live lesson, question editor, users, content, broadcast, …) |
| Reanimated + Gesture Handler | Done | Tab capsule morph, sheets, map pinch/pan, pressable scale |
| Lucide icons | Done | |
| expo-glass-effect / expo-blur | Done · not device-verified | See [docs/LIQUID_GLASS.md](docs/LIQUID_GLASS.md) |
| Skia | Not used | Not needed: charts and maps are SVG |
| expo-video | Done | One bundled 30-second placeholder clip for every lesson (labelled «Демо бейне») |
| expo-haptics | Done · not device-verified | No-op on web |
| expo-notifications (local only) | Done · not device-verified | Not loaded on web (`notifications.web.ts`); the in-app notification centre is the fallback |
| expo-file-system (offline) | Done · not device-verified | Web uses AsyncStorage/localStorage; verified on web |
| expo-print / expo-sharing (PDF) | Done · not device-verified | Web prints from a hidden iframe (browser "Save as PDF") |
| SVG maps | Done | 6 schematic maps, 35 markers |

### Content (seed, `src/data/`)
**All real history content was removed on request**; the owner will supply it. What remains is only for exercising the app:

| Dataset | Present |
|---|---|
| Modules | 1 («Тас дәуірі», test topic) |
| Lessons | 2 short test lessons (`testContent.ts`), each with 5 sections |
| Questions / lesson tests | 6 questions (single, multiple, ordering, matching) in 2 lesson tests + 1 module test |
| Persons, events, states, maps | 0 (screens show empty states) |
| Demo video | Kept: one placeholder clip |
| Users, groups, live lessons, homework, messages | Kept as demo data; history-specific wording replaced with neutral «демо» texts (30 students, 3 teachers, 3 groups, 5 live lessons, 10 homework) |

### Features
| Feature | Status | Notes |
|---|---|---|
| Kazakh-only UI, one softly dark theme | Done | `userInterfaceStyle: dark`, `lang="kk"` on web |
| Floating pill tab bar with morphing capsule | Done | Capsule edges spring at different rates (stretch effect); reduce-motion uses timing |
| Bottom menu on every inner page | Done | Student and teacher pages outside the tabs show the role's menu with the parent tab highlighted; a tap closes the pages above and opens the tab. Hidden during a running test, in a chat thread and on edit forms |
| Removed on request | Done | Goal selection, placement test, flashcards and the AI assistant |
| Reduce Motion / Reduce Transparency | Done | System setting + in-app override; transparency off → solid surfaces |
| 3 roles, demo accounts, role switcher (labelled prototype-only) | Done · simulated | Client-side gates only (`RoleGate`, `Stack.Protected`) |
| Splash, onboarding, welcome, KZ phone login + simulated SMS, simulated Google, short profile | Done · simulated | Code shown on screen, labelled as demo |
| Course structure, lessons with 5 sections | Done (structure) | Verified with the 2 test lessons and fixture lessons in unit tests |
| Unlock rule: previous complete + test ≥ 80% + release date passed | Done | Locked text is exactly «Келесі сабақтың ашылуы үшін алдыңғы сабақты аяқтап, тесттен кемінде 80% жинаңыз.» (the number follows the lesson's threshold); unit- and browser-tested |
| Time simulation tool | Done | `/demo`; everything time-based reads `nowMs()` |
| Test engine: 7 question types | Done | single, multiple, context, image, map, matching, ordering |
| ҰБТ demo test (20 questions) | Done | Repeatedly labelled as a demo, not official |
| SVG map viewer + «Картадан тап» drill (no maps shipped) | Done | Pinch/pan/zoom, legend, marker sheet |
| Timeline & encyclopedia | Done | Period filter, bookmarks |
| Schedule (Asia/Almaty) + waiting room | Done | Waiting room opens 15 minutes before start; join opens `meetingUrl` or a demo notice |
| Homework | Done | Submit (demo attachment name), late confirmation, teacher grading, reminders |
| Ranking 50/30/20 | Done | Weights adjustable by the admin, auto-normalised |
| Streak | Done | 6-week calendar, daily goal ring, milestones |
| Certificate (demo PDF) | Done | Marked DEMO; number format `T360-DEMO-YYYY-XXXXXXX` |
| Offline downloads, favourites, unified search | Done | |
| Messages (local, labelled not real-time), notifications | Done · simulated | |
| Analytics from real data | Done | Student analytics come only from the stored attempts and activity log |
| Teacher dashboard (mobile + desktop) | Done | Other students' statistics are synthetic and labelled «Демо статистика» unless they have real attempts on this device |
| Admin dashboard (sidebar) + CRUD with confirmations | Done | |
| Reset demo data | Done | Rebuilds every store relative to "now" |

## Scoring rules (`src/domain/scoring.ts`)

- **single / context / image / map**: full points only for the correct option.
- **multiple**: full points only when the selected set equals the correct set.
- **matching**: partial credit, points split evenly per correct pair (2 of 4 pairs on a 2-point question gives 1 point).
- **ordering**: full points only for the exact order. The initial shuffle is never already correct.
- **Percent** = earned ÷ max, rounded. **Passed** = percent ≥ the passing score. For lesson tests the passing score is the lesson's own threshold, or the course default (80%) if it has none.
- **Timed tests** auto-submit at the deadline. Recorded duration is capped at the time limit.
- **ҰБТ projection** on analytics: percent × 20 points (demo scale).

## Ranking formula (`src/domain/ranking.ts`)

`total = round(1000 × (0.5·test + 0.3·completion + 0.2·consistency))`, where each component is normalised to 0..1:
- **test**: average test percent in the period.
- **completion**: completed lessons ÷ published lessons.
- **consistency**: active days ÷ days in the period.

Ties share a rank (1, 2, 2, 4).

## Known gaps and limitations

1. **No iOS or Android simulator, emulator or device was available** in the build environment (a Linux container without Xcode or an Android SDK). Native-only paths were written against the installed SDK 58 type definitions but **not run**: native Liquid Glass, BlurView, haptics, local notifications, file-system downloads, expo-print, the native video player.
2. **Expo documentation could not be fetched**: docs.expo.dev, exp.host and api.expo.dev are blocked by this environment's network policy. Expo APIs were checked against the installed packages' TypeScript declarations instead. `expo-doctor` passes 18 of 20 checks; the other two need network access.
3. The lesson video is one placeholder clip; real lessons need hosted video (see [docs/PRODUCTION.md](docs/PRODUCTION.md)).
4. Maps are **schematic**, not cartographically accurate. This is stated on the atlas screen.
5. Historical content was written for the demo and has not been reviewed by a subject expert.
6. Sign-in, roles, messaging and notifications are simulated. Nothing is real-time or multi-device: all data lives on one device or browser.
7. React Compiler lint rules: one deliberate exception (`player.playbackRate` assignment in `LessonVideo`, the expo-video API) is annotated inline.
