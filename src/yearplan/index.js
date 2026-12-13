// Year plan: the original "Academic Excellence Plan" (Ottawa, Ontario curriculum, Early French Immersion).
// Five years per child, each with a weekly rhythm, 7 different days of sessions (parent, tutor, self-directed),
// books and milestones; plus the resource library. Sessions link to the matching practice in this app.
import * as U from '../core/util.js';
import { list } from '../content.js';
import { store, save, activeProfile, activeTrack, trackOf } from '../core/store.js';
import { schoolYear } from '../core/completion.js';
import { route } from '../core/router.js';
import { setView, crumbs, $id } from '../core/ui.js';
import { track, today } from '../core/track.js';

const PLANS = { kinder: list('yearplan/years-kinder'), grade3: list('yearplan/years-grade3') };
const RESOURCES = list('yearplan/resources')[0] || {};
const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const DAY_NAME = { monday: 'Monday', tuesday: 'Tuesday', wednesday: 'Wednesday', thursday: 'Thursday', friday: 'Friday', saturday: 'Saturday', sunday: 'Sunday' };
const SEASONS = { fall: 'Fall (Sep–Dec)', winter: 'Winter (Jan–Mar)', spring: 'Spring (Apr–Jun)', summer: 'Summer (Jul–Aug)' };
const WHO = { parent: 'Parent', tutor: 'Tutor', self: 'Self-directed' };
const GRADE_NUM = { k: 0, g1: 1, g2: 2, g3: 3, g4: 4, g5: 5, g6: 6 };

const planKid = () => (activeTrack() === 'k' ? 'kinder' : 'grade3');
// The year of the plan that matches the child's grade (kindergarten starts at the Grade 1 plan).
function defaultYear(kid) {
  const p = activeProfile();
  const g = p ? GRADE_NUM[p.grade] ?? 3 : 3;
  const first = kid === 'kinder' ? 1 : 3;
  return Math.min(5, Math.max(1, g - first + 1));
}
const seasonNow = () => {
  const m = new Date().getMonth() + 1;
  return m >= 9 ? 'fall' : m <= 3 ? 'winter' : m <= 6 ? 'spring' : 'summer';
};
const dayNow = () => DAYS[(new Date().getDay() + 6) % 7];
function sessionsFor(kid, year, day, season) {
  const y = PLANS[kid][year - 1];
  if (!y) return [];
  return ((y.seasonal || {})[season] || {})[day] || y.days[day] || [];
}

// Where in this app to practise what a session is about.
function practiceLink(s, kid) {
  const t = `${s.subject} ${s.title} ${s.activity}`.toLowerCase();
  const k = kid === 'kinder';
  if (/phonic|letter sound|decod/.test(t)) return ['#/phonics', '🔤 Letter sounds'];
  if (/french|🇫🇷|fran/.test(t)) return ['#/vocab', '🗣️ French words'];
  if (/coding|scratch|💻|program/.test(t)) return ['#/coding', '🤖 Coding puzzles'];
  if (/typing|keyboard/.test(t)) return ['#/typing', '⌨️ Typing'];
  if (/science|🔬|stem|experiment/.test(t)) return ['#/science', '🔬 Science'];
  if (/logic|reasoning|puzzle|ccat|gifted/.test(t) && !k) return ['#/ccat', '🧠 Reasoning puzzles'];
  if (/math|🔢|number|multipl|fraction|amc|kangaroo|gauss/.test(t)) return ['#/math', '🔢 Math practice'];
  if (/writ|✍️|journal|paragraph/.test(t) && !k) return ['#/ib/practice/ib-writing', '📝 Writing'];
  if (/read|📖|📚|book|library/.test(t)) return ['#/plan/reading', '📚 Log the reading'];
  return null;
}

