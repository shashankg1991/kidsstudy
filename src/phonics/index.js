// Phonics for kindergarten: letter sounds (a to z plus sh, ch, th, ng, ck), a word wall of up to 100 words per sound,
// listening practice, and matching big and small letters. Uses the browser's English voice.
import * as U from '../core/util.js';
import * as C from '../core/completion.js';
import { byPrefix } from '../content.js';
import { store, save } from '../core/store.js';
import { route } from '../core/router.js';
import { setView, crumbs, $id, mountQuestion, keys } from '../core/ui.js';
import { speak, speakSequence, canSpeak } from '../core/speech.js';

const LANG = 'en-CA';
const SOUNDS = (() => {
  const seen = new Set();
  return byPrefix('phonics/sounds').filter((s) => !seen.has(s.id) && seen.add(s.id));
})();
const byId = (id) => SOUNDS.find((s) => s.id === id);
const ALPHABET = 'abcdefghijklmnopqrstuvwxyz'.split('');
const TYPE_NAME = { 'short-vowel': 'Vowel', vowel: 'Vowel', consonant: 'Consonant', digraph: 'Two letters, one sound', blend: 'Two letters' };
const ROUND = 10;

const progress = (id) => (store.phonics[id] = store.phonics[id] || { attempts: 0, best: 0, heard: 0 });
const starsFor = (best) => (best >= 9 ? 3 : best >= 7 ? 2 : best >= 5 ? 1 : 0);
const stars = (n) => '⭐'.repeat(n) + '<span class="dim">☆</span>'.repeat(3 - n);

// Say the sound twice, then the keyword: "sss, sss, sun".
const saySound = (s) => speakSequence([s.say, s.say, s.keyword], LANG, 0.8);
const sayWord = (w) => speak(w, LANG, 0.85);

// Shows a word with the letters for this sound highlighted.
function mark(word, g) {
  const i = word.toLowerCase().indexOf(g);
  if (i < 0) return U.esc(word);
  return `${U.esc(word.slice(0, i))}<b class="hl">${U.esc(word.slice(i, i + g.length))}</b>${U.esc(word.slice(i + g.length))}`;
}
const wordTile = (w, g) => `${w.e ? `<span class="w-emoji">${w.e}</span>` : ''}<span class="w-text">${g ? mark(w.w, g) : U.esc(w.w)}</span>`;
const startsWithSound = (s) => s.words.filter((w) => w.pos === 'start' && w.w.toLowerCase().startsWith(s.grapheme));
// Sounds that clash: c, k, ck and qu all start with the k sound, so they never appear as each other's wrong answers.
const CLASH = { c: 'k', k: 'k', ck: 'k', qu: 'k' };
const clashes = (a, b) => a.id === b.id || a.grapheme[0] === b.grapheme[0] || (CLASH[a.id] && CLASH[a.id] === CLASH[b.id]);
// A word from another sound that does not start with this sound's letters.
function otherStartWords(s, n) {
  const pool = SOUNDS.filter((o) => !clashes(o, s))
    .flatMap((o) => startsWithSound(o))
    .filter((w) => !w.w.toLowerCase().startsWith(s.grapheme) && w.e);
  return U.shuffle(pool).slice(0, n);
}

