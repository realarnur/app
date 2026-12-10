# Demo accounts and scenarios

All people, phone numbers, schools and results are **fictional**. Sign-in is **simulated**: no SMS is sent and no Google account is contacted. Role checks run only in the app and are **not** security.

## Accounts

| Role | Account | Phone (simulated SMS sign-in) | Lands on |
|---|---|---|---|
| Оқушы | Аружан Серікова (`u-student`), ҰБТ-2027 · А тобы, Алматы | +7 701 123 45 67 | `/home` |
| Мұғалім | Ғалия Нұрланқызы Әбенова (`u-teacher`), teacher of «ҰБТ-2027 · А тобы» | +7 705 000 00 00 | `/teacher` |
| Әкімші | Марат Төлеуұлы Жанибеков (`u-admin`) | +7 707 000 00 01 | `/admin` |

The seed also has 2 more teachers (Б тобы, Интенсив · кешкі топ) and 29 more students across the three groups.

### Ways to sign in
1. **Demo cards** on the welcome screen: one tap per role.
2. **Phone:** enter a Kazakh mobile number in the form +7 (7XX) XXX-XX-XX. Valid operator codes are 700–708, 747, 771 and 775–778. The verification code is generated on the device and **shown on screen**, labelled as a demo. A known number signs in to that account. A new number creates a student, who then goes through profile → goal → placement test.
3. **Google (simulated):** a mock account picker that is clearly labelled. No network request is made.

## Demo control panel (`/demo`)

Open it from Профиль → «Демо мәзірі», Баптаулар → «Демо басқару панелі», or the admin sidebar.

- **Role switch:** instantly become the demo student, teacher or admin. The stack is reset, so Back never returns to the previous role.
- **Time simulation:** −1 day, +1 hour, +1 day, +7 days, «back to real time», **jump to 5 minutes before the next live lesson** (opens the waiting room), and **jump to the next scheduled lesson release**. The simulated Almaty time is shown with the offset.
- **Scenarios:**
  - «Келесі сабақты аяқтау (тест 90%)» marks the sections of the next lesson and passes its mandatory test through the real scoring engine.
  - «Курсты толық аяқтау + ҰБТ сынағы 85%» completes every lesson and an ҰБТ demo attempt, which makes the certificate available.
- **Reset demo data:** rebuilds all content, users and progress relative to the current time.

## Suggested walkthroughs

**Student: lesson unlocking**
1. Course → the in-progress module → the current lesson → «Міндетті тест». Answer, submit, and see the result.
2. Below 80%, the next lesson shows «Келесі сабақтың ашылуы үшін алдыңғы сабақты аяқтап, тесттен кемінде 80% жинаңыз.»
3. Retake and pass, and the next lesson opens. If the teacher scheduled it, it stays «Жақында ашылады» until the release time. Use the demo panel's «ашылу уақытына өту» to get there.

**Student: practice tools**
- Тест → ҰБТ сынақ тесті (20 questions, 30 min, labelled as a demo, not official).
- Flashcards: flip, then swipe or use «Білемін» / «Қайталау қажет» (Leitner boxes).
- Atlas: pick a map, tap a marker, try «Картадан тап».
- ЖИ көмекші: Деңгей, Қателер, Генератор and Сұрақ (answers cite the course materials they came from).

**Student: live lesson**
- Demo panel → «Келесі тікелей сабаққа 5 мин қалғанға өту» → Кесте → the lesson: the waiting room shows a countdown, checklist and «Қосылу».

**Teacher**
- Dashboard → Тексеруді күтетін жұмыстар → grade a submission (grade + feedback, the student is notified).
- Тапсырма → «Үй жұмысы» FAB → create homework for the group. Кесте → schedule a live lesson. Тағы → Сабақтарды жариялау: set a release date or a per-lesson passing score.
- Test builder: choose questions from the bank and publish; the group is notified.

**Admin**
- Users: create, edit or delete (with confirmation; you cannot delete yourself). Groups CRUD. Course: modules, lessons and the full lesson editor.
- Question bank: filter, edit and create any of the 7 question types.
- Platform settings: unlock rules, rating weights (normalised to 100%), certificate rules, reset.
