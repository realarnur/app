# TARIH 360

**Біліміңді жаңа деңгейге көтер** — a prototype app that prepares students for the History of Kazakhstan section of the ҰБТ (Unified National Testing) exam. It runs on iOS, Android and the web from one Expo / React Native / TypeScript codebase.

- The interface is in **Kazakh only** and uses **one softly dark theme**.
- The design is an Apple iOS 26-style **Liquid Glass** system on the softly dark **«Терең көл»** palette (deep blue-green surfaces, turquoise, sun gold for the one next step, coral for mistakes). Each platform gets its own fallback (see [docs/LIQUID_GLASS.md](docs/LIQUID_GLASS.md)).
- There are three roles: **student**, **teacher** and **admin**. Each has a demo account and its own navigation.
- Everything runs locally. **No backend, no paid APIs, no API keys.** Sign-in, SMS, Google, messaging and push notifications are **simulated**, and the UI labels them as simulated.

> **Prototype notice.** This is a demonstration build. Sign-in is not real, and role restrictions are enforced only in the client, so they are not security. All people, phone numbers and results are fictional. The 20-question ҰБТ demo test is a practice simulator, **not** an official ҰБТ test.

## Quick start

Requirements: Node.js 20+ and npm. For a phone: the Expo Go app or a development build. For simulators: Xcode or Android Studio.

```bash
npm install
npx expo start          # press w for web, i for iOS simulator, a for Android emulator
```

Other commands:

```bash
npm run typecheck       # tsc --noEmit
npm run lint            # expo lint (ESLint, eslint-config-expo)
npm test                # Jest unit + integration tests
npm run export:web      # static web build → dist/
```

After you add a library with native code, the app needs a development build: run `npx expo run:ios|android`, or `bunx eas-cli build --profile development` / `npx eas-cli@latest build --profile development`. Use `npx expo install <pkg>` to add packages, so versions stay compatible with the SDK.

## Demo accounts

On the welcome screen («Кіру»), tap one of the demo cards. You can also sign in with a phone number: the "SMS" code is generated locally and shown on screen.

| Role | Name | Demo phone | Home |
|---|---|---|---|
| Оқушы (student) | Аружан Серікова, group «ҰБТ-2027 · А тобы» | +7 701 123 45 67 | `/home` |
| Мұғалім (teacher) | Ғалия Нұрланқызы Әбенова, 1 group, 10 students | +7 705 000 00 00 | `/teacher` |
| Әкімші (admin) | Марат Төлеуұлы Жанибеков | +7 707 000 00 01 | `/admin` |

Any other valid Kazakh mobile number creates a new student account. That account fills in a short profile and goes straight to the home screen.

The **Демо басқару** panel (`/demo`, reachable from Profile and from the admin sidebar) has these tools:
- A role switcher.
- A time-simulation tool (shift by ±hour/day/week; jump to 5 minutes before the next live lesson or to the next scheduled lesson release).
- Scenarios (complete the next lesson, complete the whole course).
- **Reset demo data**.

See [docs/DEMO_ACCOUNTS.md](docs/DEMO_ACCOUNTS.md) for walkthroughs.

## What is in the app

**Student**
- A minimal layout: four tabs (Басты бет, Курс, Тест, Нәтиже); the profile opens from the avatar on Home. The bottom menu stays visible on every inner page, so any tab, including the home screen, is one tap away. It is hidden only while a test runs, in a chat thread and on edit forms, where a stray tap would lose work.
- The course tab lists every module with its lessons, so a lesson opens in one tap. Atlas, timeline and encyclopedia are under «Көмекші материалдар» on the same tab.
- Home shows only what to do next: continue the lesson, today's minutes and streak, and a short list for today (unfinished test, a live lesson within 24 hours, homework, the daily test, open mistakes). **Only a tiny test course ships** (1 topic, 2 lessons, 6 questions) so every screen can be exercised. All real history content (lessons, questions, persons, events, states, maps) is intentionally absent and will be loaded from the owner's own material, see [docs/CONTENT_IMPORT.md](docs/CONTENT_IMPORT.md).
- Each lesson has 5 sections: video, full theory, short summary, slides and a mandatory test. Lesson unlocking is configurable.
- Test engine: 7 question types, timer, flags, question map, autosave and resume, review and a mistakes notebook.
- The 20-question ҰБТ demo comes first on the Test tab, then daily, topic and mistakes tests. Module exams open from the module page.
- The Results tab shows the projected ҰБТ score, topics from weakest to strongest with a button to practise the weakest, the trend and the last tests.
- Interactive schematic atlas with a «find on the map» drill (no maps ship; they are loaded from the owner's material).
- Timeline, encyclopedia (people, events, states, terms) and unified search.
- Live-lesson schedule in Asia/Almaty time with a waiting room.
- Homework, ranking (50/30/20 formula), streak, demo PDF certificate.
- Offline downloads, favourites, messages (local, not real-time), notifications, analytics, profile and settings.

**Teacher** (responsive: phone tabs, wider layouts on tablet and desktop)
- Dashboard (key numbers, quick actions, upcoming lessons, work to grade, students at risk) and group management with module averages.
- Student profiles, homework grading, live-lesson scheduling, test builder, question editor.
- Lesson release dates and passing scores, announcements.

**Admin** (sidebar layout from 1024 px wide)
- Users, groups, course and lesson editor, question bank, tests and ҰБТ demo configuration.
- Atlas and encyclopedia content, schedule, broadcast announcements, platform analytics.
- Platform settings: unlock rules, rating weights, certificate rules. Every destructive action asks for confirmation.

## Documentation

| Document | Contents |
|---|---|
| [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md) | Feature-by-feature status, scoring rules, known gaps |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Layers, stores, data flow, unlocking, time simulation, routing |
| [docs/LIQUID_GLASS.md](docs/LIQUID_GLASS.md) | Design tokens, glass materials, platform rendering strategy, accessibility |
| [docs/PLATFORM_COMPATIBILITY.md](docs/PLATFORM_COMPATIBILITY.md) | Feature × platform matrix and what was verified where |
| [docs/DEMO_ACCOUNTS.md](docs/DEMO_ACCOUNTS.md) | Accounts, demo scenarios, time simulation, reset |
| [docs/TESTING.md](docs/TESTING.md) | Test results, QA method, limitations (no simulators were available) |
| [docs/PRODUCTION.md](docs/PRODUCTION.md) | What must change before a real launch |

## Project layout

```
src/
  app/          Expo Router routes (every file is a screen; _layout.tsx files are navigators)
    (auth)/     welcome, phone, verify, google (simulated), profile setup
    (student)/  floating-tab-bar screens: home, course, tests, analytics, profile
    teacher/    teacher stack + (tabs)
    admin/      admin stack inside AdminShell (sidebar on wide screens)
    …           shared screens: lesson/[id], quiz/*, atlas, encyclopedia/*, …
  components/   glass/ (Liquid Glass system), navigation/ (role tab menus), ui/, charts/, quiz/, lesson/, map/, editors/, …
  domain/       pure logic: scoring, unlocking, ranking, streak, time (Asia/Almaty), search, …
  services/     side effects behind interfaces: auth, notifications, offline, pdf, haptics, testing
  store/        Zustand stores persisted to AsyncStorage (session, content, learning, community, settings)
  data/         typed demo datasets and the seed builder
  hooks/ theme/ types/ utils/
```

## License

See [LICENSE](LICENSE). Demo content is written for this prototype. Historical facts should be reviewed by a subject expert before real use (see [docs/PRODUCTION.md](docs/PRODUCTION.md)).
