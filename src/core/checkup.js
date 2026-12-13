// Check-ups: short tests of what a child has already learned. No hints during the test; marks and
// explanations at the end. A pass (80% by default) earns a badge. Results are saved and sent to the cloud.
import * as U from './util.js';
import { store, save, activeProfile, activeTrack } from './store.js';
import { route } from './router.js';
import { setView, crumbs, $id, keys, optionsHTML, canRead, speakQuestion, reviewItem } from './ui.js';
import { track } from './track.js';
import { modules } from './registry.js';

export const PASS = 0.8;

export function result(id) {
  return store.tests[id] || null;
}
function record(c, score, total, answers) {
  const passed = score / total >= (c.pass || PASS);
  const prev = store.tests[c.id] || { best: 0, tries: 0, history: [] };
  const r = { title: c.title, best: Math.max(prev.best, score), last: score, total, passed: passed || !!prev.passed, tries: prev.tries + 1, when: new Date().toISOString(), history: (prev.history || []).concat([{ score, total, when: new Date().toISOString() }]).slice(-10) };
  store.tests[c.id] = r;
  save();
  track({ kind: 'test', testId: c.id, title: c.title, score, total, passed, detail: { wrong: answers.filter((a) => !a.ok).map((a) => a.key) } });
  return passed;
}

// All check-ups for the active child's track, grouped by module.
export function allCheckups() {
  const t = activeTrack();
  return modules
    .filter((m) => m.checkups && (!m.tracks || m.tracks.includes(t)))
    .map((m) => ({ m, list: m.checkups(t) || [] }))
    .filter((g) => g.list.length);
}
const findCheckup = (id) => {
  for (const g of allCheckups()) {
    const c = g.list.find((x) => x.id === id);
    if (c) return { c, m: g.m };
  }
  return null;
};

export function badge(id, c) {
  if (c && c.resultOf) {
    const x = c.resultOf();
    if (!x) return '<span class="cu-badge none">Not taken</span>';
    return x.passed ? `<span class="cu-badge pass">🏅 Passed · ${x.label}</span>` : `<span class="cu-badge try">${x.label} · keep going</span>`;
  }
  const r = result(id);
  if (!r) return '<span class="cu-badge none">Not taken</span>';
  return r.passed ? `<span class="cu-badge pass">🏅 Passed · best ${r.best}/${r.total}</span>` : `<span class="cu-badge try">Best ${r.best}/${r.total} · try again</span>`;
}

export function checkupCard(c) {
  const locked = c.ready !== true;
  return `<article class="topic-card checkup ${locked ? 'locked' : ''}"><div class="tc-head"><span class="tc-emoji">${c.emoji || '📝'}</span><h3>${c.title}</h3></div>
<p>${c.desc || ''}</p><div class="tc-stats">${locked ? `🔒 ${c.ready}` : badge(c.id, c)}</div>
<div class="tc-actions">${locked ? '' : `<a class="btn primary" href="${c.href || '#/checkup/' + encodeURIComponent(c.id)}">${result(c.id) ? 'Take it again' : 'Start check-up'}</a>`}</div></article>`;
}

function page() {
  const p = activeProfile();
  const groups = allCheckups();
  const all = groups.flatMap((g) => g.list);
  const passed = all.filter((c) => (c.resultOf ? (c.resultOf() || {}).passed : (result(c.id) || {}).passed)).length;
  setView(`${crumbs([['Check-ups']])}
<section class="hero"><h1>🏅 Check-ups${p ? ` for ${U.esc(p.name)}` : ''}</h1>
<p>Short tests of what has been learned. No hints until the end. Score ${Math.round(PASS * 100)}% or more to earn a badge. A check-up unlocks after some practice in that topic.</p>
<p><b>${passed}</b> of ${all.length} badges earned.</p></section>
${groups.map((g) => `<section class="battery"><h2><span>${g.m.emoji} ${g.m.title}</span></h2><div class="grid">${g.list.map(checkupCard).join('')}</div></section>`).join('') || '<p class="muted">No check-ups yet.</p>'}`);
}

