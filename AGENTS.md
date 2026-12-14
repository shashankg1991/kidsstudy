# Agent handover: Learning Lab (kidsstudy)

A practice website for two children in Ottawa, Ontario: one in kindergarten, one in Grade 3. Both are in OCDSB Early French Immersion. The site is Vite + vanilla ES modules, static, and deployed on Vercel. Supabase is optional.

Read [README.md](README.md) for the module list, code layout, content formats and Supabase setup. This file holds what the code does not tell you.

## Ground rules

- **Pushing `main` deploys.** Vercel redeploys production on every push to `origin/main` (`github.com/shashankg1991/kidsstudy`). Ask the owner before you commit or push.
- **Pass the gate before you hand back.** `npm run build` must pass; it runs `scripts/check-content.mjs` first. For any change to UI or flow, also run the smoke test (below).
- **Keep secrets out.** Only the Supabase URL and anon key go in the site, through `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env.production`. The service_role key and the database password stay in `.env.secrets.local`; they never enter the repo or the bundle. Keep the children's real names and details out of the repo; profiles are created in the browser.
- **Be honest about outcomes.** CCAT-7 questions are secure, so every question here is original and is presented as such. No module claims to guarantee admission to any school or university.

## Invariants (break one and something fails quietly)

- **The `store` object is mutated in place.** `src/core/store.js` refills the one object when the profile changes. Assign to its fields; never rebind it. Every module imports this live object.
- **A track decides the content.** `trackOf(grade)`: k and g1 are track `'k'`; every other grade is `'g3'`. A module's `info.tracks` decides where it appears; `ORDER` in `src/main.js` sets the order of home tiles per track.
- **A module plugs in through two exports:** `register()` (routes) and `info` (tile and check-ups). Add its dynamic import to `boot()` in `src/main.js`. The build targets es2020, so top-level `await` breaks it.
- **All randomness goes through `U` in `src/core/util.js`.** `U.withSeed` makes the 10 CCAT tests fixed and distinct (1,700 questions, none repeated). A bare `Math.random()` would break that.
- **Content merges by base name.** `content/x/foo.json` and `foo.more-1.json` become one list. Add questions in a new `.more-N.json` file instead of editing large files.
- **Answers are tracked automatically.** `mountQuestion` in `src/core/ui.js` calls `track()`; pass `noTrack` for previews. Today's plan ticks itself from `store.activity`.
- **Completion hooks take the child's data as an argument.** `info.progress(track, data)` → `[{ id, title, pct 0–1, href }]`, `info.dayProgress(data, track, day)` (only the plan module) and `info.journey(profile, data)` must read `data`, not the live `store`, because the family table calls them for every child. A module using `C.` helpers must `import * as C from '../core/completion.js'`, or the page throws at run time (the build does not catch it).
- **Check-up shapes:** a check-up has either `build()` (an in-app quiz) or `href` + `resultOf` (a page with its own result). The pass mark is 80%.
- **Coding levels are verified.** The content check replays every level's solution in `src/coding/engine.js`. It also checks each level's palette and `maxBlocks`, and that a broken start program fails. A level that cannot be solved fails the build.
- **Cloud sync is local-first.** Rows go to a localStorage outbox (`learningLab.outbox`) and flush when signed in. Progress is last-write-wins per child. Row-level security rests on `is_my_child()` in `supabase/schema.sql`.

## Facts the content depends on

- **Ontario math:** Grade 3 multiplication is only ×2, ×5 and ×10. Full tables to 10×10 and division facts are labelled "Grade 4 stretch".
- **French immersion:** science and social studies are taught in French at school. The French vocabulary uses Canadian words. A few are Quebec usage (rôties, boîte à lunch, dépanneur, outarde).
- **Year plan:** `content/yearplan/*.json` was extracted from the original static app. That app is in git history before commit "Replace static plan with Learning Lab".

## Smoke test

`scripts/smoke.html` drives the app in an iframe with two test children (Kai, kindergarten; Maya, Grade 3). It covers every module, check-ups, the reading log, admin and the CCAT tests, and ends with `ERRORS: none` when all is well. Run it from Git Bash:

```bash
npm run build
cp scripts/smoke.html dist/ && mkdir -p dist/content && cp -r content/coding content/spelling dist/content/
npx vite preview --port 4317 --strictPort &
"/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" --headless=new --disable-gpu \
  --user-data-dir="$TEMP/edge-smoke" --virtual-time-budget=180000 \
  --dump-dom http://localhost:4317/smoke.html | sed -n '/<pre id="log">/,/<\/pre>/p'
```