// ---------- Home ----------
function home() {
  const vowels = SOUNDS.filter((s) => /vowel/.test(s.type));
  const singles = SOUNDS.filter((s) => s.grapheme.length === 1 || s.id === 'qu');
  const pairs = SOUNDS.filter((s) => !(s.grapheme.length === 1 || s.id === 'qu'));
  const tile = (s) => {
    const p = store.phonics[s.id];
    return `<a class="sound-tile ${/vowel/.test(s.type) ? 'vowel' : ''}" href="#/phonics/sound/${s.id}"><span class="st-letter">${s.upper ? s.upper + s.grapheme : s.grapheme}</span><span class="st-key">${s.keywordEmoji || ''} ${s.keyword}</span><span class="st-stars">${p ? stars(starsFor(p.best)) : ''}</span></a>`;
  };
  setView(`${crumbs([['Phonics']])}
<section class="hero phonics"><h1>🔤 Letter sounds</h1>
<p>Tap a letter to hear its sound, see up to 100 words with it, and play a listening game. Start with <b>s, a, t, p, i, n</b>: they make lots of little words!</p>
${canSpeak() ? '' : '<p class="warn">This browser cannot speak. Try Edge or Chrome, or turn on a voice in your device settings.</p>'}
<div class="row"><a class="btn primary big" href="#/phonics/letters">🅰️ Big and small letters</a><a class="btn big" href="#/phonics/mix">🎲 Mixed sound game</a><a class="btn" href="#/phonics/parents">👪 For parents</a></div></section>
<section class="phonics"><h2>Letters <small>(vowels in orange)</small></h2><div class="sound-grid">${singles.map(tile).join('')}</div>
${pairs.length ? `<h2>Two letters, one sound</h2><div class="sound-grid">${pairs.map(tile).join('')}</div>` : ''}</section>
${SOUNDS.length < 31 ? `<p class="muted">${SOUNDS.length} sounds loaded. More are on the way.</p>` : ''}
<p class="muted">${vowels.length} vowels · ${SOUNDS.reduce((n, s) => n + s.words.length, 0)} words in all.</p>`);
}

// ---------- One sound ----------
function soundPage(id) {
  const s = byId(id);
  if (!s) return home();
  const p = progress(s.id);
  const groups = [['start', 'At the start'], ['middle', 'In the middle'], ['end', 'At the end']];
  const idx = SOUNDS.indexOf(s);
  const prev = SOUNDS[idx - 1], next = SOUNDS[idx + 1];
  setView(`<div class="phonics">${crumbs([['Phonics', '#/phonics'], [s.grapheme]])}
<div class="sound-hero card"><div class="big-letter ${/vowel/.test(s.type) ? 'vowel' : ''}">${s.upper ? `<span>${s.upper}</span><span>${s.grapheme}</span>` : `<span>${s.grapheme}</span>`}</div>
<div><p class="muted">${TYPE_NAME[s.type] || ''}</p><h1>${s.keywordEmoji || ''} ${s.grapheme} is for ${s.keyword}</h1>
<p class="tip-line">💡 ${s.tip}</p>
<div class="row"><button class="btn primary big" id="hear" type="button">🔊 Hear the sound</button><a class="btn big" href="#/phonics/practice/${s.id}">🎧 Play the listening game</a></div>
<p class="muted">Best game: ${p.attempts ? `${p.best}/${ROUND} ${stars(starsFor(p.best))}` : 'not played yet'}</p></div></div>
<h2>${s.words.length} words with ${s.grapheme} <small>Tap a word to hear it</small></h2>
${groups.map(([pos, label]) => {
    const ws = s.words.filter((w) => w.pos === pos);
    return ws.length ? `<h3>${label} (${ws.length})</h3><div class="word-wall">${ws.map((w) => `<button class="word-chip" type="button" data-w="${U.esc(w.w)}">${wordTile(w, s.grapheme)}</button>`).join('')}</div>` : '';
  }).join('')}
<div class="row pager">${prev ? `<a class="btn" href="#/phonics/sound/${prev.id}">← ${prev.grapheme}</a>` : ''}${next ? `<a class="btn" href="#/phonics/sound/${next.id}">${next.grapheme} →</a>` : ''}</div></div>`);
  $id('hear').addEventListener('click', () => saySound(s));
  document.querySelectorAll('.word-chip').forEach((b) =>
    b.addEventListener('click', () => {
      sayWord(b.dataset.w);
      b.classList.add('heard');
      p.heard = document.querySelectorAll('.word-chip.heard').length > p.heard ? document.querySelectorAll('.word-chip.heard').length : p.heard;
      save();
    }),
  );
}

