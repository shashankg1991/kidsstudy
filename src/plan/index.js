// Today's plan (a short daily checklist that ticks itself as the child works) and the reading log.
import * as U from '../core/util.js';
import { store, save, activeProfile, activeTrack } from '../core/store.js';
import { route } from '../core/router.js';
import { setView, crumbs, $id } from '../core/ui.js';
import { track, today } from '../core/track.js';
import { modules } from '../core/registry.js';
import { todaysSessions } from '../yearplan/index.js';
import * as C from '../core/completion.js';

// goal: answers (questions answered), done (activities finished) or minutes (reading).
const DEFAULT_PLAN = {
  k: [
    { module: 'reading', label: 'Read together', goal: { minutes: 15 } },
    { module: 'phonics', label: 'Letter sounds game', goal: { answers: 10 } },
    { module: 'vocab', label: "Today's words", goal: { answers: 6 } },
    { module: 'math', label: 'Math', goal: { answers: 10 } },
    { module: 'spelling', label: 'Spelling: build 5 words', goal: { answers: 5 } },
    { module: 'coding', label: 'One coding puzzle', goal: { done: 1 } },
    { module: 'grammar', label: 'Sentence game', goal: { answers: 6 }, days: [2, 4] },
    { module: 'science', label: 'Science lesson', goal: { done: 1 }, days: [1, 3, 5] },
    { module: 'typing', label: 'Find the letter', goal: { done: 1 }, days: [2, 4, 6] },
  ],
  g3: [
    { module: 'reading', label: 'Read on your own', goal: { minutes: 20 } },
    { module: 'math', label: 'Math practice or a sprint', goal: { answers: 15 } },
    { module: 'ccat', label: 'CCAT puzzles', goal: { answers: 10 } },
    { module: 'vocab', label: "Today's words (English or French)", goal: { answers: 8 } },
    { module: 'spelling', label: 'Spelling list or dictée', goal: { answers: 10 } },
    { module: 'grammar', label: 'Grammar practice', goal: { answers: 8 } },
    { module: 'coding', label: 'Two coding puzzles', goal: { done: 2 } },
    { module: 'typing', label: 'A typing lesson', goal: { done: 1 } },
    { module: 'science', label: 'Science lesson or quiz', goal: { done: 1 }, days: [1, 3, 5] },
    { module: 'ib', label: 'Reading passage or writing', goal: { answers: 5 }, days: [2, 4, 6] },
  ],
};
// Reading over a school year: the daily minutes goal on this many days, and different books read.
const READING_DAYS = 200;
const BOOKS_GOAL = { k: 100, g3: 25 };
const HREF = { reading: '#/plan/reading' };
const planFor = () => store.plan || DEFAULT_PLAN[activeTrack()];
// days: weekdays an item is due (0 = Sunday); no days = every day. Optional (bonus) items never count.
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const weekday = (day) => new Date(day + 'T12:00').getDay();
const isDue = (x, day) => !x.optional && (!x.days || !x.days.length || x.days.includes(weekday(day)));
const daysLabel = (x) => (x.days && x.days.length && x.days.length < 7 ? x.days.map((n) => WD[n]).join(', ') : '');
const tag = (x, day) => (x.optional ? ' <small class="muted">(bonus)</small>' : daysLabel(x) ? ` <small class="muted">(${daysLabel(x)}${isDue(x, day) ? '' : ': not today'})</small>` : '');
const dayStats = (d) => store.activity[d] || {};
function progressOf(item, d) {
  const m = dayStats(d)[item.module] || {};
  const [k, goal] = Object.entries(item.goal)[0];
  const have = m[k] || 0;
  return { have, goal, unit: k, pct: Math.min(1, have / goal) };
}
const dayDone = (d) => planFor().filter((x) => isDue(x, d)).every((x) => progressOf(x, d).pct >= 1);
const lastDays = (n) =>
  U.range(0, n - 1).map((i) => {
    const d = new Date();
    d.setDate(d.getDate() - i);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
function streak() {
  let s = 0;
  const days = lastDays(400);
  for (let i = 0; i < days.length; i++) {
    if (dayDone(days[i])) s++;
    else if (i > 0) break; // today may still be in progress
  }
  return s;
}
const unitWord = { answers: 'questions', done: 'done', minutes: 'minutes' };

// Today's sessions from the 5-year plan (parent, tutor and self-directed time).
function yearCard() {
  const t = todaysSessions();
  if (!t.sessions.length) return '';
  return `<div class="card"><h2>🗓️ From the year plan: ${t.day[0].toUpperCase() + t.day.slice(1)}</h2>
<ul class="year-today">${t.sessions.map((s) => `<li><span class="who-tag ${s.who}">${s.label || s.who}</span> <small class="muted">${s.time}</small> ${s.title}</li>`).join('')}</ul>
<div class="row"><a class="btn primary" href="${t.href}">Open today's sessions (${t.ticked} of ${t.sessions.length} ticked)</a></div></div>`;
}

function todayPage() {
  const p = activeProfile();
  if (!p) return (location.hash = '#/profiles');
  const d = today();
  const items = planFor();
  const core = items.filter((x) => isDue(x, d));
  const doneCount = core.filter((x) => progressOf(x, d).pct >= 1).length;
  const week = lastDays(7).reverse();
  setView(`${crumbs([['Today']])}
<section class="hero plan"><h1>${p.avatar} ${U.esc(p.name)}'s plan for today</h1>
<p>${doneCount === core.length ? '🎉 All done for today! Anything more is a bonus.' : `${doneCount} of ${core.length} done. About ${activeTrack() === 'k' ? '20–30' : '45–60'} minutes in all; split it up if you like.`} ${streak() > 1 ? `🔥 ${streak()} days in a row.` : ''}</p>
<p><b>Today: ${C.pct(dayProgress(store, activeTrack(), d).pct)}</b></p>${C.bar(dayProgress(store, activeTrack(), d).pct, 'good')}</section>
<div class="plan-list">${items.map((x) => {
    const pr = progressOf(x, d);
    const mod = modules.find((m) => m.id === x.module) || { emoji: '📚', href: HREF[x.module] || '#/' };
    return `<a class="plan-item ${pr.pct >= 1 ? 'done' : ''} ${isDue(x, d) || x.optional ? '' : 'not-today'}" href="${HREF[x.module] || mod.href}"><span class="pi-check">${pr.pct >= 1 ? '✅' : '⬜'}</span><span class="pi-emoji">${mod.emoji}</span>
<span class="pi-body"><b>${U.esc(x.label)}</b>${tag(x, d)}<span class="progress"><i style="width:${pr.pct * 100}%"></i></span><small>${pr.have} / ${pr.goal} ${unitWord[pr.unit]}</small></span></a>`;
  }).join('')}</div>
<div class="card"><h2>This week</h2><div class="week">${week.map((w) => {
    const all = dayStats(w);
    const n = Object.values(all).reduce((s, m) => s + (m.answers || 0) + (m.done || 0), 0);
    const mins = (all.reading || {}).minutes || 0;
    return `<div class="wk-day ${dayDone(w) ? 'full' : n ? 'some' : ''}"><b>${new Date(w + 'T12:00').toLocaleDateString(undefined, { weekday: 'short' })}</b><span>${dayDone(w) ? '✅' : n ? '🟡' : '·'}</span><small>${n} tasks</small><small>📚 ${mins} min</small></div>`;
  }).join('')}</div></div>
${yearCard()}
<div class="row"><a class="btn" href="#/plan/reading">📚 Reading log</a><a class="btn" href="#/plan/edit">✏️ Change the plan</a><a class="btn" href="#/checkups">🏅 Check-ups</a></div>
<div class="card long-game"><h2>🌱 The long game (for parents)</h2>
<p>No app, test score or plan guarantees a place at any particular university. What builds a strong learner over the years is simple and steady:</p>
<ul><li><b>Reading every day</b>, more and harder books over time, and talking about them.</li>
<li><b>Solid math</b>: fast facts, and explaining how a problem was solved.</li>
<li><b>Writing</b> often: notes, stories, letters, opinions.</li>
<li><b>Curiosity</b>: questions, experiments, museums, nature, building things.</li>
<li><b>One or two real interests</b> followed deeply (music, a sport, coding, art), chosen by the child.</li>
<li><b>Sleep, play and kindness.</b> They matter as much as practice.</li></ul>
<p class="muted">Keep sessions short and positive. If it starts to feel like a chore, do less, not more.</p></div>`);
}

function editPlan() {
  const items = planFor().map((x) => Object.assign({}, x, { goal: Object.assign({}, x.goal) }));
  setView(`${crumbs([['Today', '#/plan'], ['Change the plan']])}<h1>✏️ Change the plan</h1>
<p class="muted">Set the goal for each activity and the days it is due. An activity counts toward the day's percentage only on its days. Tick "bonus" for things that never count.</p>
<div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Activity</th><th>Goal</th><th>Days</th><th>Bonus</th></tr></thead><tbody>
${items.map((x, i) => {
    const [k, v] = Object.entries(x.goal)[0];
    const on = (n) => !x.days || !x.days.length || x.days.includes(n);
    return `<tr><td>${U.esc(x.label)}</td><td><input type="number" min="0" max="120" value="${v}" data-goal="${i}" style="width:70px"> ${unitWord[k]}</td>
<td class="day-picks">${[1, 2, 3, 4, 5, 6, 0].map((n) => `<label><input type="checkbox" data-day="${i}" value="${n}" ${on(n) ? 'checked' : ''}>${WD[n].slice(0, 2)}</label>`).join('')}</td>
<td><input type="checkbox" data-opt="${i}" ${x.optional ? 'checked' : ''}></td></tr>`;
  }).join('')}</tbody></table></div>
<div class="row"><button class="btn primary" id="savePlan" type="button">Save</button><button class="btn" id="resetPlan" type="button">Back to the suggested plan</button></div></div>`);
  $id('savePlan').addEventListener('click', () => {
    document.querySelectorAll('[data-goal]').forEach((inp) => {
      const x = items[+inp.dataset.goal];
      const k = Object.keys(x.goal)[0];
      x.goal[k] = Math.max(0, +inp.value || 0);
    });
    document.querySelectorAll('[data-opt]').forEach((c) => (items[+c.dataset.opt].optional = c.checked));
    items.forEach((x, i) => {
      const days = [...document.querySelectorAll(`[data-day="${i}"]:checked`)].map((c) => +c.value).sort();
      if (days.length && days.length < 7) x.days = days;
      else delete x.days; // all or none ticked: every day
    });
    store.plan = items.filter((x) => Object.values(x.goal)[0] > 0);
    save();
    location.hash = '#/plan';
  });
  $id('resetPlan').addEventListener('click', () => {
    store.plan = null;
    save();
    location.hash = '#/plan';
  });
}

function readingPage(prefill) {
  const p = activeProfile();
  if (!p) return (location.hash = '#/profiles');
  const log = store.reading;
  const week = lastDays(7), month = new Date().toISOString().slice(0, 7);
  const minsIn = (days) => log.filter((r) => days.includes(r.day)).reduce((s, r) => s + (+r.minutes || 0), 0);
  const days14 = lastDays(14).reverse();
  const max = Math.max(20, ...days14.map((d) => minsIn([d])));
  const titles = new Set(log.map((r) => r.title.toLowerCase()));
  setView(`${crumbs([['Today', '#/plan'], ['Reading log']])}<h1>📚 ${U.esc(p.name)}'s reading log</h1>
<div class="stat-row"><div class="stat"><b>${minsIn(week)}</b><span>minutes this week</span></div><div class="stat"><b>${log.filter((r) => r.day.startsWith(month)).length}</b><span>entries this month</span></div><div class="stat"><b>${titles.size}</b><span>different books</span></div></div>
<div class="card"><h2>Add reading</h2><div class="form-grid">
<label>Book title<input id="rTitle" type="text" autocomplete="off" list="rTitles" value="${U.esc(prefill || '')}"></label><datalist id="rTitles">${[...new Set(log.map((r) => r.title))].map((t) => `<option value="${U.esc(t)}">`).join('')}</datalist>
<label>Author (optional)<input id="rAuthor" type="text" autocomplete="off"></label>
<label>Minutes<input id="rMin" type="number" min="1" max="300" value="${activeTrack() === 'k' ? 15 : 20}"></label>
<label>How<select id="rHow"><option>Read on my own</option><option>Read together</option><option>Read to me</option><option>Audiobook</option></select></label>
<label>Date<input id="rDay" type="date" value="${today()}"></label>
<label>A word or two about it (optional)<input id="rNote" type="text" autocomplete="off" placeholder="Favourite part, new word…"></label></div>
<div class="row"><button class="btn primary" id="rAdd" type="button">➕ Add</button><span id="rMsg" class="muted"></span></div></div>
<div class="card"><h2>Last 14 days</h2><div class="bars-chart">${days14.map((d) => {
    const m = minsIn([d]);
    return `<div class="bc-col" title="${d}: ${m} min"><span class="bc-bar" style="height:${(m / max) * 100}%"></span><small>${new Date(d + 'T12:00').getDate()}</small></div>`;
  }).join('')}</div></div>
${log.length ? `<div class="card"><h2>All reading</h2><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Date</th><th>Book</th><th>Minutes</th><th>How</th><th>Notes</th><th></th></tr></thead><tbody>${log.slice().reverse().slice(0, 200).map((r) => `<tr><td>${r.day}</td><td>${U.esc(r.title)}${r.author ? ` <small class="muted">${U.esc(r.author)}</small>` : ''}</td><td>${r.minutes}</td><td>${U.esc(r.how || '')}</td><td>${U.esc(r.note || '')}</td><td><button class="btn small" type="button" data-del="${r.id}">✕</button></td></tr>`).join('')}</tbody></table></div></div>` : ''}`);
  $id('rAdd').addEventListener('click', () => {
    const title = $id('rTitle').value.trim();
    const minutes = Math.max(0, +$id('rMin').value || 0);
    if (!title || !minutes) return ($id('rMsg').textContent = 'Add a title and the minutes.');
    const r = { id: 'r' + Date.now(), day: $id('rDay').value || today(), title, author: $id('rAuthor').value.trim(), minutes, how: $id('rHow').value, note: $id('rNote').value.trim() };
    store.reading.push(r);
    // Reading minutes count toward that day's plan.
    const day = (store.activity[r.day] = store.activity[r.day] || {});
    const m = (day.reading = day.reading || { answers: 0, right: 0, done: 0, minutes: 0 });
    m.done++;
    save();
    track({ kind: 'reading', module: 'reading', day: r.day, title, author: r.author, minutes: 0, how: r.how, note: r.note, readMinutes: minutes });
    m.minutes += minutes;
    save();
    readingPage();
  });
  document.querySelectorAll('[data-del]').forEach((b) =>
    b.addEventListener('click', () => {
      const r = store.reading.find((x) => x.id === b.dataset.del);
      if (!r || !confirm(`Remove "${r.title}" (${r.minutes} min)?`)) return;
      store.reading = store.reading.filter((x) => x !== r);
      const m = (store.activity[r.day] || {}).reading;
      if (m) m.minutes = Math.max(0, m.minutes - r.minutes);
      save();
      readingPage();
    }),
  );
}

export function register() {
  route('plan', todayPage);
  route('plan/edit', editPlan);
  route('plan/reading', readingPage);
}

// The "Due today" card on the home page: today's checklist, plus reviews other modules report as due
// (a module's info.due() returns [{ label, n, href }]).
// A day's share of the plan for any child's data: each item due that day counts up to its goal (partial credit).
function dayProgress(data, tr, day) {
  const items = (data.plan || DEFAULT_PLAN[tr]).filter((x) => isDue(x, day));
  const act = (data.activity || {})[day] || {};
  const per = items.map((x) => {
    const [k, goal] = Object.entries(x.goal)[0];
    return Math.min(1, ((act[x.module] || {})[k] || 0) / goal);
  });
  return { pct: C.mean(per), done: per.filter((p) => p >= 1).length, total: items.length };
}

function homeCard() {
  const d = today();
  const items = planFor();
  const core = items.filter((x) => isDue(x, d));
  const left = core.filter((x) => progressOf(x, d).pct < 1);
  const tp = dayProgress(store, activeTrack(), d);
  const p = activeProfile();
  const j = p ? C.journeys(p, store)[0] : null;
  const reviews = modules.flatMap((m) => (m.due ? m.due(activeTrack()) || [] : [])).filter((r) => r.n > 0);
  const row = (x) => {
    const pr = progressOf(x, d);
    const mod = modules.find((m) => m.id === x.module) || { emoji: '📚', href: HREF[x.module] || '#/' };
    return `<a class="due-item ${pr.pct >= 1 ? 'done' : ''} ${isDue(x, d) || x.optional ? '' : 'not-today'}" href="${HREF[x.module] || mod.href}"><span>${pr.pct >= 1 ? '✅' : '⬜'}</span><span>${mod.emoji}</span><span class="di-label">${U.esc(x.label)}${tag(x, d)}</span><small>${pr.have}/${pr.goal} ${unitWord[pr.unit]}</small></a>`;
  };
  return `<section class="card due-today"><h2>📌 Due today <span class="pct-pill">${C.pct(tp.pct)}</span> ${left.length ? `<small>${core.length - left.length} of ${core.length} done</small>` : '<small>🎉 all done!</small>'}</h2>
${C.bar(tp.pct, tp.pct >= 1 ? 'good' : '')}
<p class="due-year"><a href="#/progress">📈 This school year: ${C.pct(C.contentPct(activeTrack(), store))} of the content mastered${j ? ` · ${U.esc(j.short || j.status)}` : ''} →</a></p>
<div class="due-list">${items.map(row).join('')}</div>
${reviews.length ? `<h3>🔁 Ready to review</h3><div class="due-list">${reviews.map((r) => `<a class="due-item" href="${r.href}"><span>🔁</span><span class="di-label">${U.esc(r.label)}</span><small>${r.n} word${r.n === 1 ? '' : 's'}</small></a>`).join('')}</div>` : ''}
<div class="row"><a class="btn small" href="#/plan">Open today's plan</a><a class="btn small" href="#/plan/edit">Change the plan</a></div></section>`;
}

// Reading this school year, as an area of the progress report: minutes against the daily goal on
// READING_DAYS days, and different books against BOOKS_GOAL.
function progress(tr, data) {
  const start = C.schoolYear().start;
  const from = `${start.getFullYear()}-09-01`;
  const log = (data.reading || []).filter((r) => r.day >= from);
  const daily = ((data.plan || DEFAULT_PLAN[tr]).find((x) => x.module === 'reading') || { goal: { minutes: tr === 'k' ? 15 : 20 } }).goal.minutes || 15;
  const minutesGoal = daily * READING_DAYS;
  const minutes = log.reduce((s, r) => s + (+r.minutes || 0), 0);
  const books = new Set(log.map((r) => r.title.trim().toLowerCase())).size;
  return [
    C.item('reading-minutes', `Minutes read: ${minutes} of ${minutesGoal.toLocaleString()} (${daily} a day on ${READING_DAYS} days)`, minutes / minutesGoal, '#/plan/reading'),
    C.item('reading-books', `Different books: ${books} of ${BOOKS_GOAL[tr]}`, books / BOOKS_GOAL[tr], '#/plan/reading'),
  ];
}

export const info = {
  homeCard,
  dayProgress,
  progress,
  areaTitle: 'Reading',
  areaEmoji: '📚',
  id: 'plan',
  href: '#/plan',
  emoji: '📅',
  title: 'Today and reading log',
  tracks: ['k', 'g3'],
  who: { k: 'For every day', g3: 'For every day' },
  text: 'A short daily plan that ticks itself off, a reading log with minutes and books, and a 7-day view.',
};
