// Lesson and practice pages shared by every question topic (CCAT and IB).
// A topic: { id, name, emoji, summary, learn, area: { name, href, cls }, generate(level, avoid) | practice(el, ctx),
//            levelNames?, noLevels? }. generate.size marks a fixed bank (word questions).
import { store, save } from './store.js';
import { setView, crumbs, mountQuestion, reviewItem, keys, $id } from './ui.js';
import { speak } from './speech.js';

export const LEVELS = { 1: 'Easy', 2: 'Medium', 3: 'Hard' };
const levelName = (t, l) => (t.levelNames ? `${LEVELS[l]} (${t.levelNames[l]})` : LEVELS[l]);

export function levelPicker(t) {
  if (t.noLevels) return '';
  if (t.generate && t.generate.size) return '<span class="level-note">Word questions have one level</span>';
  return `<label class="level">Level <select id="lvl">${[1, 2, 3]
    .map((l) => `<option value="${l}" ${store.level === l ? 'selected' : ''}>${levelName(t, l)}</option>`)
    .join('')}</select></label>`;
}
export function bindLevel(onChange) {
  const s = $id('lvl');
  if (s)
    s.addEventListener('change', () => {
      store.level = +s.value;
      save();
      if (onChange) onChange();
    });
}

// Banks remember what was seen, across visits, and serve unseen questions first.
export function seenCount(t) {
  return (store.seen[t.id] || []).length;
}
export function fresh(t, seen) {
  if (t.generate.size) {
    let done = store.seen[t.id] || [];
    if (done.length >= t.generate.size) done = store.seen[t.id] = [];
    const q = t.generate(store.level, new Set(done.concat([...seen])));
    seen.add(q.key);
    if (done.indexOf(q.key) < 0) done.push(q.key);
    store.seen[t.id] = done;
    save();
    return q;
  }
  let q,
    tries = 0;
  do {
    q = t.generate(store.level);
    tries++;
  } while (seen.has(q.key) && tries < 25);
  seen.add(q.key);
  return q;
}

export function statLine(t) {
  const s = store.topics[t.id];
  if (!s) return 'Not started yet';
  if (s.best === null || s.best === undefined) return `Pieces saved: <b>${s.attempts}</b>`;
  return `Best score: <b>${s.best}/${s.n || 10}</b> · Practised ${s.attempts} time${s.attempts > 1 ? 's' : ''}`;
}
export function recordScore(t, score, n) {
  const s = (store.topics[t.id] = store.topics[t.id] || { attempts: 0, best: 0, last: 0, correct: 0, total: 0 });
  s.attempts++;
  s.last = score;
  s.best = Math.max(s.best || 0, score);
  s.n = n;
  s.correct += score;
  s.total += n;
  s.when = new Date().toISOString();
  save();
}
export function recordAttempt(t) {
  const s = (store.topics[t.id] = store.topics[t.id] || { attempts: 0, best: null, correct: 0, total: 0 });
  s.attempts++;
  s.when = new Date().toISOString();
  save();
}

export function topicCard(t, base) {
  return `<article class="topic-card">
<div class="tc-head"><span class="tc-emoji">${t.emoji}</span><h3>${t.name}</h3></div>
<p>${t.summary}</p>
<div class="tc-stats">${statLine(t)}</div>
<div class="tc-actions"><a class="btn" href="#/${base}/learn/${t.id}">📖 Learn</a><a class="btn primary" href="#/${base}/practice/${t.id}">✏️ Practise</a></div></article>`;
}

export function learnView(t, base) {
  setView(`<div class="${t.area.cls}">${crumbs([[t.area.name, t.area.href], [t.name]])}
<h1>${t.emoji} ${t.name}</h1><p class="lead">${t.summary}</p>
<div class="learn">${t.learn}</div>
${t.generate ? `<section class="card example"><div class="ex-head"><h2>Try an example</h2>${levelPicker(t)}</div><p class="muted">Pick an answer and see the explanation.</p><div id="ex"></div>
<div class="row"><button class="btn" id="newEx" type="button">🔄 Another example</button></div></section>` : ''}
<div class="cta"><a class="btn primary big" href="#/${base}/practice/${t.id}">${t.practice ? 'Start practising →' : 'Start practice →'}</a></div></div>`);
  if (!t.generate) return;
  const ex = $id('ex');
  const seen = new Set();
  const show = () => mountQuestion(ex, fresh(t, seen), {});
  $id('newEx').addEventListener('click', show);
  bindLevel(show);
  show();
}

