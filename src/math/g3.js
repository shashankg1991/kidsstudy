// Grade 3 math (Ontario Mathematics curriculum, 2020): question generators for the 'g3' track,
// plus fact() for timed fact sprints. Level 1 = Grade 2 review, 2 = Grade 3, 3 = stretch.
// Every question: { key, prompt, options (4 HTML strings), answer (0-3), explain, speak }.
import * as U from '../core/util.js';

const MINUS = '−';
const NAMES = ['Maya', 'Liam', 'Aisha', 'Noah', 'Mei', 'Arjun', 'Chloe', 'Mateo', 'Zoe', 'Ethan', 'Priya', 'Owen',
  'Fatima', 'Lucas', 'Hana', 'Jacob', 'Nia', 'Ravi', 'Sofia', 'Kai'];
const names2 = () => {
  const a = U.pick(NAMES);
  return [a, U.pick(NAMES.filter((n) => n !== a))];
};
const P = (t) => `<p class="q-text">${t}</p>`;
const EQ = (t) => `<div class="equation">${t}</div>`;
const CENTER = (t) => `<div style="text-align:center;margin:8px 0">${t}</div>`;
// Canadian style: a space between groups of three digits from 10 000 up.
const nf = (n) => (n >= 10000 ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : String(n));
const sum = (a) => a.reduce((s, v) => s + v, 0);
const plain = (h) => h.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const steps = (list) => `<ol class="steps">${list.map((s) => `<li>${s}</li>`).join('')}</ol>`;
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const PLACE = ['ones', 'tens', 'hundreds', 'thousands', 'ten thousands'];
const ONE = ['one', 'ten', 'hundred', 'thousand', 'ten thousand'];

// Builds the question object. Numeric answers get near-miss top-ups if too few distractors survive.
function build(o) {
  const min = o.min === undefined ? 0 : o.min;
  const fmt = o.fmt || ((v) => (typeof v === 'number' ? nf(v) : String(v)));
  let pool;
  if (typeof o.ans === 'number') {
    pool = [];
    for (const v of o.ds) {
      if (Number.isInteger(v) && v >= min && v !== o.ans && pool.indexOf(v) < 0 && (!o.ok || o.ok(v))) pool.push(v);
    }
    const step = o.step || 1;
    for (let k = 1; pool.length < 3; k++) {
      for (const v of [o.ans + k * step, o.ans - k * step]) {
        if (v >= min && pool.indexOf(v) < 0 && pool.length < 3) pool.push(v);
      }
    }
  } else pool = o.ds.filter((v) => v !== o.ans);
  const render = o.render || ((v) => U.esc(fmt(v)));
  const r = U.options(o.ans, pool, render, (v) => render(v));
  return { key: o.key, prompt: o.prompt, options: r.options, answer: r.answer, explain: o.explain, speak: o.speak };
}

// =====================================================================
// 1. Add and subtract within 1000
// =====================================================================
function noCarryAdd(a, b) {
  let r = 0, p = 1;
  while (a || b) {
    r += (((a % 10) + (b % 10)) % 10) * p;
    a = Math.floor(a / 10); b = Math.floor(b / 10); p *= 10;
  }
  return r;
}
function smallFromLarge(a, b) {
  let r = 0, p = 1;
  while (a || b) {
    r += Math.abs((a % 10) - (b % 10)) * p;
    a = Math.floor(a / 10); b = Math.floor(b / 10); p *= 10;
  }
  return r;
}
function addWork(a, b) {
  const out = [];
  let x = a, y = b, c = 0, i = 0;
  while (x || y) {
    const dx = x % 10, dy = y % 10, s = dx + dy + c;
    out.push(`${cap(PLACE[i])}: ${dx} + ${dy}${c ? ' + 1' : ''} = ${s}${s >= 10 ? `. Write ${s % 10} and regroup 1 ${ONE[i + 1]}` : ''}.`);
    c = s >= 10 ? 1 : 0;
    x = Math.floor(x / 10); y = Math.floor(y / 10); i++;
  }
  return out;
}
function subWork(a, b) {
  const out = [];
  if (a % 10 < b % 10) out.push(`Ones: ${a % 10} is less than ${b % 10}, so regroup 1 ten as 10 ones.`);
  else if (Math.floor(a / 10) % 10 < Math.floor(b / 10) % 10) out.push(`Tens: ${Math.floor(a / 10) % 10} tens is less than ${Math.floor(b / 10) % 10} tens, so regroup 1 hundred as 10 tens.`);
  return out;
}

function addsubQ(level) {
  const types = level === 1 ? ['add', 'sub', 'missing', 'word'] : ['add', 'sub', 'mental', 'missing', 'word'];
  const t = U.pick(types);
  const ok = (v) => v < 1100;
  let a, b, ans, ds, eq, explain, speak, prompt, key;
  if (t === 'add' || (t === 'word' && U.random() < 0.5)) {
    if (level === 1) { do { a = U.randInt(12, 79); b = U.randInt(11, 59); } while (a + b > 99); }
    else if (level === 2) { do { a = U.randInt(100, 799); b = U.randInt(15, 399); } while (a + b > 999 || (a % 10) + (b % 10) < 10); }
    else {
      do { a = U.randInt(150, 899); b = U.randInt(100, 799); }
      while (a + b > 999 || (a % 10) + (b % 10) < 10 || (Math.floor(a / 10) % 10) + (Math.floor(b / 10) % 10) + 1 < 10);
    }
    ans = a + b;
    ds = [noCarryAdd(a, b), ans + 10, ans - 10, ans + 1, ans - 1, Math.abs(a - b)].concat(level > 1 ? [ans + 100, ans - 100] : []);
    explain = steps(addWork(a, b).concat([`So ${a} + ${b} = <b>${ans}</b>.`]));
    if (t === 'add') {
      eq = `${a} + ${b} = ?`;
      prompt = P('Add.') + EQ(eq);
      speak = `What is ${a} plus ${b}?`;
      key = `as|add|${a}|${b}`;
    } else {
      const [n] = names2();
      const ctx = U.rand(3);
      const text = [
        `${n} collected ${a} bottle caps for an art project, then found ${b} more. How many bottle caps does ${n} have now?`,
        `A library had ${a} books. It got ${b} new books. How many books does the library have now?`,
        `On Saturday, ${a} people went skating at the rink. On Sunday, ${b} people went. How many people went skating in all?`,
      ][ctx];
      prompt = P(text);
      speak = text;
      key = `as|wadd|${ctx}|${a}|${b}`;
    }
    return build({ key, prompt, ans, ds, explain, speak, ok });
  }
  if (t === 'sub' || t === 'word') {
    if (level === 1) { a = U.randInt(30, 99); b = U.randInt(11, a - 5); }
    else if (level === 2) { do { a = U.randInt(200, 999); b = U.randInt(100, a - 20); } while (a % 10 >= b % 10); }
    else {
      do { a = U.randInt(3, 9) * 100 + U.pick([0, 0, U.randInt(1, 8)]); b = U.randInt(101, a - 11); } while (a % 10 >= b % 10);
    }
    ans = a - b;
    ds = [smallFromLarge(a, b), ans + 10, ans - 10, ans + 1, ans - 1, a + b].concat(level > 1 ? [ans + 100] : []);
    explain = steps(subWork(a, b).concat([`${a} ${MINUS} ${b} = <b>${ans}</b>.`, `Check by adding: ${ans} + ${b} = ${a}. ✔`]));
    if (t === 'sub') {
      eq = `${a} ${MINUS} ${b} = ?`;
      prompt = P('Subtract.') + EQ(eq);
      speak = `What is ${a} minus ${b}?`;
      key = `as|sub|${a}|${b}`;
    } else {
      const [n] = names2();
      const ctx = U.rand(3);
      const text = [
        `A school has ${a} students. ${b} students are on a field trip. How many students are still at school?`,
        `${n} needs ${a} points to win a game and has ${b} points so far. How many more points does ${n} need?`,
        `A farm stand had ${a} apples and sold ${b} of them. How many apples are left?`,
      ][ctx];
      prompt = P(text);
      speak = text;
      key = `as|wsub|${ctx}|${a}|${b}`;
    }
    return build({ key, prompt, ans, ds, explain, speak, ok });
  }
  if (t === 'missing') {
    let T, form;
    if (level === 1) { a = U.randInt(2, 10); ans = U.randInt(2, 10); T = a + ans; form = U.pick([0, 1]); }
    else if (level === 2) { T = U.pick([50, 100, 100, 200]); a = U.randInt(5, T / 5) * 5 - U.pick([0, 0, 2, 3]); if (a >= T) a = T - 15; ans = T - a; form = U.pick([0, 1]); }
    else { T = U.randInt(4, 10) * 100; a = U.randInt(105, T - 60); ans = T - a; form = U.pick([0, 1, 2]); }
    if (form === 2) {
      eq = `${T} ${MINUS} ? = ${a}`;
      ds = [T + a, a, ans + 10, ans - 10, ans + 1, ans - 1];
      explain = `What do you take away from ${T} to leave ${a}? Count up from ${a} to ${T}: ${T} ${MINUS} ${a} = <b>${ans}</b>. Check: ${T} ${MINUS} ${ans} = ${a}. ✔`;
      speak = `${T} minus what number equals ${a}?`;
    } else {
      eq = form === 0 ? `${a} + ? = ${T}` : `? + ${a} = ${T}`;
      ds = [T + a, a, T, ans + 10, ans - 10, ans + 1, ans - 1];
      explain = `Count up from ${a} to ${T}, or subtract: ${T} ${MINUS} ${a} = <b>${ans}</b>. Check: ${a} + ${ans} = ${T}. ✔`;
      speak = form === 0 ? `${a} plus what number equals ${T}?` : `What number plus ${a} equals ${T}?`;
    }
    return build({ key: `as|miss|${eq}`, prompt: P('What number goes in the <b>?</b>') + EQ(eq), ans, ds, explain, speak, min: 1, ok });
  }
  // mental math: compensate with a number close to a hundred
  const H = U.randInt(level === 2 ? 1 : 2, level === 2 ? 4 : 7), d = U.pick([1, 1, 2]);
  const near = H * 100 - d;
  if (level === 2 || U.random() < 0.5) {
    b = U.randInt(12, level === 2 ? 95 : 299);
    ans = near + b;
    const X = H * 100 + b;
    const first = U.random() < 0.5;
    eq = first ? `${near} + ${b} = ?` : `${b} + ${near} = ?`;
    explain = steps([`${near} is ${d} less than ${H * 100}. Add the easy way: ${H * 100} + ${b} = ${X}.`, `You added ${d} too many, so take ${d} away: ${X} ${MINUS} ${d} = <b>${ans}</b>.`]);
    ds = [X, X + d, ans + 10, ans - 10, ans + 100];
    speak = first ? `Use mental math. What is ${near} plus ${b}?` : `Use mental math. What is ${b} plus ${near}?`;
  } else {
    a = U.randInt(near + 15, 999);
    ans = a - near;
    const X = a - H * 100;
    eq = `${a} ${MINUS} ${near} = ?`;
    explain = steps([`${near} is ${d} less than ${H * 100}. Subtract the easy way: ${a} ${MINUS} ${H * 100} = ${X}.`, `You took away ${d} too many, so add ${d} back: ${X} + ${d} = <b>${ans}</b>.`]);
    ds = [X, X - d, ans + 10, ans - 10, ans + 100];
    speak = `Use mental math. What is ${a} minus ${near}?`;
  }
  return build({ key: `as|mental|${eq}`, prompt: P('Use <b>mental math</b>. Think of a friendly number!') + EQ(eq), ans, ds, explain, speak, ok });
}

// =====================================================================
// 2. Multiplication
// =====================================================================
const EMOJI = [['🍎', 'apples'], ['⭐', 'stars'], ['🐞', 'ladybugs'], ['🍪', 'cookies'], ['⚽', 'balls'], ['🌸', 'flowers'], ['🐟', 'fish'], ['🧁', 'cupcakes'], ['🍓', 'strawberries'], ['🚗', 'cars']];
function groupsHTML(g, e, em) {
  const grp = `<span style="display:inline-block;border:2px dashed #8aa4c8;border-radius:14px;padding:6px 8px;font-size:22px;line-height:1.35;max-width:130px;text-align:center">${em.repeat(e)}</span>`;
  return `<div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin:8px 0">${grp.repeat(g)}</div>`;
}
function arraySVG(r, c, col) {
  const s = 24, w = c * s + 16, h = r * s + 16;
  let dots = '';
  for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) dots += `<circle class="dot" cx="${8 + j * s + s / 2}" cy="${8 + i * s + s / 2}" r="9" fill="${col}"/>`;
  return CENTER(`<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${r} rows of ${c} dots">${dots}</svg>`);
}
function skipQ(prefix, step, level) {
  const start = step * U.randInt(level === 3 ? 2 : 1, level === 3 ? 6 : 3);
  const seq = U.range(0, 5).map((i) => start + i * step);
  const mi = U.randInt(2, 4);
  const ans = seq[mi];
  const shown = seq.map((v, i) => (i === mi ? '<span class="num q">?</span>' : `<span class="num">${v}</span>`)).join('');
  return build({
    key: `${prefix}|skip|${step}|${start}|${mi}`,
    prompt: P(`Skip count by <b>${step}s</b>. What number is missing?`) + `<div class="series">${shown}</div>`,
    ans,
    ds: [ans + 1, ans - 1, ans + step, ans + 2, ans - 2, ans + 10],
    explain: `Each number is ${step} more than the one before. ${seq[mi - 1]} + ${step} = <b>${ans}</b>.`,
    speak: `Skip count by ${step}s. What number is missing? ${seq.map((v, i) => (i === mi ? 'blank' : v)).join(', ')}`,
  });
}
function mulDs(a, b) {
  const p = a * b;
  return [a + b, p + a, p - a, p + b, p - b, a * (b + 1), (a + 1) * b, p + 1, p - 1, a, b];
}

function timesQ(level) {
  const types = level === 1 ? ['groups', 'groups', 'skip', 'fact'] : level === 2 ? ['array', 'arrayMatch', 'fact', 'fact', 'skip', 'word'] : ['fact', 'fact', 'tens', 'arrayMatch', 'word'];
  const t = U.pick(types);
  const [em, thing] = U.pick(EMOJI);
  if (t === 'groups') {
    const g = U.randInt(2, 5), e = U.randInt(2, 5), ans = g * e;
    return build({
      key: `mul|groups|${g}|${e}|${em}`,
      prompt: P(`There are <b>${g} groups</b> of ${thing}. How many ${thing} are there in all?`) + groupsHTML(g, e, em),
      ans, ds: mulDs(g, e),
      explain: `${g} groups of ${e}: ${Array(g).fill(e).join(' + ')} = <b>${ans}</b>. That is the same as ${g} × ${e} = ${ans}.`,
      speak: `There are ${g} groups with ${e} ${thing} in each group. How many ${thing} are there in all?`,
    });
  }
  if (t === 'skip') return skipQ('mul', level === 1 ? U.pick([2, 5, 10]) : U.pick([3, 4, 25, 5]), level);
  if (t === 'fact') {
    let a, b;
    if (level === 1) { a = U.pick([0, 1, 2, 5, 10]); b = U.randInt(0, 10); }
    else if (level === 2) { a = U.randInt(2, 10); b = U.randInt(1, 10); }
    else { a = U.randInt(3, 12); b = U.randInt(Math.max(2, a > 9 ? 2 : 10), 12); }
    if (U.random() < 0.5) [a, b] = [b, a];
    const ans = a * b;
    let explain;
    if (a === 0 || b === 0) explain = `Any number times 0 is 0. Zero groups (or groups of zero) make <b>0</b>.`;
    else if (a === 1 || b === 1) explain = `Any number times 1 is itself. ${a} × ${b} = <b>${ans}</b>.`;
    else {
      const s = Math.min(a, b), l = Math.max(a, b);
      explain = `${a} × ${b} means ${s} groups of ${l} (or ${l} groups of ${s}). Skip count by ${l}: ${U.range(1, s).map((i) => i * l).join(', ')}. So the answer is <b>${ans}</b>.`;
    }
    return build({ key: `mul|fact|${a}|${b}`, prompt: P('Multiply.') + EQ(`${a} × ${b} = ?`), ans, ds: mulDs(a, b), explain, speak: `What is ${a} times ${b}?` });
  }
  if (t === 'array') {
    const r = U.randInt(2, 6), c = U.randInt(3, 9), ans = r * c;
    return build({
      key: `mul|array|${r}|${c}`,
      prompt: P(`This <b>array</b> has ${r} rows of ${c} dots. How many dots are there?`) + arraySVG(r, c, '#5aa9e6'),
      ans, ds: mulDs(r, c).concat([2 * (r + c)]),
      explain: `An array is equal rows. ${r} rows × ${c} in each row: ${r} × ${c} = <b>${ans}</b>.`,
      speak: `This array has ${r} rows of ${c} dots. How many dots are there?`,
    });
  }
  if (t === 'arrayMatch') {
    const r = U.randInt(2, level === 2 ? 5 : 7), c = U.randInt(r + 1, 9), p = r * c;
    const correct = `${r} × ${c} = ${p}`;
    const ds = [`${r} + ${c} = ${r + c}`, `${r} × ${c - 1} = ${r * (c - 1)}`, `${r + 1} × ${c} = ${(r + 1) * c}`, `${r - 1} × ${c} = ${(r - 1) * c}`, `${c} + ${c} = ${2 * c}`];
    return build({
      key: `mul|amatch|${r}|${c}`,
      prompt: P('Which multiplication sentence matches this array?') + arraySVG(r, c, '#f08a5d'),
      ans: correct, ds,
      explain: `Count the rows (${r}) and the dots in each row (${c}). ${r} rows of ${c} is <b>${correct}</b>.`,
      speak: `Look at the array of ${r} rows with ${c} dots in each row. Which multiplication sentence matches it?`,
    });
  }
  if (t === 'tens') {
    const a = U.randInt(2, 9), m = U.pick([10, 100]), b = U.randInt(1, 9);
    const big = m * b;
    const flip = U.random() < 0.5;
    const ans = a * big;
    const eq = flip ? `${big} × ${a} = ?` : `${a} × ${big} = ?`;
    return build({
      key: `mul|tens|${eq}`,
      prompt: P('Use a fact you know. Multiply.') + EQ(eq),
      ans, ds: [a * b, ans * 10, a + big, ans + big, ans - big, ans + m],
      explain: `${a} × ${b} = ${a * b}. So ${a} × ${b} ${m === 10 ? 'tens' : 'hundreds'} = ${a * b} ${m === 10 ? 'tens' : 'hundreds'} = <b>${ans}</b>.`,
      speak: flip ? `What is ${big} times ${a}?` : `What is ${a} times ${big}?`,
    });
  }
  // word
  const g = U.randInt(3, level === 2 ? 9 : 12), e = U.randInt(level === 2 ? 2 : 4, level === 2 ? 10 : 12), ans = g * e;
  const [box, item] = U.pick([['boxes', 'crayons'], ['packs', 'juice boxes'], ['rows', 'chairs'], ['teams', 'players'], ['vans', 'campers'], ['shelves', 'books']]);
  const text = `There are ${g} ${box} with ${e} ${item} in each. How many ${item} are there in all?`;
  return build({ key: `mul|word|${g}|${e}|${box}`, prompt: P(text), ans, ds: mulDs(g, e), explain: `Equal groups means multiply: ${g} × ${e} = <b>${ans}</b>.`, speak: text });
}

