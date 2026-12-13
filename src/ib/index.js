// IB readiness: multi-step math, reading comprehension, paragraph writing and a parents' roadmap.
import * as U from '../core/util.js';
import * as C from '../core/completion.js';
import { list } from '../content.js';
import { route } from '../core/router.js';
import { setView, crumbs } from '../core/ui.js';
import { learnView, practiceView, topicCard } from '../core/practice.js';
import { store } from '../core/store.js';
import { sample } from '../core/checkup.js';
import { mathTopic } from './math.js';
import { ROADMAP } from './roadmap.js';

const AREA = { name: 'IB prep', href: '#/ib', cls: 'ib' };

// ---------- Reading ----------
const PASSAGES = (() => {
  const seen = new Set();
  return list('ib/reading-passages').filter((p) => !seen.has(p.title) && seen.add(p.title));
})();

function nextPassage(store) {
  let done = store.seen['ib-reading'] || [];
  if (done.length >= PASSAGES.length) done = [];
  const p = U.pick(PASSAGES.filter((x) => done.indexOf(x.title) < 0));
  done.push(p.title);
  store.seen['ib-reading'] = done;
  return p;
}

function readingPractice(el, ctx) {
  const p = nextPassage(ctx.store);
  const readCount = ctx.store.seen['ib-reading'].length;
  ctx.save();
  const qs = p.questions;
  let i = 0, score = 0;
  el.innerHTML = `<p class="bank-note">📚 Passage <b>${readCount} of ${PASSAGES.length}</b>. New passages come first; when you have read them all, they start again.</p>
<div class="reading-layout">
<article class="passage card"><p class="genre">${p.genre}</p><h2>${p.title}</h2><div class="passage-text">${p.text}</div>
<button class="btn" type="button" id="readPassage">🔊 Read the passage to me</button></article>
<div><div class="status"><span id="rcount"></span><span id="rscore"></span></div><div class="progress"><i id="rbar"></i></div><div id="rq"></div></div></div>`;
  el.querySelector('#readPassage').addEventListener('click', () => ctx.speak(p.title + '. ' + el.querySelector('.passage-text').innerText));
  const qEl = el.querySelector('#rq');
  const $ = (id) => el.querySelector('#' + id);
  function next() {
    if (i >= qs.length) return done();
    const { q: qt, answer, wrong, why } = qs[i];
    const o = U.options(answer, wrong);
    const q = { key: p.title + i, prompt: `<p class="q-text">${qt}</p>`, options: o.options, answer: o.answer, explain: why, speak: qt.replace(/<[^>]+>/g, '') };
    $('rcount').textContent = `Question ${i + 1} of ${qs.length}`;
    $('rscore').textContent = `⭐ ${score} correct`;
    $('rbar').style.width = (i / qs.length) * 100 + '%';
    ctx.mountQuestion(qEl, q, {
      nextLabel: i === qs.length - 1 ? 'See my score →' : 'Next question →',
      onAnswer: (ok) => {
        if (ok) score++;
        $('rscore').textContent = `⭐ ${score} correct`;
        $('rbar').style.width = ((i + 1) / qs.length) * 100 + '%';
      },
      onNext: () => {
        i++;
        next();
      },
    });
  }
  function done() {
    ctx.record(score, qs.length);
    qEl.innerHTML = `<div class="result card"><h2>You got ${score} out of ${qs.length}</h2>
<p>${score === qs.length ? 'Perfect reading! 🌟' : score >= qs.length - 2 ? 'Good reading! Look back at the passage to check the ones you missed.' : 'Keep going! Try reading the passage twice before answering.'}</p>
<div class="row"><button class="btn primary" type="button" id="another">Read another passage</button><a class="btn" href="#/ib">Back</a></div></div>`;
    qEl.querySelector('#another').addEventListener('click', ctx.restart);
  }
  next();
}

// ---------- Writing ----------
// writing.json is { kind: { label, plan, checks, prompts } }; extra files can add prompts to a kind.
const WRITING = {};
list('ib/writing').forEach((obj) =>
  Object.keys(obj).forEach((k) => {
    const w = (WRITING[k] = WRITING[k] || { label: obj[k].label, plan: obj[k].plan || [], checks: obj[k].checks || [], prompts: [] });
    (obj[k].prompts || []).forEach((p) => w.prompts.indexOf(p) < 0 && w.prompts.push(p));
  }),
);

