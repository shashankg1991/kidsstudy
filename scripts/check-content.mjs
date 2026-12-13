// Checks all content and question generators before a build: `npm run check`.
// Fails (exit 1) on broken JSON, missing fields, duplicates or bad generated questions.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as U from '../src/core/util.js';
import { makeVerbalTopics } from '../src/ccat/verbal.js';
import { topics as quant } from '../src/ccat/quant.js';
import { topics as nonverbal } from '../src/ccat/nonverbal.js';
import { LEVEL9, TEST_COUNT, buildSection, uniqueTests } from '../src/ccat/tests.js';
import { mathTopic } from '../src/ib/math.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'content');
const errors = [], warnings = [];
const err = (m) => errors.push(m);
const warn = (m) => warnings.push(m);

// Load and group content the same way src/content.js does.
const groups = {};
(function walk(dir) {
  for (const f of fs.readdirSync(dir).sort()) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (f.endsWith('.json')) {
      const rel = path.relative(root, p).replace(/\\/g, '/').replace(/\.json$/, '');
      const key = rel.split('/').slice(0, -1).concat(rel.split('/').pop().split('.')[0]).join('/');
      try {
        (groups[key] = groups[key] || []).push({ file: rel, data: JSON.parse(fs.readFileSync(p, 'utf8')) });
      } catch (e) {
        err(`${rel}.json: not valid JSON (${e.message})`);
      }
    }
  }
})(root);
const list = (key) => (groups[key] || []).flatMap((g) => (Array.isArray(g.data) ? g.data : [g.data]));
const byPrefix = (p) => Object.keys(groups).filter((k) => k.startsWith(p)).sort().flatMap(list);

function need(item, fields, where) {
  for (const f of fields) {
    const v = item[f];
    if (v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length)) err(`${where}: missing "${f}"`);
  }
}
function dupes(items, keyFn, where) {
  const seen = new Map();
  items.forEach((it, i) => {
    const k = keyFn(it);
    if (seen.has(k)) warn(`${where}: duplicate "${k}" (items ${seen.get(k)} and ${i}); the app keeps the first`);
    else seen.set(k, i);
  });
}

// ---------- CCAT word banks ----------
const analogies = list('ccat/verbal-analogies');
const sentences = list('ccat/sentence-completion');
const classify = list('ccat/verbal-classification');
analogies.forEach((x, i) => need(x, ['a', 'b', 'c', 'answer', 'wrong', 'why'], `verbal-analogies #${i}`));
sentences.forEach((x, i) => {
  need(x, ['sentence', 'answer', 'wrong', 'why'], `sentence-completion #${i}`);
  if (x.sentence && !/_{2,}/.test(x.sentence)) err(`sentence-completion #${i}: sentence has no ___ blank`);
});
classify.forEach((x, i) => need(x, ['words', 'answer', 'wrong', 'why'], `verbal-classification #${i}`));
[[analogies, 'verbal-analogies'], [sentences, 'sentence-completion'], [classify, 'verbal-classification']].forEach(([items, name]) =>
  items.forEach((x, i) => {
    if (Array.isArray(x.wrong) && (x.wrong.length < 3 || new Set(x.wrong.concat(x.answer).map(String)).size !== x.wrong.length + 1))
      err(`${name} #${i}: needs 3 different wrong answers that are not the answer`);
  }),
);

const verbal = makeVerbalTopics({ analogies, sentences, classify });
const ccat = verbal.concat(quant, nonverbal);

function checkQ(q, where) {
  if (!q || !Array.isArray(q.options) || q.options.length !== 4) return err(`${where}: needs 4 options`);
  if (!(q.answer >= 0 && q.answer < 4)) err(`${where}: answer index ${q.answer}`);
  if (new Set(q.options).size !== 4) err(`${where}: repeated option`);
  if (q.options.some((o) => /NaN|undefined|-\d/.test(String(o).replace(/<[^>]*>/g, '')))) err(`${where}: NaN, undefined or negative in options`);
  if (!q.key) err(`${where}: no key`);
}

for (const t of ccat) {
  if (t.generate.size) {
    t.generate.items.forEach((it, i) => checkQ(t.generate.build(it), `${t.id} item ${i}`));
  } else {
    for (const level of [1, 2, 3]) for (let i = 0; i < 1000; i++) checkQ(t.generate(level), `${t.id} level ${level}`);
  }
}
for (const level of [1, 2, 3]) for (let i = 0; i < 1000; i++) checkQ(mathTopic.generate(level), `ib-math level ${level}`);