// =====================================================================
// 3. Division
// =====================================================================
function divideQ(level) {
  const types = level === 1 ? ['share', 'share', 'fact'] : level === 2 ? ['fact', 'fact', 'group', 'link', 'share'] : ['rem', 'rem', 'fact', 'link', 'group'];
  const t = U.pick(types);
  if (t === 'share') {
    const [em, thing] = U.pick(EMOJI);
    const k = U.randInt(2, level === 1 ? 4 : 5), each = U.randInt(2, level === 1 ? 5 : 6), total = k * each;
    const text = `Share these ${total} ${thing} equally among ${k} friends. How many ${thing} does each friend get?`;
    return build({
      key: `div|share|${total}|${k}|${em}`,
      prompt: P(`Share these <b>${total}</b> ${thing} equally among <b>${k}</b> friends. How many does each friend get?`) +
        `<div style="font-size:22px;text-align:center;letter-spacing:2px;line-height:1.5;max-width:300px;margin:8px auto">${em.repeat(total)}</div>`,
      ans: each, ds: [total - k, each + 1, each - 1, k, total, each + 2], min: 1,
      explain: `Deal them out one at a time to ${k} friends until they are all gone. Each friend gets <b>${each}</b>. ${total} ÷ ${k} = ${each}, because ${k} × ${each} = ${total}.`,
      speak: text,
    });
  }
  if (t === 'fact') {
    let d, q;
    if (level === 1) { d = U.pick([1, 2, 5, 10]); q = U.randInt(1, 10); }
    else if (level === 2) { d = U.randInt(2, 10); q = U.randInt(1, 10); }
    else { d = U.randInt(3, 12); q = U.randInt(d > 9 ? 2 : 10, 12); if (U.random() < 0.5) [d, q] = [q, d]; }
    const p = d * q;
    return build({
      key: `div|fact|${p}|${d}`,
      prompt: P('Divide.') + EQ(`${p} ÷ ${d} = ?`),
      ans: q, ds: [q + 1, q - 1, p - d, d, p + d, q + 2], min: 1,
      explain: `Think multiplication: ${d} × ? = ${p}. Since ${d} × ${q} = ${p}, ${p} ÷ ${d} = <b>${q}</b>.`,
      speak: `What is ${p} divided by ${d}?`,
    });
  }
  if (t === 'group') {
    const k = U.randInt(2, level === 2 ? 6 : 9), n = U.randInt(3, level === 2 ? 8 : 12), total = k * n;
    const ctx = U.rand(3);
    const text = [
      `There are ${total} players. Each team has ${k} players. How many teams can be made?`,
      `A baker puts ${k} muffins in each box. She has ${total} muffins. How many boxes does she fill?`,
      `${total} students line up in rows of ${k}. How many rows are there?`,
    ][ctx];
    return build({
      key: `div|group|${ctx}|${total}|${k}`,
      prompt: P(text), ans: n, ds: [total - k, n + 1, n - 1, k, total + k], min: 1,
      explain: `Make groups of ${k}. How many groups of ${k} are in ${total}? ${total} ÷ ${k} = <b>${n}</b>. Check: ${n} × ${k} = ${total}. ✔`,
      speak: text,
    });
  }
  if (t === 'link') {
    const d = U.randInt(3, level === 2 ? 9 : 12), q = U.randInt(3, level === 2 ? 9 : 12), p = d * q;
    const correct = `${d} × ${q} = ${p}`;
    const ds = [`${d} × ${q + 1} = ${d * (q + 1)}`, `${d} × ${q - 1} = ${d * (q - 1)}`, `${p} + ${d} = ${p + d}`, `${p} ${MINUS} ${d} = ${p - d}`];
    if (q !== d) ds.push(`${q} × ${q} = ${q * q}`);
    return build({
      key: `div|link|${p}|${d}`,
      prompt: P(`Which multiplication fact helps you solve <b>${p} ÷ ${d}</b>?`),
      ans: correct, ds,
      explain: `Division undoes multiplication. ${p} ÷ ${d} asks "${d} times what makes ${p}?" <b>${correct}</b>, so ${p} ÷ ${d} = ${q}.`,
      speak: `Which multiplication fact helps you solve ${p} divided by ${d}?`,
    });
  }
  // remainders, said in words
  const k = U.randInt(3, 8), q = U.randInt(2, 9), r = U.randInt(1, k - 1), total = k * q + r;
  const share = U.random() < 0.5;
  const [n] = names2();
  const fmt = share ? (v) => `${v[0]} each, ${v[1] === 0 ? 'none' : v[1]} left over` : (v) => `${v[0]} full box${v[0] === 1 ? '' : 'es'}, ${v[1] === 0 ? 'none' : v[1]} left over`;
  const ans = [q, r];
  const cands = [[q + 1, r], [q - 1, r + k], [q, k - r], [r, q], [q, r + 1], [q + 1, 0], [q, 0]];
  const seen = new Set([fmt(ans)]);
  const ds = [];
  for (const c of cands) if (c[0] >= 1 && c[1] >= 0 && !seen.has(fmt(c))) { seen.add(fmt(c)); ds.push(c); }
  const text = share
    ? `${n} shares ${total} stickers equally among ${k} friends. How many stickers does each friend get, and how many are left over?`
    : `${n} packs ${total} cookies into boxes of ${k}. How many boxes are full, and how many cookies are left over?`;
  return build({
    key: `div|rem|${share ? 's' : 'g'}|${total}|${k}`,
    prompt: P(text), ans, ds, fmt,
    explain: steps([`Find the biggest fact that fits: ${k} × ${q} = ${k * q}.`, `${total} ${MINUS} ${k * q} = ${r}. ${r} is less than ${k}, so it can't make another ${share ? 'share' : 'box'}.`, `Answer: <b>${fmt(ans)}</b>.`]),
    speak: text,
  });
}

// =====================================================================
// 4. Place value
// =====================================================================
function termsOf(n) {
  const ds = String(n).split('').map(Number), L = ds.length;
  return ds.map((d, i) => d * Math.pow(10, L - 1 - i)).filter((v) => v > 0);
}
function placeQ(level) {
  const types = level === 1 ? ['digit', 'expanded', 'compare'] : ['digit', 'expanded', 'compare', 'order', 'round', 'round'];
  const t = U.pick(types);
  const lo = level === 1 ? 20 : level === 2 ? 100 : 1000, hi = level === 1 ? 200 : level === 2 ? 999 : 9999;
  if (t === 'digit') {
    let n, pos, d;
    for (;;) {
      n = U.randInt(lo, hi);
      const s = String(n);
      pos = U.randInt(0, s.length - 1);
      d = +s[pos];
      if (d > 0 && s.split('').filter((c) => +c === d).length === 1 && s.length - 1 - pos >= (level === 1 ? 0 : 1)) break;
    }
    const s = String(n), p = s.length - 1 - pos, ans = d * Math.pow(10, p);
    const shown = s.split('').map((c, i) => (i === pos ? `<u style="color:#c0392b">${c}</u>` : c)).join('');
    const ds = [d, d * Math.pow(10, p + 1), p > 0 ? d * Math.pow(10, p - 1) : d * 100, Math.floor(n / Math.pow(10, p)), n];
    return build({
      key: `pv|digit|${n}|${pos}`,
      prompt: P(`What is the <b>value</b> of the underlined digit?`) + EQ(shown),
      ans, ds, min: 1,
      explain: `The ${d} is in the <b>${PLACE[p]}</b> place, so it is worth ${d} ${PLACE[p]} = <b>${nf(ans)}</b>.`,
      speak: `What is the value of the digit ${d} in the number ${n}?`,
    });
  }
  if (t === 'expanded') {
    let n;
    do { n = U.randInt(Math.max(lo, 101), hi); } while (termsOf(n).length < 2);
    const terms = termsOf(n);
    if (U.random() < 0.5) {
      // number to expanded form
      const ds = String(n).split('').map(Number), L = ds.length;
      const opts = [];
      opts.push(ds.filter((d) => d > 0));
      opts.push(terms.map((v, i) => (i === 0 ? v / 10 : v)));
      opts.push(terms.map((v, i) => (i === terms.length - 1 ? v * 10 : v)));
      for (let i = 0; i < L - 1; i++) {
        const sw = ds.slice(); [sw[i], sw[i + 1]] = [sw[i + 1], sw[i]];
        if (sw[0] > 0) opts.push(termsOf(+sw.join('')));
      }
      opts.push(terms.map((v) => (v >= 100 ? v / 10 : v)));
      const str = (a) => a.map(nf).join(' + ');
      const wrong = opts.filter((a) => sum(a) !== n && a.length > 0).map(str);
      return build({
        key: `pv|exp|${n}`,
        prompt: P(`Which shows <b>${nf(n)}</b> in expanded form?`),
        ans: str(terms), ds: wrong,
        explain: `Split ${nf(n)} by place value: ${terms.map((v) => `${nf(v)}`).join(' + ')}. So the answer is <b>${str(terms)}</b>.${terms.length < L ? ' A zero digit adds nothing, so it is left out.' : ''}`,
        speak: `Which shows ${n} in expanded form?`,
      });
    }
    const mixed = U.shuffle(terms);
    const concat = +mixed.map((v) => String(v)[0]).join('');
    return build({
      key: `pv|join|${mixed.join('+')}`,
      prompt: P('What number is this?') + EQ(`${mixed.map(nf).join(' + ')} = ?`),
      ans: n, ds: [concat, n + 10, n - 10, n + 100, n - 1, +terms.map((v) => String(v)[0]).join('')], min: 1,
      explain: `Put each part in its place: ${terms.map((v) => `${nf(v)}`).join(' + ')} = <b>${nf(n)}</b>.`,
      speak: `What number is ${mixed.join(' plus ')}?`,
    });
  }
  if (t === 'compare' || t === 'order') {
    let nums;
    if (level === 1) {
      let a, b;
      do { a = U.randInt(1, 9); b = U.randInt(1, 9); } while (a === b);
      nums = [100 + a * 10 + b, 100 + b * 10 + a, a * 10 + b, b * 10 + a];
    } else {
      const L = level === 2 ? 3 : 4;
      let digs;
      do { digs = U.distinct(U.range(0, 9), L); } while (digs[0] === 0 && digs.filter((d) => d > 0).length < 2);
      const perms = new Set();
      while (perms.size < 4) {
        const p = U.shuffle(digs);
        if (p[0] !== 0) perms.add(+p.join(''));
      }
      nums = [...perms];
    }
    if (t === 'order') {
      const asc = nums.slice().sort((x, y) => x - y);
      const str = (a) => a.map(nf).join(', ');
      const wrong = [asc.slice().reverse(), [asc[1], asc[0], asc[2], asc[3]], [asc[0], asc[1], asc[3], asc[2]], [asc[0], asc[2], asc[1], asc[3]]].map(str);
      return build({
        key: `pv|order|${asc.join(',')}`,
        prompt: P('Which list is in order from <b>least to greatest</b>?'),
        ans: str(asc), ds: wrong,
        explain: `Compare the biggest place first, then the next place. From least to greatest: <b>${str(asc)}</b>.`,
        speak: 'Which list is in order from least to greatest?',
      });
    }
    const most = U.random() < 0.5;
    const ans = most ? Math.max(...nums) : Math.min(...nums);
    return build({
      key: `pv|cmp|${most ? 'g' : 'l'}|${nums.slice().sort().join(',')}`,
      prompt: P(`Which number is the <b>${most ? 'greatest' : 'least'}</b>?`),
      ans, ds: nums.filter((v) => v !== ans),
      explain: `Line the numbers up by place value and compare from the left. ${nums.slice().sort((x, y) => (most ? y - x : x - y)).map(nf).join(most ? ' > ' : ' < ')}. The ${most ? 'greatest' : 'least'} is <b>${nf(ans)}</b>.`,
      speak: `Which number is the ${most ? 'greatest' : 'least'}? ${nums.join(', ')}`,
    });
  }
  // round
  const to = level === 2 ? U.pick([10, 100]) : U.pick([10, 100, 1000]);
  let n;
  do {
    n = U.randInt(lo, hi);
    if (U.random() < 0.25) n = Math.floor(n / to) * to + to / 2;
  } while (n % to === 0 || n < to);
  const down = Math.floor(n / to) * to, up = down + to, ans = n - down >= to / 2 ? up : down;
  const other = to === 10 ? 100 : 10;
  const otherR = Math.round(n / other) * other;
  const dig = Math.floor((n % to) / (to / 10));
  return build({
    key: `pv|round|${n}|${to}`,
    prompt: P(`Round <b>${nf(n)}</b> to the nearest <b>${nf(to)}</b>.`),
    ans, ds: [down === ans ? up : down, otherR, ans + to, Math.max(0, down - to), n - (n % (to / 10))].filter((v) => v > 0 && v !== n), min: 1,
    explain: `${nf(n)} is between ${nf(down)} and ${nf(up)}. Look at the ${PLACE[Math.log10(to) - 1]} digit: it is <b>${dig}</b>. ${dig >= 5 ? '5 or more, so round <b>up</b>' : 'Less than 5, so round <b>down</b>'} to <b>${nf(ans)}</b>.`,
    speak: `Round ${n} to the nearest ${to}.`,
  });
}

// =====================================================================
// 5. Fractions (written as plain "1/4" text everywhere)
// =====================================================================
const SH = '#5aa9e6', UN = '#ffffff', ST = '#2d3a4a';
const FR = (k, n) => `${k}/${n}`;
const DEN = { 2: 'half', 3: 'third', 4: 'fourth', 5: 'fifth', 6: 'sixth', 8: 'eighth', 10: 'tenth', 12: 'twelfth' };
function barSVG(n, shaded, widths, w0) {
  const W = 200, H = 56;
  widths = widths || Array(n).fill(W / n);
  let x = 10, out = '';
  widths.forEach((w, i) => {
    out += `<rect class="pt" x="${+x.toFixed(2)}" y="10" width="${+w.toFixed(2)}" height="${H}" fill="${shaded.has(i) ? SH : UN}" stroke="${ST}" stroke-width="2"/>`;
    x += w;
  });
  const sw = w0 || 220;
  return `<svg width="${sw}" height="${Math.round((76 * sw) / 220)}" viewBox="0 0 220 76" role="img" aria-label="a bar split into ${n} parts">${out}</svg>`;
}
function circleSVG(n, shaded) {
  const c = 65, r = 55;
  let out = '';
  for (let i = 0; i < n; i++) {
    const a0 = ((i * 360) / n - 90) * (Math.PI / 180), a1 = (((i + 1) * 360) / n - 90) * (Math.PI / 180);
    const p = (a) => `${(c + r * Math.cos(a)).toFixed(2)} ${(c + r * Math.sin(a)).toFixed(2)}`;
    out += `<path class="pt" d="M${c} ${c} L${p(a0)} A${r} ${r} 0 0 1 ${p(a1)} Z" fill="${shaded.has(i) ? SH : UN}" stroke="${ST}" stroke-width="2"/>`;
  }
  return `<svg width="130" height="130" viewBox="0 0 130 130" role="img" aria-label="a circle split into ${n} parts">${out}</svg>`;
}
function gridSVG(rows, cols, shaded) {
  const s = 40;
  let out = '';
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    out += `<rect class="pt" x="${10 + j * s}" y="${10 + i * s}" width="${s}" height="${s}" fill="${shaded.has(i * cols + j) ? SH : UN}" stroke="${ST}" stroke-width="2"/>`;
  }
  return `<svg width="${cols * s + 20}" height="${rows * s + 20}" viewBox="0 0 ${cols * s + 20} ${rows * s + 20}" role="img" aria-label="a rectangle split into ${rows * cols} squares">${out}</svg>`;
}
function shapeSVG(n, k) {
  const shaded = new Set(U.distinct(U.range(0, n - 1), k));
  const kinds = ['bar'];
  if ([2, 3, 4, 6, 8].indexOf(n) >= 0) kinds.push('circle');
  if ([4, 6, 8].indexOf(n) >= 0) kinds.push('grid');
  const kind = U.pick(kinds);
  const svg = kind === 'bar' ? barSVG(n, shaded) : kind === 'circle' ? circleSVG(n, shaded) : gridSVG(2, n / 2, shaded);
  return { svg, sig: `${kind}:${[...shaded].sort().join('.')}` };
}
function unequalWidths(n) {
  for (;;) {
    const cuts = U.distinct(U.range(1, 19), n - 1).sort((a, b) => a - b).map((c) => c * 10);
    const pts = [0].concat(cuts, [200]);
    const w = pts.slice(1).map((p, i) => p - pts[i]);
    if (Math.max(...w) - Math.min(...w) >= 25) return w;
  }
}
const firstK = (k) => new Set(U.range(0, k - 1));
function fracDs(k, n) {
  const c = [[n - k, n], [k, n - k], [n, k], [k, n + 1], [k + 1, n], [k, n - 1], [1, n + k], [k, n + 2], [k + 1, n + 1]];
  return c.filter(([a, b]) => a > 0 && b > 1 && a * n !== k * b).map(([a, b]) => FR(a, b));
}

