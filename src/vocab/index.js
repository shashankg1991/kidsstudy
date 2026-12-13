// Vocabulary in English and French, for kindergarten and Grade 3: word cards with pronunciation,
// a short daily session that brings words back just before they are forgotten (Leitner boxes),
// a quiz, and "say it" practice where the browser supports speech recognition.
import * as U from '../core/util.js';
import * as C from '../core/completion.js';
import { list } from '../content.js';
import { store, save } from '../core/store.js';
import { route } from '../core/router.js';
import { setView, crumbs, $id, mountQuestion, keys } from '../core/ui.js';
import { speak, speakSequence, canSpeak, hasVoice } from '../core/speech.js';

// Text badges, because Windows does not draw flag emoji.
const EN = '<span class="lang-badge en">EN</span>';
const FR = '<span class="lang-badge fr">FR</span>';
// French science words come from the science units' key words (content/science/*.json, field "fr"),
// because in Early French Immersion science is taught in French.
const sciWords = (g) =>
  list('science/' + g).flatMap((u) => (u.words || []).filter((w) => w.fr).map((w) => ({ word: w.fr, meaning: w.word, emoji: u.emoji, topic: u.title })));
const LISTS = [
  { id: 'en-k', lang: 'en', who: 'Kindergarten', flag: EN, name: 'English words', newPerDay: 5 },
  { id: 'fr-k', lang: 'fr', who: 'Kindergarten', flag: FR, name: 'Mots français', newPerDay: 5 },
  { id: 'fr-sci-k', lang: 'fr', who: 'Kindergarten', flag: FR, name: 'Sciences en français', newPerDay: 3, words: sciWords('k') },
  { id: 'en-g3', lang: 'en', who: 'Grade 3', flag: EN, name: 'English words', newPerDay: 8 },
  { id: 'fr-g3', lang: 'fr', who: 'Grade 3', flag: FR, name: 'Mots français', newPerDay: 8 },
  { id: 'fr-sci-g3', lang: 'fr', who: 'Grade 3', flag: FR, name: 'Sciences en français', newPerDay: 5, words: sciWords('g3') },
].map((l) => {
  const seen = new Set();
  const files = l.words ? [] : list('vocab/' + l.id);
  const words = (l.words || files.flatMap((f) => f.words || [])).filter((w) => w.word && !seen.has(w.word.toLowerCase()) && seen.add(w.word.toLowerCase()));
  return Object.assign(l, { title: (files[0] && files[0].title) || `${l.name} · ${l.who}`, words, voice: l.lang === 'fr' ? 'fr-CA' : 'en-CA' });
});
const byId = (id) => LISTS.find((l) => l.id === id);

// Days between reviews for boxes 1 to 5. A right answer moves a word up a box; a wrong one sends it back to box 1.
const GAP = [0, 1, 2, 4, 7, 14];
const MAX_REVIEWS = 15;
const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);
const state = (l) => (store.vocab[l.id] = store.vocab[l.id] || { words: {}, sessions: 0, streak: 0, lastDay: null });
const card = (l, w) => state(l).words[w.word] || { box: 0, due: 0 };
const learned = (l) => l.words.filter((w) => card(l, w).box >= 3).length;
const started = (l) => l.words.filter((w) => card(l, w).box > 0).length;
const dueWords = (l) => l.words.filter((w) => { const c = card(l, w); return c.box > 0 && c.due <= today(); });
const newWords = (l) => l.words.filter((w) => card(l, w).box === 0);

function grade(l, w, ok) {
  const s = state(l);
  const c = Object.assign({ box: 0, due: 0, right: 0, wrong: 0 }, s.words[w.word]);
  if (ok) {
    c.box = Math.min(5, Math.max(1, c.box + 1));
    c.right++;
  } else {
    c.box = 1;
    c.wrong++;
  }
  c.due = today() + GAP[c.box];
  s.words[w.word] = c;
  save();
}

// 'content (contente)' is read as 'content, contente'.
const spoken = (t) => String(t).replace(/\s*\(([^)]*)\)/g, ', $1');
const sayWord = (l, w) => speak(spoken(w.word), l.voice, 0.8);
const sayAll = (l, w) => speakSequence([spoken(w.word), w.example], l.voice, 0.85);
const isFr = (l) => l.lang === 'fr';

