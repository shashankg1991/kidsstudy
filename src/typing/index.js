// Typing. Kindergarten: find a letter on the keyboard, then type short picture words.
// Grade 3: touch-typing lessons row by row, with a keyboard that shows the next key and which finger to use,
// plus a 1-minute speed test. Needs a real keyboard.
import * as U from '../core/util.js';
import * as C from '../core/completion.js';
import { list, byPrefix } from '../content.js';
import { store, save, activeTrack } from '../core/store.js';
import { route } from '../core/router.js';
import { setView, crumbs, $id, onCleanup } from '../core/ui.js';
import { speak } from '../core/speech.js';
import { track } from '../core/track.js';

const ROWS = ['qwertyuiop', 'asdfghjkl;', 'zxcvbnm,./'];
// Finger for each key (standard touch typing): l = left, r = right; p pinky, r ring, m middle, i index.
const FINGER = {};
['qaz', 'wsx', 'edc', 'rfvtgb', 'yhnujm', 'ik,', 'ol.', 'p;/'].forEach((keys, i) =>
  [...keys].forEach((k) => (FINGER[k] = ['lp', 'lr', 'lm', 'li', 'ri', 'rm', 'rr', 'rp'][i])),
);
FINGER[' '] = 'th';
const FINGER_NAME = { lp: 'left pinky', lr: 'left ring finger', lm: 'left middle finger', li: 'left pointer finger', ri: 'right pointer finger', rm: 'right middle finger', rr: 'right ring finger', rp: 'right pinky', th: 'thumb' };

const LESSONS = [
  { id: 't1', title: 'Home row: left hand', keys: 'asdf', tip: 'Rest your left fingers on a s d f. Feel the bump on F!' },
  { id: 't2', title: 'Home row: right hand', keys: 'jkl;', tip: 'Rest your right fingers on j k l ;. Feel the bump on J!' },
  { id: 't3', title: 'The whole home row', keys: 'asdfjkl;gh', tip: 'Pointer fingers stretch in for G and H.' },
  { id: 't4', title: 'E and I', keys: 'asdfghjkl;ei', tip: 'Middle fingers reach up for E and I, then come home.' },
  { id: 't5', title: 'R and U', keys: 'asdfghjkl;eiru', tip: 'Pointer fingers reach up for R and U.' },
  { id: 't6', title: 'T and Y', keys: 'asdfghjkl;eiruty', tip: 'Pointer fingers stretch up and in for T and Y.' },
  { id: 't7', title: 'O and W', keys: 'asdfghjkl;eirutyow', tip: 'Ring fingers reach up for W and O.' },
  { id: 't8', title: 'Q and P', keys: 'asdfghjkl;eirutyowqp', tip: 'Pinkies reach up for Q and P.' },
  { id: 't9', title: 'C, N and M', keys: 'asdfghjkl;eirutyowqpcnm', tip: 'C with the left middle finger; N and M with the right pointer.' },
  { id: 't10', title: 'V and B', keys: 'asdfghjkl;eirutyowqpcnmvb', tip: 'Left pointer finger reaches down for V and B.' },
  { id: 't11', title: 'X, Z and the comma', keys: 'asdfghjkl;eirutyowqpcnmvbxz,', tip: 'Ring and pinky reach down. Comma is the right middle finger.' },
  { id: 't12', title: 'Every letter', keys: 'abcdefghijklmnopqrstuvwxyz', tip: 'You know all the letters now. Keep your eyes on the screen!' },
  { id: 't13', title: 'Capitals and full stops', keys: 'abcdefghijklmnopqrstuvwxyz', sentences: true, tip: 'Hold Shift with the other hand\'s pinky for a capital letter. Full stop: right ring finger.' },
];

// Real words from the content, for drills that only use the keys learned so far.
const WORDS = (() => {
  const s = new Set();
  ['vocab/en-k', 'vocab/en-g3'].forEach((k) => list(k).forEach((f) => (f.words || []).forEach((w) => /^[a-z]+$/.test(w.word) && s.add(w.word))));
  byPrefix('phonics/sounds').forEach((x) => (x.words || []).forEach((w) => /^[a-z]+$/.test(w.w) && s.add(w.w)));
  return [...s];
})();
const PICTURE_WORDS = (() => {
  const out = [], seen = new Set();
  byPrefix('phonics/sounds').forEach((x) => (x.words || []).forEach((w) => w.e && /^[a-z]{2,4}$/.test(w.w) && !seen.has(w.w) && seen.add(w.w) && out.push(w)));
  return out;
})();
const SENTENCES = [
  'The cat sat on a mat.', 'We like to read books.', 'Snow fell on the hill.', 'My dog can run fast.', 'It is fun to play outside.',
  'The sun is very hot.', 'Fish swim in the lake.', 'I ate a red apple.', 'We went to the park today.', 'Birds sing in the morning.',
  'Canada has many lakes.', 'The moon is bright tonight.', 'I can type with all my fingers.', 'Practice makes progress.', 'She gave her friend a gift.',
];

