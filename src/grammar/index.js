// Grammar: short lessons and practice. Kindergarten "sentence fun" (capitals, periods, naming and action
// words), Grade 3 English (Ontario Language 2023 conventions) and Grade 3 French (French immersion).
// Questions are multiple choice or "tap the word(s)" in a sentence.
import * as U from '../core/util.js';
import * as C from '../core/completion.js';
import { list } from '../content.js';
import { store, save, activeTrack } from '../core/store.js';
import { route } from '../core/router.js';
import { setView, crumbs, $id, keys, mountQuestion, reviewItem } from '../core/ui.js';
import { speak, canSpeak } from '../core/speech.js';
import { track } from '../core/track.js';

const SETS = [
  { id: 'en-k', lang: 'en', track: 'k', name: 'Sentence fun', who: 'Kindergarten', voice: 'en-CA', n: 8 },
  { id: 'en-g3', lang: 'en', track: 'g3', name: 'English grammar', who: 'Grade 3', voice: 'en-CA', n: 10 },
  { id: 'fr-g3', lang: 'fr', track: 'g3', name: 'Grammaire française', who: 'Grade 3', voice: 'fr-CA', n: 10 },
].map((s) => {
  const seen = new Set();
  const topics = list('grammar/' + s.id).flatMap((f) => f.topics || []).filter((t) => t && t.id && !seen.has(t.id) && seen.add(t.id));
  return Object.assign(s, { topics });
});
const find = (id) => {
  for (const s of SETS) {
    const t = s.topics.find((x) => x.id === id);
    if (t) return { s, t };
  }
  return null;
};
const BADGE = { en: '<span class="lang-badge en">EN</span>', fr: '<span class="lang-badge fr">FR</span>' };
const st = () => store.grammar || (store.grammar = {});
const res = (t) => st()[t.id] || null;
const strip = (h) => String(h).replace(/<[^>]+>/g, '');
const why = (x) => `<p>${x.why || ''}</p>${x.whyEn ? `<p class="muted">${U.esc(x.whyEn)}</p>` : ''}`;

// Words of a sentence, and the form used to compare them (no outer punctuation, straight apostrophes).
const tokens = (sentence) => sentence.split(/\s+/).filter(Boolean);
const norm = (w) => w.toLowerCase().replace(/[’‘]/g, "'").replace(/^[^\p{L}\p{N}']+|[^\p{L}\p{N}']+$/gu, '').replace(/^'+|'+$/g, '');

function choiceQ(s, t, x, i) {
  const o = U.options(x.answer, x.wrong);
  return { key: `${t.id}|${i}`, topic: t.id, prompt: `<p class="q-text">${x.q}</p>`, options: o.options, answer: o.answer, explain: why(x), speak: strip(x.q), lang: s.voice, big: s.track === 'k' };
}
// A single-answer tap question as a multiple-choice one (check-ups are multiple choice).
function tapAsChoice(s, t, x, i) {
  if (x.answer.length !== 1) return null;
  const right = norm(x.answer[0]);
  const others = [...new Set(tokens(x.sentence).map(norm).filter((w) => w && w !== right))];
  if (others.length < 3) return null;
  const o = U.options(right, others);
  return { key: `${t.id}|${i}`, topic: t.id, prompt: `<p class="q-text">${x.q}</p><p class="tap-quote">“${U.esc(x.sentence)}”</p>`, options: o.options, answer: o.answer, explain: why(x), speak: `${strip(x.q)} ${x.sentence}`, lang: s.voice, big: s.track === 'k' };
}