function fractionsQ(level) {
  const types = level === 1 ? ['shape', 'shape', 'equal', 'name'] : level === 2 ? ['shape', 'shape', 'set', 'ofNum', 'equal'] : ['shape', 'compare', 'compare', 'ofNum', 'show', 'set'];
  const t = U.pick(types);
  if (t === 'shape') {
    const n = level === 1 ? U.pick([2, 3, 4]) : level === 2 ? U.randInt(2, 8) : U.pick([3, 4, 5, 6, 8, 10]);
    const k = level === 1 ? U.pick([1, 1, U.randInt(1, n - 1)]) : U.randInt(1, n - 1);
    const s = shapeSVG(n, k);
    const notS = level === 3 && U.random() < 0.4;
    const a = notS ? n - k : k;
    return build({
      key: `fr|shape|${n}|${s.sig}|${notS ? 'u' : 's'}`,
      prompt: P(`What fraction of the shape is <b>${notS ? 'NOT shaded' : 'shaded'}</b>?`) + CENTER(s.svg),
      ans: FR(a, n), ds: fracDs(a, n),
      explain: `The shape has <b>${n}</b> equal parts (the bottom number). <b>${a}</b> of them ${notS ? 'are not shaded' : 'are shaded'} (the top number). So the fraction is <b>${FR(a, n)}</b>.`,
      speak: `The shape is split into ${n} equal parts and ${k} are shaded. What fraction of the shape is ${notS ? 'not shaded' : 'shaded'}?`,
    });
  }
  if (t === 'equal') {
    const n = level === 1 ? U.pick([2, 3, 4]) : U.randInt(3, 6);
    const correct = barSVG(n, firstK(1), null, 150);
    const wrong = [];
    while (wrong.length < 3) {
      const s = barSVG(n, firstK(1), unequalWidths(n), 150);
      if (wrong.indexOf(s) < 0) wrong.push(s);
    }
    return build({
      key: `fr|equal|${n}|${U.rand(1e6)}`,
      prompt: P(`Which bar is cut into <b>${n} equal parts</b> (${DEN[n] === 'half' ? 'halves' : DEN[n] + 's'})?`),
      ans: correct, ds: wrong, render: (v) => v,
      explain: `Fractions need <b>equal</b> parts: every part must be the same size. Only one bar has all ${n} parts the same width.`,
      speak: `Which bar is cut into ${n} equal parts?`,
    });
  }
  if (t === 'name') {
    const n = U.pick([2, 3, 4, 6, 8]);
    const thing = U.pick(['pizza', 'pie', 'sandwich', 'chocolate bar', 'pancake']);
    const nm = (d) => `one ${DEN[d]}`;
    return build({
      key: `fr|name|${n}|${thing}`,
      prompt: P(`A ${thing} is cut into <b>${n} equal parts</b>. What is each part called?`) + CENTER(n === 3 || n === 5 ? barSVG(n, firstK(1), null, 180) : circleSVG(n, firstK(1))),
      ans: nm(n), ds: [2, 3, 4, 5, 6, 8].filter((d) => d !== n).map(nm).concat([`one ${n === 2 ? 'two' : n}`]),
      explain: `${n} equal parts are called ${DEN[n] === 'half' ? 'halves' : DEN[n] + 's'}. Each part is <b>${nm(n)}</b>, written ${FR(1, n)}.`,
      speak: `A ${thing} is cut into ${n} equal parts. What is each part called?`,
    });
  }
  if (t === 'set') {
    const [on, off, things, colour] = U.pick([['🍎', '🍏', 'apples', 'red'], ['🔵', '⚪', 'circles', 'blue'], ['🐶', '🐱', 'pets', 'dogs'], ['🟥', '🟨', 'squares', 'red'], ['🌷', '🌼', 'flowers', 'pink']]);
    const n = U.randInt(3, level === 2 ? 8 : 10), k = U.randInt(1, n - 1);
    const items = U.shuffle(Array(k).fill(on).concat(Array(n - k).fill(off)));
    const q = colour === 'dogs' ? `What fraction of the ${things} are <b>dogs</b>?` : `What fraction of the ${things} are <b>${colour}</b>?`;
    return build({
      key: `fr|set|${things}|${items.join('')}`,
      prompt: P(q) + `<div style="font-size:30px;text-align:center;letter-spacing:4px;margin:8px 0">${items.join('')}</div>`,
      ans: FR(k, n), ds: fracDs(k, n),
      explain: `There are <b>${n}</b> ${things} in the set (the bottom number). <b>${k}</b> of them are ${colour} (the top number). So <b>${FR(k, n)}</b> are ${colour}.`,
      speak: `There are ${n} ${things}. ${k} are ${colour}. ${plain(q)}`,
    });
  }
  if (t === 'ofNum') {
    const n = level === 2 ? U.pick([2, 3, 4, 5]) : U.pick([3, 4, 5, 6, 8]);
    const k = level === 2 ? 1 : U.randInt(1, n - 1);
    const per = U.randInt(2, level === 2 ? 6 : 9), total = n * per, ans = k * per;
    const [nm] = names2();
    const text = `${nm} has ${total} marbles. ${FR(k, n)} of them are green. How many marbles are green?`;
    return build({
      key: `fr|of|${k}|${n}|${total}`,
      prompt: P(text), ans, ds: [per, total - ans, n, total + n, total - n, ans + per, k * n], min: 1,
      explain: steps([`Split ${total} into ${n} equal groups: ${total} ÷ ${n} = ${per}.`, k === 1 ? `${FR(1, n)} is one group: <b>${ans}</b>.` : `${FR(k, n)} is ${k} groups: ${k} × ${per} = <b>${ans}</b>.`]),
      speak: `${nm} has ${total} marbles. ${k} out of ${n} equal parts of them are green. How many marbles are green?`,
    });
  }
  if (t === 'compare') {
    const dens = U.distinct([2, 3, 4, 5, 6, 8, 10, 12], 4);
    const big = U.random() < 0.5;
    const ans = big ? Math.min(...dens) : Math.max(...dens);
    return build({
      key: `fr|cmp|${big ? 'b' : 's'}|${dens.slice().sort((a, b) => a - b).join(',')}`,
      prompt: P(`Which fraction is the <b>${big ? 'largest' : 'smallest'}</b>?`),
      ans: FR(1, ans), ds: dens.filter((d) => d !== ans).map((d) => FR(1, d)),
      explain: `When the top numbers are all 1, the whole is cut into <b>more pieces</b> when the bottom number is bigger, so each piece is <b>smaller</b>. ${big ? `Fewest pieces: ${FR(1, ans)} is the largest.` : `Most pieces: ${FR(1, ans)} is the smallest.`} The answer is <b>${FR(1, ans)}</b>.`,
      speak: `Which fraction is the ${big ? 'largest' : 'smallest'}? ${dens.map((d) => `1 over ${d}`).join(', ')}`,
    });
  }
  // show: which picture shows 1/n?
  const n = U.randInt(2, 6);
  const correct = barSVG(n, firstK(1), null, 150);
  const ds = [barSVG(n, firstK(1), unequalWidths(n), 150), barSVG(n + 1, firstK(1), null, 150), n > 2 ? barSVG(n, firstK(2), null, 150) : barSVG(n, firstK(1), unequalWidths(n), 150), barSVG(n - 1 > 1 ? n - 1 : n + 2, firstK(1), null, 150)];
  return build({
    key: `fr|show|${n}|${U.rand(1e6)}`,
    prompt: P(`Which picture shows <b>${FR(1, n)}</b> shaded?`),
    ans: correct, ds, render: (v) => v,
    explain: `${FR(1, n)} means <b>1</b> part shaded out of <b>${n} equal</b> parts. Check that the parts are the same size and count them.`,
    speak: `Which picture shows one ${DEN[n]} shaded?`,
  });
}

// =====================================================================
// 6. Canadian money (no pennies)
// =====================================================================
const COIN = {
  5: ['5¢', 'nickel', '#c9cdd3'], 10: ['10¢', 'dime', '#dde1e6'], 25: ['25¢', 'quarter', '#bfc4ca'],
  100: ['$1', 'loonie', '#e2b84a'], 200: ['$2', 'toonie', '#e2b84a'],
  500: ['$5', 'bill', '#6d9be0'], 1000: ['$10', 'bill', '#a27bd0'], 2000: ['$20', 'bill', '#69b67a'],
};
function chip(v) {
  const [lab, nm, bg] = COIN[v];
  if (v >= 500) {
    return `<span data-v="${v}" style="display:inline-flex;flex-direction:column;align-items:center;justify-content:center;width:82px;height:44px;border-radius:6px;background:${bg};border:2px solid #34495e;color:#fff;font-weight:700;font-size:17px;margin:4px;line-height:1.05">${lab}<small style="font-size:10px;font-weight:600">bill</small></span>`;
  }
  const back = v === 200 ? `radial-gradient(circle,#e2b84a 46%,#c9cdd3 48%)` : bg;
  const size = v === 5 ? 54 : v === 10 ? 48 : v === 25 ? 58 : 62;
  return `<span data-v="${v}" style="display:inline-flex;flex-direction:column;align-items:center;justify-content:center;width:${size}px;height:${size}px;border-radius:50%;background:${back};border:3px solid #8a7f6a;color:#222;font-weight:700;font-size:14px;margin:4px;line-height:1.05;vertical-align:middle">${lab}<small style="font-size:9px;font-weight:600">${nm}</small></span>`;
}
const chips = (list) => `<div style="display:flex;flex-wrap:wrap;justify-content:center;align-items:center;margin:8px 0">${list.map(chip).join('')}</div>`;
const dollars = (c) => `$${Math.floor(c / 100)}.${String(c % 100).padStart(2, '0')}`;
const fm = (c, cents) => (cents ? `${c}¢` : dollars(c));
const bill = (c) => `$${c / 100}`;

function moneyQ(level) {
  const types = level === 1 ? ['count', 'count', 'coin', 'change', 'most'] : level === 2 ? ['count', 'count', 'change', 'most', 'make'] : ['count', 'change', 'change', 'most', 'two'];
  const t = U.pick(types);
  const cents = level === 1;
  const F = (c) => fm(c, cents);
  if (t === 'count') {
    const kinds = level === 1 ? [5, 10, 25] : level === 2 ? [5, 10, 25, 100, 200] : [5, 10, 25, 100, 200, 500, 1000, 2000];
    let list, total;
    do {
      const n = U.randInt(level === 1 ? 3 : 4, level === 1 ? 6 : level === 2 ? 8 : 9);
      list = U.range(1, n).map(() => U.pick(kinds));
      total = sum(list);
    } while (total > (level === 1 ? 100 : level === 2 ? 1000 : 5000) || (level === 3 && !list.some((v) => v >= 500)));
    const sorted = list.slice().sort((a, b) => b - a);
    const shown = level === 1 ? sorted : U.shuffle(list);
    const vals = [...new Set(list)];
    const quarters = list.filter((v) => v === 25).length;
    const ds = vals.map((v) => total - v).concat(vals.map((v) => total + v), quarters ? [total - 5 * quarters] : [], [total + 10, total - 10], level > 1 ? [total + 100, total - 100] : []);
    let run = 0;
    const runs = sorted.map((v) => F((run += v)));
    return build({
      key: `mon|count|${sorted.join(',')}|${shown.join(',')}`,
      prompt: P('How much money is this altogether?') + chips(shown),
      ans: total, ds: ds.filter((v) => v > 0 && v % 5 === 0), fmt: F, step: 5, min: 5,
      explain: `Sort from biggest to smallest, then count on: ${runs.join(' → ')}. Total: <b>${F(total)}</b>.`,
      speak: `How much money is this altogether? ${shown.map((v) => COIN[v][1] === 'bill' ? `a ${bill(v)} bill` : `a ${COIN[v][1]}`).join(', ')}.`,
    });
  }
  if (t === 'coin') {
    const v = U.pick([5, 10, 25, 100, 200]);
    const ask = U.random() < 0.5;
    const nm = (x) => COIN[x][1];
    const val = (x) => (x >= 100 ? `$${x / 100}` : `${x}¢`);
    const others = [5, 10, 25, 100, 200].filter((x) => x !== v);
    if (ask) {
      return build({
        key: `mon|coin|name|${v}`,
        prompt: P(`Which coin is worth <b>${val(v)}</b>?`) + chips([v]).replace(/<small[^>]*>[^<]*<\/small>/, ''),
        ans: nm(v), ds: others.map(nm),
        explain: `A nickel is 5¢, a dime is 10¢, a quarter is 25¢, a loonie is $1 and a toonie is $2. So it's the <b>${nm(v)}</b>.`,
        speak: `Which coin is worth ${v >= 100 ? `${v / 100} dollar${v > 100 ? 's' : ''}` : `${v} cents`}?`,
      });
    }
    return build({
      key: `mon|coin|val|${v}`,
      prompt: P(`How much is a <b>${nm(v)}</b> worth?`),
      ans: val(v), ds: others.map(val),
      explain: `A nickel is 5¢, a dime is 10¢, a quarter is 25¢, a loonie is $1 and a toonie is $2. A ${nm(v)} is worth <b>${val(v)}</b>.`,
      speak: `How much is a ${nm(v)} worth?`,
    });
  }
  const ITEMS = ['🧃 juice box', '🍌 banana', '✏️ pencil', '📒 notebook', '🍪 cookie', '🧸 teddy bear', '🎈 balloon', '🍦 ice cream cone', '🧦 socks', '🎨 paint set', '⚽ soccer ball', '📚 book'];
  if (t === 'change' || t === 'two') {
    let paid, price, items, text, extra = '';
    if (level === 1) { paid = 100; price = U.randInt(2, 19) * 5; }
    else if (level === 2) { paid = 500; price = U.randInt(21, 99) * 5; }
    else { paid = U.pick([1000, 2000]); price = U.randInt(paid === 1000 ? 61 : 121, paid / 5 - 1) * 5; }
    const [nm] = names2();
    if (t === 'two') {
      const p1 = U.randInt(Math.ceil(price * 0.3 / 5), Math.floor(price * 0.7 / 5)) * 5;
      items = U.distinct(ITEMS, 2);
      extra = `${p1}|${price - p1}`;
      text = `${nm} buys a ${items[0].slice(items[0].indexOf(' ') + 1)} for ${F(p1)} and a ${items[1].slice(items[1].indexOf(' ') + 1)} for ${F(price - p1)}, and pays with a ${bill(paid)} bill. How much change does ${nm} get?`;
    } else {
      items = [U.pick(ITEMS)];
      text = `A ${items[0].slice(items[0].indexOf(' ') + 1)} costs ${F(price)}. ${nm} pays with ${paid === 100 ? 'a loonie ($1)' : `a ${bill(paid)} bill`}. How much change does ${nm} get?`;
    }
    const ans = paid - price;
    const nextD = Math.ceil(price / 100) * 100;
    const work = [];
    if (t === 'two') work.push(`First add the prices: ${F(+extra.split('|')[0])} + ${F(+extra.split('|')[1])} = ${F(price)}.`);
    if (nextD > price && nextD < paid) work.push(`Count up from ${F(price)} to ${F(nextD)}: that's ${F(nextD - price)}.`, `Then from ${F(nextD)} to ${F(paid)}: that's ${F(paid - nextD)}.`, `${F(nextD - price)} + ${F(paid - nextD)} = <b>${F(ans)}</b>.`);
    else work.push(`Count up from ${F(price)} to ${F(paid)}: that's <b>${F(ans)}</b>.`);
    return build({
      key: `mon|${t}|${paid}|${price}|${extra}|${items.join('/')}`,
      prompt: P(text) + CENTER(`<span style="font-size:34px">${items.map((i) => i.split(' ')[0]).join(' ')}</span>`),
      ans, ds: [ans + 10, ans - 10, ans + 5, ans - 5, ans + 100, ans - 100, price, smallFromLarge(paid, price)].filter((v) => v > 0 && v % 5 === 0 && v < paid),
      fmt: F, step: 5, min: 5,
      explain: steps(work),
      speak: text,
    });
  }
  if (t === 'make') {
    const [coin, dol] = U.pick([[25, U.randInt(1, 5)], [10, U.randInt(1, 3)], [5, U.randInt(1, 2)], [25, U.randInt(2, 4)]]);
    const ans = (dol * 100) / coin;
    return build({
      key: `mon|make|${coin}|${dol}`,
      prompt: P(`How many <b>${COIN[coin][1]}s</b> make <b>$${dol}</b>?`) + chips([coin]),
      ans, ds: [dol * 4, dol * 10, dol * 20, dol, ans + 1, ans - 1, ans + dol, coin].filter((v) => v !== ans), min: 1,
      explain: `${100 / coin} ${COIN[coin][1]}s make $1 (${U.range(1, 100 / coin).map((i) => i * coin).slice(-3).join(', ')}…). For $${dol}: ${dol} × ${100 / coin} = <b>${ans}</b>.`,
      speak: `How many ${COIN[coin][1]}s make ${dol} dollar${dol > 1 ? 's' : ''}?`,
    });
  }
  // most / least expensive
  const items = U.distinct(ITEMS, 4);
  const base = level === 1 ? U.randInt(4, 15) * 5 : level === 2 ? U.randInt(20, 80) * 5 : U.randInt(200, 380) * 5;
  const prices = new Set();
  while (prices.size < 4) {
    const v = level === 3 ? base + U.pick([0, 45, 50, 450, 500, 55, 5, 95, 900]) - U.pick([0, 0, 50, 5]) : base + U.randInt(level === 1 ? 2 : 3, level === 1 ? 6 : 18) * 5 * U.pick([1, -1]) + U.pick([0, 0, 5]);
    if (v > 0) prices.add(v);
  }
  const ps = [...prices];
  const most = U.random() < 0.6;
  const target = most ? Math.max(...ps) : Math.min(...ps);
  const lab = (i) => `${items[i]}: ${F(ps[i])}`;
  const idx = ps.indexOf(target);
  return build({
    key: `mon|most|${most ? 'm' : 'l'}|${items.map((it, i) => it + ps[i]).sort().join(',')}`,
    prompt: P(`Which costs the <b>${most ? 'most' : 'least'}</b>?`),
    ans: lab(idx), ds: [0, 1, 2, 3].filter((i) => i !== idx).map(lab),
    explain: `Compare the dollars first, then the cents. ${ps.slice().sort((a, b) => (most ? b - a : a - b)).map(F).join(most ? ' > ' : ' < ')}. The answer is <b>${lab(idx)}</b>.`,
    speak: `Which costs the ${most ? 'most' : 'least'}? ${items.map((it, i) => `${it.slice(it.indexOf(' ') + 1)} ${F(ps[i])}`).join(', ')}`,
  });
}

