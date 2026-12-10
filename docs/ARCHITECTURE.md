# Architecture

TARIH 360 is a single Expo / React Native codebase. Expo Router provides file-based navigation, and the app ships to iOS, Android and the web. There is no server. All state lives on the device in persisted Zustand stores, seeded from typed demo datasets.

```
┌──────────────────────── src/app (routes / screens) ────────────────────────┐
│ (auth)  (student) tabs   teacher/(tabs)   admin (AdminShell)   shared screens │
└───────────────┬───────────────────────────┬────────────────────────────────┘
                │ hooks/ (derived view models: useStudentSummary, useStudentRows,
                │         usePlatformStats, useNow, useLiveReminder, …)
┌───────────────▼──────────────┐   ┌────────▼─────────────────────────────────┐
│ components/                   │   │ services/ (side effects behind interfaces)│
│  glass/  ui/  charts/  quiz/  │   │  auth (simulated)                         │
│  lesson/ map/ editors/ admin/ │   │  notifications (local)  offline  pdf      │
└───────────────┬──────────────┘   │  haptics  testing  demo  session  accounts │
                │                   └────────┬─────────────────────────────────┘
┌───────────────▼────────────────────────────▼─────────────────────────────────┐
│ store/  Zustand + persist(AsyncStorage)                                        │
│   session · content · learning · community · settings   (+ ui: toasts/dialogs)│
└───────────────┬───────────────────────────────────────────────────────────────┘
┌───────────────▼──────────────┐   ┌──────────────────────────────────────────┐
│ domain/  pure, unit-tested    │   │ data/  typed datasets + buildSeed(now)    │
│  scoring unlocking ranking    │   │  modules, lessons, questions, tests,      │
│  streak time search analytics │   │  persons, events, maps, people, …         │
│  certificate homework live    │   └──────────────────────────────────────────┘
│  phone random                 │
└──────────────────────────────┘
```

## Layers

- **`src/domain`** holds pure functions with no React, storage or platform code. Every rule that matters lives here and is unit-tested: scoring, lesson unlocking, ranking, streak, Asia/Almaty time, search, certificate eligibility, homework state and live-lesson phase.
- **`src/store`** has five persisted stores and one transient UI store:
  - `session`: onboarding flag, auth stage, current user and role, sign-up drafts.
  - `content`: course, modules, lessons, questions, tests, persons, events, states, maps. This is what admins and teachers edit.
  - `learning`: per-user lesson progress, attempts, the active test session (resumable), mistakes, bookmarks, downloads, activity log, certificates.
  - `community`: users, profiles, groups, synthetic stats, live lessons, homework and submissions, conversations and messages, notifications.
  - `settings`: seed timestamp, **time offset**, unlock rules, rating weights, ҰБТ demo config, certificate rules, notification preferences, accessibility overrides.
  - `ui` (not persisted): toasts and confirm dialogs (`confirm()` returns a Promise).
- **`src/services`** isolates everything that would talk to a server or the OS behind small interfaces. `AuthService` is an explicit interface with a `simulated` flag. A production build replaces its implementation; it does not rewrite screens.
- **`src/hooks`** derive view models from stores plus domain functions, for example `useStudentSummary(userId, now)` (access map, completion, streak, averages) and `useStudentRows(groups, now)` (teacher tables with risk flags).
- **`src/app`** holds only the screens, which compose components and hooks.

## Persistence and seeding

- `buildSeed(now)` builds every dataset **relative to the launch time**: release dates, attempts, live lessons and homework deadlines all line up with "today".
- On first launch the stores start from that seed. As soon as hydration finishes, the app writes the seed to storage (`persistInitialSeed` in `store/index.ts`). Without this, zustand/persist would write nothing until the first change, and reloads would keep shifting dates.
- Stores carry `version: SEED_VERSION`. Bumping it reseeds the content, learning, community and settings stores on the next launch.
- **Reset demo data** (`resetDemoData()`) rebuilds the four data stores from a fresh `buildSeed(Date.now())` and keeps the session unless asked not to.
- Storage backend: AsyncStorage on native, and `localStorage` on web through the AsyncStorage web implementation.

