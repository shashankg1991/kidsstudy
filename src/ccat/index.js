// CCAT-7 prep: 9 question types, practice, 10 fixed full-length tests, quick mixes and a parents page.
import * as U from '../core/util.js';
import * as C from '../core/completion.js';
import { list } from '../content.js';
import { store, save } from '../core/store.js';
import { route } from '../core/router.js';
import { setView, crumbs, $id, keys, onCleanup, optionsHTML, canRead, speakQuestion, reviewItem } from '../core/ui.js';
import { learnView, practiceView, topicCard, levelPicker, bindLevel, fresh, LEVELS } from '../core/practice.js';
import { makeVerbalTopics } from './verbal.js';
import { topics as quantTopics } from './quant.js';
import { topics as nonverbalTopics } from './nonverbal.js';
import { LEVEL9, TEST_COUNT, buildSection, uniqueTests } from './tests.js';
import { sample } from '../core/checkup.js';

export const PARTS = [
  { id: 'verbal', name: 'Verbal', emoji: '💬', blurb: 'Reasoning with words' },
  { id: 'quant', name: 'Quantitative', emoji: '🔢', blurb: 'Reasoning with numbers' },
  { id: 'nonverbal', name: 'Non-verbal', emoji: '🔷', blurb: 'Reasoning with shapes and pictures' },
];
const PART = Object.fromEntries(PARTS.map((p) => [p.id, p]));
const AREA = { name: 'CCAT prep', href: '#/ccat' };

export const topics = makeVerbalTopics({
  analogies: list('ccat/verbal-analogies'),
  sentences: list('ccat/sentence-completion'),
  classify: list('ccat/verbal-classification'),
})
  .concat(quantTopics, nonverbalTopics)
  .map((t) => Object.assign(t, { area: Object.assign({ cls: t.battery }, AREA) }));
const byId = (id) => topics.find((t) => t.id === id);
const partTopics = (ids) => topics.filter((t) => LEVEL9[t.id] && ids.indexOf(t.battery) >= 0);
const countFor = (ids) => partTopics(ids).reduce((s, t) => s + LEVEL9[t.id], 0);
const ALL = PARTS.map((p) => p.id);

// ---------- Section home ----------
function home() {
  setView(`${crumbs([['CCAT prep']])}
<section class="hero"><h1>🧠 CCAT prep</h1>
<p>Learn each of the 9 kinds of puzzles on the CCAT-7, practise them, then take full-length tests laid out like the real one.</p>
<ol class="how"><li><b>Learn</b> how a puzzle works</li><li><b>Practise</b> with help after each question</li><li><b>Tests</b>: 10 full-length tests, or one part at a time</li></ol></section>
${PARTS.map((p) => `<section class="battery ${p.id}"><h2><span>${p.emoji} ${p.name}</span> <small>${p.blurb}</small></h2><div class="grid">${topics.filter((t) => t.battery === p.id).map((t) => topicCard(t, 'ccat')).join('')}</div></section>`).join('')}
<section class="battery extras"><h2><span>🏁 Put it together</span></h2><div class="grid">
<article class="topic-card"><div class="tc-head"><span class="tc-emoji">⏱️</span><h3>Practice tests</h3></div><p>10 full-length tests (170 questions, 9 timed sections), one part at a time, or a 15-minute quick mix.</p><div class="tc-actions"><a class="btn primary" href="#/ccat/tests">Choose a test</a></div></article>
<article class="topic-card"><div class="tc-head"><span class="tc-emoji">👪</span><h3>For parents</h3></div><p>What the CCAT is, how to use this, and what practice can and can't do.</p><div class="tc-actions"><a class="btn" href="#/ccat/parents">Read this</a></div></article>
</div></section>`);
}

