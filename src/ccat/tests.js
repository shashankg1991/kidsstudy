// Full-length tests: 10 fixed tests laid out like the real CogAT Level 9 (the version of the CCAT-7 most
// Grade 3 children take). Item counts per section come from Riverside Insights,
// "CogAT Testing Times, Item Counts, and Completion Criteria": 170 questions, 10 minutes per section.
import * as U from '../core/util.js';

export const LEVEL9 = {
  'v-analogies': 22, 'v-sentences': 20, 'v-classify': 20,
  'q-analogies': 18, 'q-puzzles': 16, 'q-series': 18,
  'n-matrices': 20, 'n-paper': 16, 'n-classify': 20,
};
export const TEST_COUNT = 10;

// One section of fixed test n (1-based). Word banks are split so each test gets its own items;
// generated topics use a seed, and go from Easy to Medium to Hard within the section.
export function buildSection(t, n) {
  const count = LEVEL9[t.id];
  const gen = t.generate;
  let qs;
  if (gen.size) {
    const order = U.withSeed(U.hash('order|' + t.id), () => U.shuffle(gen.items));
    const start = (n - 1) * count;
    const items = [];
    for (let j = 0; j < count; j++) items.push(order[(start + j) % order.length]);
    qs = U.withSeed(U.hash(`test${n}|${t.id}`), () => items.map((it) => gen.build(it)));
  } else {
    // Avoids questions used in earlier tests too, so the 10 tests differ as much as the generator allows.
    qs = generated(t, n);
  }
  return { title: t.name, emoji: t.emoji, battery: t.battery, minutes: 10, items: qs.map((q) => ({ t, q, a: null })) };
}

const memo = new Map();
function generated(t, n) {
  const id = t.id + '|' + n;
  if (memo.has(id)) return memo.get(id);
  const earlier = new Set();
  for (let m = 1; m < n; m++) generated(t, m).forEach((q) => earlier.add(q.key));
  const count = LEVEL9[t.id];
  const gen = t.generate;
  const qs = U.withSeed(U.hash(`test${n}|${t.id}`), () => {
      const seen = new Set(), out = [];
      for (let j = 0; j < count; j++) {
        const level = j < count / 3 ? 1 : j < (2 * count) / 3 ? 2 : 3;
        let q, tries = 0;
        do {
          q = gen(level);
          tries++;
        } while ((seen.has(q.key) || (earlier.has(q.key) && tries < 40)) && tries < 60);
        seen.add(q.key);
        out.push(q);
      }
      return out;
  });
  memo.set(id, qs);
  return qs;
}

// How many of the 10 tests get word questions no other test uses, per bank.
export function uniqueTests(t) {
  return t.generate.size ? Math.min(TEST_COUNT, Math.floor(t.generate.size / LEVEL9[t.id])) : TEST_COUNT;
}