// =====================================================================
// 7. Time
// =====================================================================
const tm = (h, m) => `${h}:${String(m).padStart(2, '0')}`;
const nh = (x) => ((((x - 1) % 12) + 12) % 12) + 1;
const fromMin = (t) => { t = ((t % 720) + 720) % 720; return tm(Math.floor(t / 60) || 12, t % 60); };
const dur = (d) => { const h = Math.floor(d / 60), m = d % 60; return [h ? `${h} hour${h > 1 ? 's' : ''}` : '', m ? `${m} minutes` : ''].filter(Boolean).join(' '); };
function clockSVG(h, m) {
  let s = `<circle cx="90" cy="90" r="84" fill="#fffdf6" stroke="#2d3a4a" stroke-width="4"/>`;
  for (let i = 0; i < 60; i++) {
    const a = (i * 6 * Math.PI) / 180, r1 = i % 5 ? 77 : 71;
    s += `<line x1="${(90 + r1 * Math.sin(a)).toFixed(1)}" y1="${(90 - r1 * Math.cos(a)).toFixed(1)}" x2="${(90 + 81 * Math.sin(a)).toFixed(1)}" y2="${(90 - 81 * Math.cos(a)).toFixed(1)}" stroke="#2d3a4a" stroke-width="${i % 5 ? 1 : 2.5}"/>`;
  }
  for (let n = 1; n <= 12; n++) {
    const a = (n * 30 * Math.PI) / 180;
    s += `<text x="${(90 + 60 * Math.sin(a)).toFixed(1)}" y="${(90 - 60 * Math.cos(a) + 6).toFixed(1)}" font-size="17" font-weight="700" text-anchor="middle" fill="#2d3a4a" font-family="sans-serif">${n}</text>`;
  }
  const ha = ((h % 12) + m / 60) * 30, ma = m * 6;
  s += `<line class="hh" x1="90" y1="90" x2="90" y2="48" stroke="#2d3a4a" stroke-width="7" stroke-linecap="round" transform="rotate(${ha} 90 90)"/>`;
  s += `<line class="mh" x1="90" y1="90" x2="90" y2="20" stroke="#2b7bd6" stroke-width="4" stroke-linecap="round" transform="rotate(${ma} 90 90)"/>`;
  s += `<circle cx="90" cy="90" r="5" fill="#2d3a4a"/>`;
  return CENTER(`<svg width="180" height="180" viewBox="0 0 180 180" role="img" aria-label="an analog clock">${s}</svg>`);
}
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MDAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

function timeQ(level) {
  const types = level === 1 ? ['clock', 'clock', 'clock', 'fact'] : level === 2 ? ['clock', 'clock', 'elapsed', 'fact'] : ['clock', 'clock', 'elapsed', 'howlong', 'fact'];
  const t = U.pick(types);
  if (t === 'clock') {
    const h = U.randInt(1, 12);
    const m = level === 1 ? U.pick([0, 30]) : level === 2 ? U.randInt(0, 11) * 5 : U.randInt(0, 59);
    const ans = tm(h, m);
    const near = Math.round(m / 5) % 12;
    const ds = [tm(nh(h + 1), m), tm(nh(h - 1), m), tm(h, m % 5 === 0 ? m / 5 || 12 : near || 12), tm(near === 0 ? 12 : near, (h * 5) % 60), tm(h, (m + 5) % 60), tm(h, (m + 55) % 60)];
    if (level === 3) ds.push(tm(h, (m + 1) % 60), tm(h, (m + 59) % 60), tm(h, (m + 10) % 60));
    if (level === 1) ds.push(tm(h, m === 0 ? 30 : 0));
    const hourTxt = m === 0 ? `points right at the <b>${h}</b>` : `is just past the <b>${h}</b>${m >= 30 ? ` (on the way to ${nh(h + 1)})` : ''}`;
    const five = Math.floor(m / 5), extra = m % 5;
    const minTxt = m === 0 ? 'points to the <b>12</b>, which means 0 minutes (o\'clock)'
      : extra === 0 ? `points to the <b>${five}</b>: count by 5s, ${U.range(1, five).map((i) => i * 5).slice(-3).join(', ')} → ${m} minutes`
        : `is ${extra} little mark${extra > 1 ? 's' : ''} past the ${five || 12}: ${five * 5} + ${extra} = ${m} minutes`;
    return build({
      key: `tm|clock|${h}|${m}`,
      prompt: P('What time does the clock show?') + clockSVG(h, m),
      ans, ds,
      explain: steps([`The short <b>hour</b> hand ${hourTxt}, so the hour is ${h}.`, `The long <b>minute</b> hand ${minTxt}.`, `The time is <b>${ans}</b>.`]),
      speak: 'What time does the clock show?',
    });
  }
  if (t === 'elapsed') {
    const start = U.randInt(12, 143) * 5;
    const d = level === 2 ? U.randInt(2, 11) * 5 : U.randInt(3, 22) * 5;
    const end = start + d;
    const act = U.pick(['Soccer practice', 'The movie', 'Swimming lessons', 'The school concert', 'Piano class', 'The hockey game']);
    const text = `${act} starts at ${fromMin(start)} and lasts ${dur(d)}. What time does it end?`;
    const sm = start % 60;
    const forgot = Math.floor(start / 60) * 60 + ((sm + (d % 60)) % 60) + Math.floor(d / 60) * 60;
    const toNext = 60 - sm;
    const work = d >= toNext && sm !== 0
      ? [`From ${fromMin(start)}, ${toNext} minutes gets you to ${fromMin(start + toNext)}.`, `${d} ${MINUS} ${toNext} = ${d - toNext} minutes more: ${fromMin(start + toNext)} + ${d - toNext} min = <b>${fromMin(end)}</b>.`]
      : [`${fromMin(start)} + ${dur(d)} = <b>${fromMin(end)}</b>.`];
    return build({
      key: `tm|el|${start}|${d}|${act}`,
      prompt: P(text) + clockSVG(nh(Math.floor(start / 60)), sm),
      ans: fromMin(end), ds: [forgot, end + 60, end - 60, end + 10, end - 10, end + 5, end - 5].filter((v) => v !== end && v > start).map(fromMin),
      explain: steps(work),
      speak: text,
    });
  }
  if (t === 'howlong') {
    const start = U.randInt(12, 143) * 5, d = U.randInt(4, 22) * 5, end = start + d;
    const act = U.pick(['The art class', 'The bus ride', 'The field trip', 'Recess']);
    const text = `${act} starts at ${fromMin(start)} and ends at ${fromMin(end)}. How long is it?`;
    const num = (x) => { const s = fromMin(x).replace(':', ''); return +s; };
    const naive = num(end) - num(start);
    const ds = [d + 5, d - 5, d + 10, d - 10, d + 60, naive > 0 && naive !== d ? naive : d + 15].filter((v) => v > 0 && v !== d);
    const sm = start % 60, toNext = 60 - sm;
    return build({
      key: `tm|hl|${start}|${d}|${act}`,
      prompt: P(text),
      ans: d, ds, fmt: dur, step: 5, min: 5,
      explain: steps(sm !== 0 && d > toNext
        ? [`Count up from ${fromMin(start)} to ${fromMin(start + toNext)}: ${toNext} minutes.`, `Then to ${fromMin(end)}: ${d - toNext} minutes more.`, `${toNext} + ${d - toNext} = ${d} minutes = <b>${dur(d)}</b>.`]
        : [`Count up from ${fromMin(start)} to ${fromMin(end)}: <b>${dur(d)}</b>.`]),
      speak: text,
    });
  }
  // calendar and time facts
  const kinds = level === 1 ? ['num', 'num', 'dayAfter'] : level === 2 ? ['num', 'monthDays', 'dayAfter', 'monthAfter'] : ['num', 'monthDays', 'monthAfter', 'dayAfter'];
  const k = U.pick(kinds);
  if (k === 'num') {
    const bank = level === 1
      ? [['How many days are in a week?', 7, [5, 10, 12, 6, 30]], ['How many months are in a year?', 12, [10, 7, 24, 52, 365]], ['How many minutes are in an hour?', 60, [100, 30, 12, 24]], ['How many hours are in a day?', 24, [12, 60, 7, 10]]]
      : level === 2
        ? [['How many days are in 2 weeks?', 14, [7, 12, 21, 10]], ['How many minutes are in half an hour?', 30, [50, 60, 15, 20]], ['How many seconds are in a minute?', 60, [100, 30, 12, 24]], ['How many days are in a year (not a leap year)?', 365, [366, 300, 52, 360]], ['How many weeks are in a year?', 52, [12, 48, 365, 50]]]
        : [['How many days are in 3 weeks?', 21, [14, 18, 28, 30]], ['How many hours are in 2 days?', 48, [24, 36, 14, 60]], ['How many months are in 2 years?', 24, [12, 20, 48, 104]], ['How many minutes are in 2 hours?', 120, [100, 60, 200, 24]], ['How many minutes are in a quarter of an hour?', 15, [25, 30, 4, 45]]];
    const [q, ans, ds] = U.pick(bank);
    return build({ key: `tm|num|${q}`, prompt: P(q), ans, ds, explain: `The answer is <b>${ans}</b>. (1 week = 7 days, 1 year = 12 months = 52 weeks, 1 day = 24 hours, 1 hour = 60 minutes, 1 minute = 60 seconds.)`, speak: q, min: 1 });
  }
  if (k === 'dayAfter') {
    const i = U.rand(7), n = level === 1 ? 1 : U.pick([1, 2, 3]), before = level > 1 && U.random() < 0.4;
    const ans = DAYS[(i + (before ? 7 - n : n)) % 7];
    const q = n === 1 ? `What day comes ${before ? 'before' : 'after'} <b>${DAYS[i]}</b>?` : `What day is it <b>${n} days ${before ? 'before' : 'after'}</b> ${DAYS[i]}?`;
    return build({
      key: `tm|day|${i}|${n}|${before}`,
      prompt: P(q), ans, ds: [DAYS[(i + 6) % 7], DAYS[(i + 1) % 7], DAYS[(i + 2) % 7], DAYS[(i + 5) % 7], DAYS[i], DAYS[(i + 3) % 7]],
      explain: `Say the days in order: ${DAYS.join(', ')}. Counting ${n} ${before ? 'back' : 'on'} from ${DAYS[i]} gives <b>${ans}</b>.`,
      speak: plain(q),
    });
  }
  if (k === 'monthAfter') {
    const i = U.rand(12), n = level === 2 ? 1 : U.pick([2, 3, 4]);
    const ans = MONTHS[(i + n) % 12];
    const q = n === 1 ? `Which month comes after <b>${MONTHS[i]}</b>?` : `Which month is <b>${n} months after</b> ${MONTHS[i]}?`;
    return build({
      key: `tm|mon|${i}|${n}`,
      prompt: P(q), ans, ds: [MONTHS[(i + 11) % 12], MONTHS[(i + n + 1) % 12], MONTHS[(i + n + 11) % 12], MONTHS[i], MONTHS[(i + n + 2) % 12]],
      explain: `Count on ${n} month${n > 1 ? 's' : ''} from ${MONTHS[i]}: ${U.range(1, n).map((j) => MONTHS[(i + j) % 12]).join(', ')}. The answer is <b>${ans}</b>.`,
      speak: plain(q),
    });
  }
  const i = U.rand(12);
  const q = i === 1 ? 'How many days does <b>February</b> have (when it is not a leap year)?' : `How many days are in <b>${MONTHS[i]}</b>?`;
  return build({
    key: `tm|md|${i}`,
    prompt: P(q), ans: MDAYS[i], ds: [30, 31, 28, 29, 7, 12],
    explain: `Use your knuckles! Months on a knuckle have 31 days; months in a dip have 30 (February has 28, or 29 in a leap year). ${MONTHS[i]} has <b>${MDAYS[i]}</b> days.`,
    speak: plain(q), min: 1,
  });
}

// =====================================================================
// 8. Measurement
// =====================================================================
const LBL = (x, y, txt, anchor) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="13" font-weight="700" text-anchor="${anchor || 'middle'}" fill="#2d3a4a" font-family="sans-serif">${txt}</text>`;
function rectPerimSVG(L, W, u, all) {
  const s = Math.min(150 / L, 90 / W), w = L * s, h = W * s, x0 = 55, y0 = 26;
  let out = `<rect x="${x0}" y="${y0}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="#e8f3fc" stroke="#2d3a4a" stroke-width="3"/>`;
  out += LBL(x0 + w / 2, y0 - 8, `${L} ${u}`) + LBL(x0 - 6, y0 + h / 2 + 5, `${W} ${u}`, 'end');
  if (all) out += LBL(x0 + w / 2, y0 + h + 18, `${L} ${u}`) + LBL(x0 + w + 6, y0 + h / 2 + 5, `${W} ${u}`, 'start');
  return CENTER(`<svg width="260" height="${Math.ceil(y0 + h + 30)}" viewBox="0 0 260 ${Math.ceil(y0 + h + 30)}" role="img" aria-label="a rectangle with labelled sides">${out}</svg>`);
}
function polyPerimSVG(pts, labels, u) {
  const cx = sum(pts.map((p) => p[0])) / pts.length, cy = sum(pts.map((p) => p[1])) / pts.length;
  let out = `<polygon points="${pts.map((p) => p.join(',')).join(' ')}" fill="#fdf0e1" stroke="#2d3a4a" stroke-width="3"/>`;
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
    const dx = mx - cx, dy = my - cy, d = Math.hypot(dx, dy) || 1;
    out += LBL(mx + (dx / d) * 18, my + (dy / d) * 16 + 5, `${labels[i]} ${u}`);
  });
  return CENTER(`<svg width="260" height="200" viewBox="0 0 260 200" role="img" aria-label="a shape with labelled sides">${out}</svg>`);
}
const AREA_ON = '#f5b942';
function areaGridSVG(cells, cols, rows) {
  const s = 24;
  let out = '';
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const on = cells.has(i * cols + j);
    out += `<rect x="${6 + j * s}" y="${6 + i * s}" width="${s}" height="${s}" fill="${on ? AREA_ON : '#ffffff'}" stroke="${on ? '#8a6414' : '#b8c4d4'}" stroke-width="${on ? 1.5 : 1}"/>`;
  }
  return CENTER(`<svg width="${cols * s + 12}" height="${rows * s + 12}" viewBox="0 0 ${cols * s + 12} ${rows * s + 12}" role="img" aria-label="a shape on a grid">${out}</svg>`);
}
function cellPerim(cells, cols, rows) {
  let p = 0;
  for (const c of cells) {
    const i = Math.floor(c / cols), j = c % cols;
    [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]].forEach(([a, b]) => { if (a < 0 || b < 0 || a >= rows || b >= cols || !cells.has(a * cols + b)) p++; });
  }
  return p;
}
const LEN_OBJ = [['a crayon', 9, 'cm'], ['a pencil', 15, 'cm'], ['a paper clip', 3, 'cm'], ['a book', 25, 'cm'], ['an eraser', 5, 'cm'], ['a door (how tall)', 2, 'm'], ['a school bus', 12, 'm'], ['a swimming pool', 25, 'm'], ['a classroom', 9, 'm'], ['a hockey rink', 60, 'm'], ['a canoe', 5, 'm'], ['a spoon', 15, 'cm']];
const MASS_OBJ = [['an apple', 200, 'g'], ['a watermelon', 5, 'kg'], ['a pencil', 5, 'g'], ['a bag of potatoes', 10, 'kg'], ['a dog', 20, 'kg'], ['a slice of bread', 30, 'g'], ['a bicycle', 12, 'kg'], ['a letter', 20, 'g'], ['a strawberry', 15, 'g'], ['a backpack full of books', 6, 'kg']];
const CAP_OBJ = [['a juice box', 200, 'mL'], ['a bathtub', 150, 'L'], ['a teaspoon', 5, 'mL'], ['a pail', 10, 'L'], ['a water bottle', 500, 'mL'], ['a fish tank', 40, 'L'], ['a mug', 300, 'mL'], ['a kitchen sink', 20, 'L'], ['a soup bowl', 250, 'mL'], ['a wading pool', 200, 'L']];