function customPractice(t, base) {
  setView(`<div class="${t.area.cls}">${crumbs([[t.area.name, t.area.href], [t.name, `#/${base}/learn/${t.id}`], ['Practice']])}
<div class="practice-head"><h1>${t.emoji} ${t.name}</h1><a class="btn" href="#/${base}/learn/${t.id}">📖 Lesson</a></div><div id="stage"></div></div>`);
  t.practice($id('stage'), {
    store,
    save,
    mountQuestion,
    speak,
    record: (score, n) => recordScore(t, score, n),
    recordAttempt: () => recordAttempt(t),
    restart: () => customPractice(t, base),
  });
}

export function practiceView(t, base) {
  if (t.practice) return customPractice(t, base);
  const size = t.generate.size || 0;
  const N = store.roundLen === 'all' ? size || 50 : +store.roundLen || 10;
  let i = 0,
    score = 0;
  const seen = new Set(),
    missed = [];
  const lens = [10, 20, 50].map((n) => [String(n), `${n} questions`]).concat(size ? [['all', `All ${size}`]] : []);
  setView(`<div class="${t.area.cls}">${crumbs([[t.area.name, t.area.href], [t.name, `#/${base}/learn/${t.id}`], ['Practice']])}
<div class="practice-head"><h1>${t.emoji} ${t.name}</h1><div class="pickers"><label class="level">Round <select id="len">${lens
    .map(([v, l]) => `<option value="${v}" ${String(store.roundLen) === v ? 'selected' : ''}>${l}</option>`)
    .join('')}</select></label>${levelPicker(t)}</div></div>
${size ? '<p class="bank-note" id="bank"></p>' : ''}
<div id="status"><div class="status"><span id="count"></span><span id="score"></span></div><div class="progress"><i id="bar"></i></div></div>
<div id="stage"></div></div>`);
  bindLevel();
  $id('len').addEventListener('change', (e) => {
    store.roundLen = e.target.value;
    save();
    practiceView(t, base);
  });
  const stage = $id('stage');
  function next() {
    if (i >= N) return finish();
    const q = fresh(t, seen);
    if (size) $id('bank').innerHTML = `📚 You have seen <b>${seenCount(t)} of ${size}</b> questions in this topic. New ones come first; when you have seen them all, they start again.`;
    $id('count').textContent = `Question ${i + 1} of ${N}`;
    $id('score').textContent = `⭐ ${score} correct`;
    $id('bar').style.width = (i / N) * 100 + '%';
    mountQuestion(stage, q, {
      nextLabel: i === N - 1 ? 'See my score →' : 'Next question →',
      onAnswer: (ok, k) => {
        if (ok) score++;
        else missed.push({ q, k });
        $id('score').textContent = `⭐ ${score} correct`;
        $id('bar').style.width = ((i + 1) / N) * 100 + '%';
      },
      onNext: () => {
        i++;
        next();
      },
    });
  }
  function finish() {
    keys.target = null;
    recordScore(t, score, N);
    const ratio = score / N;
    const stars = ratio >= 0.9 ? 3 : ratio >= 0.7 ? 2 : ratio >= 0.5 ? 1 : 0;
    const msg = [
      'Keep going! Every try makes your brain stronger. Read the lesson again, then have another go.',
      'Good start! Look at the ones you missed below. Then try again.',
      'Great work! Check the ones you missed, then try a harder level.',
      'Amazing! You really understand this one.',
    ][stars];
    $id('status').innerHTML = '';
    stage.innerHTML = `<div class="result card"><div class="stars">${'⭐'.repeat(stars)}${'<span class="dim">☆</span>'.repeat(3 - stars)}</div>
<h2>You got ${score} out of ${N}</h2><p>${msg}</p>
<div class="row"><button class="btn primary" id="again" type="button">Practise again</button><a class="btn" href="#/${base}/learn/${t.id}">Read the lesson</a><a class="btn" href="${t.area.href}">Back</a></div></div>
${missed.length ? `<h2>Look again at the ones you missed</h2>${missed.map((m, idx) => reviewItem(m.q, m.k, idx)).join('')}` : ''}`;
    $id('again').addEventListener('click', () => practiceView(t, base));
  }
  next();
}