// ---------- Listening game ----------
// Question kinds, all read aloud:
//  pick:   "Which one starts with sss?" (4 pictures)
//  letter: "Apple. What sound does apple start with?" (4 letters)
//  has:    "Find the word with sh" (4 words, one has the sound anywhere)
function soundQuestion(s, kind, used) {
  const starts = startsWithSound(s).filter((w) => w.e && !used.has(w.w));
  if (kind === 'pick' && starts.length) {
    const w = U.pick(starts);
    used.add(w.w);
    const o = U.options(w, otherStartWords(s, 3), (x) => wordTile(x), (x) => x.w);
    const say = () => speakSequence([`Which one starts with`, s.say, '?'], LANG, 0.85);
    return {
      key: 'p' + w.w, big: true, options: o.options, answer: o.answer,
      prompt: `<p class="q-text">Which one starts with <b class="hl">${s.grapheme}</b>? <button class="btn small replay" type="button">🔊</button></p>`,
      explain: `<p><b>${w.e} ${mark(w.w, s.grapheme)}</b> starts with ${s.grapheme}: ${s.say}, ${s.say}, ${w.w}.</p>`,
      onMount: (el) => { say(); el.querySelector('.replay').addEventListener('click', say); },
      onReveal: () => sayWord(w.w),
    };
  }
  if (kind === 'letter' && starts.length) {
    const w = U.pick(starts);
    used.add(w.w);
    const others = U.shuffle(SOUNDS.filter((o) => !clashes(o, s)).map((o) => o.grapheme)).slice(0, 3);
    const o = U.options(s.grapheme, others, (g) => `<span class="letter-opt">${g}</span>`);
    const say = () => speakSequence([w.w, `What sound does ${w.w} start with?`], LANG, 0.85);
    return {
      key: 'l' + w.w, big: true, options: o.options, answer: o.answer,
      prompt: `<div class="q-picture">${w.e}</div><p class="q-text">What does <b>${w.w}</b> start with? <button class="btn small replay" type="button">🔊</button></p>`,
      explain: `<p>${w.e} <b>${mark(w.w, s.grapheme)}</b> starts with <b>${s.grapheme}</b>: ${s.say}.</p>`,
      onMount: (el) => { say(); el.querySelector('.replay').addEventListener('click', say); },
      onReveal: () => saySound(s),
    };
  }
  // has: any word with the sound, against words without those letters
  const spelled = s.words.filter((w) => w.w.toLowerCase().indexOf(s.grapheme) >= 0);
  const pool = spelled.filter((w) => !used.has(w.w));
  const w = U.pick(pool.length ? pool : spelled);
  used.add(w.w);
  const wrong = U.shuffle(SOUNDS.filter((o) => o.id !== s.id).flatMap((o) => o.words))
    .filter((x) => x.w.toLowerCase().indexOf(s.grapheme) < 0 && x.w.length <= w.w.length + 2)
    .slice(0, 3);
  const o = U.options(w, wrong, (x) => wordTile(x), (x) => x.w);
  const say = () => speakSequence([`Find the word with`, s.say], LANG, 0.85);
  return {
    key: 'h' + w.w, big: true, options: o.options, answer: o.answer,
    prompt: `<p class="q-text">Find the word with <b class="hl">${s.grapheme}</b> in it. <button class="btn small replay" type="button">🔊</button></p><p class="muted">Tap 🔊 on a word to hear it first.</p>`,
    explain: `<p><b>${w.e || ''} ${mark(w.w, s.grapheme)}</b> has ${s.grapheme} in it.</p>`,
    onMount: (el) => {
      say();
      el.querySelector('.replay').addEventListener('click', say);
      el.querySelectorAll('.opt').forEach((b) => {
        const h = document.createElement('span');
        h.className = 'mini-say';
        h.textContent = '🔊';
        h.title = 'Hear it';
        h.addEventListener('click', (e) => {
          e.stopPropagation();
          sayWord(b.querySelector('.w-text').textContent);
        });
        b.appendChild(h);
      });
    },
    onReveal: () => sayWord(w.w),
  };
}