// ---------- 10 fixed tests ----------
const testable = ccat.filter((t) => LEVEL9[t.id]);
if (testable.length !== 9) err(`expected 9 CCAT sections, found ${testable.length}`);
const report = [];
for (const t of testable) {
  const keysPerTest = [];
  for (let n = 1; n <= TEST_COUNT; n++) {
    const s = buildSection(t, n);
    if (s.items.length !== LEVEL9[t.id]) err(`Full Test ${n} ${t.id}: ${s.items.length} questions, expected ${LEVEL9[t.id]}`);
    s.items.forEach((x, i) => checkQ(x.q, `Full Test ${n} ${t.id} #${i}`));
    const again = buildSection(t, n);
    if (again.items.map((x) => x.q.key + x.q.answer).join() !== s.items.map((x) => x.q.key + x.q.answer).join()) err(`Full Test ${n} ${t.id}: not the same each time`);
    keysPerTest.push(s.items.map((x) => x.q.key));
  }
  const all = keysPerTest.flat();
  const unique = new Set(all).size;
  report.push(`${t.id.padEnd(14)} ${String(LEVEL9[t.id]).padStart(2)} per test · ${t.generate.size ? `bank ${t.generate.size}, unique tests ${uniqueTests(t)}` : 'generated'} · ${unique}/${all.length} distinct across 10 tests`);
  if (t.generate.size && uniqueTests(t) < TEST_COUNT) warn(`${t.id}: bank of ${t.generate.size} covers ${uniqueTests(t)} of ${TEST_COUNT} tests without repeats (need ${LEVEL9[t.id] * TEST_COUNT})`);
}
const total = testable.reduce((s, t) => s + LEVEL9[t.id], 0);
if (total !== 170) err(`a full test has ${total} questions, expected 170`);

// ---------- IB ----------
const passages = list('ib/reading-passages');
passages.forEach((p, i) => {
  need(p, ['title', 'genre', 'text', 'questions'], `reading-passages #${i}`);
  (p.questions || []).forEach((q, j) => {
    need(q, ['q', 'answer', 'wrong', 'why'], `reading "${p.title}" q${j + 1}`);
    if (Array.isArray(q.wrong) && q.wrong.length < 3) err(`reading "${p.title}" q${j + 1}: needs 3 wrong answers`);
  });
});
dupes(passages, (p) => p.title, 'reading-passages');
const writing = list('ib/writing');
let prompts = 0;
writing.forEach((w) => Object.keys(w).forEach((k) => { need(w[k], ['prompts'], `writing ${k}`); prompts += (w[k].prompts || []).length; }));

// ---------- Phonics ----------
const sounds = byPrefix('phonics/sounds');
dupes(sounds, (s) => s.id, 'phonics sounds');
const phon = [];
sounds.forEach((s) => {
  need(s, ['id', 'grapheme', 'type', 'say', 'keyword', 'tip', 'words'], `phonics ${s.id}`);
  (s.words || []).forEach((w, i) => {
    need(w, ['w', 'pos'], `phonics ${s.id} word ${i}`);
    if (w.pos && !['start', 'middle', 'end'].includes(w.pos)) err(`phonics ${s.id} "${w.w}": pos must be start, middle or end`);
  });
  dupes(s.words || [], (w) => String(w.w).toLowerCase(), `phonics ${s.id}`);
  if ((s.words || []).length > 100) warn(`phonics ${s.id}: ${s.words.length} words (the plan is up to 100)`);
  if (!(s.words || []).some((w) => w.pos === 'start' && w.e && w.w.toLowerCase().startsWith(s.grapheme)))
    phon.push(s.id);
  phon.length;
});
const startless = phon;
const missingSounds = 'abcdefghijklmnoprstuvwxyz'.split('').concat(['qu', 'sh', 'ch', 'th', 'ng', 'ck']).filter((id) => !sounds.some((s) => s.id === id));
if (missingSounds.length) warn(`phonics: sounds not loaded yet: ${missingSounds.join(', ')}`);

// ---------- Vocabulary ----------
const vocab = {};
for (const id of ['en-k', 'en-g3', 'fr-k', 'fr-g3']) {
  const words = list('vocab/' + id).flatMap((f) => f.words || []);
  words.forEach((w, i) => need(w, ['word', 'meaning'], `vocab ${id} #${i}`));
  dupes(words, (w) => String(w.word).toLowerCase(), `vocab ${id}`);
  vocab[id] = words.length;
  if (!words.length) warn(`vocab ${id}: no words yet`);
}

