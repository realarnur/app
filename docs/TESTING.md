# Testing: results and limitations

Run on 2026-12-10 in a Linux container with Node 22.

## Summary

| Check | Command | Result |
|---|---|---|
| TypeScript | `npx tsc --noEmit` | ✅ 0 errors |
| Lint | `npx expo lint` (eslint-config-expo, includes the React Compiler rules) | ✅ 0 errors, 0 warnings |
| Unit + integration tests | `npx jest` | ✅ 76/76 tests, 11 suites |
| Web export | `npx expo export -p web` | ✅ builds (async route chunks) |
| Browser QA | Playwright + Chromium against the static export **and** the `npx expo start --web` dev server | ✅ 0 console errors and 0 warnings across all flows below |
| Fresh clone | `git clone` → `npm ci` → tsc, lint, jest | ✅ same results as the working copy |
| `expo-doctor` | `npx expo-doctor` | ⚠️ 18/20 checks pass; the other 2 need network hosts that are blocked here (exp.host, reactnative.directory) |
| iOS simulator / Android emulator | — | ❌ **Not available** (see Limitations) |

## Automated tests

| Suite | Tests | Covers |
|---|---|---|
| `src/data/__tests__/seed.test.ts` | 7 | Minimal test content (1 module, 2 lessons, 6 questions), no persons/events/states/maps, demo users and groups, unique ids, referential integrity |
| `src/domain/__tests__/scoring.test.ts` | 9 | All question types, matching partial credit, exact-set multiple choice, ordering, topic breakdown, deterministic shuffling, ordering never pre-solved, passing score, deadline-capped duration, ҰБТ projection |
| `src/domain/__tests__/unlocking.test.ts` | 9 | Course order, first lesson open, **exact locked message**, < 80% stays locked, unlock after passing, teacher release date (scheduled → available), per-lesson threshold, relaxed rules, unpublished lessons, module completion / lock |
| `src/domain/__tests__/learning.test.ts` | 11 | Asia/Almaty conversions and day maths, streak (current, kept alive yesterday, longest, week flags), ranking 50/30/20 with normalisation and tied ranks, KZ phone format/validation/E.164/masking, certificate eligibility and number, homework state, live-lesson phases (waiting room at −15 min) |
| `src/domain/__tests__/search.test.ts` | 4 | Normalisation, Kazakh search across categories, category filter, relevance order, valid routes |
| `src/store/__tests__/flow.test.ts` | 2 | Real stores + scoring + unlocking: a 60% attempt keeps lesson 2 locked and records mistakes; passing unlocks it; reset clears progress |
| `src/domain/__tests__/phone.test.ts` | 8 | KZ phone typing, backspace over the formatting, pasted numbers |
| `src/domain/__tests__/sync.test.ts` | 10 | Group chats follow their groups, notification topics, questions of deleted items, reminders due inside the app |
| `src/store/__tests__/sync.test.ts` | 10 | Real stores: groups and chats, deleting and moving lessons and modules, module exams, study minutes, demo reset |
| `src/components/navigation/__tests__/roleTabs.test.ts` | 4 | The bottom menu hides on exactly the pages that pass `nav={false}` (every route file is scanned) and on the sign-in pages; the right tab is highlighted for tabs and inner pages |

## Browser QA (headless Chromium)

The QA scripts sign in through the real UI (onboarding → welcome → demo card), visit routes, take screenshots, and fail on any console error, warning or page error. They run against both the static export and the dev server: development mode prints React warnings (invalid HTML nesting, keys, unknown DOM props) that the production build hides. Every page is also scanned for a button inside a button and for horizontal overflow.