function writingPractice(el, ctx) {
  const kinds = Object.keys(WRITING);
  let kind = kinds[0];
  let prompt = U.pick(WRITING[kind].prompts);
  const store = ctx.store;
  function render() {
    const W = WRITING[kind];
    el.innerHTML = `<div class="card">
<div class="tabs">${kinds.map((k) => `<button type="button" class="tab ${k === kind ? 'on' : ''}" data-k="${k}">${WRITING[k].label}</button>`).join('')}</div>
<p class="prompt-box">✏️ <b>${U.esc(prompt)}</b> <button class="btn small" type="button" id="newPrompt">🔄 Different topic</button></p>
<h3>1. Plan it</h3>
<div class="planner">${W.plan.map((p, i) => `<label>${p}<input type="text" data-plan="${i}" autocomplete="off"></label>`).join('')}</div>
<h3>2. Write it</h3>
<p class="muted">Turn your plan into a paragraph of full sentences. Aim for 80 to 150 words.</p>
<textarea id="text" rows="10" placeholder="Start writing here…"></textarea>
<div class="row"><span id="words" class="muted">0 words</span><button class="btn" type="button" id="readBack">🔊 Read it back to me</button></div>
<h3>3. Check it</h3>
<div class="checks">${W.checks.map((c, i) => `<label><input type="checkbox" data-check="${i}"> ${c}</label>`).join('')}</div>
<div class="row"><button class="btn primary" type="button" id="saveW">💾 Save my writing</button><span id="saved" class="muted"></span></div></div>
${store.writing.length ? `<h2>My writing</h2>${store.writing.slice().reverse().map((w) => `<details class="review card"><summary>${new Date(w.when).toLocaleDateString()} · ${U.esc(w.prompt)} (${w.words} words)</summary><p class="saved-text">${U.esc(w.text).replace(/\n/g, '<br>')}</p></details>`).join('')}` : ''}`;
    el.querySelectorAll('.tab').forEach((b) =>
      b.addEventListener('click', () => {
        kind = b.dataset.k;
        prompt = U.pick(WRITING[kind].prompts);
        render();
      }),
    );
    el.querySelector('#newPrompt').addEventListener('click', () => {
      prompt = U.pick(WRITING[kind].prompts.filter((p) => p !== prompt));
      render();
    });
    const ta = el.querySelector('#text');
    const count = () => ta.value.trim().split(/\s+/).filter(Boolean).length;
    ta.addEventListener('input', () => (el.querySelector('#words').textContent = count() + ' words'));
    el.querySelector('#readBack').addEventListener('click', () => ctx.speak(ta.value));
    el.querySelector('#saveW').addEventListener('click', () => {
      if (count() < 10) {
        el.querySelector('#saved').textContent = 'Write a bit more first!';
        return;
      }
      const checks = [...el.querySelectorAll('[data-check]')].filter((c) => c.checked).length;
      store.writing.push({ when: new Date().toISOString(), kind, prompt, text: ta.value, words: count(), checks });
      ctx.recordAttempt();
      render();
      el.querySelector('#saved').textContent = '✅ Saved! Show it to a grown-up and talk about one thing to make even better.';
    });
  }
  render();
}

const readingTopic = {
  id: 'ib-reading',
  name: 'Reading Comprehension',
  emoji: '📚',
  summary: 'Read a short story or article, then answer questions about it.',
  noLevels: true,
  learn: `
<div class="card"><h2>Why this matters</h2>
<p>IB programs involve a lot of reading and discussion, and strong reading lifts marks in every subject. Reading every day is the single best preparation.</p></div>
<div class="card"><h2>How to read for questions</h2><ol class="steps">
<li><b>Read the title</b> and guess what it will be about.</li>
<li><b>Read the whole passage</b> once, just to understand it.</li>
<li><b>Read each question</b>, then go <b>back to the passage</b> to find the proof. Don't answer from memory!</li>
<li><b>Try every choice.</b> The right answer is backed up by the text.</li></ol></div>
<div class="card"><h2>Kinds of questions</h2><table class="tbl"><thead><tr><th>Kind</th><th>What it asks</th><th>Tip</th></tr></thead><tbody>
<tr><td>Main idea</td><td>What is the whole thing about?</td><td>It must fit the <i>whole</i> passage, not one part.</td></tr>
<tr><td>Detail</td><td>Who, what, where, when?</td><td>Find the exact sentence.</td></tr>
<tr><td>Word meaning</td><td>What does this word mean here?</td><td>Use the sentences around it.</td></tr>
<tr><td>Inference</td><td>What does the story show without saying it?</td><td>Clues + what you know = inference.</td></tr>
<tr><td>Author's purpose</td><td>Why was it written?</td><td>To inform, to persuade, or to entertain?</td></tr></tbody></table></div>`,
  practice: readingPractice,
};