function drill(lesson) {
  if (lesson.sentences) return U.shuffle(SENTENCES).slice(0, 3).join(' ');
  const allowed = new Set(lesson.keys);
  const words = WORDS.filter((w) => w.length <= 7 && [...w].every((c) => allowed.has(c)));
  const newKeys = lesson.keys.slice(-2);
  const out = [];
  // Start with the new keys alone, then real words (or letter groups when there are few words).
  if (lesson.keys.length <= 4 || words.length < 6) {
    for (let i = 0; i < 12; i++) out.push(Array.from({ length: U.randInt(2, 4) }, () => U.pick([...lesson.keys.replace(';', '')])).join(''));
  } else {
    out.push(newKeys.repeat(2), [...newKeys].reverse().join('').repeat(2));
    const withNew = U.shuffle(words.filter((w) => [...newKeys].some((c) => w.includes(c))));
    const rest = U.shuffle(words);
    for (let i = 0; i < 12; i++) out.push(i % 2 && withNew.length ? withNew[i % withNew.length] : rest[i % rest.length]);
  }
  return out.join(' ');
}

function keyboardHTML() {
  return `<div class="kbd">${ROWS.map((r, i) => `<div class="kbd-row r${i}">${[...r].map((k) => `<span class="key f-${FINGER[k]}" data-k="${k}">${k === ';' ? ';' : k}</span>`).join('')}</div>`).join('')}<div class="kbd-row"><span class="key space f-th" data-k=" ">space</span></div></div>`;
}

// A typing exercise: text appears letter by letter; mistakes turn red but you keep going.
function typer(el, text, opts) {
  let i = 0, errors = 0, started = 0, done = false;
  const chars = [...text];
  el.innerHTML = `<div class="type-text">${chars.map((c, j) => `<span data-j="${j}" class="${c === ' ' ? 'sp' : ''}">${U.esc(c)}</span>`).join('')}</div>
${opts.keyboard ? keyboardHTML() : ''}<p class="finger-hint" id="fhint"></p><div class="type-stats"><span id="tAcc"></span><span id="tWpm"></span>${opts.seconds ? '<span id="tTime"></span>' : ''}</div>`;
  const spans = el.querySelectorAll('.type-text span');
  let tick = null;
  function mark() {
    spans.forEach((s, j) => s.classList.toggle('cur', j === i));
    el.querySelectorAll('.key').forEach((k) => k.classList.remove('next'));
    const c = chars[i];
    if (c !== undefined) {
      const k = el.querySelector(`.key[data-k="${CSS.escape(c.toLowerCase())}"]`);
      if (k) k.classList.add('next');
      const f = FINGER[c.toLowerCase()];
      $id('fhint').textContent = f ? `Next: “${c === ' ' ? 'space' : c}” · use your ${FINGER_NAME[f]}${c !== c.toLowerCase() ? ' (hold Shift with the other hand)' : ''}` : '';
    }
    const mins = started ? (Date.now() - started) / 60000 : 0;
    const acc = i ? Math.max(0, Math.round(((i - errors) / i) * 100)) : 100;
    $id('tAcc').textContent = `🎯 ${acc}% right`;
    $id('tWpm').textContent = mins > 0.05 ? `⚡ ${Math.round(i / 5 / mins)} words a minute` : '';
  }
  function finish() {
    if (done) return;
    done = true;
    clearInterval(tick);
    document.removeEventListener('keydown', onKey);
    const mins = Math.max((Date.now() - started) / 60000, 1 / 60);
    const typed = i;
    opts.onDone({ wpm: Math.round(typed / 5 / mins), accuracy: typed ? Math.round(((typed - errors) / typed) * 100) : 0, typed, errors });
  }
  function onKey(e) {
    if (done || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key.length !== 1) return;
    e.preventDefault();
    if (!started) {
      started = Date.now();
      if (opts.seconds) {
        const end = started + opts.seconds * 1000;
        tick = setInterval(() => {
          const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
          $id('tTime').textContent = `⏱ ${left}s`;
          if (!left) finish();
        }, 250);
      }
    }
    const ok = e.key === chars[i];
    spans[i].classList.add(ok ? 'ok' : 'bad');
    if (!ok) {
      errors++;
      const k = el.querySelector(`.key[data-k="${CSS.escape(e.key.toLowerCase())}"]`);
      if (k) {
        k.classList.add('oops');
        setTimeout(() => k.classList.remove('oops'), 300);
      }
    }
    if (opts.onKey) opts.onKey(ok, chars[i]);
    i++;
    if (i >= chars.length) return finish();
    mark();
  }
  document.addEventListener('keydown', onKey);
  onCleanup(() => {
    clearInterval(tick);
    document.removeEventListener('keydown', onKey);
  });
  mark();
}