function measureQ(level) {
  const types = level === 1 ? ['unit', 'perim', 'area', 'area'] : level === 2 ? ['unit', 'perim', 'perim', 'area', 'convert'] : ['perim', 'perim', 'area', 'convert', 'longest', 'unit'];
  const t = U.pick(types);
  if (t === 'unit') {
    const kind = level === 1 ? 'len' : U.pick(['len', 'mass', 'cap']);
    const [obj, n, u] = U.pick(kind === 'len' ? LEN_OBJ : kind === 'mass' ? MASS_OBJ : CAP_OBJ);
    const set = kind === 'len' ? ['cm', 'm', 'km', 'kg'] : kind === 'mass' ? ['g', 'kg', 'mL', 'L'] : ['mL', 'L', 'g', 'kg'];
    const what = kind === 'len' ? (obj.indexOf('tall') >= 0 ? 'tall' : 'long') : kind === 'mass' ? 'heavy' : 'much water does it hold';
    const name = obj.replace(' (how tall)', '');
    const q = kind === 'len' ? `About how ${what} is ${name}? About ${n} ___.` : kind === 'mass' ? `What is the mass of ${name}? About ${n} ___.` : `How much can ${name} hold? About ${n} ___.`;
    const hint = { cm: 'Centimetres are for small things (your finger is about 1 cm wide).', m: 'Metres are for bigger things (a big step is about 1 m).', g: 'Grams are for light things (a paper clip is about 1 g).', kg: 'Kilograms are for heavier things (a litre of milk is about 1 kg).', mL: 'Millilitres are for small amounts (a few drops is about 1 mL).', L: 'Litres are for bigger amounts (a big milk carton holds about 1 L).' }[u];
    return build({
      key: `ms|unit|${kind}|${obj}`,
      prompt: P(q.replace('___', '<b>___</b>')), ans: u, ds: set.filter((x) => x !== u),
      explain: `${hint} So it's about ${n} <b>${u}</b>.`,
      speak: q.replace('___', 'blank') + ' Which unit fits best?',
    });
  }
  if (t === 'perim') {
    const u = U.pick(['cm', 'm']);
    const shape = level === 3 ? U.pick(['tri', 'reg', 'L', 'rect']) : 'rect';
    if (shape === 'rect') {
      const L = U.randInt(3, level === 1 ? 9 : 15);
      let W; do { W = U.randInt(2, level === 1 ? 8 : 12); } while (W === L);
      const all = level === 1;
      const ans = 2 * (L + W);
      return build({
        key: `ms|prect|${L}|${W}|${u}|${all}`,
        prompt: P(`What is the <b>perimeter</b> of this rectangle?`) + rectPerimSVG(L, W, u, all),
        ans, ds: [L * W, L + W, ans + 2, ans - 2, 2 * L + W, L + 2 * W], fmt: (v) => `${v} ${u}`,
        explain: `Perimeter is the distance all the way around. ${all ? '' : 'Opposite sides of a rectangle are equal, so the sides are '}${L} + ${W} + ${L} + ${W} = <b>${ans} ${u}</b>.`,
        speak: `A rectangle is ${L} ${u === 'cm' ? 'centimetres' : 'metres'} long and ${W} ${u === 'cm' ? 'centimetres' : 'metres'} wide. What is its perimeter?`,
      });
    }
    let pts, labels, desc;
    if (shape === 'tri') {
      let a, b, c; do { a = U.randInt(4, 15); b = U.randInt(4, 15); c = U.randInt(4, 15); } while (a + b <= c || a + c <= b || b + c <= a);
      pts = [[40, 160], [220, 160], [U.randInt(90, 170), 35]]; labels = [a, b, c]; desc = 'triangle';
    } else if (shape === 'reg') {
      const n = U.pick([5, 6]), sd = U.randInt(3, 12);
      pts = U.range(0, n - 1).map((i) => { const a = ((i * 360) / n - 90) * (Math.PI / 180); return [+(130 + 68 * Math.cos(a)).toFixed(1), +(102 + 68 * Math.sin(a)).toFixed(1)]; });
      labels = Array(n).fill(sd); desc = n === 5 ? 'pentagon' : 'hexagon';
    } else {
      const W = U.randInt(5, 10), H = U.randInt(4, 8), a = U.randInt(2, W - 2), b = U.randInt(2, H - 2);
      const s = Math.min(150 / W, 120 / H), x0 = 55, y0 = 30;
      const raw = [[0, 0], [W, 0], [W, H - b], [W - a, H - b], [W - a, H], [0, H]];
      pts = raw.map(([x, y]) => [+(x0 + x * s).toFixed(1), +(y0 + y * s).toFixed(1)]);
      labels = [W, H - b, a, b, W - a, H]; desc = 'shape';
    }
    const ans = sum(labels);
    return build({
      key: `ms|ppoly|${desc}|${labels.join(',')}|${u}`,
      prompt: P(`What is the <b>perimeter</b> of this ${desc}?`) + polyPerimSVG(pts, labels, u),
      ans, ds: [ans - labels[0], ans + labels[1], ans + 2, ans - 2, ans + 10, labels.length * labels[0] + 1], fmt: (v) => `${v} ${u}`,
      explain: `Add every side: ${labels.join(' + ')} = <b>${ans} ${u}</b>.`,
      speak: `The ${desc} has sides of ${labels.join(', ')} ${u === 'cm' ? 'centimetres' : 'metres'}. What is its perimeter?`,
    });
  }
  if (t === 'area') {
    const cols = 8, rows = 6, cells = new Set();
    let w, h, irregular = level === 3 || (level === 2 && U.random() < 0.4);
    w = U.randInt(2, level === 1 ? 5 : 6); h = U.randInt(2, level === 1 ? 4 : 3);
    const x = U.randInt(0, cols - w), y = U.randInt(0, rows - h - (irregular ? 2 : 0));
    for (let i = 0; i < h; i++) for (let j = 0; j < w; j++) cells.add((y + i) * cols + x + j);
    if (irregular) {
      const w2 = U.randInt(1, Math.max(1, w - 1)), h2 = U.randInt(1, 2);
      for (let i = 0; i < h2; i++) for (let j = 0; j < w2; j++) cells.add((y + h + i) * cols + x + j);
    }
    const ans = cells.size, per = cellPerim(cells, cols, rows);
    const sig = [...cells].sort((a, b) => a - b).join('.');
    return build({
      key: `ms|area|${sig}`,
      prompt: P('Each small square is <b>1 square unit</b>. What is the <b>area</b> of the coloured shape?') + areaGridSVG(cells, cols, rows),
      ans, ds: [per, ans + 1, ans - 1, ans + 2, w + h, ans + w], min: 1, fmt: (v) => `${v} square units`,
      explain: irregular
        ? `Count the coloured squares, or split the shape into rectangles: ${w} × ${h} = ${w * h} and ${ans - w * h} more. Total: <b>${ans} square units</b>.`
        : `The coloured rectangle has ${h} rows of ${w} squares: ${h} × ${w} = <b>${ans} square units</b>.`,
      speak: 'Each small square is 1 square unit. What is the area of the coloured shape?',
    });
  }
  if (t === 'convert') {
    const kind = level === 2 ? 'mcm' : U.pick(['mcm', 'kgg', 'lml']);
    const [big, small, f] = kind === 'mcm' ? ['m', 'cm', 100] : kind === 'kgg' ? ['kg', 'g', 1000] : ['L', 'mL', 1000];
    const n = U.randInt(2, 9), rev = U.random() < 0.4;
    const ans = rev ? n : n * f;
    const q = rev ? `${n * f} ${small} = ? ${big}` : `${n} ${big} = ? ${small}`;
    return build({
      key: `ms|conv|${q}`,
      prompt: P('Fill in the missing number.') + EQ(q),
      ans, ds: rev ? [n * 10, n * 100, n * f, n + 1, (n * f) / 10] : [n * 10, n * (f === 100 ? 1000 : 100), n + f, n * f * 10], min: 1,
      explain: `1 ${big} = ${f} ${small}. ${rev ? `${n * f} ÷ ${f} = <b>${n}</b> ${big}.` : `${n} × ${f} = <b>${nf(ans)}</b> ${small}.`}`,
      speak: rev ? `${n * f} ${small === 'cm' ? 'centimetres' : small === 'g' ? 'grams' : 'millilitres'} equals how many ${big === 'm' ? 'metres' : big === 'kg' ? 'kilograms' : 'litres'}?` : `${n} ${big === 'm' ? 'metres' : big === 'kg' ? 'kilograms' : 'litres'} equals how many ${small === 'cm' ? 'centimetres' : small === 'g' ? 'grams' : 'millilitres'}?`,
    });
  }
  // longest
  const m = U.randInt(1, 3);
  const vals = new Set([m * 100]);
  while (vals.size < 4) vals.add(m * 100 + U.pick([-1, 1]) * U.randInt(1, 9) * 10 + U.pick([0, 0, 100]));
  const arr = [...vals].filter((v) => v > 0);
  while (arr.length < 4) arr.push(arr[arr.length - 1] + 30);
  const show = (v) => (v % 100 === 0 && v === m * 100 ? `${v / 100} m` : `${v} cm`);
  const longest = U.random() < 0.6;
  const ans = longest ? Math.max(...arr) : Math.min(...arr);
  return build({
    key: `ms|long|${longest}|${arr.slice().sort((a, b) => a - b).join(',')}`,
    prompt: P(`Which length is the <b>${longest ? 'longest' : 'shortest'}</b>?`),
    ans: show(ans), ds: arr.filter((v) => v !== ans).map(show),
    explain: `Change them to the same unit first: 1 m = 100 cm, so ${m} m = ${m * 100} cm. In centimetres: ${arr.slice().sort((a, b) => a - b).join(', ')}. The ${longest ? 'longest' : 'shortest'} is <b>${show(ans)}</b>.`,
    speak: `Which length is the ${longest ? 'longest' : 'shortest'}? ${arr.map(show).join(', ').replace(/ cm/g, ' centimetres').replace(/ m\b/g, ' metres')}`,
  });
}

// =====================================================================
// 9. Patterns and equations
// =====================================================================
const seriesHTML = (shown) => `<div class="series">${shown.map((v) => (v === '?' ? '<span class="num q">?</span>' : `<span class="num">${v}</span>`)).join('')}</div>`;
function ruleText(s, d, op) {
  return `Start at ${s} and ${op === '+' ? `add ${d}` : op === MINUS ? `subtract ${d}` : `multiply by ${d}`} each time.`;
}
function evalSide(a, op, b) {
  return op === '+' ? a + b : op === MINUS ? a - b : op === '×' ? a * b : a / b;
}
function patternsQ(level) {
  const types = level === 1 ? ['next', 'next', 'missing'] : level === 2 ? ['next', 'rule', 'missing', 'missing', 'trueEq'] : ['rule', 'missing', 'missing', 'trueEq', 'nth', 'next'];
  const t = U.pick(types);
  if (t === 'next' || t === 'rule' || t === 'nth') {
    const grow = level === 1 ? U.random() < 0.6 : U.random() < 0.65;
    const d = U.randInt(2, level === 1 ? 5 : level === 2 ? 9 : 12);
    const s = grow ? U.randInt(1, 25) : d * U.randInt(6, 10) + U.randInt(0, 9);
    const op = grow ? '+' : MINUS;
    const seq = U.range(0, 5).map((i) => (grow ? s + i * d : s - i * d));
    if (t === 'next') {
      const mi = level === 1 ? 5 : U.pick([5, 5, 3, 4]);
      const ans = seq[mi];
      const shown = seq.slice(0, Math.max(mi + 1, 5)).map((v, i) => (i === mi ? '?' : v));
      const prev = seq[mi - 1];
      return build({
        key: `pt|next|${s}|${op}|${d}|${mi}`,
        prompt: P(`What number goes in the <b>?</b>`) + seriesHTML(shown),
        ans, ds: [prev, ans + 1, ans - 1, grow ? prev - d : prev + d, grow ? ans + d : ans - d, ans + 2],
        explain: `The rule is: <b>${ruleText(s, d, op)}</b> ${prev} ${op} ${d} = <b>${ans}</b>.`,
        speak: `What number is missing? ${shown.map((v) => (v === '?' ? 'blank' : v)).join(', ')}`,
      });
    }
    if (t === 'nth') {
      const n = U.randInt(7, 10);
      const ans = grow ? s + (n - 1) * d : s - (n - 1) * d;
      if (ans < 0) return patternsQ(level);
      const wrong = grow ? [s + n * d, n * d, ans + 1, ans - d] : [s - n * d, ans + 1, ans + d, ans - 1];
      return build({
        key: `pt|nth|${s}|${op}|${d}|${n}`,
        prompt: P(`The pattern rule is: <b>${ruleText(s, d, op)}</b> What is the <b>${n}th</b> number in the pattern?`) + seriesHTML(seq.slice(0, 4).concat(['…'])),
        ans, ds: wrong,
        explain: `The 1st number is ${s}. To reach the ${n}th number you make ${n - 1} jumps of ${d}: ${s} ${op} ${n - 1} × ${d} = ${s} ${op} ${(n - 1) * d} = <b>${ans}</b>.`,
        speak: `The pattern rule is: ${ruleText(s, d, op)} What is the ${n}th number in the pattern?`,
      });
    }
    // rule
    const correct = ruleText(s, d, op);
    const other = op === '+' ? MINUS : '+';
    const ds = [ruleText(s, d + 1, op), ruleText(s + d, d, op), ruleText(s, d, other), d - 1 > 1 ? ruleText(s, d - 1, op) : ruleText(s, d + 2, op)];
    if (d !== s) ds.push(ruleText(d, s, op));
    return build({
      key: `pt|rule|${s}|${op}|${d}`,
      prompt: P('Which rule makes this pattern?') + seriesHTML(seq.slice(0, 5)),
      ans: correct, ds: ds.filter((x) => x !== correct),
      explain: `The first number is ${s}. Each jump is ${op}${d} (${seq[1]} ${op} ${d} = ${seq[2]}). So the rule is: <b>${correct}</b>`,
      speak: `Which rule makes this pattern? ${seq.slice(0, 5).join(', ')}`,
    });
  }
  if (t === 'missing') {
    const ops = level === 1 ? ['+', MINUS] : level === 2 ? ['+', MINUS, '×', '÷'] : ['×', '÷', MINUS, '+', '×'];
    const op = U.pick(ops);
    let a, b, c;
    const big = level === 1 ? 20 : level === 2 ? 100 : 200;
    if (op === '+') { a = U.randInt(2, big / 2); b = U.randInt(2, big / 2); c = a + b; }
    else if (op === MINUS) { a = U.randInt(10, big); b = U.randInt(1, a - 1); c = a - b; }
    else if (op === '×') { a = U.randInt(2, level === 2 ? 10 : 12); b = U.randInt(2, level === 2 ? 10 : 12); c = a * b; }
    else { b = U.randInt(2, level === 2 ? 10 : 12); c = U.randInt(2, level === 2 ? 10 : 12); a = b * c; }
    const pos = U.pick([0, 1]);
    const ans = pos === 0 ? a : b;
    const eq = pos === 0 ? `? ${op} ${b} = ${c}` : `${a} ${op} ? = ${c}`;
    const inv = { '+': MINUS, [MINUS]: '+', '×': '÷', '÷': '×' };
    let work;
    if (pos === 0) work = op === '+' ? `${c} ${MINUS} ${b} = ${a}` : op === MINUS ? `${c} + ${b} = ${a}` : op === '×' ? `${c} ÷ ${b} = ${a}` : `${c} × ${b} = ${a}`;
    else work = op === '+' ? `${c} ${MINUS} ${a} = ${b}` : op === MINUS ? `${a} ${MINUS} ${c} = ${b}` : op === '×' ? `${c} ÷ ${a} = ${b}` : `${a} ÷ ${c} = ${b}`;
    const known = pos === 0 ? b : a;
    return build({
      key: `pt|miss|${eq}`,
      prompt: P('What number makes the equation true?') + EQ(eq),
      ans, ds: [c, c + known, Math.abs(c - known), ans + 1, ans - 1, op === '×' || op === '÷' ? c * known : ans + 10], min: 1,
      explain: `Use the opposite operation (${inv[op]}): ${work}. So ? = <b>${ans}</b>. Check: ${pos === 0 ? `${ans} ${op} ${b}` : `${a} ${op} ${ans}`} = ${c}. ✔`,
      speak: 'What number makes the equation true? ' + eq.replace('?', 'what number').replace('×', 'times').replace('÷', 'divided by').replace(MINUS, 'minus').replace('+', 'plus').replace('=', 'equals'),
    });
  }
  // trueEq
  const kind = level === 2 ? U.pick(['+', '+', MINUS]) : U.pick(['+', '×', '×+', MINUS]);
  let L, R;
  if (kind === '+') { const total = U.randInt(10, 40), a = U.randInt(2, total - 2), c = U.randInt(2, total - 2); L = [a, '+', total - a]; R = [c, '+', total - c]; }
  else if (kind === MINUS) { const diff = U.randInt(3, 20), a = U.randInt(diff + 2, 50), c = U.randInt(diff + 2, 50); L = [a, MINUS, a - diff]; R = [c, MINUS, c - diff]; }
  else if (kind === '×') {
    const pairs = [[2, 6, 3, 4], [2, 8, 4, 4], [3, 8, 4, 6], [2, 9, 3, 6], [2, 10, 4, 5], [3, 4, 2, 6], [2, 12, 3, 8], [4, 9, 6, 6], [3, 10, 5, 6], [2, 18, 4, 9]];
    const p = U.pick(pairs); L = [p[0], '×', p[1]]; R = [p[2], '×', p[3]];
  } else { const a = U.randInt(2, 6), b = U.randInt(2, 9), p = a * b, x = U.randInt(2, p - 2); L = [a, '×', b]; R = [x, '+', p - x]; }
  if (L[0] === R[0] && L[2] === R[2]) R = kind === MINUS ? [R[0] + 1, MINUS, R[2] + 1] : [R[2], R[1], R[0]];
  const str = (l, r) => `${l.join(' ')} = ${r.join(' ')}`;
  const correct = str(L, R);
  const wrong = new Set();
  let guard = 0;
  while (wrong.size < 3 && guard++ < 50) {
    const l = L.slice(), r = R.slice();
    const side = U.pick([l, r]), idx = U.pick([0, 2]);
    side[idx] = side[idx] + U.pick([1, 2, -1]);
    if (side[idx] < 1 || (side[1] === MINUS && side[0] < side[2])) continue;
    if (evalSide(l[0], l[1], l[2]) !== evalSide(r[0], r[1], r[2])) wrong.add(str(l, r));
  }
  return build({
    key: `pt|true|${correct}`,
    prompt: P('Which equation is <b>true</b>? (Both sides must be equal.)'),
    ans: correct, ds: [...wrong],
    explain: `Work out each side. ${L.join(' ')} = ${evalSide(L[0], L[1], L[2])} and ${R.join(' ')} = ${evalSide(R[0], R[1], R[2])}. They match, so <b>${correct}</b> is true.`,
    speak: 'Which equation is true? Both sides must be equal.',
  });
}