function yearPage(kidArg, yearArg) {
  const kid = kidArg === 'kinder' || kidArg === 'grade3' ? kidArg : planKid();
  const year = Math.min(5, Math.max(1, +yearArg || defaultYear(kid)));
  const y = PLANS[kid][year - 1];
  if (!y) return setView('<p class="card">The year plans are not loaded.</p>');
  const mk = `${kid}-${year}`;
  const done = (store.milestones = store.milestones || {})[mk] || [];
  const p = activeProfile();
  setView(`<div class="yearplan">${crumbs([['Year plan']])}
<section class="hero yearplan"><h1>🗓️ Year plan${p ? ` · ${p.avatar} ${U.esc(p.name)}` : ''}</h1>
<p>The 5-year plan from the original planner: a weekly rhythm, a full schedule for every day of the week (parent, tutor and self-directed time), books and milestones, built on the Ontario curriculum and Ottawa's Early French Immersion.</p>
<div class="chips">${['kinder', 'grade3'].map((k) => `<a class="chip ${k === kid ? 'on' : ''}" href="#/year/${k}/${k === kid ? year : defaultYear(k)}">${k === 'kinder' ? 'Kindergartner track' : 'Grade 3 track'}</a>`).join('')}</div>
<div class="chips">${PLANS[kid].map((x, i) => `<a class="chip ${i + 1 === year ? 'on' : ''}" href="#/year/${kid}/${i + 1}">Grade ${x.grade}</a>`).join('')}</div></section>
<div class="card plan-card"><p class="muted">Grade ${y.grade}${p && p.grade === 'k' && kid === 'kinder' && year === 1 ? ' (the plan starts at Grade 1; in kindergarten, use it gently as a guide)' : ''}</p>
<h2>${y.label}</h2><p class="lead">${y.theme}</p>
${y.curriculumNote ? `<div class="note-blue">📋 <b>Ontario curriculum context:</b> ${y.curriculumNote}</div>` : ''}
<div class="tip">🧭 <b>Coach note:</b> ${y.tip}</div></div>
<div class="card"><h2>Weekly rhythm</h2><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Day</th><th>Main focus</th><th>Also</th><th></th></tr></thead><tbody>
${y.weeklyRhythm.map((r) => `<tr><td><b>${r.day}</b></td><td>${r.focus}</td><td>${r.secondary}</td><td><a class="btn small" href="#/year/day/${kid}/${year}/${r.day.toLowerCase()}">Open day</a></td></tr>`).join('')}
<tr><td><b>Saturday</b></td><td>Enrichment and outings</td><td>Competitions, museums, clubs, projects</td><td><a class="btn small" href="#/year/day/${kid}/${year}/saturday">Open day</a></td></tr>
<tr><td><b>Sunday</b></td><td>Deep work and weekly review</td><td>Passion projects, parent–tutor check-in</td><td><a class="btn small" href="#/year/day/${kid}/${year}/sunday">Open day</a></td></tr></tbody></table></div>
<div class="row"><a class="btn primary" href="#/year/day/${kid}/${year}/${dayNow()}">📅 Open today (${DAY_NAME[dayNow()]})</a></div></div>
<div class="card"><h2>📚 Books for this year</h2><p class="muted">Tap a book to add it to the reading log.</p><div class="chips">${y.books.map((b) => `<a class="chip book" href="#/plan/reading/${encodeURIComponent(b.replace(/<[^>]+>/g, '').split(' — ')[0].split(' - ')[0])}">${b}</a>`).join('')}</div></div>
<div class="card"><h2>🏁 Grade ${y.grade} milestones <small>tick them off by June</small></h2>
<div class="checks">${y.milestones.map((m, i) => `<label><input type="checkbox" data-mile="${i}" ${done.includes(i) ? 'checked' : ''}> ${m}</label>`).join('')}</div>
<p class="muted">${done.length} of ${y.milestones.length} done</p></div>
<div class="row"><a class="btn" href="#/resources">📦 Resource library</a></div></div>`);
  document.querySelectorAll('[data-mile]').forEach((c) =>
    c.addEventListener('change', () => {
      const i = +c.dataset.mile;
      const arr = (store.milestones[mk] = (store.milestones[mk] || []).filter((x) => x !== i));
      if (c.checked) {
        arr.push(i);
        track({ kind: 'done', module: 'year', topic: 'milestone-' + mk + '-' + i });
      }
      save();
    }),
  );
}

