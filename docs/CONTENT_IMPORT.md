# Course content

All real history content (lessons, questions, flashcards, persons, events, states, maps) was **removed on request**. It will be loaded from the owner's own material.

What still ships, **only to exercise the app** (`src/data/testContent.ts`, `flashcards.ts`, `modules.ts`):
- 1 module («Тас дәуірі»), 2 short lessons, 6 questions (2 lesson tests + 1 module test), 2 flashcards.
- The demo placeholder video.
- Demo users, groups, live lessons, homework and messages, with neutral «демо» wording.

Screens with no data (atlas, timeline, encyclopedia, search) show empty states.

## Loading the real content
- Data model: `src/types/models.ts` (`Module`, `Lesson`, `Question`, `Test`, `Flashcard`, `HistoricalPerson`, `HistoricalEvent`, `HistoricalState`, `HistoricalMap`).
- Seed assembly: `src/data/seed.ts` (`buildContent`). Replace `testContent.ts` and the empty arrays in `persons.ts`, `events.ts`, `maps.ts`, `flashcards.ts`, `modules.ts` with data converted from the owner's file.
- Admin → «Курс және сабақтар» and the question bank can also add content by hand (stored on the device only).
- The earlier generated sample content is in git history (commit `de615bf` and earlier).
