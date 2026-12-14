# Learning Lab

A small website for practising at home, built for two children: one in kindergarten and one in Grade 3. Each child has a profile with their own progress, daily plan and badges. The site is static. Progress is saved in the browser and, if you set up Supabase, in your own Supabase database as well.

| Module | For | What it has |
|---|---|---|
| 📅 Today and reading log | Both | A daily checklist that ticks itself as the child works (also shown on the home page as "Due today", with words due for review), a 7-day view, and a reading log (books, minutes, a 14-day chart) |
| 👨‍👩‍👧 Children and progress | Both | With two or more children: a "Who's learning?" screen on the first visit of each session, and a menu on the child's name at the top to switch. The progress report shows today's % (each plan item counts on its days: science, for example, on Monday, Wednesday and Friday), the % of this school year's content mastered (every area, plus a yearly reading goal and the check-ups passed), how far through the school year it is, every area and topic with its %, each multi-year plan (years to go, time passed, milestones) and a family table |
| 🗓️ Year plan | Both | The original 5-year Academic Excellence Plan: a weekly rhythm per year, 7 different days (Monday–Sunday) by season, each session tagged Parent, Tutor or Self-directed with steps and materials, book lists that feed the reading log, milestones, and the Ottawa resource library |
| 🏅 Check-ups | Both | Tests of what has been learned in each module, unlocked after practice; 80% earns a badge |
| 🐝 Spelling bee | Both | Kindergarten: hear a word, build it from letter tiles (15 lists). Grade 3: hear the word in a sentence and type it, 33 English lists by spelling pattern (Canadian spelling) and 22 French dictées with accent buttons. Missed words come back on later days; a Spell-a-thon with family pledges; printable sheets |
| ✏️ Grammar | Both | Kindergarten: sentence games read aloud (capitals, periods, naming and action words). Grade 3: Ontario English grammar and conventions, and French grammar for immersion (le/la, un/une, plurals, agreement, être, avoir, -er verbs, questions). Multiple choice and "tap the word" |
| 🔢 Math | Both | Kindergarten: counting, numbers, ten frames, adding, taking away, shapes, patterns, measuring. Grade 3: 12 Ontario curriculum topics. Both: 60-second fact sprints |
| 🤖 Coding | Both | 100 robot-maze puzzles. Kindergarten: arrow sequences, stars, debugging, repeat. Grade 3: turning, debugging, loops, nested loops, functions, if/until, with a Python-style code view |
| 🔬 Science | Both | 14 kindergarten and 18 Grade 3 (Ontario) units: lessons read aloud, wow facts, a home experiment, key words and a quiz |
| ⌨️ Typing | Both | Kindergarten: find the letter, type small picture words. Grade 3: 13 touch-typing lessons and a 1-minute speed test |
| 🧠 CCAT prep | Grade 3 | A lesson and practice for each of the 9 CCAT-7 question types, plus 10 fixed full-length tests (170 questions, 9 timed sections of 10 minutes), one part at a time, or a 15-minute quick mix |
| 🌍 IB prep | Grade 3 and up | Multi-step math word problems, 22 reading passages, paragraph writing, and a roadmap for parents: Ottawa IB schools (OCDSB, CEPEO, French Catholic, independent) and how entry works |
| 🔤 Letter sounds | Kindergarten | 31 sounds (a to z, qu, sh, ch, th, ng, ck), up to 100 words each with tap-to-hear, a listening game, and matching big and small letters |
| 🗣️ Words · Mots | Both | English and French word lists (200 for kindergarten, 300 for Grade 3, in each language), with pictures, pronunciation, a daily review and quizzes |

## Run it