| Flow | Viewport | Screens |
|---|---|---|
| Student | 390×844 and 1280×900 | home, course, module, lesson (open and locked), homework list and item, schedule, live waiting room, settings, streak, ranking, history, mistakes, notifications, messages, chat, encyclopedia, atlas, timeline, favourites, downloads, certificate, search, demo panel, profile editor, tests hub, analytics, profile, missing result/review (31 screens) |
| Teacher | 390×844 and 1280×900 | dashboard, groups, group, work, schedule, more, homework grading, homework editor, live-lesson editor, test builder, lessons, announce, question editor, student profile |
| Admin | 1280×900 and 390×844 | dashboard, users, user editor, groups, course, lesson editor, question bank, question editor, tests, content, schedule, broadcast, analytics, settings |
| End-to-end lesson test | 390×844 | open in-progress lesson → «Тестті бастау» → answer → unanswered warning → submit → result (score, 80% threshold, «Қатемен жұмыс»); attempt persisted |
| Student actions | 390×844 | real lesson test → result; demo «complete next lesson» unlocks lesson 2; «complete course + ҰБТ» → certificate issued → PDF; daily, ҰБТ, mixed, topic and mistakes tests with the 6-question bank; answer review; homework submit; search; chat; profile edit; +1 day time shift; demo reset |
| Teacher actions | 390×844 | create homework (and validation error), grade a submission, create a live lesson, build and save a test, announcement, new question, remove and re-add a group student, `/admin` blocked |
| Admin actions | 1280×900 | create and delete a user (self-delete refused), edit a question (correct answer kept), create a matching question, delete a question, create and delete a lesson, create and delete a group, change the default pass mark, broadcast, demo reset restores content |
| Phone sign-up | 390×844 | phone → demo code → profile → home; new student saved |
| Bottom menu | 390×844 and 1280×900 | the menu shows on inner pages with the parent tab highlighted (lesson → Оқу, settings → Профиль, history → Оқу, teacher group → Топтар); a tab opens from a lesson, from settings, from a two-page-deep homework item and after a deep link (`/streak`, `/ranking`); a running test has no menu; teacher group → «Басты бет», teacher settings → «Кесте» |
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
- Found by the dev-server and action checks (December 10):
  - The question editor could never save a single- or multiple-choice question, and editing one showed no correct answer. `useFieldArray` replaced each option's id with its own key, so the marked answer matched no option. Fixed with `keyName: 'key'`.
  - Buttons nested inside buttons (invalid HTML, confusing for screen readers) on the live-lesson card, notifications, question bank, test builder, timeline, home, analytics and every list row with a trailing button. The row's press area and its trailing button are now siblings.
  - The lesson picker's clear «×» passed touch handlers to an SVG («Unknown event handler» on web). It is now a real button.
  - After a page refresh or an opened link, «Save» did nothing on 15 forms because there was no history to go back to. They now fall back to the parent screen.
  - The tests tab promised «10/20/15 сұрақ» while the bank has 6; it now shows the real count.
  - The two test lessons shared the term id `t1`.
  - A chart style tripped Reanimated's dev-time `.value` check.
  - The admin tests list showed a blank area for an empty category.
  - «Энциклопедия» broke as «Энциклопеди / я» on phones.
  - Expo 58 rewrites `tsconfig.json` on first start; the rewritten file is committed so a fresh clone stays clean.
- Restructure (December 10, on request):
  - Removed goal selection, the placement test, flashcards and the AI assistant (screens, stores, data, services and their tests). Sign-up now goes profile → home. Stored sessions from older builds are migrated (session store version 2).
  - Every student and teacher inner page shows the role's bottom menu, so «Басты бет» is one tap away.
  - The course tab lists lessons directly under each module (one tap to a lesson instead of two); atlas, timeline and encyclopedia moved under «Материалдар» there.
  - Graphite palette (chosen by the owner from four rendered options): every accent value now comes from `theme/tokens` (`colors.accent*` and `alpha()`), the demo lesson video was re-rendered in the new colours, and the demo seed version is 5 so stored data is rebuilt once. Re-checked after the change: tsc, lint, 39 jest tests, all route sweeps and action flows with 0 console errors.
  - Minimal screens: home keeps only the next lesson, streak and today's minutes, the next live lesson and open homework; tests and profile are single lists; analytics keeps three charts and links to ranking and streak; page subtitles and duplicate buttons were removed; the teacher dashboard lost its two charts (they remain on the group page).