const writingTopic = {
  id: 'ib-writing',
  name: 'Writing a Paragraph',
  emoji: '📝',
  summary: 'Plan, write and check a paragraph: opinion, story or explanation.',
  noLevels: true,
  learn: `
<div class="card"><h2>Why this matters</h2>
<p>Many IB applications and IB classes ask students to explain their thinking in writing. Clear paragraphs start now: plan first, then write, then check.</p></div>
<div class="card"><h2>An opinion paragraph: OREO</h2><table class="tbl"><tbody>
<tr><td><b>O</b>pinion</td><td>Say what you think.</td><td><i>I think every class should have a class pet.</i></td></tr>
<tr><td><b>R</b>eason</td><td>Say why.</td><td><i>First, a pet teaches us to be responsible.</i></td></tr>
<tr><td><b>E</b>xample</td><td>Prove it.</td><td><i>For example, we would take turns feeding it and cleaning its cage.</i></td></tr>
<tr><td><b>O</b>pinion again</td><td>Sum it up in new words.</td><td><i>That is why a class pet would make our classroom even better.</i></td></tr></tbody></table>
<p>Add a second reason and example to make it stronger.</p></div>
<div class="card"><h2>Linking words</h2><p><b>To add:</b> First, Also, Another reason, Finally · <b>To give an example:</b> For example, For instance · <b>To explain:</b> because, so · <b>To finish:</b> That is why, In the end</p></div>
<div class="tip">💡 Read your writing <b>out loud</b> (or use "Read it back to me"). Your ears catch mistakes your eyes miss.</div>`,
  practice: writingPractice,
};

export const topics = [mathTopic, readingTopic, writingTopic].map((t) => Object.assign(t, { area: AREA }));
const byId = (id) => topics.find((t) => t.id === id);

function home() {
  setView(`${crumbs([['IB prep']])}
<section class="hero ib"><h1>🌍 IB prep</h1>
<p>Ontario public boards usually take applications for IB in <b>Grade 8</b>, for Grade 9. The skills they look at (problem solving, reading, writing) grow over years, so a little practice each week now goes a long way.</p></section>
<section class="battery ib"><h2><span>🌍 Skills</span></h2><div class="grid">${topics.map((t) => topicCard(t, 'ib')).join('')}
<article class="topic-card"><div class="tc-head"><span class="tc-emoji">🗺️</span><h3>Roadmap for parents</h3></div><p>Ottawa IB schools (English and French), how entry works, what to do in each grade, and sources.</p><div class="tc-actions"><a class="btn" href="#/ib/roadmap">Read the roadmap</a></div></article></div></section>`);
}

function roadmap() {
  setView(`<div class="ib">${crumbs([['IB prep', '#/ib'], ['Roadmap']])}<h1>🗺️ IB roadmap for parents</h1>${ROADMAP}</div>`);
}

export function register() {
  route('ib', home);
  route('ib/learn', (id) => (byId(id) ? learnView(byId(id), 'ib') : home()));
  route('ib/practice', (id) => (byId(id) ? practiceView(byId(id), 'ib') : home()));
  route('ib/roadmap', roadmap);
}