function run(id) {
  const f = findCheckup(id);
  if (!f) return page();
  const { c, m } = f;
  if (c.ready !== true || !c.build) return page();
  const qs = c.build();
  if (!qs.length) return page();
  const ans = qs.map(() => null);
  let i = 0;
  const back = [[m.title, m.href], ['Check-ups', '#/checkups'], [c.title]];

  setView(`<div>${crumbs(back)}<div class="card section-intro"><h1>${c.emoji || '📝'} ${c.title}</h1>
<p><b>${qs.length} questions.</b> Take your time. You'll see the answers at the end.</p>
<p class="muted">${c.desc || ''}</p>
<div class="row"><button class="btn primary big" id="go" type="button">Start →</button></div></div></div>`);
  $id('go').addEventListener('click', show);
  keys.target = { next: show };

  function show() {
    const q = qs[i];
    setView(`<div>${crumbs(back)}<div class="test-head"><span>Question ${i + 1} of ${qs.length}</span><span>${ans.filter((a) => a !== null).length} answered</span></div>
<div class="progress"><i style="width:${(i / qs.length) * 100}%"></i></div>
<div id="stage"><div class="q-card">${canRead(q) ? '<button class="speak" type="button">🔊 Read to me</button>' : ''}<div class="q-prompt">${q.prompt}</div>${optionsHTML(q, { selected: ans[i] })}</div></div>
<div class="row test-nav"><button class="btn" id="prev" type="button" ${i === 0 ? 'disabled' : ''}>← Back</button><button class="btn primary" id="next" type="button">${i === qs.length - 1 ? 'Finish' : 'Next →'}</button></div></div>`);
    const stage = $id('stage');
    const choose = (k) => {
      if (k >= q.options.length) return;
      ans[i] = k;
      stage.querySelectorAll('.opt').forEach((b, j) => b.classList.toggle('selected', j === k));
    };
    stage.querySelectorAll('.opt').forEach((b) => b.addEventListener('click', () => choose(+b.dataset.i)));
    const sp = stage.querySelector('.speak');
    if (sp) sp.addEventListener('click', () => speakQuestion(q));
    if (q.onMount) q.onMount(stage);
    $id('prev').addEventListener('click', () => { i--; show(); });
    const next = () => {
      if (i < qs.length - 1) { i++; show(); return; }
      const un = ans.filter((a) => a === null).length;
      if (un && !confirm(`${un} question${un > 1 ? 's are' : ' is'} not answered. Finish anyway?`)) return;
      finish();
    };
    $id('next').addEventListener('click', next);
    keys.target = { choose, next };
  }

  function finish() {
    keys.target = null;
    const answers = qs.map((q, j) => ({ key: q.key, ok: ans[j] === q.answer }));
    answers.forEach((a, j) => track({ kind: 'answer', module: m.id, topic: c.id, key: a.key, ok: a.ok, chosen: ans[j] }));
    const score = answers.filter((a) => a.ok).length;
    const passed = record(c, score, qs.length, answers);
    const wrong = qs.map((q, j) => ({ q, j })).filter(({ j }) => !answers[j].ok);
    setView(`${crumbs(back)}<div class="result card"><div class="stars">${passed ? '🏅' : '💪'}</div>
<h1>${passed ? 'Badge earned!' : 'Good effort!'}</h1><h2>${score} out of ${qs.length} (${Math.round((score / qs.length) * 100)}%)</h2>
<p>${passed ? 'You really know this. 🎉' : `You need ${Math.ceil((c.pass || PASS) * qs.length)} to earn the badge. Practise the ones below, then try again.`}</p>
<div class="row"><a class="btn primary" href="#/checkups">All check-ups</a><a class="btn" href="${m.href}">Back to ${m.title}</a></div></div>
${wrong.length ? `<h2>Look again (${wrong.length})</h2>${wrong.map(({ q, j }) => reviewItem(q, ans[j], j)).join('')}` : ''}`);
  }
}

// Helper for modules: n questions from a generator, no repeats.
export function sample(gen, n, tries) {
  const seen = new Set(), out = [];
  let guard = 0;
  while (out.length < n && guard++ < n * (tries || 30)) {
    const q = gen();
    if (q && !seen.has(q.key)) {
      seen.add(q.key);
      out.push(q);
    }
  }
  return out;
}

export function register() {
  route('checkups', page);
  route('checkup', run);
}