// "Tap the word(s)": the child taps words in the sentence, then checks.
function mountTap(el, s, t, x, i, o) {
  const words = tokens(x.sentence);
  const answers = x.answer.map(norm);
  const right = words.map((w, j) => (answers.includes(norm(w)) ? j : -1)).filter((j) => j >= 0);
  const sel = new Set();
  el.innerHTML = `<div class="q-card">${canSpeak() ? '<button class="speak" type="button">🔊 Read to me</button>' : ''}<div class="q-prompt"><p class="q-text">${x.q}</p>
<p class="muted">${answers.length > 1 ? `Tap ${answers.length} words, then check.` : 'Tap the word, then check.'}</p></div>
<div class="tap-sentence">${words.map((w, j) => `<button class="tap-word" type="button" data-j="${j}">${U.esc(w)}</button>`).join(' ')}</div>
<div class="row center"><button class="btn primary" id="tapCheck" type="button" disabled>Check ✔</button></div></div><div class="fb"></div>`;
  const btns = [...el.querySelectorAll('.tap-word')];
  btns.forEach((b) => b.addEventListener('click', () => {
    const j = +b.dataset.j;
    sel.has(j) ? sel.delete(j) : sel.add(j);
    b.classList.toggle('selected', sel.has(j));
    $id('tapCheck').disabled = !sel.size;
  }));
  const sp = el.querySelector('.speak');
  if (sp) sp.addEventListener('click', () => speak(`${strip(x.q)} ${x.sentence}`, s.voice, 0.85));
  $id('tapCheck').addEventListener('click', () => {
    const ok = sel.size === right.length && right.every((j) => sel.has(j));
    btns.forEach((b, j) => {
      b.disabled = true;
      if (right.includes(j)) b.classList.add('correct');
      else if (sel.has(j)) b.classList.add('wrong');
    });
    $id('tapCheck').disabled = true;
    track({ kind: 'answer', topic: t.id, key: `${t.id}|${i}`, ok });
    el.querySelector('.fb').innerHTML = `<div class="feedback ${ok ? 'good' : 'bad'}"><p class="fb-title">${ok ? U.pick(['Correct! 🎉', 'Yes! ✅', 'You found it! 🌟']) : `Not quite. The answer: <b>${x.answer.map(U.esc).join(', ')}</b>.`}</p>
<div class="fb-explain">${why(x)}</div><button class="btn primary next" type="button">${o.nextLabel}</button></div>`;
    const nb = el.querySelector('.next');
    nb.addEventListener('click', o.onNext);
    nb.focus({ preventScroll: true });
    keys.target = { next: o.onNext };
    o.onAnswer(ok);
  });
  keys.target = null;
}
const tapReview = (x, j) => `<details class="review card"><summary>❌ Missed: question ${j + 1}</summary><p class="q-text">${x.q}</p>
<p class="tap-quote">${tokens(x.sentence).map((w) => (x.answer.map(norm).includes(norm(w)) ? `<b class="hl">${U.esc(w)}</b>` : U.esc(w))).join(' ')}</p><div class="feedback bad"><div class="fb-explain">${why(x)}</div></div></details>`;

// ---------- pages ----------
function home(which) {
  const tr = which === 'k' || which === 'g3' ? which : activeTrack();
  const other = tr === 'k' ? 'g3' : 'k';
  const card = (t) => {
    const r = res(t);
    return `<article class="topic-card"><div class="tc-head"><span class="tc-emoji">${t.emoji || '✏️'}</span><h3>${U.esc(t.title)}${t.titleEn ? ` <small>${U.esc(t.titleEn)}</small>` : ''}</h3></div>
<div class="tc-stats">${r ? `Best: <b>${r.best}/${r.n}</b>${r.best === r.n ? ' ⭐' : ''}` : 'Not started'}</div>
<div class="tc-actions"><a class="btn" href="#/grammar/topic/${t.id}">📖 Learn</a><a class="btn primary" href="#/grammar/practice/${t.id}">✏️ Practise</a></div></article>`;
  };
  setView(`${crumbs([['Grammar']])}
<section class="hero grammar"><h1>✏️ Grammar</h1>
<p>${tr === 'k' ? 'Little games about sentences: big letters, periods, naming words and action words. Every question is read aloud.' : 'Short lessons and practice: English grammar from the Ontario Grade 3 curriculum, and French grammar for immersion.'}</p>
<div class="row"><a class="btn small" href="#/grammar/track/${other}">Show ${other === 'k' ? 'kindergarten' : 'Grade 3'} topics</a></div></section>
${SETS.filter((s) => s.track === tr).map((s) => `<section class="battery grammar"><h2><span>${BADGE[s.lang]} ${s.name} · ${s.who}</span></h2>
<div class="grid">${s.topics.map(card).join('') || '<p class="muted">Topics are on the way.</p>'}</div></section>`).join('')}`);
}

function topicPage(id) {
  const f = find(id);
  if (!f) return home();
  const { s, t } = f;
  setView(`<div class="grammar">${crumbs([['Grammar', '#/grammar'], [t.title]])}
<h1>${t.emoji || '✏️'} ${U.esc(t.title)}${t.titleEn ? ` <small class="muted">${U.esc(t.titleEn)}</small>` : ''}</h1>
<div class="lesson-sections">${(t.lesson || []).map((x, i) => `<section class="card lesson-sec"><div><h2>${U.esc(x.heading)} <button class="btn small" type="button" data-read="${i}">🔊</button></h2><p>${x.text}</p>${x.en ? `<p class="muted">${U.esc(x.en)}</p>` : ''}</div></section>`).join('')}</div>
<div class="cta"><a class="btn primary big" href="#/grammar/practice/${t.id}">Practise →</a></div></div>`);
  document.querySelectorAll('[data-read]').forEach((b) => b.addEventListener('click', () => {
    const x = t.lesson[+b.dataset.read];
    speak(`${x.heading}. ${strip(x.text)}`, s.voice, 0.9);
  }));
}