// ---------- Science ----------
const science = {};
for (const g of ['k', 'g3']) {
  const units = list('science/' + g);
  dupes(units, (u) => u.id, 'science ' + g);
  units.forEach((u) => {
    need(u, ['id', 'grade', 'title', 'emoji', 'topic', 'lesson', 'questions'], `science ${u.id}`);
    (u.lesson || []).forEach((s, i) => need(s, ['heading', 'text'], `science ${u.id} lesson ${i + 1}`));
    (u.questions || []).forEach((q, i) => {
      need(q, ['q', 'answer', 'wrong', 'why'], `science ${u.id} q${i + 1}`);
      if (Array.isArray(q.wrong) && new Set(q.wrong.concat(q.answer)).size !== 4) err(`science ${u.id} q${i + 1}: needs 3 different wrong answers`);
    });
    if (u.tryIt) need(u.tryIt, ['title', 'materials', 'steps', 'whatHappens'], `science ${u.id} tryIt`);
    // Every key word needs its French term (EFI: science is taught in French).
    (u.words || []).forEach((w) => need(w, ['word', 'meaning', 'fr'], `science ${u.id} word "${w.word}"`));
  });
  science[g] = `${units.length} units, ${units.reduce((s, u) => s + (u.questions || []).length, 0)} questions`;
}

// ---------- Coding levels: every solution must reach the flag in the real engine ----------
const { parseLevel, simulate, programFromJSON, countProgram } = await import('../src/coding/engine.js');
const units = list('coding/units');
const levels = list('coding/levels-k').concat(list('coding/levels-g3'));
dupes(levels, (l) => l.id, 'coding levels');
let codingOK = 0;
levels.forEach((lv) => {
  const where = `coding ${lv.id}`;
  need(lv, ['id', 'unit', 'title', 'grid', 'mode', 'blocks', 'solution'], where);
  if (!units.some((u) => u.id === lv.unit)) err(`${where}: unknown unit "${lv.unit}"`);
  if (!lv.grid || new Set(lv.grid.map((r) => r.length)).size !== 1) return err(`${where}: grid rows differ in length`);
  const flat = lv.grid.join('');
  if ((flat.match(/R/g) || []).length !== 1 || (flat.match(/G/g) || []).length !== 1) return err(`${where}: needs exactly one R and one G`);
  parseLevel(lv);
  const sol = programFromJSON(lv.solution);
  const r = simulate(lv, sol);
  if (r.result !== 'success') return err(`${where}: solution ends in "${r.result}"`);
  if (lv.maxBlocks && countProgram(sol) > lv.maxBlocks) err(`${where}: solution uses ${countProgram(sol)} blocks, max ${lv.maxBlocks}`);
  const usesOnly = (list) => list.every((n) => lv.blocks.includes(n.op) && ['body', 'then', 'else'].every((k) => !n[k] || usesOnly(n[k])));
  if (!usesOnly(sol.main) || !usesOnly(sol.F)) err(`${where}: solution uses a block that is not in the palette`);
  if (lv.start && simulate(lv, programFromJSON(lv.start)).result === 'success') err(`${where}: the broken "start" program already works`);
  codingOK++;
});
units.forEach((u) => need(u, ['id', 'track', 'title', 'emoji', 'concept'], `coding unit ${u.id}`));

// ---------- Math ----------
const mathReport = [];
for (const [file, label] of [['k.js', 'kindergarten'], ['g3.js', 'Grade 3']]) {
  const p = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'math', file);
  if (!fs.existsSync(p)) {
    err(`src/math/${file} is missing`);
    continue;
  }
  const mod = await import('../src/math/' + file);
  for (const t of mod.topics) {
    need(t, ['id', 'name', 'emoji', 'summary', 'learn'], `math ${t.id}`);
    for (const level of [1, 2, 3]) for (let i = 0; i < 500; i++) checkQ(t.generate(level), `math ${t.id} level ${level}`);
  }
  if (mod.fact) for (const kind of ['add', 'sub', 'mul', 'div', 'mixed']) for (const level of [1, 2, 3]) for (let i = 0; i < 300; i++) {
    const f = mod.fact(kind, level);
    if (!f || !f.text || !Number.isInteger(f.answer) || f.answer < 0) err(`math fact ${kind} ${level}: bad ${JSON.stringify(f)}`);
  }
  mathReport.push(`${label} ${mod.topics.length} topics`);
}