You need [Node.js](https://nodejs.org) 18 or newer.

```bash
npm install
npm run dev        # http://localhost:5173, reloads as you edit
npm run check      # checks all content and question generators
npm run build      # check, then build the site into dist/
npm run preview    # serve dist/ locally
```

## Add questions and words

All content is JSON under `content/`. **You don't need to touch the code to add content.** Put new items in a new file next to the old one, with the same name before the first dot. For example, `content/ccat/verbal-analogies.more-2.json` adds to `verbal-analogies.json`. Then run `npm run check`: it reports missing fields, duplicates and broken JSON.

| File | One item looks like |
|---|---|
| `content/ccat/verbal-analogies*.json` | `{"a":"puppy","b":"dog","c":"kitten","answer":"cat","wrong":["mouse","milk","fur"],"why":"A puppy grows into a dog, so a kitten grows into a <b>cat</b>."}` |
| `content/ccat/sentence-completion*.json` | `{"sentence":"The ___ was so heavy that two people had to lift it.","answer":"box","wrong":["feather","leaf","paper"],"why":"..."}` |
| `content/ccat/verbal-classification*.json` | `{"words":["apple","banana","cherry"],"answer":"grape","wrong":["carrot","bread","milk"],"why":"..."}` |
| `content/ib/reading-passages*.json` | `{"title":"...","genre":"Story","text":"<p>...</p>","questions":[{"q":"...","answer":"...","wrong":["...","...","..."],"why":"..."}]}` |
| `content/ib/writing*.json` | `{"opinion":{"prompts":["Should ...?"]}}` (adds prompts to a kind) |
| `content/phonics/sounds-*.json` | `{"id":"s","grapheme":"s","upper":"S","type":"consonant","say":"sss","keyword":"sun","keywordEmoji":"🌞","tip":"...","words":[{"w":"sun","e":"🌞","pos":"start"}]}` |
| `content/vocab/<en|fr>-<k|g3>*.json` | `{"lang":"fr","level":"k","title":"...","words":[{"word":"le chat","meaning":"the cat","example":"Le chat dort.","exampleMeaning":"The cat is sleeping.","emoji":"🐱","topic":"les animaux"}]}` |

Number puzzles, shape puzzles and IB math are made by code (`src/ccat/quant.js`, `src/ccat/nonverbal.js`, `src/ib/math.js`), so they have no JSON.

### How the 10 full tests are built

- Word sections take their own slice of each bank, so no word question appears in two tests. That needs 220 analogies, 200 sentences and 200 classifications, and the banks have more than that. If a bank is too small, later tests reuse some questions and the Tests page says so.
- Number and shape sections are generated from a fixed seed, so each test is the same every time. They go from easy to hard within a section and skip questions used in earlier tests.
- Adding items to a word bank reshuffles that bank, so the tests' word questions change. Saved scores stay, but they then belong to a slightly different test.

## Supabase (optional): progress online and across devices

Without Supabase, everything works and stays in the browser. With it, a parent signs in by email link and the site stores:

| Table | What |
|---|---|
| `children` | Each child's name, grade and picture |
| `progress` | A snapshot of each child's progress (the same data the browser keeps) |
| `attempts` | Every question answered: module, topic, question, right or wrong, when |
| `test_results` | Check-ups, full tests and typing speed tests |
| `reading_log` | Books, minutes, how they were read |
| `custom_questions` | Questions you add on the site's "Add questions" page |

Set-up:
1. Create a free project at supabase.com.
2. Open **SQL Editor**, paste `supabase/schema.sql`, and run it. Every table has row-level security, so each signed-in parent sees only their own family's rows.
3. Under **Authentication › URL Configuration**, set the Site URL to your site's address. Add `http://localhost:5173` for local testing.
4. Copy `.env.example` to `.env.local` and fill in the **Project URL** and the **anon public** key from **Project Settings › API**. On Vercel, add the same two variables under Project › Settings › Environment Variables, then redeploy.
5. Open the site, go to **Cloud sync**, and sign in.

The anon key is designed to be public. Never put the `service_role` key in this site. The view `daily_summary` gives a quick per-child, per-day table in the Supabase dashboard.

## Coding levels

`content/coding/levels-*.json` hold the puzzles. Grid rows use these characters:

| Character | Meaning |
|---|---|
| `#` | wall |
| `.` | floor |
| `R` | Robo's start |
| `G` | flag |
| `*` | star |

There are two modes:
- `arrows` uses `up` / `down` / `left` / `right`.
- `turtle` uses `forward` / `turnLeft` / `turnRight` and needs a starting `dir`.

Programs can use these containers:
- `{"repeat": n, "do": [...]}`
- `{"until": "goal", "do": [...]}`
- `{"if": "wallAhead" | "pathAhead" | "onStar", "then": [...], "else": [...]}`

A function level sets `"functions": true`. Its program is `{"main": [...], "F": [...]}`. Every level needs a `solution`, and `npm run check` replays each one in the real engine (`src/coding/engine.js`).

## Deploy to Vercel

The repository is ready for Vercel: `vercel.json` sets the Vite build and the `dist` output.

1. Push the folder to a GitHub repository.
2. In Vercel, choose **Add New › Project**, import the repository, and accept the defaults.
3. After that, every push to the main branch redeploys the site.

You can also use the CLI: `npm i -g vercel`, then `vercel` (preview) or `vercel --prod`.

Without Supabase, the site has no backend and collects no data, and each device keeps its own progress in `localStorage`. With Supabase, data goes only to your own Supabase project.

## Code layout

```
index.html            page shell and nav
src/main.js           home and progress pages, registers each module
src/content.js        loads content/**/*.json at build time
src/core/             router, store (localStorage), speech, shared question UI, practice pages
src/ccat/             CCAT topics, generators, full tests
src/ib/               IB math, reading, writing, roadmap
src/phonics/          letter sounds
src/vocab/            vocabulary
src/math/             math (k.js, g3.js generators; index.js pages and fact sprints)
src/coding/           robot mazes (engine.js runs programs; index.js editor and pages)
src/science/          science units
src/typing/           typing games, lessons and speed test
src/plan/             today's plan and reading log
src/yearplan/         5-year plan, day explorer, resources (data in content/yearplan/)
src/spelling/         spelling bee: lists, tests (tiles or typing), review, Spell-a-thon, print (content/spelling/)
src/grammar/          grammar lessons and practice, choice and tap questions (content/grammar/)
src/parent/           children (profiles), cloud sign-in, add questions
src/core/checkup.js   check-ups (tests of what was learned)
src/core/completion.js   today %, content % per area and topic, school year, multi-year plans, family table
src/core/cloud.js     Supabase sync (optional)
supabase/schema.sql   database tables and security rules
scripts/check-content.mjs   content and generator checks
```

To add a module, make `src/<name>/index.js` export two things, then add its import to `boot()` in `src/main.js`:
- `register()`, which calls `route(...)`.
- `info`, which holds `{ id, href, emoji, title, text, tracks, who, checkups? }`, and optionally `progress(track, data)` (its topics with a % each, for the progress report), `due(track)` (reviews due today) and `journey(profile, data)` (a plan that spans several years).

## Year plan

The year plan is the original Academic Excellence Plan from this repository, kept in `content/yearplan/`:
- `years-kinder.json` holds the kindergarten child's track for Grades 1–5.
- `years-grade3.json` holds the Grade 3 child's track for Grades 3–7.
- `resources.json` holds the books, tools, competitions and Ottawa links.

Each year has a weekly rhythm, seven distinct days with seasonal changes, a book list and milestones. Every session is tagged with who runs it:
- **Parent**: about 50 minutes a day.
- **Tutor**: 1 hour a day.
- **Self-directed**: the child's own time.

A session that has a matching module shows a **Do it here** link. Ticks and milestones are saved per child.

### Ontario curriculum alignment

The plan follows the Ontario Curriculum (Mathematics 2020, Language 2023):
- Grade 1 math covers facts to 10 and numbers to 50.
- Grade 3 multiplication covers only ×2, ×5 and ×10.
- Full 1×1 to 10×10 tables begin in Grade 4.
- Integers are introduced in Grade 6.
- Grade 7 covers rationals and ratios.

EQAO familiarity (Grades 3 and 6) is light and only in the 6–8 weeks before the assessment window. French reflects OCDSB Early French Immersion: math and English are taught in English; science, social studies, arts and health are taught in French. In this app, the Grade 3 times sprint uses ×0, 1, 2, 5 and 10. The full-table and division sprints are labelled "Grade 4 stretch".

### Note on "guaranteeing" admission

No plan or app can guarantee admission to Harvard or any other university. Top-school acceptance rates are in the low single digits, and admission is holistic. What steady practice does give is strong skills, good habits and real achievements, which help on any path.

## Notes

- **Speech** uses the browser's built-in voices. Edge on Windows has the best free English and French voices. If French sounds wrong, add a French voice under Settings › Time & language › Speech. **Say it** (speech recognition) works in Edge and Chrome only.
- **CCAT questions are original.** The real CCAT-7 questions are secure and not published. The parents page explains this and links official information.
- **French** uses Canadian words where they differ (tuque, chandail, souper), and marks them "(Canada)". A few are Quebec usage and may differ from what an Ontario French teacher uses: rôties, boîte à lunch, dépanneur, outarde.