function game(title, makeQ, onDone, back) {
  let i = 0, score = 0;
  setView(`<div class="phonics">${crumbs([['Phonics', '#/phonics'], ...back, [title]])}<h1>${title}</h1>
<div class="status"><span id="count"></span><span id="score"></span></div><div class="progress"><i id="bar"></i></div><div id="stage"></div></div>`);
  const stage = $id('stage');
  function next() {
    if (i >= ROUND) return finish();
    $id('count').textContent = `${i + 1} of ${ROUND}`;
    $id('score').textContent = '⭐'.repeat(score);
    $id('bar').style.width = (i / ROUND) * 100 + '%';
    mountQuestion(stage, makeQ(i), {
      nextLabel: i === ROUND - 1 ? 'Finish →' : 'Next →',
      onAnswer: (ok) => {
        if (ok) score++;
        $id('score').textContent = '⭐'.repeat(score);
        $id('bar').style.width = ((i + 1) / ROUND) * 100 + '%';
      },
      onNext: () => {
        i++;
        next();
      },
    });
  }
  function finish() {
    keys.target = null;
    if (onDone) onDone(score);
    const st = starsFor(score);
    stage.innerHTML = `<div class="result card"><div class="stars">${stars(st)}</div><h2>${score} out of ${ROUND}!</h2>
<p>${['Good try! Listen to the words again and play once more.', 'Good listening!', 'Great listening!', 'Super ears! 🎉'][st]}</p>
<div class="row"><button class="btn primary big" id="again" type="button">Play again</button>${back.length ? `<a class="btn" href="${back[back.length - 1][1]}">Back</a>` : ''}<a class="btn" href="#/phonics">All sounds</a></div></div>`;
    $id('again').addEventListener('click', () => game(title, makeQ, onDone, back));
    speak(score >= 7 ? 'Great job!' : 'Good try!', LANG);
  }
  next();
}

function practice(id) {
  const s = byId(id);
  if (!s) return home();
  const used = new Set();
  const kinds = ['pick', 'letter', 'has'];
  game(`${s.keywordEmoji || ''} Listening game: ${s.grapheme}`, (i) => soundQuestion(s, s.grapheme.length > 1 && s.id !== 'qu' ? (i % 2 ? 'has' : 'pick') : kinds[i % 3], used), (score) => {
    const p = progress(s.id);
    p.attempts++;
    p.best = Math.max(p.best, score);
    p.when = new Date().toISOString();
    save();
  }, [[s.grapheme, `#/phonics/sound/${s.id}`]]);
}

function mix() {
  const used = new Set();
  game('🎲 Mixed sound game', (i) => soundQuestion(U.pick(SOUNDS), i % 2 ? 'letter' : 'pick', used), null, []);
}

// ---------- Big and small letters ----------
function lettersPage() {
  setView(`<div class="phonics">${crumbs([['Phonics', '#/phonics'], ['Big and small letters']])}
<h1>🅰️ Big and small letters</h1>
<p>Every letter has a <b>big</b> (capital) shape and a <b>small</b> shape. Tap a letter to hear its name and its sound.</p>
<div class="row"><a class="btn primary big" href="#/phonics/match/upper">Find the small letter</a><a class="btn primary big" href="#/phonics/match/lower">Find the big letter</a></div>
<div class="letter-grid">${ALPHABET.map((l) => `<button class="letter-card" type="button" data-l="${l}"><span class="lc-pair">${l.toUpperCase()} ${l}</span><span class="lc-key">${(byId(l) || {}).keywordEmoji || ''}</span></button>`).join('')}</div>
<p class="muted">Tricky pairs that look alike: <b>b d</b>, <b>p q</b>, <b>m w</b>, <b>n u</b>. In the matching game, these come up as wrong choices on purpose.</p></div>`);
  document.querySelectorAll('.letter-card').forEach((b) =>
    b.addEventListener('click', () => {
      const s = byId(b.dataset.l);
      speakSequence([b.dataset.l.toUpperCase(), ...(s ? [s.say, s.keyword] : [])], LANG, 0.8);
    }),
  );
}

