// Math: kindergarten number sense and Grade 3 (Ontario curriculum) topics, timed fact sprints, check-ups.
import * as U from '../core/util.js';
import * as C from '../core/completion.js';
import { store, save, activeTrack } from '../core/store.js';
import { route } from '../core/router.js';
import { setView, crumbs, $id, keys, onCleanup } from '../core/ui.js';
import { learnView, practiceView, topicCard } from '../core/practice.js';
import { track } from '../core/track.js';
import { sample } from '../core/checkup.js';
import { topics as kTopics } from './k.js';
import { topics as g3Topics, fact } from './g3.js';

const AREA = { name: 'Math', href: '#/math', cls: 'math' };
export const topics = kTopics.map((t) => Object.assign(t, { track: 'k' })).concat(g3Topics.map((t) => Object.assign(t, { track: 'g3' }))).map((t) => Object.assign(t, { area: AREA }));
const byId = (id) => topics.find((t) => t.id === id);

const SPRINTS = {
  k: [
    { kind: 'add', level: 1, title: 'Adding to 10', emoji: '➕' },
    { kind: 'sub', level: 1, title: 'Taking away from 10', emoji: '➖' },
  ],
  g3: [
    { kind: 'add', level: 2, title: 'Adding to 20', emoji: '➕' },
    { kind: 'sub', level: 2, title: 'Subtracting to 20', emoji: '➖' },
    { kind: 'mul', level: 1, title: '× 0, 1, 2, 5, 10 (Grade 3)', emoji: '✖️' },
    { kind: 'mul', level: 2, title: 'Times tables to 10 × 10 (Grade 4 stretch)', emoji: '✖️' },
    { kind: 'div', level: 2, title: 'Division facts (Grade 4 stretch)', emoji: '➗' },
    { kind: 'mixed', level: 2, title: 'Mixed facts', emoji: '🎲' },
  ],
};
const sprintId = (s) => `${s.kind}${s.level}`;

function home(which) {
  const t = which === 'k' || which === 'g3' ? which : activeTrack();
  const other = t === 'k' ? 'g3' : 'k';
  const ts = topics.filter((x) => x.track === t);
  setView(`${crumbs([['Math']])}
<section class="hero math"><h1>🔢 Math</h1>
<p>${t === 'k' ? 'Counting, numbers, shapes and patterns, with pictures and a voice to read the questions.' : 'The Grade 3 Ontario math topics, from place value to coding, plus fast fact sprints.'} Each topic has a short lesson and practice at three levels.</p>
<div class="row"><a class="btn small" href="#/math/track/${other}">Show ${other === 'k' ? 'kindergarten' : 'Grade 3'} math</a></div></section>
<section class="battery math"><h2><span>${t === 'k' ? '🧒 Kindergarten' : '🎒 Grade 3'}</span></h2><div class="grid">${ts.map((x) => topicCard(x, 'math')).join('')}</div></section>
<section class="battery math"><h2><span>⚡ Fact sprints</span> <small>60 seconds: how many can you get?</small></h2><div class="grid">${SPRINTS[t].map((s) => {
    const b = (store.math.sprint || {})[sprintId(s)];
    return `<article class="topic-card"><div class="tc-head"><span class="tc-emoji">${s.emoji}</span><h3>${s.title}</h3></div><div class="tc-stats">${b ? `Best: <b>${b.best}</b> right in a minute` : 'Not tried yet'}</div><div class="tc-actions"><a class="btn primary" href="#/math/sprint/${s.kind}/${s.level}">Go!</a></div></article>`;
  }).join('')}</div></section>`);
}