function readingCheck() {
  const done = store.seen['ib-reading'] || [];
  const unread = PASSAGES.filter((p) => done.indexOf(p.title) < 0);
  const p = U.pick(unread.length ? unread : PASSAGES);
  return p.questions.map(({ q: qt, answer, wrong, why }, i) => {
    const o = U.options(answer, wrong);
    const passage = i === 0 ? `<article class="passage card"><p class="genre">${p.genre}</p><h2>${p.title}</h2>${p.text}</article>` : `<details class="passage-peek"><summary>📖 Look back at “${p.title}”</summary>${p.text}</details>`;
    return { key: p.title + i, prompt: `${passage}<p class="q-text">${qt}</p>`, options: o.options, answer: o.answer, explain: why, speak: qt.replace(/<[^>]+>/g, '') };
  });
}

// The road to an IB application (OCDSB: apply in the fall of Grade 8; CEPEO's MYP can start in Grade 7).
// Time runs from Grade 3, when preparation starts, to Grade 8.
function journey(p, d) {
  const g = C.GRADE_NUM[p.grade] ?? 3;
  if (g >= 8) return null;
  const sy = C.schoolYear();
  const fall = (grade) => sy.y + (grade - g);
  const left = 8 - g;
  const steps = [
    { from: 3, to: 4, label: 'Grades 3–4: foundations', detail: 'daily reading, paragraphs, math facts and word problems' },
    { from: 5, to: 6, label: 'Grades 5–6: deeper skills', detail: 'longer books, multi-paragraph writing, fractions, projects' },
    { from: 7, to: 7, label: 'Grade 7: choose and visit', detail: 'English IB (OCDSB) or French IB (CEPEO, can start in Grade 7); open houses' },
    { from: 8, to: 8, label: 'Grade 8: apply', detail: 'OCDSB deadline in mid-December' },
  ].map((s) => ({ label: s.label, when: s.from === s.to ? `${fall(s.from)}–${String(fall(s.from) + 1).slice(2)}` : `${fall(s.from)}–${String(fall(s.to) + 1).slice(2)}`, detail: s.detail, state: g > s.to ? 'past' : g >= s.from ? 'now' : 'later' }));
  const prep = C.mean(info.progress('g3', d).map((i) => i.pct));
  return {
    emoji: '🌍',
    title: 'Road to IB (Grade 9 entry)',
    status: `Apply in Grade 8: fall ${fall(8)}`,
    short: `IB application in ${left} year${left > 1 ? 's' : ''}`,
    left: `${left} school year${left > 1 ? 's' : ''} to go${g < 3 ? ' · preparation starts in Grade 3' : ''}`,
    timePct: g < 3 ? 0 : Math.min(1, (g - 3 + (sy.summer ? 1 : sy.pct)) / 5),
    donePct: g >= 3 ? prep : undefined,
    doneLabel: 'IB prep practice this year',
    steps,
    note: 'Dates follow the current OCDSB process and may change; see the <a href="#/ib/roadmap">IB roadmap</a>.',
  };
}

export const info = {
  journey,
  progress: (t, d) => [
    C.fromBest('ib-math', 'Multi-step math', (d.topics || {})['ib-math'], '#/ib/practice/ib-math'),
    C.item('ib-reading', `Reading passages read (of ${PASSAGES.length})`, ((d.seen || {})['ib-reading'] || []).length / PASSAGES.length, '#/ib/practice/ib-reading'),
    C.item('ib-writing', 'Paragraphs written (goal: 10 a year)', (d.writing || []).length / 10, '#/ib/practice/ib-writing'),
  ],
  id: 'ib',
  href: '#/ib',
  emoji: '🌍',
  title: 'IB prep',
  tracks: ['g3'],
  who: { g3: 'Grade 3 and up' },
  text: `Multi-step math word problems, ${PASSAGES.length} reading passages, paragraph writing and a roadmap for parents.`,
  checkups: () => [
    {
      id: 'ib-math',
      title: 'Problem solving',
      emoji: '🧮',
      desc: '10 multi-step word problems (Grade 3 and Grade 4 level).',
      ready: store.topics['ib-math'] ? true : 'Do one round of Math Problem Solving practice first.',
      build: () => sample(() => mathTopic.generate(U.pick([1, 2])), 10),
    },
    {
      id: 'ib-reading',
      title: 'Reading a new passage',
      emoji: '📚',
      desc: 'A passage you have not read yet, with its questions.',
      ready: (store.seen['ib-reading'] || []).length >= 2 ? true : 'Read at least 2 passages in Reading Comprehension first.',
      build: readingCheck,
    },
  ],
};