// ---------- Pages ----------
const best = (id) => store.typing[id] || null;
// For check-ups: any child's data (the family view), or the active child's.
const bestIn = (d, id) => (d ? (d.typing || {})[id] || null : best(id));
function home(which) {
  const t = which === 'k' || which === 'g3' ? which : activeTrack();
  const other = t === 'k' ? 'g3' : 'k';
  const K = `<section class="battery typing"><h2><span>🧒 Kindergarten</span></h2><div class="grid">
<article class="topic-card"><div class="tc-head"><span class="tc-emoji">🔍</span><h3>Find the letter</h3></div><p>See a letter, find it on the keyboard and press it. 15 letters a game.</p><div class="tc-stats">${best('find') ? `Best: ${best('find').score}/15` : 'Not played yet'}</div><div class="tc-actions"><a class="btn primary" href="#/typing/find">Play</a></div></article>
<article class="topic-card"><div class="tc-head"><span class="tc-emoji">🐱</span><h3>Type small words</h3></div><p>Type little picture words like cat, sun and bus.</p><div class="tc-stats">${best('words') ? `Best: ${best('words').score}/8` : 'Not played yet'}</div><div class="tc-actions"><a class="btn primary" href="#/typing/words">Play</a></div></article></div></section>`;
  const G = `<section class="battery typing"><h2><span>🎒 Touch-typing lessons</span></h2>
<p class="muted">Get 90% or more right to earn the star and unlock the next lesson. Eyes on the screen, not your fingers!</p>
<div class="grid">${LESSONS.map((l, i) => {
    const b = best(l.id), open = i === 0 || (best(LESSONS[i - 1].id) || {}).passed;
    return `<article class="topic-card ${open ? '' : 'locked'}"><div class="tc-head"><span class="tc-emoji">${b && b.passed ? '⭐' : '⌨️'}</span><h3>${i + 1}. ${l.title}</h3></div><p class="mono">${l.sentences ? 'Aa .' : [...new Set(l.keys)].join(' ')}</p>
<div class="tc-stats">${b ? `Best: ${b.wpm} wpm, ${b.accuracy}% right` : open ? 'Ready' : '🔒 Finish the lesson before'}</div>
<div class="tc-actions">${open ? `<a class="btn primary" href="#/typing/lesson/${l.id}">${b ? 'Again' : 'Start'}</a>` : ''}</div></article>`;
  }).join('')}
<article class="topic-card"><div class="tc-head"><span class="tc-emoji">⏱️</span><h3>1-minute speed test</h3></div><p>Type sentences for one minute. Speed counts only with 90% right.</p><div class="tc-stats">${best('speed') ? `Best: ${best('speed').wpm} wpm at ${best('speed').accuracy}%` : 'Not taken yet'}</div><div class="tc-actions"><a class="btn primary" href="#/typing/speed">Start</a></div></article></div></section>`;
  setView(`${crumbs([['Typing']])}<section class="hero typing"><h1>⌨️ Typing</h1>
<p>Typing well makes writing and coding much easier. A few minutes a day is enough. This needs a real keyboard (a computer, or a tablet with a keyboard).</p>
<div class="row"><a class="btn small" href="#/typing/track/${other}">Show ${other === 'k' ? 'kindergarten' : 'Grade 3'} games</a></div></section>
${t === 'k' ? K : G}`);
}