// Typed answers with an on-screen number pad (works on tablets too).
function sprint(kind, level) {
  level = +level || 1;
  const s = SPRINTS.k.concat(SPRINTS.g3).find((x) => x.kind === kind && x.level === level) || { kind, level, title: 'Fact sprint', emoji: '⚡' };
  let f = null, typed = '', right = 0, wrong = 0, end = 0, timer = null, missed = [];
  setView(`<div class="math">${crumbs([['Math', '#/math'], [s.title]])}<h1>${s.emoji} ${s.title}</h1>
<div id="sp"><div class="card center"><p>Answer as many as you can in <b>60 seconds</b>. Type the answer and press Enter (or tap ✔).</p><button class="btn primary big" id="go" type="button">Start</button></div></div></div>`);
  onCleanup(() => clearInterval(timer));
  $id('go').addEventListener('click', start);
  keys.target = { next: start };

  function start() {
    end = Date.now() + 60000;
    $id('sp').innerHTML = `<div class="test-head"><span id="sscore"></span><span id="stime" class="timer"></span></div>
<div class="sprint-card"><div class="sprint-q" id="sq"></div><div class="sprint-a" id="sa"></div></div>
<div class="numpad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '⌫', 0, '✔'].map((k) => `<button type="button" class="np" data-k="${k}">${k}</button>`).join('')}</div>`;
    document.querySelectorAll('.np').forEach((b) => b.addEventListener('click', () => press(b.dataset.k)));
    document.addEventListener('keydown', onKey);
    onCleanup(() => {
      clearInterval(timer);
      document.removeEventListener('keydown', onKey);
    });
    timer = setInterval(tick, 200);
    keys.target = null;
    next();
    tick();
  }
  function tick() {
    const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
    $id('stime').textContent = `⏱ ${left}s`;
    if (!left) finish();
  }
  function next() {
    f = fact(kind, level);
    typed = '';
    $id('sq').textContent = f.text + ' =';
    $id('sa').textContent = '?';
    $id('sscore').textContent = `✅ ${right}`;
  }
  function onKey(e) {
    if (/^[0-9]$/.test(e.key)) press(e.key);
    else if (e.key === 'Backspace') press('⌫');
    else if (e.key === 'Enter') press('✔');
    else return;
    e.preventDefault();
  }
  function press(k) {
    if (k === '⌫') typed = typed.slice(0, -1);
    else if (k === '✔') {
      if (!typed) return;
      const ok = +typed === f.answer;
      track({ kind: 'answer', topic: 'sprint-' + kind, key: f.text, ok });
      const card = document.querySelector('.sprint-card');
      card.classList.remove('flash-good', 'flash-bad');
      void card.offsetWidth;
      card.classList.add(ok ? 'flash-good' : 'flash-bad');
      if (ok) right++;
      else {
        wrong++;
        missed.push(`${f.text} = ${f.answer}`);
      }
      return next();
    } else if (typed.length < 4) typed += k;
    $id('sa').textContent = typed || '?';
  }
  function finish() {
    clearInterval(timer);
    document.removeEventListener('keydown', onKey);
    const all = (store.math.sprint = store.math.sprint || {});
    const prev = all[sprintId(s)] || { best: 0, history: [] };
    all[sprintId(s)] = { best: Math.max(prev.best, right), history: (prev.history || []).concat([{ right, wrong, when: new Date().toISOString() }]).slice(-30) };
    save();
    track({ kind: 'done', topic: 'sprint-' + kind });
    $id('sp').innerHTML = `<div class="result card"><h2>${right} right in one minute${right > prev.best ? ' · new best! 🎉' : ''}</h2><p>${wrong ? `${wrong} to practise: ${missed.slice(0, 8).join(' · ')}` : 'No mistakes!'}</p>
<div class="row"><a class="btn primary" href="#/math/sprint/${kind}/${level}" id="again">Again</a><a class="btn" href="#/math">Back</a></div></div>`;
    $id('again').addEventListener('click', (e) => {
      e.preventDefault();
      sprint(kind, level);
    });
  }
}

export function register() {
  route('math', () => home());
  route('math/track', home);
  route('math/learn', (id) => (byId(id) ? learnView(byId(id), 'math') : home()));
  route('math/practice', (id) => (byId(id) ? practiceView(byId(id), 'math') : home()));
  route('math/sprint', sprint);
}

export const info = {
  progress: (t, d) => topics.filter((x) => x.track === t).map((x) => C.fromBest(x.id, x.name, (d.topics || {})[x.id], '#/math/practice/' + x.id)),
  id: 'math',
  href: '#/math',
  emoji: '🔢',
  title: 'Math',
  tracks: ['k', 'g3'],
  who: { k: 'Counting, shapes, patterns', g3: 'Grade 3 curriculum' },
  text: 'Lessons and practice for every topic in the year, picture questions for kindergarten, and fact sprints.',
  checkups: (t) =>
    topics
      .filter((x) => x.track === t)
      .map((x) => ({
        id: 'math-' + x.id,
        title: x.name,
        emoji: x.emoji,
        desc: `10 questions${x.levelNames ? ` at the ${x.levelNames[2]} level` : ''}.`,
        ready: store.topics[x.id] ? true : 'Do one practice round of this topic first.',
        build: () => sample(() => x.generate(U.pick([2, 2, 3])), 10),
      })),
};
