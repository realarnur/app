# Course content

The app ships **without lessons, lesson tests or questions**. The 16 modules exist as empty shells, and all other screens show empty states until content is loaded.

Content will be loaded from the owner's own file. Until that file is provided:

- Admin → «Курс және сабақтар» can add lessons and questions by hand; they are stored on the device only.
- The data model for lessons and questions is in `src/types/models.ts` (`Lesson`, `Question`, `Test`). `src/data/lessonFactory.ts` builds a lesson from the minimal fields.
- Seed data is assembled in `src/data/seed.ts` (`buildContent`). When the file arrives, its data replaces the empty `lessons`, `questions` and `tests` there.
- The previously generated sample lessons and questions remain in git history (commit `de615bf` and earlier) if they are ever needed again.