function dayPage(kidArg, yearArg, dayArg, seasonArg) {
  const kid = kidArg === 'kinder' || kidArg === 'grade3' ? kidArg : planKid();
  const year = Math.min(5, Math.max(1, +yearArg || defaultYear(kid)));
  const day = DAYS.includes(dayArg) ? dayArg : dayNow();
  const season = SEASONS[seasonArg] ? seasonArg : seasonNow();
  const y = PLANS[kid][year - 1];
  const sessions = sessionsFor(kid, year, day, season);
  const dk = `${today()}|${kid}-${year}`;
  const ticked = ((store.sessionsDone = store.sessionsDone || {})[dk] || []);
  const isToday = day === dayNow();
  const weekend = day === 'saturday' || day === 'sunday';
  const base = `#/year/day/${kid}/${year}`;
  setView(`<div class="yearplan">${crumbs([['Year plan', `#/year/${kid}/${year}`], [`${DAY_NAME[day]}`]])}
<h1>📅 ${DAY_NAME[day]} · Grade ${y.grade} <span class="pill">${weekend ? 'Enrichment day' : 'School day'}</span></h1>
<div class="chips">${DAYS.map((d) => `<a class="chip ${d === day ? 'on' : ''}" href="${base}/${d}/${season}">${DAY_NAME[d].slice(0, 3)}${d === dayNow() ? ' •' : ''}</a>`).join('')}</div>
<div class="chips">${Object.entries(SEASONS).map(([k, v]) => `<a class="chip ${k === season ? 'on' : ''}" href="${base}/${day}/${k}">${v}</a>`).join('')}</div>
<p class="muted">${y.label} · Who: <span class="who-tag parent">Parent</span> <span class="who-tag tutor">Tutor</span> <span class="who-tag self">Self-directed</span>${isToday ? ' · Tick sessions as you finish them.' : ''}</p>
${sessions.map((s, i) => {
    const link = practiceLink(s, kid);
    return `<section class="session card who-${s.who}">
<div class="session-top"><span class="session-time">${s.time}</span><span class="who-tag ${s.who}">${s.label || WHO[s.who] || s.who}</span><b class="session-title">${s.title}</b><span class="session-subj">${s.subject}</span></div>
<p class="session-activity">${s.activity}</p>
<ol class="steps">${s.steps.map((x) => `<li>${x}</li>`).join('')}</ol>
${s.materials && s.materials.length ? `<p class="session-mat"><b>Materials:</b> ${s.materials.map((m) => `<span class="pill">${m}</span>`).join(' ')}</p>` : ''}
<p class="session-outcome">✓ ${s.outcome}</p>
${s.parentCue ? `<p class="session-cue">💬 <b>Parent:</b> ${s.parentCue}</p>` : ''}
<div class="row">${link ? `<a class="btn small" href="${link[0]}">Do it here: ${link[1]}</a>` : ''}${isToday ? `<label class="check-line"><input type="checkbox" data-sess="${i}" ${ticked.includes(i) ? 'checked' : ''}> Done</label>` : ''}</div></section>`;
  }).join('') || '<p class="card">No sessions for this day.</p>'}</div>`);
  document.querySelectorAll('[data-sess]').forEach((c) =>
    c.addEventListener('change', () => {
      const i = +c.dataset.sess;
      const arr = (store.sessionsDone[dk] = (store.sessionsDone[dk] || []).filter((x) => x !== i));
      if (c.checked) {
        arr.push(i);
        track({ kind: 'done', module: 'year', topic: `${kid}-${year}-${day}-${i}` });
      }
      // keep about 60 days of ticks
      const keys = Object.keys(store.sessionsDone).sort();
      if (keys.length > 120) keys.slice(0, keys.length - 120).forEach((k) => delete store.sessionsDone[k]);
      save();
    }),
  );
}

function resourcesPage(tab) {
  const keys = Object.keys(RESOURCES);
  const k = RESOURCES[tab] ? tab : keys[0];
  const r = RESOURCES[k];
  setView(`<div class="yearplan">${crumbs([['Year plan', '#/year'], ['Resources']])}<h1>📦 Resource library</h1>
<div class="chips">${keys.map((x) => `<a class="chip ${x === k ? 'on' : ''}" href="#/resources/${x}">${RESOURCES[x].label}</a>`).join('')}</div>
${r ? `<div class="grid">${r.cards.map((c) => `<article class="topic-card"><p class="muted">${c.type}</p><h3>${c.title}</h3><ul class="res-list">${c.items.map((i) => `<li>${i}</li>`).join('')}</ul></article>`).join('')}</div>` : '<p class="card">No resources loaded.</p>'}</div>`);
}

// For the Today page: today's sessions from the year plan.
export function todaysSessions() {
  const kid = planKid();
  const year = defaultYear(kid);
  const day = dayNow();
  const list_ = sessionsFor(kid, year, day, seasonNow());
  const ticked = ((store.sessionsDone || {})[`${today()}|${kid}-${year}`] || []).length;
  return { kid, year, day, sessions: list_, ticked, href: `#/year/day/${kid}/${year}/${day}` };
}

export function register() {
  route('year', yearPage);
  route('year/day', dayPage);
  route('resources', resourcesPage);
}

// The 5-year plan as a journey: which year the child is in, how many are left, and milestones ticked overall.
function journey(p, d) {
  const kid = trackOf(p.grade) === 'k' ? 'kinder' : 'grade3';
  const years = PLANS[kid];
  if (!years.length) return null;
  const n = years.length, first = kid === 'kinder' ? 1 : 3, last = first + n - 1;
  const g = GRADE_NUM[p.grade] ?? first;
  const sy = schoolYear();
  const startOf = (grade) => sy.y + (grade - g); // the calendar year that grade's school year starts
  const sl = (y) => `${y}–${String(y + 1).slice(2)}`;
  const ms = d.milestones || {};
  let total = 0, ticked = 0;
  const steps = years.map((y, i) => {
    const grade = first + i;
    const all = (y.milestones || []).length, dn = (ms[`${kid}-${i + 1}`] || []).length;
    total += all;
    ticked += dn;
    return { label: `Year ${i + 1}: Grade ${grade}`, when: sl(startOf(grade)), detail: `${dn} of ${all} milestones`, state: grade < g ? 'past' : grade === g ? 'now' : 'later' };
  });
  const before = g < first, after = g > last;
  const elapsed = before ? 0 : after ? n : g - first + (sy.summer ? 1 : sy.pct);
  const left = before
    ? `${n} years: ${sl(startOf(first))} to ${sl(startOf(last))}`
    : after
      ? 'All years done'
      : last - g === 0
        ? `Last year · ends June ${startOf(last) + 1}`
        : `${last - g} more year${last - g > 1 ? 's' : ''} after this one · ends June ${startOf(last) + 1}`;
  return {
    emoji: '🗓️',
    title: `5-year plan: Grades ${first}–${last}`,
    status: before ? `Starts in Grade ${first} (September ${startOf(first)})` : after ? `Finished (${n} years)` : `Year ${g - first + 1} of ${n} · Grade ${g}`,
    short: before ? `5-year plan starts September ${startOf(first)}` : after ? '5-year plan finished' : `Year ${g - first + 1} of ${n} of the plan`,
    left,
    timePct: elapsed / n,
    donePct: total ? ticked / total : 0,
    doneLabel: `Milestones (${ticked}/${total})`,
    steps,
    note: 'Time is how far through the 5 school years the child is. Milestones are the ones ticked on the <a href="#/year">year plan</a> pages.',
  };
}

export const info = {
  journey,
  id: 'year',
  href: '#/year',
  emoji: '🗓️',
  title: 'Year plan',
  tracks: ['k', 'g3'],
  who: { k: 'Grades 1–5 plan', g3: 'Grades 3–7 plan' },
  text: 'The 5-year plan: a weekly rhythm, every day of the week in detail (parent, tutor, self), books, milestones and Ottawa resources.',
};
