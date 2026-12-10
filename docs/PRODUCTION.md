# Production recommendations

The prototype keeps every external dependency behind an interface (`services/*`) and all business rules in pure functions (`domain/*`). Moving to production means **replacing service implementations and adding a backend**, not rewriting screens.

The list below is ordered roughly by risk.

## 1. Backend, data and real authentication (required)

- **Backend:** put a backend behind the stores, for example Supabase (Postgres + Auth + Storage + Realtime), Firebase, or a custom API. Keep the domain types in `src/types/models.ts` as the contract.
- **Phone sign-in:** send and verify SMS OTP **on the server** through an SMS provider. Add rate limits, code expiry, attempt limits and abuse protection. Replace `SimulatedAuthService` (`services/auth.ts`) with a client that only calls your API.
- **Google sign-in:** use the native Google Sign-In / OAuth flow. Verify the ID token on the server and issue your own session (short-lived access token + refresh token in `expo-secure-store`, not AsyncStorage).
- **Authorisation:** enforce roles **on the server**, with row-level security or an API policy layer. The client-side `RoleGate` and `Stack.Protected` stay as UX only.
- **Scoring:** test answers and correct keys must not ship in the client bundle. Grade attempts on the server, and treat client timers as advisory.
- **Sync:** model progress, attempts and flashcard boxes as server records, with offline queues and conflict rules (for example, last-writer-wins for preferences, append-only for attempts).

## 2. Secrets and the AI assistant

- **Never put API keys in the app**, including in `app.json` or `EXPO_PUBLIC_*` variables. Bundled values are readable by anyone.
- Route AI requests through a **backend proxy**, which:
  - holds the model API key;
  - authenticates the user and applies quotas and moderation;
  - grounds answers in your verified course content (retrieval over lessons, persons and events, as the local mock already does);
  - returns sources.
- Keep the `AIService` interface; implement it as an HTTP client to that proxy.
- Label AI output as AI-generated, and add a short reminder to check answers against the lesson sources. Today the UI labels it «Симуляция».

## 3. Content quality and exam alignment

- Have **historians and ҰБТ methodologists** review all lessons, questions, dates, persons and maps. The demo content has not been expert-reviewed.
- Align the practice-test blueprint (question count, time, scoring, types) with the official specifications published by the National Testing Centre. Until then, keep the "not official" label.
- Replace the schematic maps with properly sourced cartography, or keep the "schematic" disclaimer.
- Add a CMS workflow for content: draft → review → publish, version history, and an audit log for admin edits.

## 4. Media, notifications and messaging

- **Video:** host lessons on a streaming service (HLS, adaptive bitrate, signed URLs). Track watch progress on the server. Download offline copies only where licensing allows.
- **Push:** use Expo Push Notifications (or FCM/APNs) sent from the server: live-lesson reminders, homework deadlines, grades, announcements. Keep local reminders as a fallback.
- **Messaging:** use real-time messaging (for example Supabase Realtime or WebSockets) with delivery state, moderation, reporting and teacher-student privacy rules.
- **Live lessons:** integrate a video-conferencing provider via server-issued join links. Never store meeting secrets in the client.

## 5. Privacy and compliance

- Students are often **minors**. Get parental consent where required, minimise collected data, and publish a privacy policy and terms in Kazakh (and Russian).
- Review Kazakhstan's personal-data legislation, **including its data-localisation requirements**, with legal counsel before choosing hosting regions.
- Encrypt in transit and at rest. Define retention and deletion, and provide account deletion in the app (required by the App Store and Google Play).

## 6. Engineering and release

- Use **EAS Build** for store binaries, **EAS Submit** for store delivery, and **EAS Update** for OTA updates with channels (development / preview / production) and runtime-version policies.
- Add crash and performance monitoring (for example Sentry) and privacy-respecting product analytics.
- Testing:
  - device E2E (Maestro or Detox) for the critical flows: sign-in, lesson → test → unlock, ҰБТ demo, homework, grading;
  - component tests for key screens;
  - the device checklist in [PLATFORM_COMPATIBILITY.md](PLATFORM_COMPATIBILITY.md).
- Run an accessibility audit with VoiceOver and TalkBack, Dynamic Type and large fonts, and contrast checks on the glass surfaces over imagery.
- Measure performance on Android mid-range devices: glass layers, long lists (use `FlatList` / FlashList for the question bank and user tables at scale), and chart rendering.
- Localisation: add Russian as an option. Today all strings are inline Kazakh; extract them to a catalogue first.

## 7. Things to remove before launch

- The `/demo` control panel, the time-simulation offset, the demo accounts and the demo scenarios. Alternatively, put them behind an internal-only feature flag.
- The synthetic "Демо статистика" for students without real data.
- The placeholder video clip and the demo certificate numbering (`T360-DEMO-…`). A real certificate needs server-side issuance and a verification page.