- Motion and minimal style (December 10, on request):
  - Page transitions on every platform (the web build now uses the JavaScript stack, since the native stack has no transitions in a browser), tab fade-through, one shared bottom menu that stays still while pages move, staggered page entrance, count-up numbers, animated list removal, direction-aware test questions, press and hover feedback. Details in [LIQUID_GLASS.md](LIQUID_GLASS.md#motion).
  - Checked with frame captures in the dev server and the static export: tab switch, opening and closing a lesson, starting a test (the bar slides away), deleting a notification. Found and fixed on the way: the web JavaScript stack disables animation unless `animation` is set; a full-screen overlay for the shared bar blocked taps (now only as tall as the bar); the hidden bar stayed in the accessibility tree (now removed once it has slid away); on a slow CPU a new page takes ~0.3 s to render, which left a blank gap, so cards are now transparent and the old page stays visible until the new one draws; the first switch to a tab showed an empty frame for the same reason, so the other tabs are now preloaded in the background. The QA scripts skip `inert` (hidden) tab pages, which Playwright otherwise counts as visible.
  - Minimal style: flat backdrop, flat cards, buttons and progress, bare list icons, muted section headers, no podium on the ranking, no milestone badges on the streak page, no icon tiles in onboarding.
  - Re-checked: tsc, lint, 42 jest tests, route sweeps (student 35 routes at 390 and 1280 px, teacher 21 at 390 and 1280 px, admin 20 at 1280 and 390 px), action flows (student 28, teacher 12, admin 20, bottom menu 17 + 7, registration) with 0 console errors, and the static export.
- Dusk Lilac palette (December 10, chosen by the owner from eight rendered trend palettes):
  - Every theme colour comes from `theme/tokens`, including the new `accentFill` / `onAccent` pair: the lilac is light, so primary buttons, the floating action button, the user's chat bubbles, the picked answer letter, the selected schedule day, strong streak days and the unread badge use dark text. The solid fallback of accent glass is now the deep lilac, so white tab labels keep 5.6:1 on Android and with Reduce Transparency. `textMuted` was raised to 5.0:1 on cards (it was 3.5:1).
  - Saved data is not reset: stores saved at version 5 are kept and only the Graphite avatar colours are recoloured (seed version 6, checked in the browser by downgrading saved data and reloading: progress kept, avatars recoloured, still signed in). Older data is rebuilt as before.
  - The demo lesson video, PDF styles, certificate and `app.json` colours were updated. Found on the way: on the web, switched-on toggles had a teal thumb (react-native-web's default); it is now white.
  - Re-checked: tsc, lint, 44 jest tests, route sweeps (student 30 routes at 390 px, teacher 18 at 390 px, admin 15 at 1280 px), action flows (student 28, teacher 12, admin 20, bottom menu 17 + 7, registration) with 0 console errors.
- Phone scrolling and smoothness (December 23, reported from an Android phone):
  - Pages could not be scrolled by touch: when the stack fills the browser window, React Navigation gives each card only `min-height: 100%`, so the page grew past the screen and its ScrollView had nothing to scroll. Cards are now pinned to the window (`AppStack.web.tsx`). Checked with touch swipes at 412×839 on 32 student, teacher and admin pages.
  - Longest freeze with a 6× slower CPU: opening «Теория» 317 → 83 ms, opening a lesson 517 → 317 ms. Lesson sections are built in the background, touch browsers use no live blur, tabs cross-fade without a blank middle, and an unmoved video position is no longer saved again.
- Shorter student menu (December 24, chosen by the owner):
  - Курс, Тест and Нәтиже became one tab, Оқу; atlas, timeline and reference became Материал; the profile, with settings, is the fourth tab. The daily test and mistake practice are only on Home.
  - `/course`, `/tests` and `/analytics` forward to the new pages (`MovedPage`), because notifications saved on devices still point there.
  - Checked in the web export at phone size: progress saved by an earlier build opens unchanged, an old notification opens Оқу, touch scrolling on 16 pages, and with a 6× slower CPU the longest frame on a tab switch is 50–183 ms.
- Section colours and start buttons (December 23, on request):
  - Home, Курс, Тест and Нәтиже, and the five sections of a lesson, each have their own background, cards and accent (`sectionTones`). Buttons that start a lesson or a test have a rim, a halo and their own colour.
  - With a 6× slower CPU no switch between tabs or lesson sections got clearly slower than before the change (tabs 50–267 ms against 150–283 ms, lesson sections 133–183 ms against 117–200 ms, longest frame, one run each). Checked in the web export at phone size, not on a device.
- «Терең көл» palette and simpler student screens (December 23, on request):
  - Four tabs instead of five, one hero action per screen, profile cut from ten links to six (downloads, certificate and the demo panel are in Settings). Nothing was removed from storage: progress saved by the previous build opens unchanged (checked in the browser).
  - Checked in the static web export: lesson, ҰБТ test with exit and resume, result, results tab, topic sheet, and the main student, teacher and admin pages. The dark native materials on iOS and Android have not been checked on a device.
- Full bug hunt, every role (December 24, on request):
  - Each role was read in code, opened page by page and driven through its actions twice in the web export; findings were fixed in the same change. The areas: grades and counts, study time, deleted lessons, questions and users, group chats, reminders, forms with past dates, downloads, and screens for missing items.
  - On the web, Back now closes the open sheet, dialog or full-screen player first (`useBackClose.web.ts`). Its listener has to be registered while the module loads: registered later, the router saw its own page again and undid the step to the test result.
  - A trailing label in a list row («Бағалау», a grade, a role) looked like a button but did nothing; `ListRow` now has `badge`, which is part of the row.
  - Demo homework could be dated later today. Finished things are now never dated after the moment the demo data is made.
  - Data saved by the previous build opens unchanged in all five stores for all three roles.
- Lint fixes (React Compiler rules):
  - setState is no longer called synchronously inside effects.
  - Reanimated shared values use `get()`/`set()`.
  - Forms use `useWatch` instead of `watch()`.
  - Chat no longer mutates values during render.

## Limitations

- **No iOS or Android simulators, emulators or devices.** The build environment is a Linux container with no Xcode (which needs macOS) and no Android SDK or emulator. So:
  - native Liquid Glass (`expo-glass-effect`), BlurView, haptics, local notifications, file-system downloads, expo-print and the native video player were **not run**;
  - gesture feel (sheet drag, map pinch) was checked only with mouse input on web.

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