// ---------- Tests page ----------
function testsPage() {
  const card = (n) => {
    const r = store.fullTests[n] || {};
    const best = r.full ? `Best: <b>${r.full.best}/${r.full.total}</b>` : 'Not taken yet';
    const parts = PARTS.map((p) => (r[p.id] ? `${p.emoji} ${r[p.id].best}/${r[p.id].total}` : '')).filter(Boolean).join(' · ');
    return `<article class="topic-card test-card"><div class="tc-head"><span class="tc-emoji">📝</span><h3>Full Test ${n}</h3></div>
<div class="tc-stats">${best}${parts ? `<br>Parts: ${parts}` : ''}</div>
<div class="tc-actions"><a class="btn primary" href="#/ccat/test/${n}/full">All 170</a>${PARTS.map((p) => `<a class="btn small" href="#/ccat/test/${n}/${p.id}" title="${p.name} only">${p.emoji} ${countFor([p.id])}</a>`).join('')}</div></article>`;
  };
  const shortBanks = topics.filter((t) => uniqueTests(t) < TEST_COUNT);
  setView(`<div>${crumbs([['CCAT prep', '#/ccat'], ['Tests']])}<h1>⏱️ Practice tests</h1>
<div class="card"><h2>🏆 10 full-length tests</h2>
<p>Each test has <b>170 questions in 9 timed sections of 10 minutes</b> (90 minutes), in the same order and with the same number of questions per section as the real Grade 3 test. A test keeps the same questions every time, so you can retake it and compare. Number and shape puzzles go from easy to hard within each section.</p>
<p class="muted">Schools often give the real test in parts on different days. To do the same, use the 💬 🔢 🔷 buttons to take one part (about 30 minutes).</p>
${shortBanks.length ? `<p class="muted">Note: ${shortBanks.map((t) => `${t.name} has ${t.generate.size} questions, enough for ${uniqueTests(t)} tests without repeats`).join('; ')}. Later tests reuse some of them until more are added.</p>` : ''}
</div>
<div class="grid">${U.range(1, TEST_COUNT).map(card).join('')}</div>
<div class="card" style="margin-top:16px"><h2>⚡ Quick mix</h2><p>18 random questions (2 of each kind), 15 minutes, all in one go. Good for a short daily check.</p>
<p>Level for number and shape puzzles: ${levelPicker({ generate: {} })}</p>
<div class="row"><a class="btn big" href="#/ccat/quick">Start a quick mix</a></div></div>
<p class="muted">Tips: answers are shown at the end, like the real test. Within a section you can skip a question and come back with "Back". When a section's time runs out, it moves on by itself.</p></div>`);
  bindLevel();
}

function fixedTest(n, part) {
  n = +n;
  if (!(n >= 1 && n <= TEST_COUNT)) return testsPage();
  const ids = part && part !== 'full' ? [part] : ALL;
  const sections = partTopics(ids).map((t) => buildSection(t, n));
  const name = `Full Test ${n}${ids.length === 1 ? ' · ' + PART[ids[0]].name : ''}`;
  runTest(sections, name, (score, total) => {
    const r = (store.fullTests[n] = store.fullTests[n] || {});
    const k = ids.length === 1 ? ids[0] : 'full';
    const prev = r[k];
    r[k] = { best: Math.max(prev ? prev.best : 0, score), last: score, total, when: new Date().toISOString() };
    save();
  });
}

function quickMix() {
  const items = [];
  partTopics(ALL).forEach((t) => {
    const seen = new Set();
    for (let j = 0; j < 2; j++) items.push({ t, q: fresh(t, seen), a: null });
  });
  runTest([{ title: 'Quick mix', emoji: '⚡', minutes: 15, items }], 'Quick mix');
}

