// Completion: how much of today's plan, this school year's content and the multi-year plans a child has done.
// Modules report their topics through info.progress(track, data) → [{ id, title, pct 0–1, href? }],
// the daily plan through info.dayProgress(data, track, day), and multi-year plans through info.journey(profile, data).
// Every function takes the child's data, so the family view can show every child, not only the active one.
import * as U from './util.js';
import * as S from './store.js';
import { modules } from './registry.js';
import { today } from './track.js';

export const MASTERED = 0.8;
export const GRADE_NUM = { k: 0, g1: 1, g2: 2, g3: 3, g4: 4, g5: 5, g6: 6 };
const clamp = (p) => Math.max(0, Math.min(1, p || 0));
export const item = (id, title, pct, href) => ({ id, title, pct: clamp(pct), href });
// A topic scored as "best of n" (most practice topics).
export const fromBest = (id, title, s, href) => item(id, title, s && s.best !== null && s.best !== undefined ? s.best / (s.n || 10) : 0, href);
export const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
export const pct = (p) => `${Math.round(clamp(p) * 100)}%`;
export const bar = (p, cls) => `<div class="progress ${cls || ''}"><i style="width:${clamp(p) * 100}%"></i></div>`;
export const ring = (p, label) => `<div class="ring" style="--p:${Math.round(clamp(p) * 100)}"><span>${pct(p)}</span>${label ? `<small>${label}</small>` : ''}</div>`;

// The Ontario school year, 1 September to 30 June. In July and August the year just finished counts as 100%.
export function schoolYear(date) {
  date = date || new Date();
  const y = date.getMonth() >= 8 ? date.getFullYear() : date.getFullYear() - 1;
  const start = new Date(y, 8, 1), end = new Date(y + 1, 5, 30, 23, 59);
  return { y, label: `${y}–${String(y + 1).slice(2)}`, start, end, pct: clamp((date - start) / (end - start)), summer: date > end };
}

const planModule = () => modules.find((m) => m.dayProgress);
export const dayProgress = (d, track, day) => (planModule() ? planModule().dayProgress(d, track, day || today()) : { pct: 0, done: 0, total: 0 });

// Every check-up for a track, one topic each: passed = 100%; otherwise the best score so far
// (check-ups with their own page, such as the Spell-a-thon, count 0% until passed).
function checkupItems(track, d) {
  return modules
    .filter((m) => m.checkups && (!m.tracks || m.tracks.includes(track)))
    .flatMap((m) => {
      try {
        return (m.checkups(track) || []).map((c) => {
          let p = 0;
          if (c.resultOf) p = (c.resultOf(d) || {}).passed ? 1 : 0;
          else {
            const r = (d.tests || {})[c.id];
            p = r ? (r.passed ? 1 : r.best / (r.total || 1)) : 0;
          }
          return item(c.id, `${m.emoji} ${c.title}`, p, '#/checkups');
        });
      } catch (e) {
        return [];
      }
    });
}

// Each area's topics for a child, with the area's average. Check-ups are an area of their own.
export function areas(track, d) {
  const make = (m, items) => ({ m, items, pct: mean(items.map((i) => i.pct)), mastered: items.filter((i) => i.pct >= MASTERED).length });
  const list = modules
    .filter((m) => m.progress && (!m.tracks || m.tracks.includes(track)))
    .map((m) => make({ emoji: m.areaEmoji || m.emoji, title: m.areaTitle || m.title, href: m.href }, m.progress(track, d) || []));
  list.push(make({ emoji: '🏅', title: 'Check-ups', href: '#/checkups' }, checkupItems(track, d)));
  return list.filter((a) => a.items.length);
}
export const contentPct = (track, d) => mean(areas(track, d).map((a) => a.pct));

// Days this school year on which the whole plan was done, counted from the first day with any activity.
export function planDays(d, track) {
  const sy = schoolYear();
  const fmt = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
  const first = Object.keys(d.activity || {}).sort().find((k) => k >= fmt(sy.start));
  if (!first) return { done: 0, days: 0, pct: 0 };
  let done = 0, days = 0;
  for (let x = new Date(first + 'T12:00'); fmt(x) <= today(); x.setDate(x.getDate() + 1)) {
    days++;
    if (dayProgress(d, track, fmt(x)).pct >= 1) done++;
  }
  return { done, days, pct: days ? done / days : 0 };
}

export const journeys = (p, d) => modules.filter((m) => m.journey).map((m) => m.journey(p, d)).filter(Boolean);

