// Small helpers shared by every module. All randomness goes through random(),
// so a test can be made repeatable with withSeed().

let rng = Math.random;
export const random = () => rng();

// Mulberry32: a small, fast seeded random number generator.
function seeded(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Runs fn with a seeded random source, so the same seed always gives the same questions.
export function withSeed(seed, fn) {
  const prev = rng;
  rng = seeded(seed);
  try {
    return fn();
  } finally {
    rng = prev;
  }
}

export const rand = (n) => Math.floor(random() * n);
export const randInt = (a, b) => a + rand(b - a + 1);
export const pick = (arr) => arr[rand(arr.length)];

export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function esc(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

// Builds 4 answer choices: the correct value plus 3 different wrong ones.
export function options(correct, distractors, render, key, n) {
  n = n || 4;
  key = key || ((v) => String(v));
  render = render || ((v) => esc(v));
  const seen = new Set([key(correct)]);
  const picked = [];
  for (const d of shuffle(distractors)) {
    const k = key(d);
    if (!seen.has(k)) {
      seen.add(k);
      picked.push(d);
    }
    if (picked.length === n - 1) break;
  }
  const all = shuffle([{ v: correct, ok: true }].concat(picked.map((v) => ({ v, ok: false }))));
  return { options: all.map((o) => render(o.v)), answer: all.findIndex((o) => o.ok) };
}

// Hands out items in a shuffled order, reshuffling when used up.
export function bank(items) {
  let queue = [];
  return function () {
    if (!queue.length) queue = shuffle(items);
    return queue.pop();
  };
}

export const distinct = (list, count) => shuffle(list).slice(0, count);

export function range(a, b) {
  const out = [];
  for (let i = a; i <= b; i++) out.push(i);
  return out;
}

// A whole number from a string, for seeds.
export function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