// ---------- Timed test runner ----------
function runTest(sections, name, onDone) {
  let si = 0, idx = 0, end = 0, timer = null;
  const started = Date.now();

  function sectionIntro() {
    clearInterval(timer);
    const s = sections[si];
    const doneBefore = sections.slice(0, si).map((x) => `<li>✅ ${x.emoji} ${x.title}: ${x.items.filter((i) => i.a !== null).length} of ${x.items.length} answered</li>`).join('');
    setView(`<div id="test">${crumbs([['CCAT prep', '#/ccat'], ['Tests', '#/ccat/tests'], [name]])}
<div class="card section-intro ${s.battery || ''}">
${si > 0 ? '<p class="muted">Section done! Stretch, get a drink of water, then start the next one when you are ready.</p>' : ''}
<p class="muted">Section ${si + 1} of ${sections.length}${s.battery ? ' · ' + PART[s.battery].name : ''}</p>
<h1>${s.emoji} ${s.title}</h1>
<p><b>${s.items.length} questions · ${s.minutes} minutes</b></p>
<div class="row"><button class="btn primary big" type="button" id="go">Start section →</button>${si > 0 ? '<button class="btn" type="button" id="stop">Stop here and see results</button>' : ''}</div>
${doneBefore ? `<ul class="done-list">${doneBefore}</ul>` : ''}</div></div>`);
    onCleanup(() => clearInterval(timer));
    $id('go').addEventListener('click', startSection);
    if ($id('stop')) $id('stop').addEventListener('click', () => results(false, true));
    keys.target = { next: startSection };
  }

  function startSection() {
    const s = sections[si];
    idx = 0;
    end = Date.now() + s.minutes * 60000;
    setView(`<div id="test">${crumbs([['CCAT prep', '#/ccat'], ['Tests', '#/ccat/tests'], [name]])}
<div class="test-head"><span id="tpos"></span><span id="ttimer" class="timer"></span></div><div class="progress"><i id="bar"></i></div>
<div id="stage"></div>
<div class="row test-nav"><button class="btn" id="prev" type="button">← Back</button><button class="btn primary" id="nextq" type="button">Next →</button><button class="btn finish" id="finish" type="button">${si < sections.length - 1 ? 'Finish this section' : 'Finish test'}</button></div></div>`);
    timer = setInterval(tick, 1000);
    onCleanup(() => clearInterval(timer));
    $id('prev').addEventListener('click', () => go(-1));
    $id('nextq').addEventListener('click', () => go(1));
    $id('finish').addEventListener('click', () => endSection(false));
    tick();
    show();
  }

  function tick() {
    const left = Math.max(0, end - Date.now());
    const el = $id('ttimer');
    if (!el) return;
    const m = Math.floor(left / 60000), sec = Math.floor((left % 60000) / 1000);
    el.textContent = `⏱ ${m}:${String(sec).padStart(2, '0')} left`;
    el.classList.toggle('low', left <= 60000);
    if (left <= 0) endSection(true);
  }
  const items = () => sections[si].items;
  function updateHead() {
    const l = items(), answered = l.filter((x) => x.a !== null).length;
    $id('tpos').textContent = `${sections.length > 1 ? `Section ${si + 1}/${sections.length} · ` : ''}${sections[si].title} · Question ${idx + 1} of ${l.length} · ${answered} answered`;
    $id('bar').style.width = (answered / l.length) * 100 + '%';
  }
  function select(k) {
    const it = items()[idx];
    if (k >= it.q.options.length) return;
    it.a = k;
    $id('stage').querySelectorAll('.opt').forEach((b, i) => b.classList.toggle('selected', i === k));
    updateHead();
  }
  function show() {
    const it = items()[idx], stage = $id('stage');
    stage.className = it.t.battery;
    stage.innerHTML = `<p class="muted">${PART[it.t.battery].emoji} ${PART[it.t.battery].name} · ${it.t.name}</p>
<div class="q-card">${canRead(it.q) ? '<button class="speak" type="button">🔊 Read to me</button>' : ''}<div class="q-prompt">${it.q.prompt}</div>${optionsHTML(it.q, { selected: it.a })}</div>`;
    stage.querySelectorAll('.opt').forEach((b) => b.addEventListener('click', () => select(+b.dataset.i)));
    const sp = stage.querySelector('.speak');
    if (sp) sp.addEventListener('click', () => speakQuestion(it.q));
    $id('prev').disabled = idx === 0;
    $id('nextq').style.display = idx === items().length - 1 ? 'none' : '';
    updateHead();
    keys.target = { choose: select, next: () => go(1) };
    window.scrollTo(0, 0);
  }
  function go(d) {
    const n = idx + d;
    if (n < 0 || n >= items().length) return;
    idx = n;
    show();
  }
  function endSection(auto) {
    if (!auto) {
      const un = items().filter((x) => x.a === null).length;
      if (un && !confirm(`You have ${un} unanswered question${un > 1 ? 's' : ''} in this section. Finish it anyway?`)) return;
    }
    clearInterval(timer);
    sections[si].timedOut = auto;
    si++;
    if (si < sections.length) sectionIntro();
    else results(auto, false);
  }

  function results(auto, stopped) {
    clearInterval(timer);
    const taken = sections.slice(0, Math.max(si, 1));
    const qs = [].concat(...taken.map((s) => s.items));
    const right = (l) => l.filter((x) => x.a === x.q.answer).length;
    const score = right(qs);
    const by = {};
    PARTS.forEach((p) => {
      const l = qs.filter((x) => x.t.battery === p.id);
      if (l.length) by[p.id] = { right: right(l), total: l.length };
    });
    const used = Math.round((Date.now() - started) / 60000);
    store.mocks.push({ when: new Date().toISOString(), name, score, total: qs.length, level: store.level, minutes: used, by });
    save();
    if (onDone && !stopped) onDone(score, qs.length);
    const pct = Math.round((score / qs.length) * 100);
    const wrong = qs.map((x, i) => ({ x, i })).filter(({ x }) => x.a !== x.q.answer);
    setView(`${crumbs([['CCAT prep', '#/ccat'], ['Tests', '#/ccat/tests'], ['Results']])}
<div class="result card"><h1>${stopped ? '🛑 Test stopped' : auto && taken.length === 1 ? '⏰ Time is up!' : '🏁 Test finished!'}</h1>
<h2>You got ${score} out of ${qs.length} (${pct}%)</h2>
<p class="muted">${name} · Time used: about ${used} minute${used === 1 ? '' : 's'}${stopped ? ` · ${taken.length} of ${sections.length} sections done` : ''}</p>
<div class="bars">${PARTS.filter((p) => by[p.id]).map((p) => `<div class="bar-row ${p.id}"><span>${p.emoji} ${p.name}</span><div class="progress"><i style="width:${(by[p.id].right / by[p.id].total) * 100}%"></i></div><b>${by[p.id].right}/${by[p.id].total}</b></div>`).join('')}</div>
${taken.length > 1 ? `<div class="tbl-wrap"><table class="tbl section-tbl"><thead><tr><th>Section</th><th>Right</th><th>Answered</th><th></th></tr></thead><tbody>${taken.map((s) => `<tr><td>${s.emoji} ${s.title}</td><td>${right(s.items)}/${s.items.length}</td><td>${s.items.filter((x) => x.a !== null).length}</td><td>${s.timedOut ? '⏰ time ran out' : ''}</td></tr>`).join('')}</tbody></table></div>` : ''}
<p class="muted">This is a practice score, not a CCAT score. The real test compares children with others the same age.</p>
<div class="row"><a class="btn primary" href="#/ccat/tests">Back to tests</a><a class="btn" href="#/">Home</a></div></div>
${wrong.length ? `<h2>Questions to look at again (${wrong.length})</h2><p class="muted">Tap a question to see the answer and why.</p>${wrong.map(({ x, i }) => `<div class="${x.t.battery}">${reviewItem(x.q, x.a, i)}</div>`).join('')}` : '<p class="card">Every answer was right. Brilliant! 🎉</p>'}`);
  }

  if (sections.length > 1) sectionIntro();
  else startSection();
}

