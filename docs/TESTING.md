# Testing: results and limitations

Run on 2026-12-10 in a Linux container with Node 22.

## Summary

| Check | Command | Result |
|---|---|---|
| TypeScript | `npx tsc --noEmit` | ✅ 0 errors |
| Lint | `npx expo lint` (eslint-config-expo, includes the React Compiler rules) | ✅ 0 errors, 0 warnings |
| Unit + integration tests | `npx jest` | ✅ 41/41 tests, 6 suites |
| Web export | `npx expo export -p web` | ✅ builds (async route chunks) |
| Browser QA | Playwright + Chromium against the static export | ✅ 0 console errors and 0 warnings across all flows below |
| `expo-doctor` | `npx expo-doctor` | ⚠️ 18/20 checks pass; the other 2 need network hosts that are blocked here (exp.host, reactnative.directory) |
| iOS simulator / Android emulator | — | ❌ **Not available** (see Limitations) |

## Automated tests

| Suite | Tests | Covers |
|---|---|---|
| `src/data/__tests__/seed.test.ts` | 3 | Minimal test content (1 module, 2 lessons, 6 questions, 2 flashcards), no persons/events/states/maps, demo users and groups, unique ids, referential integrity, unique ids, referential integrity |
| `src/domain/__tests__/scoring.test.ts` | 9 | All question types, matching partial credit, exact-set multiple choice, ordering, topic breakdown, deterministic shuffling, ordering never pre-solved, passing score, deadline-capped duration, ҰБТ projection |
| `src/domain/__tests__/unlocking.test.ts` | 9 | Course order, first lesson open, **exact locked message**, < 80% stays locked, unlock after passing, teacher release date (scheduled → available), per-lesson threshold, relaxed rules, unpublished lessons, module completion / lock |
| `src/domain/__tests__/learning.test.ts` | 13 | Asia/Almaty conversions and day maths, streak (current, kept alive yesterday, longest, week flags), Leitner SRS (promotion, demotion, due, decks), ranking 50/30/20 with normalisation and tied ranks, KZ phone format/validation/E.164/masking, certificate eligibility and number, homework state, live-lesson phases (waiting room at −15 min) |
| `src/domain/__tests__/search.test.ts` | 5 | Normalisation, Kazakh search across categories, category filter, relevance order, valid routes, local AI Q&A with sources and "not confident" fallback |
| `src/store/__tests__/flow.test.ts` | 2 | Real stores + scoring + unlocking: a 60% attempt keeps lesson 2 locked and records mistakes; passing unlocks it; reset clears progress |

## Browser QA (web export, headless Chromium)

The QA scripts serve the static export, sign in through the real UI (onboarding → welcome → demo card), visit routes, take screenshots, and fail on any console error, warning or page error.

| Flow | Viewport | Screens |
|---|---|---|
| Student | 390×844 | home, course, module, lesson (video, theory), locked lesson, tests hub, analytics, profile, atlas, flashcards + study, timeline, encyclopedia, schedule, live waiting room, homework, ranking, streak, certificate, AI, search, messages, chat, notifications, settings, demo panel, history, downloads, favourites (30 screens) |
| Student | 768×1024 and 1440×900 | home, course, lesson, analytics, atlas, ranking, AI, chat |
| Teacher | 390×844 and 1440×900 | dashboard, groups, group, work, schedule, more, homework grading, homework editor, live-lesson editor, test builder, lessons, announce, question editor, student profile |
| Admin | 1440×900 and 390×844 | dashboard, users, user editor, groups, course, lesson editor, question bank, question editor, tests, content, schedule, broadcast, analytics, settings |
| End-to-end lesson test | 390×844 | open in-progress lesson → «Тестті бастау» → answer → unanswered warning → submit → result (score, 80% threshold, «Қатемен жұмыс»); attempt persisted |
| Interactions (Reduce Motion emulated) | 390×844 | flashcard flip + «Білемін», atlas marker sheet, AI Q&A with sources, homework submission persisted |
| Auth and role gating | 390×844 | signed-out deep links `/history`, `/admin/users`, `/lesson/l01a` → onboarding/welcome; student → `/admin/users` redirected to `/home`; demo-panel role switch → `/teacher`, `/admin`; sign-out → `/welcome` |

### Problems the QA found and fixed

- On web the lesson video kept its native 960×540 size and overflowed its frame. It now has an explicit 100% width and height.
- The demo seed was not written to storage until the first change, so every reload rebuilt it and teacher release dates kept moving. It is now persisted after the first hydration.
- Signed-out users could open deep links to signed-in screens. Those screens are now wrapped in `Stack.Protected`.
- expo-notifications logged a push-token warning on every web page. A web-specific service file no longer loads it.
- Layout fixes:
  - The extended FAB wrapped its label on web.
  - The responsive `Grid` left empty columns, which squeezed the teacher desktop dashboard.
  - Segmented-control labels were truncated at 390 px.
  - The locked-lesson button overflowed.
  - The demo time card overflowed.
  - Admin module rows wrapped badly on phones.
  - The streak calendar was mislabelled: it showed six weeks under one month name.
- Lint fixes (React Compiler rules):
  - setState is no longer called synchronously inside effects.
  - Reanimated shared values use `get()`/`set()`.
  - Forms use `useWatch` instead of `watch()`.
  - Chat no longer mutates values during render.

## Limitations

- **No iOS or Android simulators, emulators or devices.** The build environment is a Linux container with no Xcode (which needs macOS) and no Android SDK or emulator. So:
  - native Liquid Glass (`expo-glass-effect`), BlurView, haptics, local notifications, file-system downloads, expo-print and the native video player were **not run**;
  - gesture feel (sheet drag, flashcard swipe, map pinch) was checked only with mouse input on web.

  [PLATFORM_COMPATIBILITY.md](PLATFORM_COMPATIBILITY.md) has a device checklist.
- **Expo documentation was unreachable** because of the network policy, so API usage was checked against the installed SDK 58 type declarations.
- The web QA uses Chromium only. Safari and Firefox were not tested. Safari's `-webkit-backdrop-filter` is supported in code but was not checked.
- Screen readers (VoiceOver/TalkBack) were not tested. Labels, roles and states are in place in code.
- There are no snapshot or component-render tests. UI was verified visually through screenshots.

## How to reproduce

```bash
npm install
npx tsc --noEmit && npx expo lint && npx jest
npx expo export -p web --output-dir dist
# serve dist/ with any static server that falls back to index.html, then open http://localhost:<port>
```