function journeyHTML(j) {
  return `<div class="card journey"><h2>${j.emoji} ${U.esc(j.title)}</h2>
<p class="j-head"><b>${U.esc(j.status)}</b>${j.left ? ` · ${U.esc(j.left)}` : ''}</p>
<div class="j-bars"><label>Time ${bar(j.timePct)} <span>${pct(j.timePct)}</span></label>${j.donePct !== undefined ? `<label>${U.esc(j.doneLabel || 'Done')} ${bar(j.donePct, 'good')} <span>${pct(j.donePct)}</span></label>` : ''}</div>
${j.steps ? `<ol class="j-steps">${j.steps.map((s) => `<li class="${s.state}"><b>${U.esc(s.label)}</b> <small>${U.esc(s.when)}</small>${s.detail ? ` <small class="muted">${U.esc(s.detail)}</small>` : ''}</li>`).join('')}</ol>` : ''}
${j.note ? `<p class="muted">${j.note}</p>` : ''}</div>`;
}

// The completion section of a child's progress page.
export function completionHTML(p, d) {
  const track = S.trackOf(p.grade);
  const t = dayProgress(d, track);
  const sy = schoolYear();
  const pd = planDays(d, track);
  const as = areas(track, d);
  const content = mean(as.map((a) => a.pct));
  return `<section class="completion">
<div class="grid comp-top">
<div class="card comp-card"><h2>📅 Today</h2>${ring(t.pct)}<p>${t.done} of ${t.total} plan items due today done</p><a class="btn small" href="#/plan">Today's plan</a></div>
<div class="card comp-card"><h2>📚 This school year's content</h2>${ring(content)}<p>${as.reduce((s, a) => s + a.mastered, 0)} of ${as.reduce((s, a) => s + a.items.length, 0)} topics mastered (${Math.round(MASTERED * 100)}%+)</p></div>
<div class="card comp-card"><h2>🗓️ School year ${sy.label}</h2>${ring(sy.pct, sy.summer ? 'summer' : 'of the year gone')}<p>Whole plan done on <b>${pd.done}</b> of ${pd.days} day${pd.days === 1 ? '' : 's'}${pd.days ? ` (${pct(pd.pct)})` : ''}</p></div>
</div>
<div class="card"><h2>By area and topic</h2><p class="muted">Each topic's percentage is the best score so far (for lists of words: the share learned). Reading counts minutes and different books against a goal for the school year; a check-up counts 100% once passed. A topic counts as mastered at ${Math.round(MASTERED * 100)}%. Tap an area to see its topics.</p>
${as.map((a) => `<details class="area-row"><summary><span class="ar-name">${a.m.emoji} ${U.esc(a.m.title)}</span>${bar(a.pct)}<span class="ar-pct">${pct(a.pct)}</span><small class="muted">${a.mastered}/${a.items.length} mastered</small></summary>
<div class="topic-rows">${a.items.map((i) => `<div class="topic-row"><span>${i.href ? `<a href="${i.href}">${U.esc(i.title)}</a>` : U.esc(i.title)}</span>${bar(i.pct, i.pct >= MASTERED ? 'good' : '')}<span>${pct(i.pct)}</span></div>`).join('')}</div></details>`).join('')}</div>
<h2>🧭 Multi-year plans</h2>${journeys(p, d).map(journeyHTML).join('') || '<p class="muted">None.</p>'}
</section>`;
}

// One line per child for the family view.
export function familyHTML() {
  const ps = S.profiles();
  if (ps.length < 2) return '';
  return `<div class="card family"><h2>👨‍👩‍👧 Family today</h2><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Child</th><th>Today</th><th>This year's content</th><th>Multi-year plan</th></tr></thead><tbody>
${ps.map((p) => {
    const d = S.profileData(p.id) || S.defaults();
    const track = S.trackOf(p.grade);
    const t = dayProgress(Object.assign(S.defaults(), d), track);
    const c = contentPct(track, Object.assign(S.defaults(), d));
    const j = journeys(p, Object.assign(S.defaults(), d))[0];
    return `<tr><td><b>${p.avatar} ${U.esc(p.name)}</b> <small class="muted">${S.GRADES[p.grade] || ''}</small></td><td>${bar(t.pct)} ${pct(t.pct)} <small class="muted">${t.done}/${t.total}</small></td><td>${bar(c)} ${pct(c)}</td><td>${j ? `${U.esc(j.status)} ${bar(j.timePct)}` : ''}</td></tr>`;
  }).join('')}</tbody></table></div></div>`;
}