// ---------- Parents ----------
function parents() {
  setView(`${crumbs([['CCAT prep', '#/ccat'], ['For parents']])}<h1>👪 CCAT: for parents</h1>
<div class="card"><h2>What this is</h2>
<p>Practice for the nine kinds of questions on the <b>CCAT-7</b> (Canadian Cognitive Abilities Test), which many Ontario boards use to screen for gifted programs. The test has three parts with three kinds of questions each:</p>
<table class="tbl"><thead><tr><th>Part</th><th>Question types (questions in the real Grade 3 test)</th></tr></thead><tbody>
<tr><td>💬 Verbal</td><td>Verbal Analogies (22), Sentence Completion (20), Verbal Classification (20)</td></tr>
<tr><td>🔢 Quantitative</td><td>Number Analogies (18), Number Puzzles (16), Number Series (18)</td></tr>
<tr><td>🔷 Non-verbal</td><td>Figure Matrices (20), Paper Folding (16), Figure Classification (20)</td></tr></tbody></table>
<p class="muted">Question counts and the 10 minutes per section are from <a href="https://info.riversideinsights.com/datamanager-onlinehelp/cogat-testing-time-number-of-items-per-subtest-and-completion-criteria" target="_blank" rel="noopener">Riverside Insights</a>, the publisher of the US version (CogAT, Level 9) that the CCAT-7 is based on.</p></div>
<div class="card"><h2>How to use it</h2><ol class="steps">
<li><b>Short and often:</b> 10 to 15 minutes a day works better than one long session.</li>
<li>Read each topic's <b>lesson</b> together once, then let your child <b>practise</b>.</li>
<li>When a topic gets 8/10 or more, move it up a <b>level</b> (number and shape puzzles).</li>
<li>Ask your child to <b>explain the answer out loud</b>. Explaining builds the reasoning the test looks for better than doing more questions.</li>
<li>Closer to test day, take <b>one part of a full test</b> at a time, then a whole test, so the timer and the format feel normal.</li>
<li>For paper folding, <b>fold real paper</b> and punch holes with a pencil.</li></ol></div>
<div class="card"><h2>What practice can and can't do</h2>
<p>Knowing the question formats helps a child understand what each question asks and feel calm on the day. The CCAT measures reasoning compared with children of the same age, and boards set their own cut-offs, so <b>no amount of practice guarantees a result</b>. Keep it fun and low-pressure.</p></div>
<div class="card"><h2>Why not real past test questions?</h2>
<p>The real CCAT-7 questions are kept secure by the publisher and reused by boards, so they are not published. Copies passed around online are either leaked or another company's copyrighted questions. Practising on leaked questions would also be unfair to other children and could put your child's screening at risk. All questions here are <b>original</b>, written in the same formats as the real test.</p>
<p>Official information: <a href="https://school.nelson.com/psych-ed-assessment/CCAT7" target="_blank" rel="noopener">Nelson: CCAT-7</a> (the Canadian publisher) · <a href="https://info.riversideinsights.com/datamanager-onlinehelp/cogat-test-descriptions" target="_blank" rel="noopener">Riverside Insights: CogAT test descriptions</a>.</p>
<p>Free sample questions from test-prep companies (<b>not</b> official, and not linked to Nelson): <a href="https://www.testprep-online.com/images/cogat/freetest/cogat_7_sample_test.pdf" target="_blank" rel="noopener">TestPrep-Online sample (PDF)</a> · <a href="https://www.testingmom.com/tests/ccat-test/sample-ccat-practice-questions/" target="_blank" rel="noopener">TestingMom samples</a>.</p></div>`);
}