const LOOKALIKE = { b: 'dpq', d: 'bpq', p: 'qbd', q: 'pgd', m: 'wnh', w: 'mvu', n: 'umh', u: 'nvw', i: 'jlt', j: 'ig', l: 'it', f: 't', t: 'f', e: 'ac', a: 'eo', o: 'ac', c: 'eo', h: 'nk', k: 'hx', v: 'uy', y: 'vg', g: 'qy', s: 'z', z: 's', r: 'n', x: 'k' };
function matchGame(dir) {
  const upperFirst = dir !== 'lower';
  const order = U.shuffle(ALPHABET.slice());
  game(upperFirst ? '🔡 Find the small letter' : '🔠 Find the big letter', (i) => {
    const l = order[i];
    const near = U.shuffle((LOOKALIKE[l] || '').split('').filter(Boolean)).slice(0, 2);
    const rest = U.shuffle(ALPHABET.filter((x) => x !== l && near.indexOf(x) < 0));
    const wrong = near.concat(rest).slice(0, 3);
    const show = (x) => `<span class="letter-opt">${upperFirst ? x : x.toUpperCase()}</span>`;
    const o = U.options(l, wrong, show);
    const say = () => speak(l.toUpperCase(), LANG, 0.8);
    return {
      key: dir + l, big: true, options: o.options, answer: o.answer,
      prompt: `<p class="q-text">${upperFirst ? 'Which small letter goes with' : 'Which big letter goes with'}</p><div class="q-letter">${upperFirst ? l.toUpperCase() : l}</div><button class="btn small replay" type="button">🔊</button>`,
      explain: `<p class="pair-big">${l.toUpperCase()} ${l}</p>`,
      onMount: (el) => { say(); el.querySelector('.replay').addEventListener('click', say); },
    };
  }, (score) => {
    const p = progress('letters-' + (upperFirst ? 'upper' : 'lower'));
    p.attempts++;
    p.best = Math.max(p.best, score);
    save();
  }, [['Big and small letters', '#/phonics/letters']]);
}

// ---------- Parents ----------
function parents() {
  setView(`<div class="phonics">${crumbs([['Phonics', '#/phonics'], ['For parents']])}<h1>👪 Phonics: for parents</h1>
<div class="card"><h2>How to use it</h2><ol class="steps">
<li><b>One or two sounds a day</b>, 5 to 10 minutes. Sit with your child.</li>
<li>Open a sound, press <b>Hear the sound</b>, and say it together. Use the tip for where the mouth and tongue go.</li>
<li>Tap through some words on the word wall. Ask: "Where do you hear it? At the start, in the middle or at the end?"</li>
<li>Play the <b>listening game</b>. Three stars means the sound is secure; come back to it in a few days anyway.</li>
<li>Many schools teach <b>s, a, t, p, i, n</b> first, because those letters make lots of short words (sat, pin, tap). Then m, d, g, o, c, k, and so on.</li></ol></div>
<div class="card"><h2>Pure sounds</h2>
<p>Try to say consonant sounds short and clipped: "<b>b</b>", not "buh". Stretchy sounds like <b>s, m, f</b> can be held: "sssss". The computer voice can't always do this well, so your own voice is the best model.</p></div>
<div class="card"><h2>About the computer voice</h2>
<p>The voice comes from your device (Windows, Mac, iPad or Android). Some single sounds may not come out right, especially short vowels. If a sound is wrong, say it yourself and use the keyword: "a, a, apple".</p></div>
<div class="card"><h2>Word lists</h2>
<p>Each sound has up to 100 words, sorted by where you hear the sound. Some words aren't spelled the simple way (for example "head" has the short e sound). Rare sounds have fewer words.</p></div></div>`);
}

