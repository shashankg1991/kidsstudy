// Shared page helpers: switching views, breadcrumbs, answer buttons, question cards and keyboard keys.
import * as U from './util.js';
import { speak, stopSpeaking, canSpeak } from './speech.js';
import { track } from './track.js';

export const LETTERS = 'ABCD';
const PRAISE = ['Correct! 🎉', 'Yes! Great thinking! 🌟', 'You got it! ✅', 'Super! 🚀', 'Nice work! 👏'];

const app = () => document.getElementById('app');
let cleanup = null;
export const keys = { target: null };

export function onCleanup(fn) {
  cleanup = fn;
}

export function setView(html) {
  if (cleanup) {
    cleanup();
    cleanup = null;
  }
  keys.target = null;
  stopSpeaking();
  app().innerHTML = html;
  window.scrollTo(0, 0);
  return app();
}

export const $id = (id) => document.getElementById(id);

export function crumbs(list) {
  return `<nav class="crumbs"><a href="#/">Home</a>${list
    .map(([label, href]) => ` <span>›</span> ${href ? `<a href="${href}">${label}</a>` : `<b>${label}</b>`}`)
    .join('')}</nav>`;
}

document.addEventListener('keydown', (e) => {
  const t = keys.target;
  if (!t) return;
  const tag = (e.target.tagName || '').toLowerCase();
  if (tag === 'select' || tag === 'input' || tag === 'textarea') return;
  const map = { 1: 0, 2: 1, 3: 2, 4: 3, a: 0, b: 1, c: 2, d: 3 };
  const k = e.key.toLowerCase();
  if (k in map && t.choose) {
    t.choose(map[k]);
    e.preventDefault();
  } else if (e.key === 'Enter' && t.next && tag !== 'button' && tag !== 'a') {
    t.next();
    e.preventDefault();
  }
});

// Reads a question and its choices aloud.
export function speakQuestion(q) {
  const div = document.createElement('div');
  const texts = q.options.map((o) => {
    div.innerHTML = o;
    return div.textContent.trim();
  });
  // Read the choices only when they are short words (not pictures, emoji groups or long passages).
  const readable = texts.every((t) => t && /[a-z0-9]/i.test(t)) && texts.join('').length < 160;
  speak(readable ? `${q.speak}. The choices are: ${texts.map((t, i) => `${LETTERS[i]}: ${t}`).join('. ')}.` : q.speak, q.lang || 'en-CA');
}
export const canRead = (q) => !q.figure && q.speak && canSpeak();

export function optionsHTML(q, st) {
  st = st || {};
  return `<div class="options ${q.figure ? 'fig-options' : ''} ${q.big ? 'big-options' : ''}">${q.options
    .map((o, i) => {
      let cls = 'opt';
      if (st.reveal) {
        if (i === q.answer) cls += ' correct';
        else if (i === st.chosen) cls += ' wrong';
      } else if (i === st.selected) cls += ' selected';
      return `<button class="${cls}" data-i="${i}" ${st.reveal ? 'disabled' : ''} type="button"><span class="opt-letter">${LETTERS[i]}</span><span class="opt-body">${o}</span></button>`;
    })
    .join('')}</div>`;
}

// Shows a question; on an answer, marks it and explains it.
// o: { nextLabel, onNext, onAnswer(ok, k), onOptionHover(i) }
export function mountQuestion(el, q, o) {
  o = o || {};
  let done = false;
  el.innerHTML = `<div class="q-card">${canRead(q) ? '<button class="speak" type="button">🔊 Read to me</button>' : ''}<div class="q-prompt">${q.prompt}</div>${optionsHTML(q)}</div><div class="fb"></div>`;
  const choose = (k) => {
    if (done || k >= q.options.length) return;
    done = true;
    const ok = k === q.answer;
    el.querySelectorAll('.opt').forEach((b, i) => {
      b.disabled = true;
      if (i === q.answer) b.classList.add('correct');
      else if (i === k) b.classList.add('wrong');
    });
    el.querySelector('.fb').innerHTML = `<div class="feedback ${ok ? 'good' : 'bad'}">
<p class="fb-title">${ok ? U.pick(PRAISE) : `Not quite. The answer is <b>${LETTERS[q.answer]}</b>.`}</p>
<div class="fb-explain">${q.explain}</div>
${o.nextLabel ? `<button class="btn primary next" type="button">${o.nextLabel}</button>` : ''}</div>`;
    if (q.onReveal) q.onReveal(ok);
    if (!o.noTrack) track({ kind: 'answer', topic: q.topic, key: q.key, ok, chosen: k });
    if (o.onAnswer) o.onAnswer(ok, k);
    const nb = el.querySelector('.next');
    if (nb) {
      nb.addEventListener('click', o.onNext);
      nb.focus({ preventScroll: true });
    }
    el.querySelector('.fb').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    keys.target = { next: o.onNext || null };
  };
  el.querySelectorAll('.opt').forEach((b) => b.addEventListener('click', () => choose(+b.dataset.i)));
  const sp = el.querySelector('.speak');
  if (sp) sp.addEventListener('click', () => speakQuestion(q));
  if (q.onMount) q.onMount(el);
  keys.target = { choose };
}

export function reviewItem(q, k, idx) {
  return `<details class="review card"><summary>${k === null || k === undefined ? '⏭️ Skipped' : '❌ Missed'}: question ${idx + 1}</summary>
<div class="q-prompt">${q.prompt}</div>${optionsHTML(q, { reveal: true, chosen: k })}<div class="feedback bad"><div class="fb-explain">${q.explain}</div></div></details>`;
}