export function register() {
  route('ccat', home);
  route('ccat/learn', (id) => (byId(id) ? learnView(byId(id), 'ccat') : home()));
  route('ccat/practice', (id) => (byId(id) ? practiceView(byId(id), 'ccat') : home()));
  route('ccat/tests', testsPage);
  route('ccat/test', fixedTest);
  route('ccat/quick', quickMix);
  route('ccat/parents', parents);
}

// Check-up per part: 5 questions from each of its 3 question types, Medium and Hard mixed.
function checkups() {
  return PARTS.map((p) => {
    const ts = topics.filter((t) => t.battery === p.id);
    const practised = ts.filter((t) => store.topics[t.id]).length;
    return {
      id: 'ccat-' + p.id,
      title: `${p.name} reasoning`,
      emoji: p.emoji,
      desc: `15 questions: 5 each of ${ts.map((t) => t.name).join(', ')}.`,
      ready: practised >= 2 ? true : `Practise at least 2 of the ${p.name.toLowerCase()} topics first (${practised} so far).`,
      build: () => ts.flatMap((t) => sample(() => (t.generate.size ? t.generate(2) : t.generate(U.pick([2, 3]))), 5)),
    };
  });
}

export const info = {
  progress: (t, d) =>
    topics
      .map((x) => C.fromBest(x.id, x.name, (d.topics || {})[x.id], '#/ccat/practice/' + x.id))
      .concat([C.item('ccat-tests', `Full-length tests taken (of ${TEST_COUNT})`, U.range(1, TEST_COUNT).filter((n) => ((d.fullTests || {})[n] || {}).full).length / TEST_COUNT, '#/ccat/tests')]),
  id: 'ccat',
  href: '#/ccat',
  emoji: '🧠',
  title: 'CCAT prep',
  tracks: ['g3'],
  who: { g3: 'Grade 3' },
  text: '9 kinds of reasoning puzzles, lessons, practice and 10 full-length timed tests.',
  checkups,
};
export { LEVELS };