Low scores in the output are expected, because the test always taps the first choice. What matters is the absence of `HARNESS ERROR` and the `ERRORS: none` line.

## Status and backlog (as of 2026-12-13)

**Done:**
- 14 modules: Today and reading log, Year plan, Check-ups, Math, Spelling bee, Grammar, Coding, Science, Typing, CCAT, IB, Letter sounds, Words · Mots, and the parent pages.
- **Due today on the home page.** `homeCard()` in `src/plan/index.js` shows today's checklist, plus each module's `info.due(track)` → `[{ label, n, href }]` (vocabulary and spelling report words due for review). A new module that has reviews should add `due`.
- **Spelling and grammar (2026-12-13).**
  - Spelling: kindergarten builds words from letter tiles; Grade 3 types them, and French adds accent buttons. Missed words are scheduled like vocabulary (Leitner boxes). The Spell-a-thon is the spelling check-up (`href` + `resultOf`).
  - Grammar: "tap the word" questions become multiple choice in check-ups; multi-word taps are left out of check-ups.
  - Content: `content/spelling/*.json` and `content/grammar/*.json`, validated by the content check.
- Child profiles.
- **Choosing a child and completion (2026-12-13).**
  - Two or more children: home shows "Who's learning?" once per browser session (`sessionStorage['learningLab.picked']`), and the name chip at the top opens a switch menu (`renderNav()` in `src/parent/index.js`).
  - `src/core/completion.js`: today % (main plan items), content % (topics mastered at 80%), school year 1 Sep – 30 Jun, days the whole plan was done, area and topic rows, multi-year journeys, and the family table (home picker, Children page, progress report).
  - Journeys: the 5-year plan in `src/yearplan/index.js` and the road to IB (Grade 8 application) in `src/ib/index.js`.
  - Plan items can have `days` (weekdays, 0 = Sunday) and count toward a day's % only on those days (`isDue` in `src/plan/index.js`); `optional` items never count. Science, Grammar and Typing (kindergarten) and Science and IB (Grade 3) are on set days; parents change days on "Change the plan".
  - The school-year % includes Reading (minutes against the daily goal × 200 days, and different books: 100 kindergarten, 25 Grade 3; `progress` in `src/plan/index.js`) and Check-ups (passed = 100%, else best score; `checkupItems` in `src/core/completion.js`). A check-up's `resultOf(d)` takes a child's data so the family table is right for every child.
- Supabase schema and sync code.
- **Ottawa IB.** `src/ib/roadmap.js` puts Ottawa first: the schools with IB (OCDSB, CEPEO, French Catholic, independent) and how entry works. Each fact cites its source and says whether the page was read or only seen as a search result (ibo.org and ocdsb.ca refused automated fetches). Toronto and other boards are kept for comparison.
- **French science words.** Every science key word has an `fr` term (with its article), enforced by the content check. Unit pages show it with 🔊, and the vocab lists `fr-sci-k` and `fr-sci-g3` ("Sciences en français") are built from it. An independent review settled on "la force à distance" for non-contact force (Science North's Ontario Grade 3 French lessons).

**Open:**
- **Supabase is connected.**
  - The project is `kidsstudy` (ref `wjlpmozilustuvfkdrla`, region ca-central-1), created on 2026-12-13.
  - `supabase/schema.sql` is applied, and row-level security was checked: signed-out reads return nothing and inserts are refused.
  - Where the keys live:
    - `.env.production` (committed) holds the public URL and anon key for the Vercel build.
    - `.env.local` (local only) holds the same two values for local runs.
    - `.env.secrets.local` (local only) holds every key: service_role, database password and connection string.
  - Still open: if the site moves off `*.vercel.app`, add its domain to Auth › URL Configuration. The Site URL is currently `http://localhost:5173`. Nobody has tested a real sign-in yet.
- **Ottawa IB, still unsettled:**
  - OCDSB's criteria beyond the written questionnaire, and any fees.
  - Whether a bilingual IB Diploma is possible at OCDSB.
  - Which IB programmes Elmwood offers, and whether Pierre-de-Blois is authorized.
  - Re-check `src/ib/roadmap.js` once a year: the dates in it describe the 2026–27 cycle.