export function register() {
  route('phonics', home);
  route('phonics/sound', soundPage);
  route('phonics/practice', practice);
  route('phonics/mix', mix);
  route('phonics/letters', lettersPage);
  route('phonics/match', matchGame);
  route('phonics/parents', parents);
}

const played = () => SOUNDS.filter((s) => (store.phonics[s.id] || {}).attempts);
function letterQ(l, upperFirst) {
  const near = U.shuffle((LOOKALIKE[l] || '').split('').filter(Boolean)).slice(0, 2);
  const wrong = near.concat(U.shuffle(ALPHABET.filter((x) => x !== l && near.indexOf(x) < 0))).slice(0, 3);
  const o = U.options(l, wrong, (x) => `<span class="letter-opt">${upperFirst ? x : x.toUpperCase()}</span>`);
  return {
    key: (upperFirst ? 'u' : 'l') + l, big: true, options: o.options, answer: o.answer,
    prompt: `<p class="q-text">${upperFirst ? 'Which small letter goes with' : 'Which big letter goes with'}</p><div class="q-letter">${upperFirst ? l.toUpperCase() : l}</div>`,
    explain: `<p class="pair-big">${l.toUpperCase()} ${l}</p>`,
    speak: upperFirst ? `Which small letter goes with big ${l}?` : `Which big letter goes with small ${l}?`,
  };
}

export const info = {
  progress: (t, d) => SOUNDS.map((s) => C.item(s.id, `Sound "${s.grapheme}"`, ((d.phonics || {})[s.id] || {}).best / ROUND, '#/phonics/sound/' + s.id)),
  id: 'phonics',
  href: '#/phonics',
  emoji: '🔤',
  title: 'Letter sounds',
  tracks: ['k'],
  who: { k: 'Kindergarten' },
  text: 'Hear each letter sound, explore up to 100 words per sound, play listening games and match big and small letters.',
  checkups: () => {
    const p = played();
    const vowels = SOUNDS.filter((s) => /vowel/.test(s.type));
    const vp = vowels.filter((s) => p.includes(s));
    return [
      {
        id: 'phonics-sounds',
        title: 'Sounds I know',
        emoji: '👂',
        desc: '10 listening questions about the sounds you have played.',
        ready: p.length >= 3 ? true : `Play the listening game for 3 sounds first (${p.length} so far).`,
        build: () => {
          const used = new Set();
          return U.range(0, 9).map((i) => soundQuestion(U.pick(p), i % 2 ? 'letter' : 'pick', used));
        },
      },
      {
        id: 'phonics-vowels',
        title: 'Vowel sounds',
        emoji: '🍎',
        desc: 'a, e, i, o, u: the short vowel sounds.',
        ready: vp.length >= 3 ? true : `Play 3 of the vowel games (a, e, i, o, u) first (${vp.length} so far).`,
        build: () => {
          const used = new Set();
          return U.range(0, 9).map((i) => soundQuestion(U.pick(vowels), i % 2 ? 'letter' : 'pick', used));
        },
      },
      {
        id: 'phonics-letters',
        title: 'Big and small letters',
        emoji: '🔠',
        desc: 'Match 12 big and small letters.',
        ready: store.phonics['letters-upper'] || store.phonics['letters-lower'] ? true : 'Play a big-and-small letters game first.',
        build: () => U.shuffle(ALPHABET).slice(0, 12).map((l, i) => letterQ(l, i % 2 === 0)),
      },
    ];
  },
};
export const sounds = SOUNDS;