// =====================================================================
// 10. Data: bar graphs, pictographs, mode
// =====================================================================
const SURVEYS = [
  ['Favourite fruit', ['Apple', 'Banana', 'Grape', 'Orange', 'Pear'], '🍎'],
  ['Favourite pet', ['Dog', 'Cat', 'Fish', 'Bird', 'Hamster'], '🐾'],
  ['Favourite sport', ['Hockey', 'Soccer', 'Swim', 'Skate', 'Biking'], '⚽'],
  ['Favourite weather', ['Sunny', 'Cloudy', 'Rainy', 'Snowy', 'Windy'], '☀️'],
  ['Favourite colour', ['Red', 'Blue', 'Green', 'Yellow', 'Purple'], '🎨'],
];
const BAR_COLS = ['#5aa9e6', '#f08a5d', '#7bc96f', '#f5b942', '#b388eb'];
function barGraphSVG(title, cats, vals, axisMax, step) {
  const L = 34, top = 30, plotH = 150, W = 260, slot = (W - L - 6) / cats.length, bw = Math.min(34, slot - 10);
  let out = `<text x="${W / 2}" y="16" font-size="14" font-weight="700" text-anchor="middle" fill="#2d3a4a" font-family="sans-serif">${title}</text>`;
  for (let v = 0; v <= axisMax; v += step) {
    const y = top + plotH - (v / axisMax) * plotH;
    out += `<line x1="${L}" y1="${y.toFixed(1)}" x2="${W - 4}" y2="${y.toFixed(1)}" stroke="#dfe5ee" stroke-width="1"/>`;
    out += `<text x="${L - 5}" y="${(y + 4).toFixed(1)}" font-size="10" text-anchor="end" fill="#2d3a4a" font-family="sans-serif">${v}</text>`;
  }
  cats.forEach((c, i) => {
    const h = (vals[i] / axisMax) * plotH, x = L + 6 + i * slot + (slot - bw) / 2;
    out += `<rect class="bar" x="${x.toFixed(1)}" y="${(top + plotH - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(2)}" fill="${BAR_COLS[i]}"/>`;
    out += `<text x="${(x + bw / 2).toFixed(1)}" y="${top + plotH + 15}" font-size="11" text-anchor="middle" fill="#2d3a4a" font-family="sans-serif">${c}</text>`;
  });
  out += `<line x1="${L}" y1="${top}" x2="${L}" y2="${top + plotH}" stroke="#2d3a4a" stroke-width="1.5"/><line x1="${L}" y1="${top + plotH}" x2="${W - 4}" y2="${top + plotH}" stroke="#2d3a4a" stroke-width="1.5"/>`;
  return CENTER(`<svg width="${W}" height="${top + plotH + 24}" viewBox="0 0 ${W} ${top + plotH + 24}" role="img" aria-label="bar graph: ${title}">${out}</svg>`);
}
function pictoHTML(title, cats, vals, key, sym) {
  const rows = cats.map((c, i) => `<tr><td style="padding:4px 10px;font-weight:700;text-align:right">${c}</td><td class="pic" style="padding:4px 8px;font-size:20px;letter-spacing:2px;text-align:left">${`<span>${sym}</span>`.repeat(vals[i] / key)}</td></tr>`).join('');
  return `<div style="display:flex;justify-content:center;margin:8px 0"><table style="border-collapse:collapse;border:2px solid #c9d3e0;border-radius:8px"><caption style="font-weight:700;padding:4px">${title}</caption><tbody>${rows}</tbody></table></div>` +
    `<p style="text-align:center;margin:4px 0"><b>Key:</b> ${sym} = ${key} vote${key > 1 ? 's' : ''}</p>`;
}
function dataQ(level) {
  const t = level === 1 ? U.pick(['bar', 'bar', 'pic']) : level === 2 ? U.pick(['bar', 'pic', 'pic', 'mode']) : U.pick(['bar', 'pic', 'mode']);
  if (t === 'mode') {
    const n = U.randInt(7, 10), m = U.randInt(0, 6), c = U.randInt(3, 4);
    const list = Array(c).fill(m);
    const counts = {};
    while (list.length < n) {
      const v = U.randInt(0, 6);
      if (v === m || (counts[v] || 0) >= c - 1) continue;
      counts[v] = (counts[v] || 0) + 1;
      list.push(v);
    }
    const data = U.shuffle(list);
    const what = U.pick([['pets each child has', 'pets'], ['goals each player scored', 'goals'], ['books each friend read this week', 'books'], ['siblings each student has', 'siblings']]);
    const others = Object.keys(counts).map(Number);
    return build({
      key: `dt|mode|${data.join(',')}|${what[1]}`,
      prompt: P(`The number of ${what[0]}:`) + EQ(data.join(', ')) + P('What is the <b>mode</b>?'),
      ans: m, ds: [Math.max(...data), c, Math.min(...data), others[0], others[others.length - 1], Math.round(sum(data) / n)],
      explain: `The mode is the number that shows up <b>most often</b>. Sorted: ${data.slice().sort((a, b) => a - b).join(', ')}. ${m} appears ${c} times, more than any other number, so the mode is <b>${m}</b>.`,
      speak: `The number of ${what[0]}: ${data.join(', ')}. What is the mode?`,
    });
  }
  const [title, allCats, sym] = U.pick(SURVEYS);
  const nc = U.randInt(4, 5);
  const cats = allCats.slice(0, nc);
  const unit = t === 'pic' ? (level === 1 ? 1 : level === 2 ? 2 : U.pick([2, 5])) : level === 1 ? 1 : level === 2 ? 2 : 5;
  const maxMult = t === 'pic' ? (level === 1 ? 8 : 7) : 10;
  const vals = U.distinct(U.range(1, maxMult), nc).map((v) => v * unit);
  const axisMax = maxMult * unit;
  const graph = t === 'bar' ? barGraphSVG(title, cats, vals, axisMax, unit) : pictoHTML(title, cats, vals, unit, sym === '🐾' ? '😀' : sym);
  const qk = U.pick(level === 1 ? ['read', 'read', 'more', 'most', 'least'] : ['read', 'more', 'more', 'total', 'most', 'least']);
  const i = U.rand(nc);
  let j; do { j = U.rand(nc); } while (j === i);
  const [hi, lo] = vals[i] > vals[j] ? [i, j] : [j, i];
  const g = t === 'bar' ? 'bar graph' : 'pictograph';
  const readHow = t === 'pic' && unit > 1 ? ` Each symbol stands for ${unit}.` : '';
  const valsTxt = (ix) => (t === 'pic' && unit > 1 ? `${vals[ix] / unit} symbols × ${unit} = ${vals[ix]}` : `${vals[ix]}`);
  const key = `dt|${t}|${title}|${vals.join(',')}|${qk}`;
  if (qk === 'read') {
    return build({
      key: `${key}|${i}`,
      prompt: P(`Look at the ${g}. How many students chose <b>${cats[i]}</b>?`) + graph,
      ans: vals[i], ds: [vals[i] / unit, vals[i] + unit, vals[i] - unit, vals[i] + 1, vals[i] - 1, vals[(i + 1) % nc]], min: 1,
      explain: `Find ${cats[i]}.${readHow} ${valsTxt(i)}, so <b>${vals[i]}</b> students chose ${cats[i]}.`,
      speak: `Look at the ${g} about ${title.toLowerCase()}. How many students chose ${cats[i]}?`,
    });
  }
  if (qk === 'more') {
    const ans = vals[hi] - vals[lo];
    return build({
      key: `${key}|${hi}|${lo}`,
      prompt: P(`How many <b>more</b> students chose <b>${cats[hi]}</b> than <b>${cats[lo]}</b>?`) + graph,
      ans, ds: [vals[hi] + vals[lo], vals[hi], vals[lo], ans + unit, ans - unit, ans / unit, ans + 1], min: 1,
      explain: `${cats[hi]}: ${vals[hi]}. ${cats[lo]}: ${vals[lo]}. "How many more" means subtract: ${vals[hi]} ${MINUS} ${vals[lo]} = <b>${ans}</b>.`,
      speak: `Look at the ${g} about ${title.toLowerCase()}. How many more students chose ${cats[hi]} than ${cats[lo]}?`,
    });
  }
  if (qk === 'total') {
    const ans = sum(vals);
    return build({
      key,
      prompt: P(`How many students answered the survey <b>in all</b>?`) + graph,
      ans, ds: [ans + unit, ans - unit, ans / unit, ans - vals[0], ans + 10, ans - 10], min: 1,
      explain: `Add every ${t === 'bar' ? 'bar' : 'row'}: ${vals.join(' + ')} = <b>${ans}</b>.`,
      speak: `Look at the ${g} about ${title.toLowerCase()}. How many students answered the survey in all?`,
    });
  }
  const most = qk === 'most';
  const target = most ? Math.max(...vals) : Math.min(...vals);
  const ti = vals.indexOf(target);
  return build({
    key,
    prompt: P(`Which was chosen the <b>${most ? 'most' : 'least'}</b>?`) + graph,
    ans: cats[ti], ds: cats.filter((c, k) => k !== ti),
    explain: `Look for the ${t === 'bar' ? (most ? 'tallest bar' : 'shortest bar') : (most ? 'longest row' : 'shortest row')}: <b>${cats[ti]}</b> with ${target}.`,
    speak: `Look at the ${g} about ${title.toLowerCase()}. Which was chosen the ${most ? 'most' : 'least'}?`,
  });
}

// =====================================================================
// 11. Geometry and position
// =====================================================================
const reg = (n, r, cx, cy) => U.range(0, n - 1).map((i) => { const a = ((i * 360) / n - 90) * (Math.PI / 180) + (n % 2 ? 0 : Math.PI / n); return [+(cx + r * Math.cos(a)).toFixed(1), +(cy + r * Math.sin(a)).toFixed(1)]; });
const SHAPES = [
  { name: 'square', sides: 4, par: 2, right: 4, sym: 4, pts: [[30, 10], [110, 10], [110, 90], [30, 90]] },
  { name: 'rectangle', sides: 4, par: 2, right: 4, sym: 2, pts: [[10, 25], [130, 25], [130, 85], [10, 85]] },
  { name: 'triangle', sides: 3, par: 0, right: 0, sym: 3, pts: [[70, 8], [122, 96], [18, 96]] },
  { name: 'right triangle', sides: 3, par: 0, right: 1, sym: 0, pts: [[20, 10], [20, 95], [130, 95]] },
  { name: 'rhombus', sides: 4, par: 2, right: 0, sym: 2, pts: [[70, 4], [118, 52], [70, 100], [22, 52]] },
  { name: 'parallelogram', sides: 4, par: 2, right: 0, sym: 0, pts: [[45, 22], [135, 22], [100, 86], [10, 86]] },
  { name: 'trapezoid', sides: 4, par: 1, right: 0, sym: 1, pts: [[45, 22], [95, 22], [130, 86], [10, 86]] },
  { name: 'pentagon', sides: 5, par: 0, right: 0, sym: 5, pts: reg(5, 48, 70, 55) },
  { name: 'hexagon', sides: 6, par: 3, right: 0, sym: 6, pts: reg(6, 48, 70, 52) },
  { name: 'octagon', sides: 8, par: 4, right: 0, sym: 8, pts: reg(8, 48, 70, 52) },
];
const shapeSVG2 = (s) => CENTER(`<svg width="140" height="106" viewBox="0 0 140 106" role="img" aria-label="a 2D shape"><polygon points="${s.pts.map((p) => p.join(',')).join(' ')}" fill="#cfe6f9" stroke="#2d3a4a" stroke-width="3"/></svg>`);
const SOLIDS = [
  { name: 'cube', faces: 6, edges: 12, vertices: 8 },
  { name: 'rectangular prism', faces: 6, edges: 12, vertices: 8 },
  { name: 'triangular prism', faces: 5, edges: 9, vertices: 6 },
  { name: 'square-based pyramid', faces: 5, edges: 8, vertices: 5 },
  { name: 'triangular pyramid', faces: 4, edges: 6, vertices: 4 },
];
const RIDDLES = {
  square: 'I have 4 equal sides and 4 right angles.',
  rectangle: 'I have 4 right angles, but my sides are not all the same length.',
  rhombus: 'I have 4 equal sides, but no right angles.',
  parallelogram: 'I have 2 pairs of parallel sides, no right angles, and my sides are not all the same length.',
  trapezoid: 'I have 4 sides and exactly 1 pair of parallel sides.',
  'right triangle': 'I have 3 sides and one right angle.',
  pentagon: 'I have 5 sides and 5 vertices.',
  hexagon: 'I have 6 sides and 6 vertices, like a honeycomb cell.',
  octagon: 'I have 8 sides, like a stop sign.',
};
// Symmetry: shapes in a 100 x 100 box with one or more true axes and some false lines.
const SYM_SHAPES = [
  { name: 'house', pts: [[20, 92], [80, 92], [80, 45], [50, 12], [20, 45]], good: [[50, 4, 50, 98]], bad: [[4, 55, 96, 55], [8, 8, 92, 92], [35, 4, 35, 98], [92, 8, 8, 92]] },
  { name: 'triangle', pts: [[50, 8], [90, 90], [10, 90]], good: [[50, 2, 50, 98]], bad: [[4, 55, 96, 55], [8, 8, 92, 92], [66, 2, 66, 98], [92, 8, 8, 92]] },
  { name: 'rectangle', pts: [[8, 28], [92, 28], [92, 72], [8, 72]], good: [[50, 18, 50, 82], [2, 50, 98, 50]], bad: [[8, 28, 92, 72], [92, 28, 8, 72], [30, 18, 30, 82], [2, 40, 98, 40]] },
  { name: 'arrow', pts: [[8, 38], [56, 38], [56, 18], [92, 50], [56, 82], [56, 62], [8, 62]], good: [[2, 50, 98, 50]], bad: [[50, 4, 50, 96], [8, 8, 92, 92], [2, 36, 98, 36], [92, 8, 8, 92]] },
  { name: 'kite', pts: [[50, 6], [80, 40], [50, 94], [20, 40]], good: [[50, 2, 50, 98]], bad: [[4, 40, 96, 40], [36, 2, 36, 98], [10, 10, 90, 90], [90, 10, 10, 90]] },
  { name: 'heart', path: 'M50 88 L14 50 A18 18 0 0 1 50 26 A18 18 0 0 1 86 50 Z', good: [[50, 6, 50, 96]], bad: [[4, 50, 96, 50], [62, 6, 62, 96], [10, 10, 90, 90], [90, 10, 10, 90]] },
];
function symSVG(sh, ln) {
  const body = sh.path ? `<path d="${sh.path}" fill="#ffd6a5" stroke="#2d3a4a" stroke-width="2.5"/>` : `<polygon points="${sh.pts.map((p) => p.join(',')).join(' ')}" fill="#ffd6a5" stroke="#2d3a4a" stroke-width="2.5"/>`;
  return `<svg width="110" height="110" viewBox="0 0 100 100" role="img" aria-label="a shape with a dashed line">${body}<line x1="${ln[0]}" y1="${ln[1]}" x2="${ln[2]}" y2="${ln[3]}" stroke="#d62d20" stroke-width="3" stroke-dasharray="7 5"/></svg>`;
}
const PLACES = [['🏠', 'Home'], ['🏫', 'School'], ['🌳', 'Park'], ['🏪', 'Store'], ['📚', 'Library'], ['🏊', 'Pool'], ['🏒', 'Rink'], ['🚒', 'Fire Hall']];
function mapSVG(spots) {
  const s = 38, x0 = 8, y0 = 8, n = 5;
  let out = '';
  for (let i = 0; i <= n; i++) {
    out += `<line x1="${x0}" y1="${y0 + i * s}" x2="${x0 + n * s}" y2="${y0 + i * s}" stroke="#c9d3e0"/><line x1="${x0 + i * s}" y1="${y0}" x2="${x0 + i * s}" y2="${y0 + n * s}" stroke="#c9d3e0"/>`;
  }
  spots.forEach((p) => { out += `<text x="${x0 + p.x * s + s / 2}" y="${y0 + p.y * s + s / 2 + 8}" font-size="22" text-anchor="middle">${p.em}</text>`; });
  const cx = 228, cy = 60;
  out += `<line x1="${cx}" y1="${cy + 26}" x2="${cx}" y2="${cy - 20}" stroke="#2d3a4a" stroke-width="3"/><polygon points="${cx - 7},${cy - 14} ${cx + 7},${cy - 14} ${cx},${cy - 28}" fill="#2d3a4a"/>`;
  out += `<text x="${cx}" y="${cy - 32}" font-size="14" font-weight="700" text-anchor="middle" font-family="sans-serif" fill="#2d3a4a">N</text>`;
  out += `<text x="${cx}" y="${cy + 42}" font-size="12" text-anchor="middle" font-family="sans-serif" fill="#2d3a4a">S</text><text x="${cx - 22}" y="${cy + 8}" font-size="12" text-anchor="middle" font-family="sans-serif" fill="#2d3a4a">W</text><text x="${cx + 22}" y="${cy + 8}" font-size="12" text-anchor="middle" font-family="sans-serif" fill="#2d3a4a">E</text>`;
  const legend = spots.map((p) => `${p.em} ${p.name}`).join(' · ');
  return CENTER(`<svg width="256" height="${n * s + 16}" viewBox="0 0 256 ${n * s + 16}" role="img" aria-label="a grid map">${out}</svg>`) + `<p style="text-align:center;margin:2px 0;font-size:14px">${legend}</p>`;
}
const DIRS = { North: [0, -1], South: [0, 1], East: [1, 0], West: [-1, 0] };
const OPP = { North: 'South', South: 'North', East: 'West', West: 'East' };