function practice(id) {
  const f = find(id);
  if (!f) return home();
  const { s, t } = f;
  const qs = U.shuffle(t.questions.map((x, i) => ({ x, i }))).slice(0, s.n);
  let k = 0, score = 0;
  const missed = [];
  setView(`<div class="grammar">${crumbs([['Grammar', '#/grammar'], [t.title, '#/grammar/topic/' + t.id], ['Practice']])}<h1>${t.emoji || '✏️'} ${U.esc(t.title)}</h1>
<div class="status"><span id="count"></span><span id="score"></span></div><div class="progress"><i id="bar"></i></div><div id="stage"></div></div>`);
  function next() {
    if (k >= qs.length) return finish();
    $id('count').textContent = `Question ${k + 1} of ${qs.length}`;
    $id('score').textContent = `⭐ ${score}`;
    $id('bar').style.width = (k / qs.length) * 100 + '%';
    const { x, i } = qs[k];
    const o = {
      nextLabel: k === qs.length - 1 ? 'See my score →' : 'Next →',
      onAnswer: (ok, chosen) => {
        if (ok) score++;
        else missed.push({ x, q, chosen });
        $id('score').textContent = `⭐ ${score}`;
      },
      onNext: () => {
        k++;
        next();
      },
    };
    let q = null;
    if (x.type === 'tap') mountTap($id('stage'), s, t, x, i, o);
    else {
      q = choiceQ(s, t, x, i);
      mountQuestion($id('stage'), q, o);
    }
    if (s.track === 'k') speak(x.type === 'tap' ? `${strip(x.q)} ${x.sentence}` : strip(x.q), s.voice, 0.9);
  }
  function finish() {
    keys.target = null;
    const r = res(t) || { best: 0, tries: 0 };
    st()[t.id] = { best: Math.max(r.best, score), n: qs.length, tries: r.tries + 1, when: new Date().toISOString() };
    save();
    if (score / qs.length >= 0.8) track({ kind: 'done', topic: t.id });
    $id('stage').innerHTML = `<div class="result card"><div class="stars">${score === qs.length ? '🏆' : score / qs.length >= 0.8 ? '⭐' : '💪'}</div><h2>You got ${score} out of ${qs.length}</h2>
<div class="row"><button class="btn primary" id="again" type="button">Try again</button><a class="btn" href="#/grammar/topic/${t.id}">Read the lesson</a><a class="btn" href="#/grammar">All topics</a></div></div>
${missed.length ? `<h2>Look again</h2>${missed.map((m, j) => (m.q ? reviewItem(m.q, m.chosen, j) : tapReview(m.x, j))).join('')}` : ''}`;
    $id('again').addEventListener('click', () => practice(id));
  }
  next();
}

// Check-ups: the topics of each set in groups of up to 5, unlocked after practising some of them.
function checkups(tr) {
  return SETS.filter((s) => s.track === tr && s.topics.length).flatMap((s) => {
    const groups = Math.ceil(s.topics.length / 5);
    const size = Math.ceil(s.topics.length / groups);
    return U.range(0, groups - 1).map((g) => {
      const ts = s.topics.slice(g * size, (g + 1) * size);
      const done = ts.filter((t) => res(t));
      const need = Math.min(2, ts.length);
      return {
        id: `grammar-${s.id}-${g + 1}`,
        title: `${s.name}${groups > 1 ? ` ${g + 1}` : ''}`,
        emoji: ts[0].emoji || '✏️',
        desc: `Mixed questions on: ${ts.map((t) => t.title).join(', ')}.`,
        ready: done.length >= need ? true : `Practise ${need} of these topics first (${done.length} so far).`,
        build: () => U.shuffle(done.flatMap((t) => t.questions.map((x, i) => (x.type === 'tap' ? tapAsChoice(s, t, x, i) : choiceQ(s, t, x, i))).filter(Boolean))).slice(0, tr === 'k' ? 8 : 12),
      };
    });
  });
}

export function register() {
  route('grammar', () => home());
  route('grammar/track', home);
  route('grammar/topic', topicPage);
  route('grammar/practice', practice);
}

export const info = {
  progress: (t, d) =>
    SETS.filter((s) => s.track === t).flatMap((s) =>
      s.topics.map((x) => {
        const r = (d.grammar || {})[x.id];
        return C.item(x.id, `${s.lang === 'fr' ? 'FR: ' : ''}${x.title}`, r ? r.best / r.n : 0, '#/grammar/topic/' + x.id);
      }),
    ),
  id: 'grammar',
  href: '#/grammar',
  emoji: '✏️',
  title: 'Grammar',
  tracks: ['k', 'g3'],
  who: { k: 'Sentence fun', g3: 'English and French grammar' },
  text: 'Short lessons and practice on sentences, capitals and punctuation, nouns, verbs and more, in English and French.',
  checkups,
};
