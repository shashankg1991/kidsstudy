// Science and curiosity: short illustrated lessons (read aloud), wow facts, a try-at-home activity,
// key words and a quiz per unit. Kindergarten and Grade 3 (Ontario) units.
import * as U from '../core/util.js';
import * as C from '../core/completion.js';
import { list } from '../content.js';
import { store, save, activeTrack } from '../core/store.js';
import { route } from '../core/router.js';
import { setView, crumbs, $id, mountQuestion, keys, reviewItem } from '../core/ui.js';
import { speak, speakSequence } from '../core/speech.js';
import { track } from '../core/track.js';

const dedupe = (arr) => {
  const seen = new Set();
  return arr.filter((u) => u && u.id && !seen.has(u.id) && seen.add(u.id));
};
const UNITS = dedupe(list('science/k').concat(list('science/g3')));
const byId = (id) => UNITS.find((u) => u.id === id);
const trackOfUnit = (u) => (u.grade === 'k' ? 'k' : 'g3');
const st = (id) => store.science[id] || null;

function toQ(u, x, i) {
  const o = U.options(x.answer, x.wrong);
  return { key: `${u.id}|${i}`, topic: u.id, prompt: `<p class="q-text">${x.q}</p>`, options: o.options, answer: o.answer, explain: `<p>${x.why}</p>`, speak: x.q.replace(/<[^>]+>/g, ''), big: u.grade === 'k' };
}

function home(which) {
  const t = which === 'k' || which === 'g3' ? which : activeTrack();
  const other = t === 'k' ? 'g3' : 'k';
  const units = UNITS.filter((u) => trackOfUnit(u) === t);
  const topics = [...new Set(units.map((u) => u.topic))];
  setView(`${crumbs([['Science']])}
<section class="hero science"><h1>🔬 Science and curiosity</h1>
<p>Short lessons about the world, a "wow" fact or three, an experiment to try at home, and a quiz. Knowing a lot about the world also makes reading easier: it is how children understand what they read.</p>
<div class="row"><a class="btn small" href="#/science/track/${other}">Show ${other === 'k' ? 'kindergarten' : 'Grade 3'} units</a></div></section>
${topics.map((tp) => `<section class="battery science"><h2><span>${U.esc(tp)}</span></h2><div class="grid">${units.filter((u) => u.topic === tp).map((u) => {
    const s = st(u.id);
    return `<article class="topic-card"><div class="tc-head"><span class="tc-emoji">${u.emoji}</span><h3>${U.esc(u.title)}</h3></div>
<div class="tc-stats">${s && s.best !== undefined ? `Quiz best: <b>${s.best}/${s.n}</b>` : s && s.read ? 'Lesson read' : 'Not started'}${s && s.tried ? ' · 🧪 tried it' : ''}</div>
<div class="tc-actions"><a class="btn" href="#/science/unit/${u.id}">📖 Lesson</a><a class="btn primary" href="#/science/quiz/${u.id}">✏️ Quiz</a></div></article>`;
  }).join('')}</div></section>`).join('') || '<p class="card">Units are on the way.</p>'}`);
}

function unitPage(id) {
  const u = byId(id);
  if (!u) return home();
  const s = (store.science[u.id] = store.science[u.id] || {});
  const lang = 'en-CA';
  setView(`<div class="science">${crumbs([['Science', '#/science'], [u.title]])}
<h1>${u.emoji} ${U.esc(u.title)}</h1>
<div class="row"><button class="btn primary" id="readAll" type="button">🔊 Read the whole lesson</button></div>
<div class="lesson-sections">${u.lesson.map((x, i) => `<section class="card lesson-sec"><div class="ls-emoji">${x.emoji || ''}</div><div><h2>${U.esc(x.heading)} <button class="btn small" type="button" data-read="${i}">🔊</button></h2><p>${x.text}</p></div></section>`).join('')}</div>
${u.facts && u.facts.length ? `<div class="card wow"><h2>🤩 Wow facts</h2><ul>${u.facts.map((f) => `<li>${f}</li>`).join('')}</ul></div>` : ''}
${u.words && u.words.length ? `<div class="card"><h2>📒 Science words · Mots de sciences</h2><p class="muted">At school, science is taught in French. Tap 🔊 to hear the French word.</p><dl class="sci-words">${u.words.map((w, i) => `<dt>${U.esc(w.word)}</dt><dd>${U.esc(w.meaning)}${w.fr ? `<span class="sci-fr"><span class="lang-badge fr">FR</span> <b>${U.esc(w.fr)}</b> <button class="btn small" type="button" data-fr="${i}" aria-label="Hear ${U.esc(w.fr)}">🔊</button></span>` : ''}</dd>`).join('')}</dl>
<div class="row"><a class="btn small" href="#/vocab/session/fr-sci-${trackOfUnit(u)}">🗣️ Practise all science words in French</a></div></div>` : ''}
${u.tryIt ? `<div class="card tryit"><h2>🧪 Try it at home: ${U.esc(u.tryIt.title)}</h2>
<p><b>You need:</b> ${u.tryIt.materials.map(U.esc).join(', ')}</p><ol class="steps">${u.tryIt.steps.map((x) => `<li>${x}</li>`).join('')}</ol>
<details><summary>What happens and why?</summary><p>${u.tryIt.whatHappens}</p></details>
<label class="check-line"><input type="checkbox" id="tried" ${s.tried ? 'checked' : ''}> We tried it!</label></div>` : ''}
<div class="cta"><a class="btn primary big" href="#/science/quiz/${u.id}">Take the quiz →</a></div></div>`);
  if (!s.read) {
    s.read = true;
    save();
    track({ kind: 'done', topic: u.id });
  }
  const sectionText = (x) => `${x.heading}. ${x.text.replace(/<[^>]+>/g, '')}`;
  $id('readAll').addEventListener('click', () => speakSequence([u.title, ...u.lesson.map(sectionText)], lang, 0.9));
  document.querySelectorAll('[data-fr]').forEach((b) => b.addEventListener('click', () => speak(u.words[+b.dataset.fr].fr.replace(/\s*\(([^)]*)\)/g, ', $1'), 'fr-CA', 0.8)));
  document.querySelectorAll('[data-read]').forEach((b) => b.addEventListener('click', () => speak(sectionText(u.lesson[+b.dataset.read]), lang, 0.9)));
  if ($id('tried'))
    $id('tried').addEventListener('change', (e) => {
      s.tried = e.target.checked;
      save();
      if (s.tried) track({ kind: 'done', topic: u.id + '-tryit' });
    });
}