function geometryQ(level) {
  const types = level === 1 ? ['count2d', 'name2d', 'compass', 'solidCount'] : level === 2 ? ['prop2d', 'riddle', 'solidCount', 'symLine', 'compass', 'move'] : ['prop2d', 'symCount', 'solidCount', 'solidName', 'symLine', 'move'];
  const t = U.pick(types);
  if (t === 'count2d' || t === 'name2d') {
    const pool = SHAPES.filter((s) => ['square', 'rectangle', 'triangle', 'pentagon', 'hexagon', 'octagon', 'rhombus', 'trapezoid'].indexOf(s.name) >= 0);
    const s = U.pick(pool);
    if (t === 'name2d') {
      const sameSides = pool.filter((x) => x.name !== s.name && x.sides === s.sides).map((x) => x.name);
      const rest = pool.filter((x) => x.name !== s.name && x.sides !== s.sides).map((x) => x.name);
      return build({
        key: `ge|name|${s.name}`, prompt: P('What is the name of this shape?') + shapeSVG2(s),
        ans: s.name, ds: U.shuffle(sameSides).slice(0, 2).concat(U.shuffle(rest)),
        explain: `Count the sides and look at the angles: it has ${s.sides} sides${s.right ? ` and ${s.right} right angles` : ''}. It is a <b>${s.name}</b>.`,
        speak: 'What is the name of this shape?',
      });
    }
    const w = U.pick(['sides', 'vertices']);
    return build({
      key: `ge|count|${s.name}|${w}`, prompt: P(`How many <b>${w}</b> does this ${s.name} have?`) + shapeSVG2(s),
      ans: s.sides, ds: [s.sides + 1, s.sides - 1, s.sides + 2, s.sides * 2], min: 1,
      explain: `${w === 'sides' ? 'Sides are the straight edges.' : 'Vertices are the corners where two sides meet.'} Count them: <b>${s.sides}</b>. (Every 2D shape with straight sides has the same number of sides and vertices.)`,
      speak: `How many ${w} does a ${s.name} have?`,
    });
  }
  if (t === 'prop2d' || t === 'symCount') {
    const s = U.pick(SHAPES);
    const prop = t === 'symCount' ? 'sym' : U.pick(['par', 'right']);
    const q = prop === 'par' ? `How many <b>pairs of parallel sides</b> does this ${s.name} have?` : prop === 'right' ? `How many <b>right angles</b> does this ${s.name} have?` : `How many <b>lines of symmetry</b> does this ${s.name} have?`;
    const ans = s[prop];
    const why = prop === 'par' ? 'Parallel sides go in the same direction and never meet, like train tracks.' : prop === 'right' ? 'A right angle is a square corner, like the corner of a page.' : 'A line of symmetry folds the shape into two matching halves.';
    return build({
      key: `ge|prop|${s.name}|${prop}`, prompt: P(q) + shapeSVG2(s),
      ans, ds: [ans + 1, ans - 1, s.sides, ans + 2, prop === 'par' ? s.sides / 2 : 2, 0],
      explain: `${why} A ${s.name} has <b>${ans}</b>.`,
      speak: plain(q),
    });
  }
  if (t === 'riddle') {
    const names = Object.keys(RIDDLES);
    const n = U.pick(names);
    const s = SHAPES.find((x) => x.name === n);
    const quad = names.filter((x) => x !== n && SHAPES.find((y) => y.name === x).sides === s.sides);
    const others = names.filter((x) => x !== n && quad.indexOf(x) < 0);
    return build({
      key: `ge|riddle|${n}`, prompt: P(`<b>Shape riddle:</b> ${RIDDLES[n]} What am I?`),
      ans: n, ds: U.shuffle(quad).slice(0, 3).concat(U.shuffle(others)),
      explain: `${RIDDLES[n]} That describes a <b>${n}</b>.`,
      speak: `Shape riddle: ${RIDDLES[n]} What am I?`,
    });
  }
  if (t === 'solidCount') {
    const s = U.pick(level === 1 ? SOLIDS.slice(0, 2) : SOLIDS);
    const w = level === 1 ? U.pick(['faces', 'vertices']) : U.pick(['faces', 'edges', 'vertices']);
    const ans = s[w];
    const def = { faces: 'Faces are the flat surfaces.', edges: 'Edges are the lines where two faces meet.', vertices: 'Vertices are the corners where edges meet.' }[w];
    return build({
      key: `ge|solid|${s.name}|${w}`, prompt: P(`How many <b>${w}</b> does a <b>${s.name}</b> have?`),
      ans, ds: [s.faces, s.edges, s.vertices, ans + 1, ans - 1, ans + 2], min: 1,
      explain: `${def} A ${s.name} has ${s.faces} faces, ${s.edges} edges and ${s.vertices} vertices, so the answer is <b>${ans}</b>.`,
      speak: `How many ${w} does a ${s.name} have?`,
    });
  }
  if (t === 'solidName') {
    const bank = [
      ['I have 6 faces, and every face is a square.', 'cube'],
      ['I have 6 rectangle faces, 12 edges and 8 vertices, but my faces are not all squares.', 'rectangular prism'],
      ['I have 2 triangle faces and 3 rectangle faces.', 'triangular prism'],
      ['I have a square base and 4 triangle faces that meet at one vertex.', 'square-based pyramid'],
      ['I have 2 flat circle faces and one curved surface. I can roll.', 'cylinder'],
      ['I have no flat faces, no edges and no vertices. I roll in every direction.', 'sphere'],
      ['I have 1 flat circle face and 1 vertex at my point.', 'cone'],
      ['I have 4 faces, and every face is a triangle.', 'triangular pyramid'],
    ];
    const [txt, ans] = U.pick(bank);
    return build({
      key: `ge|sname|${ans}`, prompt: P(`<b>3D riddle:</b> ${txt} What am I?`),
      ans, ds: bank.map((b) => b[1]).filter((x) => x !== ans),
      explain: `${txt} That is a <b>${ans}</b>.`,
      speak: `3D riddle: ${txt} What am I?`,
    });
  }
  if (t === 'symLine') {
    const sh = U.pick(SYM_SHAPES);
    const g = U.pick(sh.good);
    const bad = U.distinct(sh.bad, 3);
    return build({
      key: `ge|symline|${sh.name}|${g.join(',')}|${bad.map((b) => b.join(',')).sort().join(';')}`,
      prompt: P(`Which dashed line is a <b>line of symmetry</b> for the ${sh.name}?`),
      ans: symSVG(sh, g), ds: bad.map((b) => symSVG(sh, b)), render: (v) => v,
      explain: `A line of symmetry splits a shape into two halves that match exactly when you fold along it. Only one picture folds into matching halves. The other lines make halves of different shapes or sizes.`,
      speak: `Which dashed line is a line of symmetry for the ${sh.name}?`,
    });
  }
  // compass: direction between two places, or follow moves
  const cells = U.shuffle(U.range(0, 24));
  const places = U.distinct(PLACES, 6);
  if (t === 'compass') {
    const a = { x: U.rand(5), y: U.rand(5) };
    const dir = U.pick(Object.keys(DIRS));
    const k = U.randInt(1, 3);
    const b = { x: a.x + DIRS[dir][0] * k, y: a.y + DIRS[dir][1] * k };
    if (b.x < 0 || b.x > 4 || b.y < 0 || b.y > 4) return geometryQ(level);
    const used = new Set([a.y * 5 + a.x, b.y * 5 + b.x]);
    const spots = [{ ...a, em: places[0][0], name: places[0][1] }, { ...b, em: places[1][0], name: places[1][1] }];
    for (const c of cells) { if (spots.length >= 4) break; if (!used.has(c)) { used.add(c); spots.push({ x: c % 5, y: Math.floor(c / 5), em: places[spots.length][0], name: places[spots.length][1] }); } }
    const q = `The ${places[1][0]} ${places[1][1]} is ___ of the ${places[0][0]} ${places[0][1]}.`;
    return build({
      key: `ge|dir|${spots.map((s) => `${s.name}@${s.x},${s.y}`).join(';')}`,
      prompt: P(q.replace('___', '<b>___</b>')) + mapSVG(spots),
      ans: dir, ds: Object.keys(DIRS).filter((d) => d !== dir),
      explain: `North is up on this map, south is down, east is right and west is left. From the ${places[0][1]}, the ${places[1][1]} is ${k} square${k > 1 ? 's' : ''} <b>${dir.toLowerCase()}</b>.`,
      speak: `Look at the map. North is up. The ${places[1][1]} is which direction from the ${places[0][1]}?`,
    });
  }
  // move
  const legs = level === 2 ? 1 : 2;
  for (let tries = 0; tries < 50; tries++) {
    const st = { x: U.rand(5), y: U.rand(5) };
    const d1 = U.pick(Object.keys(DIRS)), n1 = U.randInt(1, 3);
    const d2 = legs === 2 ? U.pick(d1 === 'North' || d1 === 'South' ? ['East', 'West'] : ['North', 'South']) : null, n2 = legs === 2 ? U.randInt(1, 3) : 0;
    const go = (A, B) => ({ x: st.x + DIRS[A][0] * n1 + (B ? DIRS[B][0] * n2 : 0), y: st.y + DIRS[A][1] * n1 + (B ? DIRS[B][1] * n2 : 0) });
    const inG = (p) => p.x >= 0 && p.x <= 4 && p.y >= 0 && p.y <= 4;
    const end = go(d1, d2);
    if (!inG(end)) continue;
    const errs = [go(OPP[d1], d2), d2 ? go(d1, OPP[d2]) : null, d2 ? go(OPP[d1], OPP[d2]) : null, d2 ? { x: st.x + DIRS[d1][0] * n2 + DIRS[d2][0] * n1, y: st.y + DIRS[d1][1] * n2 + DIRS[d2][1] * n1 } : go(d1, null)].filter((p) => p && inG(p));
    const used = new Set([st.y * 5 + st.x, end.y * 5 + end.x]);
    const spots = [{ ...st, em: places[0][0], name: places[0][1] }, { ...end, em: places[1][0], name: places[1][1] }];
    for (const p of errs.concat(cells.map((c) => ({ x: c % 5, y: Math.floor(c / 5) })))) {
      if (spots.length >= 5) break;
      const c = p.y * 5 + p.x;
      if (!used.has(c)) { used.add(c); spots.push({ ...p, em: places[spots.length][0], name: places[spots.length][1] }); }
    }
    const moveTxt = `Start at the ${places[0][0]} ${places[0][1]}. Go ${n1} square${n1 > 1 ? 's' : ''} ${d1.toLowerCase()}${d2 ? `, then ${n2} square${n2 > 1 ? 's' : ''} ${d2.toLowerCase()}` : ''}. Where are you?`;
    const lab = (s) => `${s.em} ${s.name}`;
    return build({
      key: `ge|move|${spots.map((s) => `${s.name}@${s.x},${s.y}`).join(';')}|${d1}${n1}${d2 || ''}${n2}`,
      prompt: P(moveTxt) + mapSVG(spots),
      ans: lab(spots[1]), ds: spots.slice(2).concat([spots[0]]).map(lab),
      explain: `North is up, south is down, east is right, west is left. From the ${places[0][1]}, move ${n1} ${d1.toLowerCase()}${d2 ? ` then ${n2} ${d2.toLowerCase()}` : ''}. You land on the <b>${lab(spots[1])}</b>.`,
      speak: `Look at the map. North is up. ${moveTxt.replace(/[^\x20-\x7E]+ /g, '')}`,
    });
  }
  return geometryQ(level);
}

// =====================================================================
// 12. Coding (Ontario Grade 3 algebra: sequence, repeat, simple if)
// =====================================================================
const VARS = ['total', 'score', 'apples', 'coins', 'steps', 'points', 'stars', 'jumps'];
let nodeId = 0;
const N = (o) => ({ ...o, id: ++nodeId });
function exec(nodes, st) {
  for (const n of nodes) {
    if (st.bad) return;
    if (n.op === 'set') st.v = n.n;
    else if (n.op === 'add') st.v += n.n;
    else if (n.op === 'sub') st.v -= n.n;
    else if (n.op === 'mul') st.v *= n.n;
    else if (n.op === 'repeat') for (let i = 0; i < n.n; i++) exec(n.body, st);
    else if (n.op === 'if') exec((n.cmp === '>' ? st.v > n.n : st.v < n.n) !== !!n.flip ? n.then : n.else || [], st);
    else if (n.op === 'say') st.out.push(st.v);
    if (st.v < 0 || st.v > 9999) st.bad = true;
  }
}
const runProg = (p) => { const st = { v: 0, out: [], bad: false }; exec(p, st); return st.bad || st.out.length !== 1 ? null : st.out[0]; };
function renderProg(nodes, v, ind, blank) {
  ind = ind || '';
  const out = [];
  for (const n of nodes) {
    if (n.op === 'set') out.push(`${ind}set ${v} to ${n.n}`);
    else if (n.op === 'add') out.push(`${ind}add ${n.n} to ${v}`);
    else if (n.op === 'sub') out.push(`${ind}subtract ${n.n} from ${v}`);
    else if (n.op === 'mul') out.push(`${ind}multiply ${v} by ${n.n}`);
    else if (n.op === 'repeat') { out.push(`${ind}repeat ${blank === n.id ? '☐' : n.n} times:`); out.push(...renderProg(n.body, v, ind + '    ', blank)); }
    else if (n.op === 'if') {
      out.push(`${ind}if ${v} is ${n.cmp === '>' ? 'greater than' : 'less than'} ${n.n}:`); out.push(...renderProg(n.then, v, ind + '    ', blank));
      if (n.else) { out.push(`${ind}otherwise:`); out.push(...renderProg(n.else, v, ind + '    ', blank)); }
    } else if (n.op === 'say') out.push(`${ind}say ${v}`);
  }
  return out;
}
function allNodes(nodes, acc) {
  acc = acc || [];
  for (const n of nodes) { acc.push(n); if (n.body) allNodes(n.body, acc); if (n.then) allNodes(n.then, acc); if (n.else) allNodes(n.else, acc); }
  return acc;
}
const clone = (p) => JSON.parse(JSON.stringify(p));
const findId = (p, id) => allNodes(p).find((n) => n.id === id);
// Wrong answers come from running the program with one typical mistake in it.
function mistakes(prog) {
  const outs = [];
  const tryM = (fn) => { const c = clone(prog); fn(c); const r = runProg(c); if (r !== null) outs.push(r); };
  for (const n of allNodes(prog)) {
    if (n.op === 'repeat') { tryM((c) => { findId(c, n.id).n += 1; }); tryM((c) => { findId(c, n.id).n -= 1; }); tryM((c) => { findId(c, n.id).n = 1; }); }
    if (n.op === 'set') tryM((c) => { findId(c, n.id).n = 0; });
    if (n.op === 'add') tryM((c) => { findId(c, n.id).op = 'sub'; });
    if (n.op === 'sub') tryM((c) => { findId(c, n.id).op = 'add'; });
    if (n.op === 'mul') tryM((c) => { findId(c, n.id).op = 'add'; });
    if (n.op === 'if') tryM((c) => { findId(c, n.id).flip = true; });
    if (['add', 'sub', 'mul'].indexOf(n.op) >= 0) tryM((c) => { const x = findId(c, n.id); x.op = 'add'; x.n = 0; });
  }
  return outs;
}
const pre = (lines) => `<pre class="code" style="text-align:left;font-size:16px;line-height:1.5;background:#f4f6fa;border:1px solid #d5dce6;border-radius:8px;padding:10px 16px;display:inline-block;margin:6px auto">${U.esc(lines.join('\n'))}</pre>`;

function codingQ(level) {
  const v = U.pick(VARS);
  const types = level === 1 ? ['seq'] : level === 2 ? ['repeat', 'repeat', 'if', 'seq'] : ['repeat2', 'double', 'ifrep', 'fix', 'if'];
  const t = U.pick(types);
  let prog;
  for (let tries = 0; tries < 100; tries++) {
    if (t === 'seq') {
      const s = U.randInt(2, level === 1 ? 15 : 30);
      const ops = U.range(1, U.randInt(2, 3)).map(() => (U.random() < 0.55 ? N({ op: 'add', n: U.randInt(1, 9) }) : N({ op: 'sub', n: U.randInt(1, 9) })));
      if (level > 1 && U.random() < 0.5) ops.push(N({ op: 'mul', n: 2 }));
      prog = [N({ op: 'set', n: s }), ...ops, N({ op: 'say' })];
    } else if (t === 'repeat' || t === 'fix') {
      prog = [N({ op: 'set', n: U.randInt(0, 10) }), N({ op: 'repeat', n: U.randInt(2, level === 2 ? 5 : 6), body: [N({ op: 'add', n: U.randInt(2, 10) })] }), N({ op: 'say' })];
    } else if (t === 'repeat2') {
      const k = U.randInt(4, 10);
      prog = [N({ op: 'set', n: U.randInt(0, 10) }), N({ op: 'repeat', n: U.randInt(2, 5), body: [N({ op: 'add', n: k }), N({ op: 'sub', n: U.randInt(1, k - 1) })] }), N({ op: 'say' })];
    } else if (t === 'double') {
      prog = [N({ op: 'set', n: U.randInt(1, 5) }), N({ op: 'repeat', n: U.randInt(2, 4), body: [N({ op: 'mul', n: 2 })] }), N({ op: 'say' })];
    } else if (t === 'if') {
      const s = U.randInt(1, 20), lim = U.randInt(5, 15);
      prog = [N({ op: 'set', n: s }), N({ op: 'if', cmp: U.pick(['>', '<']), n: lim, then: [N({ op: 'add', n: U.randInt(2, 10) })], else: [N({ op: 'sub', n: U.randInt(1, 5) })] }), N({ op: 'say' })];
    } else {
      const lim = U.randInt(8, 20);
      prog = [N({ op: 'set', n: U.randInt(0, 6) }), N({ op: 'repeat', n: U.randInt(3, 5), body: [N({ op: 'if', cmp: '<', n: lim, then: [N({ op: 'add', n: U.randInt(3, 8) })], else: [N({ op: 'sub', n: U.randInt(1, 3) })] })] }), N({ op: 'say' })];
    }
    if (runProg(prog) !== null && mistakes(prog).filter((x) => x !== runProg(prog)).length >= 2) break;
  }
  const out = runProg(prog);
  const lines = renderProg(prog, v);
  const trace = [];
  { // a short trace of the variable's value
    const st = { v: 0, out: [], bad: false };
    const walk = (nodes) => {
      for (const n of nodes) {
        if (n.op === 'repeat') { for (let i = 0; i < n.n; i++) walk(n.body); continue; }
        if (n.op === 'if') { const c = n.cmp === '>' ? st.v > n.n : st.v < n.n; trace.push(`${st.v} is ${c ? '' : 'not '}${n.cmp === '>' ? 'greater' : 'less'} than ${n.n}, so ${c ? 'do the first part' : 'do the "otherwise" part'}`); walk(c ? n.then : n.else || []); continue; }
        exec([n], st);
        if (n.op === 'set') trace.push(`${v} = ${st.v}`);
        else if (n.op === 'add') trace.push(`add ${n.n} → ${st.v}`);
        else if (n.op === 'sub') trace.push(`subtract ${n.n} → ${st.v}`);
        else if (n.op === 'mul') trace.push(`multiply by ${n.n} → ${st.v}`);
      }
    };
    walk(prog);
  }
  if (t === 'fix') {
    const rep = prog[1], start = prog[0].n, k = rep.body[0].n;
    let want = rep.n + U.pick([1, 2, -1]);
    if (want < 1 || want === rep.n) want = rep.n + 2;
    const target = start + want * k;
    const blankLines = renderProg(prog, v, '', rep.id);
    const q = `This program should say <b>${target}</b>. What number should go in the ☐?`;
    return build({
      key: `cd|fix|${start}|${k}|${target}|${v}`,
      prompt: P(q) + CENTER(pre(blankLines)),
      ans: want, ds: [want + 1, want - 1, Math.floor(target / k), target - start, k], min: 1,
      explain: steps([`${v} starts at ${start}. Each time through the loop adds ${k}.`, `To get from ${start} to ${target} you need ${target} ${MINUS} ${start} = ${target - start} more.`, `${target - start} ÷ ${k} = <b>${want}</b>, so repeat ${want} times.`]),
      speak: `This program should say ${target}. What number of repeats is missing? The program: ${blankLines.map((l) => l.trim()).join('. ').replace('☐', 'blank')}.`,
    });
  }
  return build({
    key: `cd|${t}|${lines.join('/')}`,
    prompt: P('What number does this program <b>say</b>?') + CENTER(pre(lines)),
    ans: out, ds: mistakes(prog).concat([out + 1, out - 1]),
    explain: `Follow it one line at a time: ${trace.join('; ')}. It says <b>${out}</b>.`,
    speak: `What number does this program say? ${lines.map((l) => l.trim()).join('. ')}.`,
  });
}

