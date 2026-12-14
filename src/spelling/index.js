// Spelling bee: word lists in English (kindergarten and Grade 3) and French dictées (Grade 3).
// Study a list (hear each word in a sentence), then take its test: the word is read aloud and the child
// builds it from letter tiles (kindergarten) or types it (Grade 3). Missed words come back on later days.
// A Spell-a-thon is a big mixed test with optional family pledges. Lists print for practice on paper.
import * as U from '../core/util.js';
import * as C from '../core/completion.js';
import { list } from '../content.js';
import { store, save, activeTrack } from '../core/store.js';
import { route } from '../core/router.js';
import { setView, crumbs, $id, keys } from '../core/ui.js';
import { speakSequence, canSpeak, stopSpeaking } from '../core/speech.js';
import { track } from '../core/track.js';
import { PASS } from '../core/checkup.js';

const SETS = [
  { id: 'en-k', lang: 'en', track: 'k', name: 'English spelling', who: 'Kindergarten', voice: 'en-CA', tiles: true, thonSize: 10 },
  { id: 'en-g3', lang: 'en', track: 'g3', name: 'English spelling', who: 'Grade 3', voice: 'en-CA', tiles: false, thonSize: 25 },
  { id: 'fr-g3', lang: 'fr', track: 'g3', name: 'Dictée en français', who: 'Grade 3', voice: 'fr-CA', tiles: false, thonSize: 20 },
].map((s) => {
  const seen = new Set();
  const lists = list('spelling/' + s.id).flatMap((f) => f.lists || []).filter((l) => l && l.id && !seen.has(l.id) && seen.add(l.id));
  return Object.assign(s, { lists });
});
const setById = (id) => SETS.find((s) => s.id === id);
const findList = (id) => {
  for (const s of SETS) {
    const l = s.lists.find((x) => x.id === id);
    if (l) return { s, l };
  }
  return null;
};
const itemsOf = (l) => (l.words || []).map((w) => Object.assign({ listId: l.id }, w));
const allItems = (s) => s.lists.flatMap(itemsOf);
const BADGE = { en: '<span class="lang-badge en">EN</span>', fr: '<span class="lang-badge fr">FR</span>' };

// ---------- saved progress ----------
function st() {
  const s = store.spelling || (store.spelling = {});
  s.lists = s.lists || {};
  s.words = s.words || {};
  s.thon = s.thon || {};
  return s;
}
// Days between reviews for boxes 1 to 5 (as in Words · Mots).
const GAP = [0, 1, 2, 4, 7, 14];
const dayNo = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);
const wkey = (s, w) => `${s.id}|${w.word}`;
function grade(s, w, ok) {
  const c = Object.assign({ box: 0, due: 0, right: 0, wrong: 0 }, st().words[wkey(s, w)]);
  if (ok) {
    c.box = Math.min(5, Math.max(2, c.box + 1));
    c.right++;
  } else {
    c.box = 1;
    c.wrong++;
  }
  c.due = dayNo() + GAP[c.box];
  st().words[wkey(s, w)] = c;
}
const dueItems = (s) => allItems(s).filter((w) => {
  const c = st().words[wkey(s, w)];
  return c && c.box > 0 && c.due <= dayNo();
});
const listResult = (l) => st().lists[l.id] || null;