function quiz(id) {
  const u = byId(id);
  if (!u) return home();
  const qs = U.shuffle(u.questions.map((x, i) => toQ(u, x, i)));
  let i = 0, score = 0;
  const missed = [];
  setView(`<div class="science">${crumbs([['Science', '#/science'], [u.title, '#/science/unit/' + u.id], ['Quiz']])}<h1>${u.emoji} Quiz: ${U.esc(u.title)}</h1>
<div class="status"><span id="count"></span><span id="score"></span></div><div class="progress"><i id="bar"></i></div><div id="stage"></div></div>`);
  function next() {
    if (i >= qs.length) return finish();
    $id('count').textContent = `Question ${i + 1} of ${qs.length}`;
    $id('score').textContent = `⭐ ${score}`;
    $id('bar').style.width = (i / qs.length) * 100 + '%';
    const q = qs[i];
    mountQuestion($id('stage'), q, {
      nextLabel: i === qs.length - 1 ? 'See my score →' : 'Next →',
      onAnswer: (ok, k) => {
        if (ok) score++;
        else missed.push({ q, k });
        $id('score').textContent = `⭐ ${score}`;
      },
      onNext: () => {
        i++;
        next();
      },
    });
    if (u.grade === 'k') speak(q.speak, 'en-CA', 0.9);
  }
  function finish() {
    keys.target = null;
    const s = (store.science[u.id] = store.science[u.id] || {});
    s.best = Math.max(s.best || 0, score);
    s.n = qs.length;
    s.attempts = (s.attempts || 0) + 1;
    save();
    $id('stage').innerHTML = `<div class="result card"><h2>You got ${score} out of ${qs.length}</h2>
<div class="row"><button class="btn primary" id="again" type="button">Try again</button><a class="btn" href="#/science/unit/${u.id}">Read the lesson</a><a class="btn" href="#/science">All units</a></div></div>
${missed.length ? `<h2>Look again</h2>${missed.map((m, j) => reviewItem(m.q, m.k, j)).join('')}` : ''}`;
    $id('again').addEventListener('click', () => quiz(id));
  }
  next();
}

// Check-up per topic: questions from the topic's units whose quiz has been done.
function checkups(t) {
  const units = UNITS.filter((u) => trackOfUnit(u) === t);
  const topics = [...new Set(units.map((u) => u.topic))];
  return topics.map((tp) => {
    const us = units.filter((u) => u.topic === tp);
    const done = us.filter((u) => (st(u.id) || {}).attempts);
    return {
      id: `science-${t}-${tp.toLowerCase().replace(/[^a-z]+/g, '-')}`,
      title: `Science: ${tp}`,
      emoji: us[0].emoji,
      desc: `Mixed questions from ${us.length} unit${us.length > 1 ? 's' : ''}: ${us.map((u) => u.title).join(', ')}.`,
      ready: done.length >= Math.min(2, us.length) ? true : `Do the quiz in ${Math.min(2, us.length)} of these units first (${done.length} so far).`,
      build: () => U.shuffle(done.flatMap((u) => u.questions.map((x, i) => toQ(u, x, i)))).slice(0, t === 'k' ? 8 : 12),
    };
  });
}

export function register() {
  route('science', () => home());
  route('science/track', home);
  route('science/unit', unitPage);
  route('science/quiz', quiz);
}

export const info = {
  progress: (t, d) =>
    UNITS.filter((u) => trackOfUnit(u) === t).map((u) => {
      const s = (d.science || {})[u.id];
      return C.item(u.id, u.title, s && s.best !== undefined ? s.best / s.n : 0, '#/science/unit/' + u.id);
    }),
  id: 'science',
  href: '#/science',
  emoji: '🔬',
  title: 'Science',
  tracks: ['k', 'g3'],
  who: { k: 'Plants, animals, seasons', g3: 'Ontario Grade 3 units' },
  text: 'Short lessons read aloud, wow facts, experiments to try at home and a quiz for each unit.',
  checkups,
};