function findGame() {
  const letters = U.shuffle('abcdefghijklmnopqrstuvwxyz'.split('')).slice(0, 15);
  let i = 0, score = 0, firstTry = true, hintTimer = null;
  setView(`<div class="typing">${crumbs([['Typing', '#/typing'], ['Find the letter']])}<h1>🔍 Find the letter</h1>
<div class="status"><span id="cnt"></span><span id="sc"></span></div><div class="find-letter" id="big"></div>${keyboardHTML()}<p class="muted center">Press the letter on your keyboard. If you need help, the key lights up.</p></div>`);
  const kb = document.querySelector('.kbd');
  function show() {
    clearTimeout(hintTimer);
    if (i >= letters.length) return end();
    firstTry = true;
    kb.querySelectorAll('.key').forEach((k) => k.classList.remove('next', 'oops'));
    $id('big').innerHTML = `<span>${letters[i].toUpperCase()}</span><span>${letters[i]}</span>`;
    $id('cnt').textContent = `${i + 1} of ${letters.length}`;
    $id('sc').textContent = '⭐'.repeat(score);
    speak(letters[i].toUpperCase(), 'en-CA', 0.8);
    hintTimer = setTimeout(() => kb.querySelector(`[data-k="${letters[i]}"]`).classList.add('next'), 5000);
  }
  function onKey(e) {
    if (e.key.length !== 1 || i >= letters.length) return;
    const k = e.key.toLowerCase();
    if (k === letters[i]) {
      if (firstTry) score++;
      track({ kind: 'answer', topic: 'find', key: 'find|' + k, ok: firstTry });
      i++;
      speak('Yes!', 'en-CA', 1.1);
      setTimeout(show, 500);
    } else {
      firstTry = false;
      const el = kb.querySelector(`[data-k="${CSS.escape(k)}"]`);
      if (el) {
        el.classList.add('oops');
        setTimeout(() => el.classList.remove('oops'), 400);
      }
      kb.querySelector(`[data-k="${letters[i]}"]`).classList.add('next');
    }
  }
  function end() {
    document.removeEventListener('keydown', onKey);
    store.typing.find = { score: Math.max(score, (best('find') || {}).score || 0), when: new Date().toISOString() };
    save();
    track({ kind: 'done', topic: 'find' });
    $id('big').innerHTML = `<div class="result card"><h2>${score} out of ${letters.length} on the first try!</h2><div class="row"><a class="btn primary" href="#/typing/find">Play again</a><a class="btn" href="#/typing">Back</a></div></div>`;
  }
  document.addEventListener('keydown', onKey);
  onCleanup(() => {
    clearTimeout(hintTimer);
    document.removeEventListener('keydown', onKey);
  });
  show();
}

function wordsGame() {
  const words = U.shuffle(PICTURE_WORDS).slice(0, 8);
  let i = 0, score = 0;
  setView(`<div class="typing">${crumbs([['Typing', '#/typing'], ['Small words']])}<h1>🐱 Type small words</h1>
<div class="status"><span id="cnt"></span><span id="sc"></span></div><div class="word-pic" id="pic"></div><div id="tw"></div></div>`);
  function next() {
    if (i >= words.length) {
      store.typing.words = { score: Math.max(score, (best('words') || {}).score || 0), when: new Date().toISOString() };
      save();
      track({ kind: 'done', topic: 'words' });
      $id('pic').innerHTML = '';
      $id('tw').innerHTML = `<div class="result card"><h2>${score} of ${words.length} words with no mistakes! 🎉</h2><div class="row"><a class="btn primary" href="#/typing/words">Play again</a><a class="btn" href="#/typing">Back</a></div></div>`;
      return;
    }
    const w = words[i];
    $id('cnt').textContent = `${i + 1} of ${words.length}`;
    $id('sc').textContent = '⭐'.repeat(score);
    $id('pic').innerHTML = `<span class="w-emoji big">${w.e}</span>`;
    speak(w.w, 'en-CA', 0.8);
    typer($id('tw'), w.w, {
      keyboard: true,
      onDone: (r) => {
        if (!r.errors) score++;
        track({ kind: 'answer', topic: 'words', key: 'word|' + w.w, ok: !r.errors });
        i++;
        setTimeout(next, 600);
      },
    });
  }
  next();
}