// ---------- Spelling: each sentence must contain its word as a whole word (the test hides it there) ----------
const spelling = {};
const escRe = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
for (const id of ['en-k', 'en-g3', 'fr-g3']) {
  const lists = list('spelling/' + id).flatMap((f) => f.lists || []);
  if (!lists.length) { err(`spelling/${id}: no lists`); continue; }
  dupes(lists, (l) => l.id, 'spelling ' + id);
  const seenWords = new Set();
  let words = 0;
  for (const l of lists) {
    need(l, ['id', 'title', 'pattern', 'words'], `spelling ${l.id}`);
    for (const w of l.words || []) {
      words++;
      need(w, ['word', 'sentence'], `spelling ${l.id} "${w.word}"`);
      if (!w.word) continue;
      const k = w.word.toLowerCase();
      if (seenWords.has(k)) warn(`spelling ${id}: "${w.word}" is in more than one list`);
      seenWords.add(k);
      if (/\s/.test(w.word)) err(`spelling ${l.id}: "${w.word}" has a space`);
      if (w.sentence && !new RegExp(`(?<!\\p{L})${escRe(w.word)}(?!\\p{L})`, 'iu').test(w.sentence)) err(`spelling ${l.id}: the sentence for "${w.word}" does not contain it`);
      if (id === 'fr-g3' && !w.meaning) err(`spelling ${l.id}: "${w.word}" needs an English meaning`);
    }
  }
  spelling[id] = `${lists.length} lists, ${words} words`;
}

// ---------- Grammar: choices need 3 distinct wrong answers; tap answers must appear once in the sentence ----------
const grammar = {};
const gNorm = (w) => w.toLowerCase().replace(/[’‘]/g, "'").replace(/^[^\p{L}\p{N}']+|[^\p{L}\p{N}']+$/gu, '').replace(/^'+|'+$/g, '');
for (const id of ['en-k', 'en-g3', 'fr-g3']) {
  const topics = list('grammar/' + id).flatMap((f) => f.topics || []);
  if (!topics.length) { err(`grammar/${id}: no topics`); continue; }
  dupes(topics, (t) => t.id, 'grammar ' + id);
  let n = 0;
  for (const t of topics) {
    need(t, ['id', 'title', 'lesson', 'questions'], `grammar ${t.id}`);
    (t.questions || []).forEach((q, i) => {
      n++;
      const where = `grammar ${t.id} q${i + 1}`;
      if (q.type === 'tap') {
        need(q, ['q', 'sentence', 'answer', 'why'], where);
        const toks = (q.sentence || '').split(/\s+/).map(gNorm);
        for (const a of q.answer || []) {
          const c = toks.filter((x) => x === gNorm(a)).length;
          if (c !== 1) err(`${where}: tap answer "${a}" appears ${c} times in the sentence`);
        }
      } else {
        need(q, ['q', 'answer', 'wrong', 'why'], where);
        if (Array.isArray(q.wrong) && new Set(q.wrong.concat(q.answer)).size !== 4) err(`${where}: needs 3 different wrong answers`);
      }
    });
  }
  grammar[id] = `${topics.length} topics, ${n} questions`;
}

// ---------- Report ----------
console.log('Content check\n');
console.log(`Spelling: ${Object.entries(spelling).map(([k, v]) => `${k} ${v}`).join('; ')}`);
console.log(`Grammar: ${Object.entries(grammar).map(([k, v]) => `${k} ${v}`).join('; ')}`);
console.log(`CCAT word banks: ${analogies.length} analogies, ${sentences.length} sentences, ${classify.length} classifications`);
console.log('Full tests (10 × 170 questions):');
report.forEach((r) => console.log('  ' + r));
console.log(`IB: ${passages.length} reading passages (${passages.reduce((s, p) => s + (p.questions || []).length, 0)} questions), ${prompts} writing prompts`);
console.log(`Phonics: ${sounds.length} sounds, ${sounds.reduce((s, x) => s + (x.words || []).length, 0)} words${startless.length ? ` (no picture start-words, so the game uses "find the word": ${startless.join(', ')})` : ''}`);
console.log(`Vocabulary: ${Object.entries(vocab).map(([k, v]) => `${k} ${v}`).join(', ')}`);
console.log(`Science: kindergarten ${science.k}; Grade 3 ${science.g3}`);
console.log(`Coding: ${units.length} units, ${levels.length} levels, ${codingOK} solutions replayed in the engine`);
console.log(`Math: ${mathReport.join('; ')}`);
if (warnings.length) console.log(`\n${warnings.length} warning(s):\n  ` + warnings.slice(0, 40).join('\n  '));
if (errors.length) {
  console.log(`\n${errors.length} error(s):\n  ` + errors.slice(0, 60).join('\n  '));
  process.exit(1);
}
console.log('\nAll OK');