## Time and the Asia/Almaty zone

- Every time-dependent rule reads **`nowMs()`**, which is `Date.now() + settings.timeOffsetMs`. Screens use **`useNow()`**, which re-renders every 30 seconds. The demo panel changes the offset, so unlocking, the waiting room, deadlines, streaks and "today" all move together.
- Kazakhstan uses a single zone, UTC+5, with no daylight saving. `domain/time.ts` converts with a fixed offset, so the result doesn't depend on the device's time zone. Every displayed time is Almaty time, and the UI says so.
- OS reminders are scheduled at *real* times: the offset is subtracted before handing a date to expo-notifications.

## Lesson unlocking (`domain/unlocking.ts`)

Lessons are ordered by module order, then lesson order (published only). A lesson is available when **all** configured conditions hold:

1. it is published;
2. the previous lesson is completed (`requirePrevious`);
3. the previous lesson's mandatory test was passed with at least its threshold (`requireTest`). The threshold is the lesson's own `passingScore`, or the course default of 80% if it has none;
4. the teacher's `releaseAt` has passed (otherwise the status is `scheduled` and the release time is shown in Almaty time).

A lesson is **completed** when its mandatory test is passed; the reading and watching sections are tracked for analytics. The test runs through the shared engine: `startTest`, a persisted `ActiveTestSession`, then `finalizeAttempt` → `learning.submitSession`, which records the attempt, mistakes, activity, lesson progress and completion.

## Routing and role gating

- **`app/_layout.tsx`** is the root Stack. Every signed-in route sits inside **`Stack.Protected guard={signedIn}`**. A signed-out deep link (for example `/history` or `/admin/users`) falls back to the index route, which sends the user to onboarding or welcome.
- **`app/index.tsx`** is the splash screen. It then calls `nextRouteForSession()`, which picks onboarding, an auth step, or the role's home.
- **`RoleGate`** wraps the `(student)`, `teacher` and `admin` layouts. Users with the wrong role are redirected to their own home. This is a **demonstration of role separation only**: everything runs client-side.
- On a role switch or sign-out, `resetTo(href)` dismisses the stack before replacing the route, so the back stack never leaks into the other role.
- Student tabs and teacher tabs use `expo-router/js-tabs` with the custom `GlassTabBar`. Both read their tabs from `components/navigation/roleTabs.ts`.
- Pages outside the tabs (lesson, homework, settings, teacher group pages, …) keep the same menu: `Screen` renders `RoleTabBar` for a signed-in student or teacher. `parentTab()` maps the page's path to the tab to highlight, and a tap calls `router.dismissTo(tab)`, which pops the pages above the tabs (or replaces the page after a deep link). Screens pass `nav={false}` where a stray tap would lose work: the running test, a chat thread and edit forms. The admin area uses `AdminShell`: a sidebar at ≥ 1024 px, and a plain stack with a navigation grid on smaller screens.

## Platform-specific code

- `services/notifications.web.ts` replaces the native notification service on web, so expo-notifications is never loaded there.
- `components/glass/GlassView.tsx` picks a rendering mode once per platform: native glass, blur, CSS backdrop, a layered approximation, or solid. See [LIQUID_GLASS.md](LIQUID_GLASS.md).
- Services branch on `Platform.OS` for offline files (file system vs AsyncStorage) and PDF (expo-print vs print iframe).

## Testing hooks

Interactive elements that QA scripts drive carry `testID`s, which render as `data-testid` on web: `onboarding-next`, `demo-student`, `lesson-test-start`, `option-N`, `quiz-next`, `quiz-submit`, `dialog-confirm`, `fc-know`, `hw-submit`, …. See [TESTING.md](TESTING.md).