function lessonPage(id) {
  const l = LESSONS.find((x) => x.id === id);
  if (!l) return home();
  const idx = LESSONS.indexOf(l);
  setView(`<div class="typing">${crumbs([['Typing', '#/typing'], [`Lesson ${idx + 1}`]])}<h1>⌨️ ${idx + 1}. ${l.title}</h1>
<p class="tip">💡 ${l.tip}</p><div id="tw"></div><div id="after"></div></div>`);
  typer($id('tw'), drill(l), {
    keyboard: true,
    onDone: (r) => {
      const passed = r.accuracy >= 90;
      const prev = best(l.id) || {};
      store.typing[l.id] = { wpm: Math.max(r.wpm, prev.wpm || 0), accuracy: Math.max(r.accuracy, prev.accuracy || 0), passed: passed || !!prev.passed, when: new Date().toISOString() };
      save();
      track({ kind: 'done', topic: l.id });
      const nx = LESSONS[idx + 1];
      $id('after').innerHTML = `<div class="feedback ${passed ? 'good' : 'bad'}"><p class="fb-title">${passed ? '⭐ Lesson passed!' : 'Almost! Get 90% right to pass.'}</p><p>${r.accuracy}% right · ${r.wpm} words a minute</p>
<div class="row"><a class="btn ${passed ? '' : 'primary'}" href="#/typing/lesson/${l.id}" id="again">Try again</a>${passed && nx ? `<a class="btn primary" href="#/typing/lesson/${nx.id}">Next lesson →</a>` : ''}<a class="btn" href="#/typing">All lessons</a></div></div>`;
      $id('again').addEventListener('click', (e) => {
        e.preventDefault();
        lessonPage(id);
      });
    },
  });
}

function speedTest() {
  setView(`<div class="typing">${crumbs([['Typing', '#/typing'], ['Speed test']])}<h1>⏱️ 1-minute speed test</h1>
<p class="muted">Start typing when you're ready. The clock starts with your first key.</p><div id="tw"></div><div id="after"></div></div>`);
  typer($id('tw'), U.shuffle(SENTENCES).join(' '), {
    keyboard: false,
    seconds: 60,
    onDone: (r) => {
      const counts = r.accuracy >= 90;
      const prev = best('speed') || { wpm: 0 };
      if (counts && r.wpm > prev.wpm) store.typing.speed = { wpm: r.wpm, accuracy: r.accuracy, when: new Date().toISOString() };
      store.typing.speedHistory = (store.typing.speedHistory || []).concat([{ wpm: r.wpm, accuracy: r.accuracy, when: new Date().toISOString() }]).slice(-30);
      save();
      track({ kind: 'test', testId: 'typing-speed', title: 'Typing speed test', score: r.wpm, total: 0, passed: counts, detail: r });
      $id('after').innerHTML = `<div class="result card"><h2>${r.wpm} words a minute · ${r.accuracy}% right</h2><p>${counts ? (r.wpm > prev.wpm ? 'New best! 🎉' : 'Nice typing!') : 'Slow down a little: being right matters more than speed.'}</p>
<p class="muted">A typical goal by the end of Grade 3 is around 10–15 words a minute with good accuracy; speed grows with practice.</p>
<div class="row"><a class="btn primary" href="#/typing/speed" id="again">Try again</a><a class="btn" href="#/typing">Back</a></div></div>`;
      $id('again').addEventListener('click', (e) => {
        e.preventDefault();
        speedTest();
      });
    },
  });
}

export function register() {
  route('typing', () => home());
  route('typing/track', home);
  route('typing/find', findGame);
  route('typing/words', wordsGame);
  route('typing/lesson', lessonPage);
  route('typing/speed', speedTest);
}

export const info = {
  progress: (t, d) =>
    t === 'k'
      ? [C.item('find', 'Find the letter', (((d.typing || {}).find || {}).score || 0) / 15, '#/typing/find'), C.item('words', 'Type small words', (((d.typing || {}).words || {}).score || 0) / 8, '#/typing/words')]
      : LESSONS.map((l) => C.item(l.id, l.title, ((d.typing || {})[l.id] || {}).passed ? 1 : 0, '#/typing/lesson/' + l.id)),
  id: 'typing',
  href: '#/typing',
  emoji: '⌨️',
  title: 'Typing',
  tracks: ['k', 'g3'],
  who: { k: 'Find the keys', g3: 'Touch-typing' },
  text: 'Find letters on the keyboard, type small words, then learn touch-typing row by row with a speed test.',
  checkups: (t) =>
    t === 'k'
      ? [{ id: 'typing-find', title: 'Find the letter', emoji: '🔍', desc: 'Play "Find the letter": 12 or more on the first try earns the badge.', ready: true, href: '#/typing/find', resultOf: (d) => bestIn(d, 'find') && { passed: bestIn(d, 'find').score >= 12, label: `Best ${bestIn(d, 'find').score}/15` } }]
      : [{ id: 'typing-speed', title: 'Typing speed', emoji: '⏱️', desc: 'The 1-minute test: 10 words a minute with 90% right earns the badge.', ready: (best('t3') || {}).passed ? true : 'Pass the first 3 typing lessons first.', href: '#/typing/speed', resultOf: (d) => bestIn(d, 'speed') && { passed: bestIn(d, 'speed').wpm >= 10, label: `Best ${bestIn(d, 'speed').wpm} wpm` } }],
};