function voiceNote(l) {
  if (!canSpeak()) return '<p class="warn">This browser cannot speak. Try Edge or Chrome.</p>';
  if (!hasVoice(l.voice)) return `<p class="warn">No ${isFr(l) ? 'French' : 'English'} voice found on this device, so words may be read with the wrong accent. On Windows: Settings › Time &amp; language › Speech › Add voices (${isFr(l) ? 'Français (Canada) or Français (France)' : 'English (Canada)'}). Edge has good online voices too.</p>`;
  return '';
}

// ---------- Speech recognition: "say it" ----------
const Recognition = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
const norm = (s) => s.replace(/\s*\(.*\)/, '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z' -]/g, '').replace(/^(?:(?:le|la|les|un|une|des|the|a|an) |l')/, '').trim();
function sayItButton(l, w) {
  return Recognition ? `<button class="btn" type="button" data-sayit="${U.esc(w.word)}">🎤 Say it</button><span class="sayit-result"></span>` : '';
}
function bindSayIt(root, l) {
  root.querySelectorAll('[data-sayit]').forEach((b) =>
    b.addEventListener('click', () => {
      const out = b.nextElementSibling;
      const target = norm(b.dataset.sayit);
      const r = new Recognition();
      r.lang = l.voice;
      r.maxAlternatives = 5;
      out.textContent = '👂 Listening…';
      r.onresult = (e) => {
        const heard = [...e.results[0]].map((a) => a.transcript);
        const ok = heard.some((h) => norm(h) === target || norm(h).split(' ').indexOf(target) >= 0);
        out.innerHTML = ok ? '✅ Great saying!' : `🙂 I heard “${U.esc(heard[0])}”. Listen and try again.`;
        if (!ok) sayWord(l, { word: b.dataset.sayit });
      };
      r.onerror = () => (out.textContent = 'The microphone did not work. Check the browser permission.');
      r.onend = () => out.textContent === '👂 Listening…' && (out.textContent = 'I did not hear anything. Try again.');
      r.start();
    }),
  );
}

// ---------- Home ----------
function home() {
  const tile = (l) => {
    const s = state(l), due = dueWords(l).length, nw = Math.min(l.newPerDay, newWords(l).length);
    const doneToday = s.lastDay === today();
    return `<article class="topic-card vocab-card ${l.lang}"><div class="tc-head"><span class="tc-emoji">${l.flag}</span><h3>${l.name} <small>${l.who}</small></h3></div>
<p>${l.words.length} words · <b>${learned(l)}</b> learned · ${started(l)} started</p>
<div class="progress"><i style="width:${l.words.length ? (learned(l) / l.words.length) * 100 : 0}%"></i></div>
<div class="tc-stats">${doneToday ? '✅ Done today!' : `Today: ${due} to review, ${nw} new`}${s.streak > 1 ? ` · 🔥 ${s.streak} days in a row` : ''}</div>
<div class="tc-actions"><a class="btn primary" href="#/vocab/session/${l.id}">▶ Today's words</a><a class="btn" href="#/vocab/cards/${l.id}">🃏 All cards</a><a class="btn" href="#/vocab/quiz/${l.id}">❓ Quiz</a></div></article>`;
  };
  setView(`${crumbs([['Vocabulary']])}
<section class="hero vocab"><h1>🗣️ Words · Mots</h1>
<p>Learn new words in <b>English</b> and <b>French</b> with pictures and real pronunciation. Do <b>Today's words</b> when there is time: a few new words, plus old ones that come back just before they are forgotten.</p></section>
<section class="battery vocab"><h2><span>🧒 Kindergarten</span></h2><div class="grid">${LISTS.filter((l) => l.who === 'Kindergarten').map(tile).join('')}</div></section>
<section class="battery vocab"><h2><span>🎒 Grade 3</span></h2><div class="grid">${LISTS.filter((l) => l.who === 'Grade 3').map(tile).join('')}</div></section>
<div class="card"><h2>How it works</h2><ul>
<li><b>Today's words</b>: new cards to look at and hear, then a quick check. A word you know comes back later (1, 2, 4, 7, then 14 days); a word you miss comes back tomorrow.</li>
<li>A word counts as <b>learned</b> after you get it right three times in a row, on different days.</li>
<li>Tap 🔊 to hear a word and its example sentence. Where the browser allows it, 🎤 <b>Say it</b> listens to your child and checks the word.</li></ul></div>`);
}

// ---------- Word card ----------
function wordCard(l, w, opts) {
  opts = opts || {};
  return `<div class="word-card ${l.lang}"><div class="wc-emoji">${w.emoji || '💬'}</div>
<div class="wc-word">${U.esc(w.word)} <button class="btn small" type="button" data-say="word">🔊</button></div>
${opts.hide ? '<button class="btn" type="button" data-flip>👀 Show what it means</button><div class="wc-back" hidden>' : '<div class="wc-back">'}
<p class="wc-meaning">${isFr(l) ? '<span class="muted">In English:</span> ' : ''}${U.esc(w.meaning)}</p>
${w.example ? `<p class="wc-example">“${U.esc(w.example)}” <button class="btn small" type="button" data-say="example">🔊</button></p>${w.exampleMeaning ? `<p class="muted">${U.esc(w.exampleMeaning)}</p>` : ''}` : ''}
<div class="row">${sayItButton(l, w)}</div></div></div>`;
}
function bindCard(root, l, w) {
  root.querySelectorAll('[data-say="word"]').forEach((b) => b.addEventListener('click', () => sayWord(l, w)));
  root.querySelectorAll('[data-say="example"]').forEach((b) => b.addEventListener('click', () => speak(w.example, l.voice, 0.85)));
  root.querySelectorAll('[data-flip]').forEach((b) =>
    b.addEventListener('click', () => {
      b.remove();
      root.querySelector('.wc-back').hidden = false;
      sayAll(l, w);
    }),
  );
  bindSayIt(root, l);
}

// ---------- Questions ----------
function question(l, w, dir) {
  const others = U.shuffle(l.words.filter((x) => x.word !== w.word && x.meaning !== w.meaning));
  if (dir === 'meaning') {
    // See and hear the word, pick what it means.
    const o = U.options(w, others, (x) => `<span class="w-emoji">${x.emoji || ''}</span> ${U.esc(x.meaning)}`, (x) => x.meaning);
    return {
      key: 'm' + w.word, options: o.options, answer: o.answer, big: !!w.emoji,
      prompt: `<p class="q-text">${isFr(l) ? 'What does this word mean?' : 'Which one matches this word?'}</p><div class="q-word">${U.esc(w.word)} <button class="btn small replay" type="button">🔊</button></div>`,
      explain: `<p><b>${U.esc(w.word)}</b> ${w.emoji || ''}: ${U.esc(w.meaning)}</p>${w.example ? `<p class="muted">“${U.esc(w.example)}”</p>` : ''}`,
      onMount: (el) => { sayWord(l, w); el.querySelector('.replay').addEventListener('click', () => sayWord(l, w)); },
      onReveal: () => sayWord(l, w),
    };
  }
  // See the picture and meaning, pick the word (and hear each choice).
  const o = U.options(w, others, (x) => `<span class="w-text">${U.esc(x.word)}</span>`, (x) => x.word);
  return {
    key: 'w' + w.word, options: o.options, answer: o.answer,
    prompt: `<div class="q-picture">${w.emoji || ''}</div><p class="q-text">${isFr(l) ? `How do you say <b>${U.esc(w.meaning)}</b> in French?` : `Which word means <b>${U.esc(w.meaning)}</b>?`}</p><p class="muted">Tap 🔊 on a choice to hear it.</p>`,
    explain: `<p><b>${U.esc(w.word)}</b> ${w.emoji || ''}: ${U.esc(w.meaning)}</p>`,
    onMount: (el) => {
      el.querySelectorAll('.opt').forEach((b) => {
        const h = document.createElement('span');
        h.className = 'mini-say';
        h.textContent = '🔊';
        h.addEventListener('click', (e) => {
          e.stopPropagation();
          speak(spoken(b.querySelector('.w-text').textContent), l.voice, 0.8);
        });
        b.appendChild(h);
      });
    },
    onReveal: () => sayWord(l, w),
  };
}

// ---------- Today's session ----------
function session(id) {
  const l = byId(id);
  if (!l || !l.words.length) return home();
  const reviews = U.shuffle(dueWords(l)).slice(0, MAX_REVIEWS);
  const fresh = newWords(l).slice(0, l.newPerDay);
  const queue = U.shuffle(reviews.concat(fresh));
  let step = 'intro', i = 0, right = 0;
  const missed = [];
  const shell = (inner) => setView(`<div class="vocab">${crumbs([['Vocabulary', '#/vocab'], [`${l.name} · ${l.who}`]])}${voiceNote(l)}${inner}</div>`);

  if (!queue.length) {
    shell(`<div class="card result"><h1>🎉 All caught up!</h1><p>No words are due today and every new word has been started. Look through the cards or take a quiz.</p>
<div class="row"><a class="btn primary" href="#/vocab/cards/${l.id}">🃏 All cards</a><a class="btn" href="#/vocab/quiz/${l.id}">❓ Quiz</a></div></div>`);
    return;
  }

  function showNew() {
    if (i >= fresh.length) {
      step = 'check';
      i = 0;
      return check();
    }
    const w = fresh[i];
    shell(`<h1>🆕 New word ${i + 1} of ${fresh.length}</h1><p class="muted">Look, listen and say it out loud. Then tap Next.</p>
<div id="wc">${wordCard(l, w)}</div><div class="row"><button class="btn primary big" id="nx" type="button">Next →</button></div>`);
    bindCard($id('wc'), l, w);
    sayAll(l, w);
    $id('nx').addEventListener('click', () => { i++; showNew(); });
    keys.target = { next: () => { i++; showNew(); } };
  }

  const order = queue.slice();
  function check() {
    if (i >= order.length) return finish();
    const w = order[i];
    shell(`<h1>✅ Check: ${i + 1} of ${order.length}</h1><div class="progress"><i style="width:${(i / order.length) * 100}%"></i></div><div id="stage"></div>`);
    const first = missed.indexOf(w) < 0;
    mountQuestion($id('stage'), question(l, w, i % 2 ? 'word' : 'meaning'), {
      nextLabel: 'Next →',
      onAnswer: (ok) => {
        if (first) grade(l, w, ok);
        if (ok) right++;
        else if (first) {
          missed.push(w);
          order.push(w); // one more try at the end today
        }
      },
      onNext: () => { i++; check(); },
    });
  }

  function finish() {
    const s = state(l);
    if (s.lastDay !== today()) {
      s.streak = s.lastDay === today() - 1 ? (s.streak || 0) + 1 : 1;
      s.lastDay = today();
    }
    s.sessions++;
    save();
    shell(`<div class="card result"><h1>🌟 Done for today!</h1>
<p>${fresh.length} new word${fresh.length === 1 ? '' : 's'} · ${reviews.length} review${reviews.length === 1 ? '' : 's'} · ${right} right answers</p>
<p>Learned so far: <b>${learned(l)} of ${l.words.length}</b>${s.streak > 1 ? ` · 🔥 ${s.streak} days in a row` : ''}</p>
${missed.length ? `<h2>Words to say again</h2><div class="word-wall">${missed.map((w) => `<button class="word-chip" type="button" data-w="${U.esc(w.word)}"><span class="w-emoji">${w.emoji || ''}</span><span class="w-text">${U.esc(w.word)}</span></button>`).join('')}</div>` : ''}
<div class="row"><a class="btn primary" href="#/vocab">Back to words</a><a class="btn" href="#/vocab/quiz/${l.id}">❓ Bonus quiz</a></div></div>`);
    document.querySelectorAll('.word-chip').forEach((b) => b.addEventListener('click', () => speak(spoken(b.dataset.w), l.voice, 0.8)));
    speak(isFr(l) ? 'Bravo !' : 'Well done!', l.voice);
  }

  if (fresh.length) showNew();
  else {
    step = 'check';
    check();
  }
}

// ---------- All cards ----------
function cards(id, topic) {
  const l = byId(id);
  if (!l) return home();
  const topics = [...new Set(l.words.map((w) => w.topic).filter(Boolean))];
  const shown = topic ? l.words.filter((w) => w.topic === decodeURIComponent(topic)) : l.words;
  setView(`<div class="vocab">${crumbs([['Vocabulary', '#/vocab'], [`${l.name} · ${l.who}`]])}
<h1>🃏 ${l.title}</h1>${voiceNote(l)}
<p class="muted">Tap a card to hear the word and the example. ⭐ marks words already learned.</p>
<div class="chips"><a class="chip ${topic ? '' : 'on'}" href="#/vocab/cards/${l.id}">All (${l.words.length})</a>${topics.map((t) => `<a class="chip ${decodeURIComponent(topic || '') === t ? 'on' : ''}" href="#/vocab/cards/${l.id}/${encodeURIComponent(t)}">${U.esc(t)}</a>`).join('')}</div>
<div class="mini-cards">${shown.map((w, i) => `<button class="mini-card" type="button" data-i="${i}"><span class="mc-emoji">${w.emoji || '💬'}</span><span class="mc-word">${U.esc(w.word)}${card(l, w).box >= 3 ? ' ⭐' : ''}</span><span class="mc-meaning">${U.esc(w.meaning)}</span></button>`).join('')}</div>
<div id="detail"></div></div>`);
  document.querySelectorAll('.mini-card').forEach((b) =>
    b.addEventListener('click', () => {
      const w = shown[+b.dataset.i];
      const d = $id('detail');
      d.innerHTML = `<div class="modal-back"><div class="modal">${wordCard(l, w)}<div class="row"><button class="btn" type="button" id="close">Close</button></div></div></div>`;
      bindCard(d, l, w);
      sayAll(l, w);
      const close = () => (d.innerHTML = '');
      $id('close').addEventListener('click', close);
      d.querySelector('.modal-back').addEventListener('click', (e) => e.target.classList.contains('modal-back') && close());
    }),
  );
}

// ---------- Quiz ----------
function quiz(id) {
  const l = byId(id);
  if (!l || l.words.length < 4) return home();
  // Prefer words already started, so the quiz checks what was taught; fill up with others.
  const pool = U.shuffle(l.words.filter((w) => card(l, w).box > 0)).concat(U.shuffle(newWords(l)));
  const N = Math.min(10, l.words.length);
  const qs = pool.slice(0, N);
  let i = 0, score = 0;
  setView(`<div class="vocab">${crumbs([['Vocabulary', '#/vocab'], [`${l.name} · ${l.who}`], ['Quiz']])}<h1>❓ Quiz: ${l.name} · ${l.who}</h1>${voiceNote(l)}
<div class="status"><span id="count"></span><span id="score"></span></div><div class="progress"><i id="bar"></i></div><div id="stage"></div></div>`);
  function next() {
    if (i >= N) {
      keys.target = null;
      $id('stage').innerHTML = `<div class="card result"><h2>You got ${score} out of ${N}</h2><div class="row"><button class="btn primary" id="again" type="button">Another quiz</button><a class="btn" href="#/vocab">Back</a></div></div>`;
      $id('again').addEventListener('click', () => quiz(id));
      return;
    }
    $id('count').textContent = `Question ${i + 1} of ${N}`;
    $id('score').textContent = `⭐ ${score}`;
    $id('bar').style.width = (i / N) * 100 + '%';
    mountQuestion($id('stage'), question(l, qs[i], U.pick(['meaning', 'word'])), {
      nextLabel: i === N - 1 ? 'See my score →' : 'Next →',
      onAnswer: (ok) => { if (ok) score++; $id('score').textContent = `⭐ ${score}`; },
      onNext: () => { i++; next(); },
    });
  }
  next();
}

export function register() {
  route('vocab', home);
  route('vocab/session', session);
  route('vocab/cards', cards);
  route('vocab/quiz', quiz);
}

export const info = {
  progress: (t, d) =>
    LISTS.filter((l) => l.id.endsWith(t === 'k' ? '-k' : '-g3')).map((l) => {
      const w = ((d.vocab || {})[l.id] || {}).words || {};
      return C.item(l.id, `${l.name} (words learned)`, l.words.length ? l.words.filter((x) => (w[x.word] || {}).box >= 3).length / l.words.length : 0, '#/vocab/cards/' + l.id);
    }),
  id: 'vocab',
  href: '#/vocab',
  emoji: '🗣️',
  title: 'Words · Mots',
  tracks: ['k', 'g3'],
  who: { k: 'English and French', g3: 'English and French' },
  text: 'English and French vocabulary with pictures, pronunciation, a daily review and quizzes.',
  due: (track) =>
    LISTS.filter((l) => l.id.endsWith(track === 'k' ? '-k' : '-g3')).map((l) => ({ label: `${l.name}: words to review`, n: dueWords(l).length, href: `#/vocab/session/${l.id}` })),
  checkups: (track) =>
    LISTS.filter((l) => l.id.endsWith(track === 'k' ? '-k' : '-g3')).map((l) => {
      const known = l.words.filter((w) => card(l, w).box >= 2);
      return {
        id: 'vocab-' + l.id,
        title: `${l.name}: words I learned`,
        emoji: isFr(l) ? '⚜️' : '📖',
        desc: `12 questions on words from Today's words (${known.length} ready to test).`,
        ready: known.length >= 8 ? true : `Do Today's words on a few days first: ${known.length} of 8 words ready.`,
        build: () => U.shuffle(known).slice(0, 12).map((w, i) => question(l, w, i % 2 ? 'word' : 'meaning')),
      };
    }),
};
export { LISTS };