// =====================================================================
// Topic list
// =====================================================================
const L3 = { 1: 'Grade 2 review', 2: 'Grade 3', 3: 'Grade 4 stretch' };
export const topics = [
  {
    id: 'm3-addsub', name: 'Adding and Subtracting', emoji: '➕', track: 'g3', levelNames: L3,
    summary: 'Add and subtract numbers up to 1000, regroup when you need to, and use mental math tricks.',
    learn: `
<div class="card"><h2>Adding with regrouping</h2>
<p>Line the numbers up by place value and start with the <b>ones</b>.</p>
<div class="equation demo"><div>358 + 274 = ?</div></div><ol class="steps">
<li>Ones: 8 + 4 = 12. Write 2 and regroup 1 ten.</li>
<li>Tens: 5 + 7 + 1 = 13. Write 3 and regroup 1 hundred.</li>
<li>Hundreds: 3 + 2 + 1 = 6. The answer is <b>632</b>.</li></ol></div>
<div class="card"><h2>Subtracting with regrouping</h2>
<p>For 523 ${MINUS} 168: the ones need 8 but only have 3, so trade 1 ten for 10 ones (13 ${MINUS} 8 = 5). Keep going the same way: 523 ${MINUS} 168 = <b>355</b>.</p>
<p>Check by adding back: 355 + 168 = 523. ✔</p></div>
<div class="card"><h2>Mental math: friendly numbers</h2>
<p><b>299 + 46</b>: 299 is 1 less than 300. 300 + 46 = 346, then take 1 away: <b>345</b>.</p>
<p><b>? + 35 = 100</b>: count up from 35 to 40 (5), then to 100 (60). 5 + 60 = <b>65</b>.</p></div>
<div class="tip">💡 Estimate first! 358 + 274 is close to 360 + 270 = 630. If your answer is far from your estimate, check again.</div>`,
    generate: addsubQ,
  },
  {
    id: 'm3-times', name: 'Multiplication', emoji: '✖️', track: 'g3', levelNames: L3,
    summary: 'Multiply using equal groups, arrays and skip counting, and learn your facts up to 10 × 10.',
    learn: `
<div class="card"><h2>Equal groups</h2>
<p>3 bags with 4 apples each: 4 + 4 + 4 = 12. That is <b>3 × 4 = 12</b> ("3 groups of 4").</p></div>
<div class="card"><h2>Arrays</h2>
<p>An array is objects in equal rows. 2 rows of 5 dots is 2 × 5 = 10. Turn it sideways and you get 5 rows of 2, still 10. So <b>2 × 5 = 5 × 2</b>.</p></div>
<div class="card"><h2>Fact strategies</h2><ol class="steps">
<li><b>× 2</b>: double it. 2 × 7 = 7 + 7 = 14.</li>
<li><b>× 5</b>: skip count by 5s, or take half of × 10.</li>
<li><b>× 10</b>: the digits shift one place: 6 × 10 = 60.</li>
<li><b>× 4</b>: double, then double again. 4 × 6: 12, then 24.</li>
<li><b>× 9</b>: do × 10, then take one group away. 9 × 7 = 70 ${MINUS} 7 = 63.</li></ol></div>
<div class="tip">💡 Stuck on a fact? Use one you know. 6 × 8 is 5 × 8 (40) plus one more 8: <b>48</b>.</div>`,
    generate: timesQ,
  },
  {
    id: 'm3-divide', name: 'Division', emoji: '➗', track: 'g3', levelNames: L3,
    summary: 'Share things equally, make equal groups, and use multiplication facts to divide.',
    learn: `
<div class="card"><h2>Sharing and grouping</h2>
<p><b>Sharing:</b> 12 cookies shared by 3 friends: deal them out one at a time. Each friend gets 4. 12 ÷ 3 = 4.</p>
<p><b>Grouping:</b> 12 cookies, 3 in each bag. How many bags? 12 ÷ 3 = 4 bags.</p></div>
<div class="card"><h2>Division undoes multiplication</h2>
<p>To solve 42 ÷ 6, ask: "6 times what makes 42?" Since <b>6 × 7 = 42</b>, 42 ÷ 6 = 7.</p></div>
<div class="card"><h2>Left over</h2>
<p>17 stickers shared by 5 friends: 5 × 3 = 15, so each gets 3. 17 ${MINUS} 15 = 2, so there are <b>2 left over</b>. The leftover is always smaller than the number you share by.</p></div>
<div class="tip">💡 Check every division by multiplying back: 3 × 5 + 2 = 17. ✔</div>`,
    generate: divideQ,
  },
  {
    id: 'm3-place', name: 'Place Value', emoji: '🔢', track: 'g3', levelNames: L3,
    summary: 'Know what each digit is worth, write numbers in expanded form, compare them and round them.',
    learn: `
<div class="card"><h2>What is each digit worth?</h2>
<p>In <b>473</b>: the 4 is 4 hundreds (400), the 7 is 7 tens (70), the 3 is 3 ones (3).</p>
<p>Expanded form: 473 = 400 + 70 + 3. For 508 = 500 + 8 (the zero tens add nothing).</p></div>
<div class="card"><h2>Comparing numbers</h2><ol class="steps">
<li>Line them up by place value.</li>
<li>Compare the biggest place first. 634 vs 643: both have 6 hundreds.</li>
<li>Move right until the digits differ: 3 tens vs 4 tens, so 634 &lt; 643.</li></ol></div>
<div class="card"><h2>Rounding</h2>
<p>Round 347 to the nearest 10: it is between 340 and 350. Look at the ones digit (7). 5 or more rounds <b>up</b>: <b>350</b>.</p>
<p>Round 347 to the nearest 100: between 300 and 400. Look at the tens digit (4). Less than 5 rounds <b>down</b>: <b>300</b>.</p></div>
<div class="tip">💡 Rounding is like asking "which hundred (or ten) is the number closest to?" A number line sketch helps.</div>`,
    generate: placeQ,
  },
  {
    id: 'm3-fractions', name: 'Fractions', emoji: '🍕', track: 'g3', levelNames: L3,
    summary: 'Name fractions of shapes and sets, and compare unit fractions like 1/3 and 1/5.',
    learn: `
<div class="card"><h2>Equal parts</h2>
<p>A fraction needs a whole cut into <b>equal</b> parts. A pizza in 4 equal slices is cut into fourths. Each slice is one fourth, written <b>1/4</b>.</p></div>
<div class="card"><h2>Reading a fraction</h2>
<p>In <b>3/4</b>, the bottom number (4) says how many equal parts make the whole. The top number (3) says how many parts we are talking about.</p>
<p>Fractions of a set work the same way: 2 red apples in a group of 5 apples means 2/5 are red.</p></div>
<div class="card"><h2>Comparing unit fractions</h2>
<p>A unit fraction has 1 on top. Which is bigger, 1/3 or 1/5? Cutting a cake into 5 pieces makes <b>smaller</b> pieces than cutting it into 3. So <b>1/3 is bigger</b>.</p></div>
<div class="tip">💡 Bigger bottom number = more pieces = each piece is smaller.</div>`,
    generate: fractionsQ,
  },
  {
    id: 'm3-money', name: 'Canadian Money', emoji: '🪙', track: 'g3', levelNames: L3,
    summary: 'Count Canadian coins and bills, make change, and find which item costs more.',
    learn: `
<div class="card"><h2>Our coins and bills</h2>
<p>${chip(5)}${chip(10)}${chip(25)}${chip(100)}${chip(200)}</p>
<p>Bills: $5 (blue), $10 (purple) and $20 (green). Canada has no pennies, so prices are rounded to end in 0 or 5 cents.</p></div>
<div class="card"><h2>Counting a collection</h2><ol class="steps">
<li>Sort the money from biggest to smallest.</li>
<li>Count on: toonie $2.00, loonie $3.00, quarter $3.25, dime $3.35, nickel $3.40.</li></ol></div>
<div class="card"><h2>Making change</h2>
<p>A book costs $3.45 and you pay with $5. Count up: $3.45 to $3.50 is 5¢, to $4.00 is 50¢, to $5.00 is $1.00. Change: <b>$1.55</b>.</p></div>
<div class="tip">💡 4 quarters make $1, 10 dimes make $1, and 20 nickels make $1.</div>`,
    generate: moneyQ,
  },
  {
    id: 'm3-time', name: 'Telling Time', emoji: '🕒', track: 'g3', levelNames: L3,
    summary: 'Read analog clocks, work out how long things take, and know your days and months.',
    learn: `
<div class="card"><h2>Reading a clock</h2><ol class="steps">
<li>The <b>short hand</b> shows the hour. If it is between two numbers, use the smaller one (between 3 and 4 means 3-something).</li>
<li>The <b>long hand</b> shows minutes. Count by 5s for each number: on the 4 means 20 minutes.</li>
<li>Count the little marks for minutes in between: 2 marks past the 4 is 22 minutes.</li></ol>
${clockSVG(3, 20)}<p style="text-align:center">This clock says <b>3:20</b>.</p></div>
<div class="card"><h2>Elapsed time</h2>
<p>A game starts at 3:45 and lasts 25 minutes. Jump to the next hour first: 3:45 to 4:00 is 15 minutes. 10 more minutes is <b>4:10</b>.</p></div>
<div class="card"><h2>Calendar facts</h2>
<p>7 days in a week, 12 months in a year, about 52 weeks in a year. 30 days hath September, April, June and November; February has 28 (29 in a leap year); the rest have 31.</p></div>
<div class="tip">💡 Half past means 30 minutes. At 4:30 the hour hand is halfway between 4 and 5, so don't call it 5:30!</div>`,
    generate: timeQ,
  },
  {
    id: 'm3-measure', name: 'Measurement', emoji: '📏', track: 'g3', levelNames: L3,
    summary: 'Measure length, perimeter and area, and choose the right unit for mass and capacity.',
    learn: `
<div class="card"><h2>Metric units</h2>
<table class="tbl"><thead><tr><th>Measures</th><th>Small unit</th><th>Big unit</th></tr></thead><tbody>
<tr><td>Length</td><td>centimetre (cm)</td><td>metre (m) = 100 cm</td></tr>
<tr><td>Mass</td><td>gram (g)</td><td>kilogram (kg) = 1000 g</td></tr>
<tr><td>Capacity</td><td>millilitre (mL)</td><td>litre (L) = 1000 mL</td></tr></tbody></table></div>
<div class="card"><h2>Perimeter</h2>
<p>Perimeter is the distance <b>all the way around</b> a shape. Add every side. A rectangle 6 cm by 4 cm: 6 + 4 + 6 + 4 = <b>20 cm</b>.</p></div>
<div class="card"><h2>Area</h2>
<p>Area is how many unit squares <b>cover</b> a shape. A rectangle 3 squares long and 2 squares wide covers 2 × 3 = <b>6 square units</b>.</p></div>
<div class="tip">💡 Perimeter is the fence around the garden. Area is the grass inside it.</div>`,
    generate: measureQ,
  },
  {
    id: 'm3-patterns', name: 'Patterns and Equations', emoji: '🧩', track: 'g3', levelNames: L3,
    summary: 'Extend growing and shrinking patterns, describe their rules, and find missing numbers in equations.',
    learn: `
<div class="card"><h2>Pattern rules</h2>
<div class="series demo"><span class="num">5</span><span class="num">9</span><span class="num">13</span><span class="num">17</span><span class="num q">?</span></div>
<p>Rule: <b>start at 5 and add 4 each time</b>. The next number is 21. A shrinking pattern subtracts instead: 30, 27, 24, 21 (start at 30, subtract 3).</p></div>
<div class="card"><h2>Missing numbers</h2><ol class="steps">
<li><b>7 × ? = 42</b>: use the opposite operation. 42 ÷ 7 = 6.</li>
<li><b>? ${MINUS} 15 = 30</b>: add back what was taken away. 30 + 15 = 45.</li>
<li>Check by putting your answer in: 45 ${MINUS} 15 = 30. ✔</li></ol></div>
<div class="card"><h2>True or false?</h2>
<p>The equal sign means <b>both sides are worth the same</b>. 3 × 4 = 2 × 6 is true (12 = 12). 5 + 6 = 4 + 8 is false (11 and 12).</p></div>
<div class="tip">💡 Write the jumps between numbers (+4, +4, +4) to see a pattern's rule quickly.</div>`,
    generate: patternsQ,
  },
  {
    id: 'm3-data', name: 'Graphs and Data', emoji: '📊', track: 'g3', levelNames: L3,
    summary: 'Read bar graphs and pictographs, compare the data, and find the mode.',
    learn: `
<div class="card"><h2>Bar graphs</h2>
<p>Read across from the top of a bar to the scale. If the scale counts by 2s, a bar halfway between 6 and 8 shows 7.</p></div>
<div class="card"><h2>Pictographs</h2>
<p>Always read the <b>key</b> first! If ⭐ = 5 votes, then 3 stars mean 3 × 5 = <b>15</b> votes.</p></div>
<div class="card"><h2>Asking questions about data</h2><ol class="steps">
<li><b>How many more?</b> Subtract the smaller amount from the bigger one.</li>
<li><b>In all?</b> Add every amount.</li>
<li><b>Mode:</b> the value that appears most often. In 2, 3, 3, 5, 3, 1 the mode is 3.</li></ol></div>
<div class="tip">💡 In a pictograph, count the symbols first, then multiply by the key.</div>`,
    generate: dataQ,
  },
  {
    id: 'm3-geometry', name: 'Shapes and Maps', emoji: '🔺', track: 'g3', levelNames: L3,
    summary: 'Describe 2D shapes and 3D objects, find lines of symmetry, and use compass directions on a map.',
    learn: `
<div class="card"><h2>2D shapes</h2>
<p><b>Sides</b> are the straight edges; <b>vertices</b> are the corners. A <b>right angle</b> is a square corner. <b>Parallel</b> sides never meet, like train tracks. A rectangle has 4 right angles and 2 pairs of parallel sides.</p></div>
<div class="card"><h2>3D objects</h2>
<table class="tbl"><thead><tr><th>Object</th><th>Faces</th><th>Edges</th><th>Vertices</th></tr></thead><tbody>
<tr><td>Cube</td><td>6</td><td>12</td><td>8</td></tr><tr><td>Triangular prism</td><td>5</td><td>9</td><td>6</td></tr>
<tr><td>Square-based pyramid</td><td>5</td><td>8</td><td>5</td></tr></tbody></table></div>
<div class="card"><h2>Symmetry and maps</h2>
<p>A <b>line of symmetry</b> folds a shape into two matching halves. A square has 4; a rectangle has 2.</p>
<p>On a map, <b>N</b>orth is usually up, <b>S</b>outh down, <b>E</b>ast right and <b>W</b>est left. Remember: <b>N</b>ever <b>E</b>at <b>S</b>oggy <b>W</b>affles (clockwise from the top).</p></div>
<div class="tip">💡 To test a line of symmetry, imagine folding the paper on it. Do both halves fit exactly on top of each other?</div>`,
    generate: geometryQ,
  },
  {
    id: 'm3-coding-math', name: 'Coding', emoji: '🤖', track: 'g3', levelNames: L3,
    summary: 'Read short programs with steps, loops and if statements, and predict what they say.',
    learn: `
<div class="card"><h2>A program is a list of steps</h2>
<p>The computer does each line in order, from top to bottom.</p>
${CENTER(pre(['set score to 4', 'add 3 to score', 'subtract 2 from score', 'say score']))}
<p>4, then 7, then 5. It says <b>5</b>.</p></div>
<div class="card"><h2>Repeat (loops)</h2>
${CENTER(pre(['set total to 3', 'repeat 4 times:', '    add 5 to total', 'say total']))}
<ol class="steps"><li>total starts at 3.</li><li>Add 5 four times: 8, 13, 18, 23.</li><li>It says <b>23</b>.</li></ol></div>
<div class="card"><h2>If ... otherwise</h2>
${CENTER(pre(['set n to 7', 'if n is greater than 5:', '    add 10 to n', 'otherwise:', '    subtract 2 from n', 'say n']))}
<p>7 is greater than 5, so only the first part runs: 7 + 10 = <b>17</b>.</p></div>
<div class="tip">💡 Keep track on paper: write the variable's value after every line, like a scoreboard.</div>`,
    generate: codingQ,
  },
];

// =====================================================================
// Timed fact sprints
// =====================================================================
export function fact(kind, level) {
  level = level || 1;
  if (kind === 'mixed') kind = U.pick(['add', 'sub', 'mul', 'div']);
  if (kind === 'add') {
    let a, b;
    if (level === 1) { a = U.randInt(0, 10); b = U.randInt(0, 10 - a); }
    else if (level === 2) { a = U.randInt(1, 10); b = U.randInt(1, 10); if (U.random() < 0.3) { a = U.randInt(10, 19); b = U.randInt(0, 20 - a); } }
    else { a = U.randInt(10, 89); b = U.randInt(1, 9); if (U.random() < 0.5) [a, b] = [b, a]; }
    return { text: `${a} + ${b}`, answer: a + b };
  }
  if (kind === 'sub') {
    let a, b;
    if (level === 1) { a = U.randInt(0, 10); b = U.randInt(0, a); }
    else if (level === 2) { a = U.randInt(10, 20); b = U.randInt(1, 10); }
    else { a = U.randInt(10, 99); b = U.randInt(1, 9); }
    return { text: `${a} ${MINUS} ${b}`, answer: a - b };
  }
  if (kind === 'mul') {
    let a, b;
    if (level === 1) { a = U.pick([0, 1, 2, 5, 10]); b = U.randInt(0, 10); }
    else if (level === 2) { a = U.randInt(1, 10); b = U.randInt(1, 10); }
    else { a = U.randInt(2, 12); b = U.randInt(1, 12); }
    if (U.random() < 0.5) [a, b] = [b, a];
    return { text: `${a} × ${b}`, answer: a * b };
  }
  // div
  let d, q;
  if (level === 1) { d = U.pick([1, 2, 5, 10]); q = U.randInt(0, 10); }
  else if (level === 2) { d = U.randInt(1, 10); q = U.randInt(1, 10); }
  else { d = U.randInt(2, 12); q = U.randInt(1, 12); }
  return { text: `${d * q} ÷ ${d}`, answer: q };
}