// ---------- answers ----------
const clean = (t) => String(t || '').trim().toLowerCase().replace(/[’‘`]/g, "'").replace(/\s+/g, ' ');
const plain = (t) => clean(t).normalize('NFD').replace(/[̀-ͯ]/g, '');
const spokenForm = (w) => w.say || w.word;
const hear = (s, w, slow) => speakSequence([spokenForm(w), w.sentence, spokenForm(w)], s.voice, slow ? 0.6 : 0.85);
const escRe = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// The sentence with the word hidden, so Grade 3 children can read the context without seeing the spelling.
const blanked = (w) => U.esc(w.sentence.replace(new RegExp(`(?<!\\p{L})${escRe(w.word)}(?!\\p{L})`, 'iu'), '_____'));
// The right spelling, with the letters the child got wrong marked.
const diffHTML = (ans, word) => {
  const a = [...clean(ans)];
  return [...word].map((ch, i) => `<span class="${clean(a[i]) === clean(ch) ? '' : 'miss'}">${U.esc(ch)}</span>`).join('');
};

// ---------- the test (lists, review and Spell-a-thon all use it) ----------
// o: { s, items, title, back, intro?, onFinish(score, total, results) → extra HTML for the result card }
function runTest(o) {
  const { s } = o;
  const items = U.shuffle(o.items.slice());
  const results = [];
  let i = 0;
  setView(`<div class="spelling">${crumbs(o.back)}<h1>${o.title}</h1>
<div class="status"><span id="count"></span><span id="score"></span></div><div class="progress"><i id="bar"></i></div><div id="stage"></div></div>`);

  function show() {
    if (i >= items.length) return finish();
    const w = items[i];
    $id('count').textContent = `Word ${i + 1} of ${items.length}`;
    $id('score').textContent = `⭐ ${results.filter((r) => r.ok).length}`;
    $id('bar').style.width = (i / items.length) * 100 + '%';
    const stage = $id('stage');
    delete stage.dataset.marked;
    stage.innerHTML = `<div class="q-card spell-card">
<div class="spell-hear">${s.tiles && w.emoji ? `<div class="spell-emoji">${w.emoji}</div>` : ''}
<div class="row center"><button class="btn primary big" id="hear" type="button">🔊 Hear the word</button><button class="btn" id="slow" type="button">🐢 Slowly</button></div>
${s.tiles ? '' : `<p class="spell-sentence">${blanked(w)}</p>`}
${canSpeak() ? '' : `<p class="warn">This browser cannot speak. A grown-up can read the word aloud: <b>${U.esc(spokenForm(w))}</b>. ${U.esc(w.sentence)}</p>`}</div>
<div id="answerArea"></div></div><div class="fb"></div>`;
    $id('hear').addEventListener('click', () => hear(s, w));
    $id('slow').addEventListener('click', () => hear(s, w, true));
    (s.tiles ? tiles : typing)(w, stage);
    setTimeout(() => hear(s, w), 250);
  }

  function typing(w, stage) {
    $id('answerArea').innerHTML = `<div class="spell-type"><input id="ans" class="spell-input" type="text" lang="${s.lang}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="Type the word">
${s.lang === 'fr' ? `<div class="accent-row">${[...'éèêàâçùûôîëï'].map((c) => `<button class="btn small acc" type="button" data-acc="${c}">${c}</button>`).join('')}</div>` : ''}
<button class="btn primary" id="check" type="button">Check ✔</button></div>`;
    const inp = $id('ans');
    inp.focus();
    stage.querySelectorAll('[data-acc]').forEach((b) => b.addEventListener('click', () => {
      const a = inp.selectionStart ?? inp.value.length, z = inp.selectionEnd ?? a;
      inp.value = inp.value.slice(0, a) + b.dataset.acc + inp.value.slice(z);
      inp.focus();
      inp.setSelectionRange(a + 1, a + 1);
    }));
    const check = () => inp.value.trim() && mark(w, inp.value, stage);
    $id('check').addEventListener('click', check);
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        check();
      }
    });
  }

  function tiles(w, stage) {
    const letters = [...w.word];
    const low = letters.map((c) => c.toLowerCase());
    const pool = [...'abcdefghijklmnoprstuvwy'].filter((c) => !low.includes(c));
    const deck = U.shuffle(letters.concat(U.shuffle(pool).slice(0, 2)));
    const picked = [];
    $id('answerArea').innerHTML = `<div class="spell-tiles"><div class="slots" id="slots"></div><div class="tiles" id="tiles">${deck.map((c, j) => `<button class="tile" type="button" data-t="${j}">${U.esc(c)}</button>`).join('')}</div>
<div class="row center"><button class="btn" id="undo" type="button">⌫ Take back</button><button class="btn primary" id="check" type="button" disabled>Check ✔</button></div></div>`;
    const draw = () => {
      $id('slots').innerHTML = letters.map((_, j) => `<button class="slot ${picked[j] !== undefined ? 'full' : ''}" type="button" data-s="${j}">${picked[j] !== undefined ? U.esc(deck[picked[j]]) : ''}</button>`).join('');
      stage.querySelectorAll('.tile').forEach((b) => (b.disabled = picked.includes(+b.dataset.t)));
      $id('check').disabled = picked.length !== letters.length;
      $id('slots').querySelectorAll('.slot.full').forEach((b) => b.addEventListener('click', () => {
        picked.splice(+b.dataset.s, 1);
        draw();
      }));
    };
    stage.querySelectorAll('.tile').forEach((b) => b.addEventListener('click', () => {
      if (picked.length < letters.length && !picked.includes(+b.dataset.t)) {
        picked.push(+b.dataset.t);
        draw();
      }
    }));
    $id('undo').addEventListener('click', () => {
      picked.pop();
      draw();
    });
    $id('check').addEventListener('click', () => mark(w, picked.map((t) => deck[t]).join(''), stage));
    draw();
  }

  function mark(w, ans, stage) {
    if (stage.dataset.marked) return;
    stage.dataset.marked = '1';
    stopSpeaking();
    const ok = clean(ans) === clean(w.word);
    const nearly = !ok && plain(ans) === plain(w.word);
    grade(s, w, ok);
    save();
    track({ kind: 'answer', module: 'spelling', topic: w.listId, key: wkey(s, w), ok });
    results.push({ w, ans, ok });
    stage.querySelectorAll('input, .tile, .slot, #check, #undo, .acc').forEach((x) => (x.disabled = true));
    const last = i === items.length - 1;
    // In Grade 3, a missed word is typed once correctly before moving on (writing it right helps it stick).
    const copy = !ok && !s.tiles;
    stage.querySelector('.fb').innerHTML = `<div class="feedback ${ok ? 'good' : 'bad'}">
<p class="fb-title">${ok ? U.pick(['Correct! 🎉', 'Spelled perfectly! 🐝', 'Yes! ✅', 'Super speller! 🌟']) : nearly ? 'Almost! Check the accents.' : 'Not quite.'}</p>
<p class="spell-correct">${ok ? U.esc(w.word) : diffHTML(ans, w.word)}</p>
${w.meaning ? `<p class="muted">${U.esc(spokenForm(w))}: ${U.esc(w.meaning)}</p>` : ''}
${copy ? `<p>Type it once the right way:</p><input id="copy" class="spell-input" type="text" lang="${s.lang}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="Type the word again">` : ''}
<div class="row"><button class="btn primary next" type="button" ${copy ? 'disabled' : ''}>${last ? 'See my score →' : 'Next word →'}</button>${copy ? '<button class="btn small" id="skipCopy" type="button">Skip</button>' : ''}</div></div>`;
    const nb = stage.querySelector('.next');
    const go = () => {
      i++;
      show();
    };
    nb.addEventListener('click', go);
    if (copy) {
      const c = $id('copy');
      c.focus();
      c.addEventListener('input', () => (nb.disabled = clean(c.value) !== clean(w.word)));
      c.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !nb.disabled) go();
      });
      $id('skipCopy').addEventListener('click', go);
    } else nb.focus({ preventScroll: true });
    keys.target = copy ? null : { next: go };
  }

  function finish() {
    keys.target = null;
    const score = results.filter((r) => r.ok).length;
    const extra = o.onFinish ? o.onFinish(score, results.length, results) || '' : '';
    const pct = results.length ? score / results.length : 0;
    $id('count').textContent = '';
    $id('bar').style.width = '100%';
    $id('stage').innerHTML = `<div class="result card"><div class="stars">${pct === 1 ? '🏆' : pct >= PASS ? '🐝' : '💪'}</div>
<h2>You spelled ${score} out of ${results.length} words</h2>${extra}
<div class="row"><button class="btn primary" id="again" type="button">Try again</button><a class="btn" href="#/spelling">All lists</a></div></div>
<div class="card"><h2>Your words</h2><ul class="spell-results">${results.map((r) => `<li>${r.ok ? '✅' : '❌'} <b>${U.esc(r.w.word)}</b>${r.ok ? '' : ` <span class="muted">(you wrote: ${U.esc(r.ans) || '–'})</span>`}</li>`).join('')}</ul></div>`;
    $id('again').addEventListener('click', () => runTest(o));
  }

  if (!items.length) $id('stage').innerHTML = '<p class="card">No words here yet.</p>';
  else show();
}

// ---------- pages ----------
function home(which) {
  const t = which === 'k' || which === 'g3' ? which : activeTrack();
  const other = t === 'k' ? 'g3' : 'k';
  const sets = SETS.filter((s) => s.track === t);
  const card = (l) => {
    const r = listResult(l);
    return `<article class="topic-card ${l.challenge ? 'challenge' : ''}"><div class="tc-head"><span class="tc-emoji">${l.challenge ? '🏆' : (l.words[0] && l.words[0].emoji) || '🔤'}</span><h3>${U.esc(l.title)}</h3></div>
<p class="muted">${U.esc(l.pattern || '')} · ${l.words.length} words</p>
<div class="tc-stats">${r ? `Best: <b>${r.best}/${r.n}</b>${r.best === r.n ? ' ⭐' : ''}` : 'Not started'}</div>
<div class="tc-actions"><a class="btn" href="#/spelling/list/${l.id}">📖 Study</a><a class="btn primary" href="#/spelling/test/${l.id}">✏️ Test</a></div></article>`;
  };
  setView(`${crumbs([['Spelling bee']])}
<section class="hero spelling"><h1>🐝 Spelling bee</h1>
<p>${t === 'k' ? 'Listen to a word, then build it with letter tiles.' : 'Listen to the word in a sentence, then type it. English lists and French dictées.'} Missed words come back on later days until they stick.</p>
<div class="row"><a class="btn small" href="#/spelling/track/${other}">Show ${other === 'k' ? 'kindergarten' : 'Grade 3'} lists</a></div></section>
${sets.map((s) => {
    const due = dueItems(s).length;
    return `<section class="battery spelling"><h2><span>${BADGE[s.lang]} ${s.name} · ${s.who}</span></h2>
<div class="row">${due ? `<a class="btn primary" href="#/spelling/review/${s.id}">🔁 Practise ${due} word${due === 1 ? '' : 's'} again</a>` : ''}<a class="btn" href="#/spelling/thon/${s.id}">🏆 Spell-a-thon</a></div>
<div class="grid">${s.lists.map(card).join('') || '<p class="muted">Lists are on the way.</p>'}</div></section>`;
  }).join('')}
<div class="card"><h2>How to learn a spelling word</h2><ol><li><b>Look</b> at the word and <b>say</b> it.</li><li><b>Cover</b> it.</li><li><b>Write</b> it from memory.</li><li><b>Check</b> it, letter by letter. Fix any mistake and write it once more.</li></ol>
<p class="muted">Each list's 🖨️ Print button makes a sheet for practising on paper: the grown-up reads, the child writes.</p></div>`);
}

function listPage(id) {
  const f = findList(id);
  if (!f) return home();
  const { s, l } = f;
  const r = listResult(l);
  setView(`<div class="spelling">${crumbs([['Spelling bee', '#/spelling'], [l.title]])}
<h1>${l.challenge ? '🏆' : '🔤'} ${U.esc(l.title)}</h1>
<div class="card"><p><b>Pattern:</b> ${U.esc(l.pattern || '')}</p>${l.tip ? `<p>💡 ${U.esc(l.tip)}</p>` : ''}${l.tipEn ? `<p class="muted">${U.esc(l.tipEn)}</p>` : ''}
${r ? `<p class="muted">Best test so far: ${r.best}/${r.n}</p>` : ''}</div>
<div class="row"><a class="btn primary big" href="#/spelling/test/${l.id}">✏️ Take the test</a><a class="btn" href="#/spelling/print/${l.id}">🖨️ Print</a><button class="btn" id="hideToggle" type="button">🙈 Hide the words</button></div>
<div class="spell-words" id="words">${l.words.map((w, j) => `<button class="spell-word" type="button" data-j="${j}">${w.emoji ? `<span class="sw-emoji">${w.emoji}</span>` : ''}<span class="sw-word">${U.esc(w.word)}</span>${w.meaning ? `<small class="muted">${U.esc(w.meaning)}</small>` : ''}<span class="sw-say">🔊</span></button>`).join('')}</div>
<p class="muted">Tap a word to hear it in a sentence. "Hide the words" lets your child test themselves: hear it, write it on paper, then show the words to check.</p></div>`);
  document.querySelectorAll('.spell-word').forEach((b) => b.addEventListener('click', () => hear(s, l.words[+b.dataset.j])));
  $id('hideToggle').addEventListener('click', (e) => {
    const box = $id('words');
    box.classList.toggle('hidden-words');
    e.target.textContent = box.classList.contains('hidden-words') ? '👀 Show the words' : '🙈 Hide the words';
  });
}

function listTest(id) {
  const f = findList(id);
  if (!f) return home();
  const { s, l } = f;
  runTest({
    s,
    items: itemsOf(l),
    title: `✏️ ${U.esc(l.title)}`,
    back: [['Spelling bee', '#/spelling'], [l.title, '#/spelling/list/' + l.id], ['Test']],
    onFinish: (score, n) => {
      const prev = listResult(l) || { best: 0, tries: 0 };
      const passed = score / n >= PASS;
      st().lists[l.id] = { best: Math.max(prev.best, score), n, tries: prev.tries + 1, passed: passed || !!prev.passed, when: new Date().toISOString() };
      save();
      if (passed) track({ kind: 'done', module: 'spelling', topic: l.id });
      return passed ? '<p>List learned! 🎉 These words will come back now and then so they stay learned.</p>' : `<p>Get ${Math.ceil(PASS * n)} right to learn this list. The words you missed will come back tomorrow.</p>`;
    },
  });
}

function review(setId) {
  const s = setById(setId);
  if (!s) return home();
  const items = dueItems(s).slice(0, 15);
  if (!items.length) {
    setView(`${crumbs([['Spelling bee', '#/spelling'], ['Review']])}<div class="card result"><div class="stars">✅</div><h2>No words to review today</h2><p>Take a list test, and the words you miss will come back here.</p><a class="btn primary" href="#/spelling">All lists</a></div>`);
    return;
  }
  runTest({ s, items, title: `🔁 Practise again: ${s.name}`, back: [['Spelling bee', '#/spelling'], ['Review']] });
}

// Words for a Spell-a-thon: from the lists already tested first, then the next lists in order.
function thonWords(s, seed) {
  const tested = s.lists.filter((l) => listResult(l));
  const rest = s.lists.filter((l) => !listResult(l) && !l.challenge);
  const pick = (ls) => U.shuffle(ls.flatMap(itemsOf));
  const go = () => {
    const a = pick(tested);
    const b = a.length >= s.thonSize ? [] : pick(rest.slice(0, Math.ceil((s.thonSize - a.length) / 8) + 1));
    return a.concat(b).slice(0, s.thonSize);
  };
  return seed ? U.withSeed(seed, go) : go();
}
const money = (cents) => (cents / 100).toLocaleString('en-CA', { style: 'currency', currency: 'CAD' });

function thon(setId) {
  const s = setById(setId);
  if (!s) return home();
  const best = st().thon[s.id];
  setView(`<div class="spelling">${crumbs([['Spelling bee', '#/spelling'], ['Spell-a-thon']])}
<section class="hero spelling"><h1>🏆 Spell-a-thon: ${s.name}</h1>
<p>A big spelling challenge: <b>${s.thonSize} words</b> from the lists you have practised. Family and friends can sponsor you: they promise an amount for every word you spell right. Many schools hold a Spell-a-thon to raise money for a good cause.</p>
${best ? `<p>Your best: <b>${best.best}/${best.n}</b></p>` : ''}</section>
<div class="card"><h2>Sponsors (optional)</h2><p>Each sponsor's promise for every word spelled right, added up:</p>
<label>Cents per word: <input id="pledge" type="number" min="0" max="1000" step="5" value="${(st().thon.pledge || 0)}" style="width:90px"></label>
<p class="muted">Example: Grandma 10¢ + Uncle 25¢ = 35¢ a word. You choose what the money is for.</p></div>
<div class="row"><button class="btn primary big" id="go" type="button">Start the Spell-a-thon →</button><a class="btn" href="#/spelling/print/thon-${s.id}">🖨️ Print a Spell-a-thon sheet</a></div></div>`);
  $id('go').addEventListener('click', () => {
    const pledge = Math.max(0, +$id('pledge').value || 0);
    st().thon.pledge = pledge;
    save();
    runTest({
      s,
      items: thonWords(s),
      title: `🏆 Spell-a-thon: ${s.name}`,
      back: [['Spelling bee', '#/spelling'], ['Spell-a-thon', '#/spelling/thon/' + s.id], ['Go!']],
      onFinish: (score, n) => {
        const prev = st().thon[s.id] || { best: 0, history: [] };
        st().thon[s.id] = { best: Math.max(prev.best, score), n, when: new Date().toISOString(), passed: score / n >= PASS || !!prev.passed, history: (prev.history || []).concat([{ score, n, when: new Date().toISOString() }]).slice(-10) };
        save();
        track({ kind: 'test', module: 'spelling', testId: 'spellathon-' + s.id, title: 'Spell-a-thon: ' + s.name, score, total: n, passed: score / n >= PASS });
        return pledge ? `<p class="pledge">🎉 Your sponsors promised ${money(pledge)} a word: <b>${score} × ${money(pledge)} = ${money(score * pledge)}</b></p>` : '';
      },
    });
  });
}

function printPage(id) {
  let s, title, words;
  if (id && id.startsWith('thon-')) {
    s = setById(id.slice(5));
    if (!s) return home();
    title = `Spell-a-thon · ${s.name} · ${s.who}`;
    words = thonWords(s, new Date().toDateString());
  } else {
    const f = findList(id);
    if (!f) return home();
    s = f.s;
    title = `${f.l.title} · ${s.who}`;
    words = U.shuffle(itemsOf(f.l));
  }
  setView(`<div class="spelling print-page">${crumbs([['Spelling bee', '#/spelling'], ['Print']])}
<div class="row no-print"><button class="btn primary" id="print" type="button">🖨️ Print</button><span class="muted">Page 1 is for the grown-up who reads the words; page 2 is the child's answer sheet.</span></div>
<section class="print-sheet"><h1>${U.esc(title)}: words to read aloud</h1><p class="muted">Say the word, read the sentence, say the word again.</p>
<ol class="print-list">${words.map((w) => `<li><b>${U.esc(spokenForm(w))}</b> — ${U.esc(w.sentence)}${w.meaning ? ` <i>(${U.esc(w.meaning)})</i>` : ''}</li>`).join('')}</ol></section>
<section class="print-sheet page-break"><h1>${U.esc(title)}</h1><p>Name: ____________________ &nbsp; Date: ____________</p>
<ol class="answer-lines">${words.map(() => '<li><span></span></li>').join('')}</ol>
<p>Words spelled right: ______ / ${words.length}</p></section></div>`);
  $id('print').addEventListener('click', () => window.print());
}

// ---------- check-ups and the due list ----------
function checkups(t) {
  return SETS.filter((s) => s.track === t && s.lists.length).map((s) => {
    const tested = s.lists.filter((l) => listResult(l)).length;
    const need = t === 'k' ? 2 : 3;
    return {
      id: 'spellathon-' + s.id,
      title: `Spell-a-thon: ${s.name}`,
      emoji: '🏆',
      desc: `${s.thonSize} words from the lists already practised. Spell ${Math.round(PASS * 100)}% right for the badge.`,
      ready: tested >= need ? true : `Take ${need} list tests first (${tested} so far).`,
      href: '#/spelling/thon/' + s.id,
      // d: another child's data (the family view); the active child's otherwise.
      resultOf: (d) => {
        const r = ((d ? d.spelling || {} : st()).thon || {})[s.id];
        return r ? { passed: !!r.passed, label: `best ${r.best}/${r.n}` } : null;
      },
    };
  });
}

export function register() {
  route('spelling', () => home());
  route('spelling/track', home);
  route('spelling/list', listPage);
  route('spelling/test', listTest);
  route('spelling/review', review);
  route('spelling/thon', thon);
  route('spelling/print', printPage);
}

export const info = {
  progress: (t, d) =>
    SETS.filter((s) => s.track === t).flatMap((s) =>
      s.lists.map((l) => {
        const r = ((d.spelling || {}).lists || {})[l.id];
        return C.item(l.id, `${s.lang === 'fr' ? 'Dictée: ' : ''}${l.title}`, r ? r.best / r.n : 0, '#/spelling/list/' + l.id);
      }),
    ),
  id: 'spelling',
  href: '#/spelling',
  emoji: '🐝',
  title: 'Spelling bee',
  tracks: ['k', 'g3'],
  who: { k: 'Build words from letter tiles', g3: 'English lists and French dictées' },
  text: 'Hear a word in a sentence and spell it. Lists by spelling pattern, review of missed words, a Spell-a-thon and printable sheets.',
  due: (t) => SETS.filter((s) => s.track === t).map((s) => ({ label: `${s.name}: words to spell again`, n: dueItems(s).length, href: '#/spelling/review/' + s.id })),
  checkups,
};
