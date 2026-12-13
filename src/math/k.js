// Kindergarten math (Ontario, ages 4 to 6): counting, numerals, comparing, ten frames,
// adding and taking away with pictures, shapes, patterns and measuring.
// Every question is generated fresh, has big picture options and a spoken prompt.
// level: 1 easy, 2 medium, 3 hard. All randomness goes through U, so tests can be seeded.
import * as U from '../core/util.js';

// ---------- Shared pieces ----------
const THINGS = [
  { e: '🍎', one: 'apple', many: 'apples' },
  { e: '🐟', one: 'fish', many: 'fish' },
  { e: '⭐', one: 'star', many: 'stars' },
  { e: '🚗', one: 'car', many: 'cars' },
  { e: '🐞', one: 'ladybug', many: 'ladybugs' },
  { e: '🧸', one: 'teddy bear', many: 'teddy bears' },
  { e: '🌸', one: 'flower', many: 'flowers' },
  { e: '🐤', one: 'chick', many: 'chicks' },
  { e: '🍪', one: 'cookie', many: 'cookies' },
  { e: '🎈', one: 'balloon', many: 'balloons' },
];
const word = (t, n) => (n === 1 ? t.one : t.many);

const COLOURS = [
  { name: 'red', c: '#e53935' },
  { name: 'blue', c: '#1e88e5' },
  { name: 'yellow', c: '#fdd835' },
  { name: 'green', c: '#43a047' },
  { name: 'purple', c: '#8e24aa' },
  { name: 'orange', c: '#fb8c00' },
];
const INK = '#263238';

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
  'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
function numWord(n) {
  if (n < 20) return ONES[n];
  const tens = n >= 30 ? 'thirty' : 'twenty';
  return n % 10 ? `${tens}-${ONES[n % 10]}` : tens;
}

const item = (e) => `<span class="count-item">${e}</span>`;
// Emoji in rows of 5, so bigger numbers are easy to count.
function rows(cells) {
  const out = [];
  for (let i = 0; i < cells.length; i += 5) out.push(`<div class="count-row">${cells.slice(i, i + 5).join('')}</div>`);
  return `<div class="count-group">${out.join('')}</div>`;
}
const group = (e, n) => rows(Array(n).fill(item(e)));
const crossed = (e) =>
  `<span class="count-item gone" style="position:relative;display:inline-block"><span style="opacity:.3">${e}</span><span style="position:absolute;left:0;right:0;top:0;bottom:0;display:flex;align-items:center;justify-content:center;color:#d32f2f">✖</span></span>`;

const numOpt = (v) => `<span class="num-opt">${v}</span>`;
const text = (s) => `<p class="q-text">${s}</p>`;
const qmark = item('❓');

// Wrong numbers close to the answer, kept inside lo..hi.
function near(ans, lo, hi, extras) {
  const pool = [];
  const add = (v) => {
    if (Number.isInteger(v) && v >= lo && v <= hi && v !== ans && pool.indexOf(v) < 0) pool.push(v);
  };
  (extras || []).forEach(add);
  for (let k = 1; pool.length < 4 && k < 40; k++) {
    add(ans + k);
    add(ans - k);
  }
  return pool;
}
const numOptions = (ans, lo, hi, extras) => U.options(ans, near(ans, lo, hi, extras), numOpt);

function Q(key, prompt, o, explain, speak) {
  return { key, prompt, options: o.options, answer: o.answer, explain, speak, big: true };
}

// ---------- 1. How many? ----------
function countQ(level) {
  const [lo, hi] = level === 1 ? [1, 5] : level === 2 ? [1, 10] : [6, 20];
  const t = U.pick(THINGS), n = U.randInt(lo, hi);
  const o = numOptions(n, 1, hi + 2, [n - 1, n + 1]);
  const how = n > 5
    ? `Count the full rows of 5 first (5, 10, 15), then count on one by one. There are <b>${n}</b> ${word(t, n)}.`
    : `Touch each one as you count: ${U.range(1, n).join(', ')}. The last number you say tells how many. There ${n === 1 ? 'is' : 'are'} <b>${n}</b> ${word(t, n)}.`;
  return Q(`count|${t.e}|${n}`, text(`How many ${t.many}?`) + group(t.e, n), o, how, `How many ${t.many} are there? Count them.`);
}

// ---------- 2. Numbers ----------
const series = (cells) => `<div class="series">${cells.map((c) => `<span class="num${c === '?' ? ' q' : ''}">${c}</span>`).join('')}</div>`;

function numbersQ(level) {
  const max = level === 1 ? 10 : level === 2 ? 20 : 30;
  const t = U.pick(['after', 'before', 'between', 'find']);
  if (t === 'after') {
    const n = U.randInt(0, max - 1), a = n + 1;
    return Q(`num|after|${n}`, text(`Which number comes <b>after</b> ${n}?`) + series([n, '?']),
      numOptions(a, 0, max + 1, [n, n - 1, n + 2]),
      `Count up: ${n}, <b>${a}</b>. The number after is one more.`, `Which number comes after ${n}?`);
  }
  if (t === 'before') {
    const n = U.randInt(2, max), a = n - 1;
    return Q(`num|before|${n}`, text(`Which number comes <b>before</b> ${n}?`) + series(['?', n]),
      numOptions(a, 0, max + 1, [n, n + 1, n - 2]),
      `Count up: <b>${a}</b>, ${n}. The number before is one less.`, `Which number comes just before ${n}?`);
  }
  if (t === 'between') {
    const n = U.randInt(0, max - 2), a = n + 1;
    return Q(`num|between|${n}`, text(`Which number goes <b>between</b> ${n} and ${n + 2}?`) + series([n, '?', n + 2]),
      numOptions(a, 0, max + 1, [n, n + 2, n + 3, n - 1]),
      `Count: ${n}, <b>${a}</b>, ${n + 2}.`, `Which number goes between ${n} and ${n + 2}?`);
  }
  const n = U.randInt(level === 1 ? 1 : 3, max);
  const r0 = n >= 10 && n % 10 ? +String(n).split('').reverse().join('') : -1;
  const rev = r0 !== n ? r0 : -1;
  const o = numOptions(n, 0, max, [rev, n + 10, n - 10, n + 1, n - 1]);
  return Q(`num|find|${n}`, text(`Find the number <b>${numWord(n)}</b>.`), o,
    `<b>${n}</b> is ${numWord(n)}.${rev > 0 ? ` Careful: ${rev} has the same digits the other way round.` : ''}`,
    `Find the number ${numWord(n)}.`);
}

// ---------- 3. More, fewer, same ----------
function compareQ(level) {
  const max = level === 1 ? 5 : level === 2 ? 10 : 20;
  const t = U.pick(['most', 'fewest', 'most', 'fewest', 'biggest', 'smallest']);
  if (t === 'biggest' || t === 'smallest') {
    const ns = U.distinct(U.range(1, max), 4);
    const ans = t === 'biggest' ? Math.max(...ns) : Math.min(...ns);
    const o = U.options(ans, ns.filter((v) => v !== ans), numOpt);
    const sorted = ns.slice().sort((a, b) => a - b);
    return Q(`cmp|${t}|${sorted.join(',')}`, text(`Which number is the <b>${t}</b>?`), o,
      `In counting order they go ${sorted.join(', ')}. ${t === 'biggest' ? 'The last one counted is the biggest' : 'The first one counted is the smallest'}: <b>${ans}</b>.`,
      `Which number is the ${t}?`);
  }
  const things = U.distinct(THINGS, 3);
  const same = U.random() < 0.15;
  const counts = same ? Array(3).fill(U.randInt(level === 1 ? 2 : 3, max)) : U.distinct(U.range(1, max), 3);
  const best = t === 'most' ? Math.max(...counts) : Math.min(...counts);
  const ans = same ? 'same' : counts.indexOf(best);
  const render = (v) => (v === 'same' ? '<span class="same-opt">🟰 All the same</span>' : group(things[v].e, counts[v]));
  const o = U.options(ans, [0, 1, 2, 'same'].filter((v) => v !== ans), render);
  const list = things.map((th, i) => `${counts[i]} ${word(th, counts[i])}`).join(', ');
  const key = `cmp|${t}|` + things.map((th, i) => th.e + counts[i]).sort().join('|');
  const explain = same
    ? `Count each group: ${list}. Every group has ${counts[0]}, so they are <b>all the same</b>.`
    : `Count each group: ${list}. <b>${best} ${word(things[ans], best)}</b> is the ${t === 'most' ? 'most' : 'fewest'}.`;
  return Q(key, text(`Which group has the <b>${t}</b>?`), o, explain,
    `Which group has the ${t}? Or are they all the same? Count each group.`);
}

// ---------- 4. Ten frames ----------
function frame(filled, colour) {
  let s = `<svg width="188" height="80" viewBox="0 0 188 80" role="img" aria-label="ten frame" style="display:inline-block;margin:4px">`;
  s += `<rect x="2" y="2" width="184" height="76" rx="4" fill="#fff" stroke="${INK}" stroke-width="3"/>`;
  for (let c = 1; c < 5; c++) s += `<line x1="${4 + 36 * c}" y1="2" x2="${4 + 36 * c}" y2="78" stroke="${INK}" stroke-width="2"/>`;
  s += `<line x1="2" y1="40" x2="186" y2="40" stroke="${INK}" stroke-width="2"/>`;
  filled.forEach((f, i) => {
    if (f) s += `<circle cx="${22 + 36 * (i % 5)}" cy="${22 + 36 * Math.floor(i / 5)}" r="13" fill="${colour}"/>`;
  });
  return s + '</svg>';
}
function fill(n, scattered) {
  if (!scattered) return U.range(0, 9).map((i) => i < n);
  const pos = U.distinct(U.range(0, 9), n);
  return U.range(0, 9).map((i) => pos.indexOf(i) >= 0);
}
const mask = (f) => f.map((b) => (b ? 1 : 0)).join('');

function tenframeQ(level) {
  const colour = U.pick(COLOURS.filter((c) => c.name !== 'yellow')).c;
  const t = U.pick(['count', 'count', 'make']);
  if (level < 3) {
    const n = t === 'make' ? U.randInt(1, level === 1 ? 5 : 9) : U.randInt(1, level === 1 ? 5 : 10);
    const scattered = level === 2 && U.random() < 0.5;
    const f = fill(n, scattered);
    const pic = `<div class="tenframes">${frame(f, colour)}</div>`;
    const top = f.slice(0, 5).filter(Boolean).length, bottom = n - top;
    if (t === 'count') {
      return Q(`tf|count|${mask(f)}`, text('How many dots?') + pic, numOptions(n, 0, 12, [10 - n, n + 1, n - 1]),
        bottom ? `${top} on the top row and ${bottom} on the bottom row make <b>${n}</b>.` : `Count the dots on the top row: there ${n === 1 ? 'is' : 'are'} <b>${n}</b>.`,
        'How many dots are in the ten frame?');
    }
    const a = 10 - n;
    return Q(`tf|make|${mask(f)}`, text('How many more dots to make <b>10</b>?') + pic, numOptions(a, 0, 10, [n, a + 1, a - 1]),
      `Count the empty boxes: there are <b>${a}</b>. ${n} and ${a} make 10.`, 'How many more dots do we need to make 10? Count the empty boxes.');
  }
  const n = t === 'make' ? U.randInt(11, 19) : U.randInt(11, 20);
  const m = n - 10, scattered = U.random() < 0.4;
  const f2 = fill(m, scattered);
  const pic = `<div class="tenframes">${frame(fill(10, false), colour)}${frame(f2, colour)}</div>`;
  if (t === 'count') {
    return Q(`tf|count20|${mask(f2)}`, text('How many dots?') + pic, numOptions(n, 1, 22, [m, n + 1, n - 1, n + 10 > 22 ? n - 2 : n + 2]),
      `One full ten frame is 10. ${m} more makes <b>${n}</b>.`, 'How many dots are in the two ten frames?');
  }
  const a = 20 - n;
  return Q(`tf|make20|${mask(f2)}`, text('How many more dots to make <b>20</b>?') + pic, numOptions(a, 0, 12, [m, a + 1, a - 1]),
    `The first frame is full. The second frame has <b>${a}</b> empty ${a === 1 ? 'box' : 'boxes'}, so ${n} and ${a} make 20.`,
    'How many more dots do we need to make 20? Count the empty boxes.');
}

// ---------- 5. Adding ----------
function addQ(level) {
  let a, b;
  if (level === 1) {
    a = U.randInt(1, 4);
    b = U.randInt(1, 5 - a);
  } else if (level === 2) {
    a = U.randInt(1, 9);
    b = U.randInt(1, 10 - a);
  } else {
    a = U.randInt(2, 10);
    b = U.randInt(Math.max(1, 6 - a), Math.min(9, 15 - a));
  }
  const t = U.pick(THINGS), s = a + b, hi = level === 1 ? 7 : level === 2 ? 12 : 17;
  const eq = level === 3 ? `<div class="equation"><div>${a} + ${b} = ?</div></div>` : '';
  const pic = `<div class="add-row">${group(t.e, a)}<span class="op">+</span>${group(t.e, b)}</div>`;
  const o = numOptions(s, 1, hi, [s - 1, s + 1, Math.max(a, b)]);
  const on = U.range(a + 1, s).join(', ');
  return Q(`add|${t.e}|${a}|${b}`, text(`${a} ${word(t, a)} and ${b} more ${word(t, b)}. How many ${t.many} in all?`) + eq + pic, o,
    `Start at ${a} and count on ${b}: ${on}. ${a} + ${b} = <b>${s}</b>.`,
    `${a} ${word(t, a)} and ${b} more ${word(t, b)}. How many ${t.many} are there in all?`);
}

// ---------- 6. Taking away ----------
function subQ(level) {
  const a = level === 1 ? U.randInt(2, 5) : level === 2 ? U.randInt(3, 10) : U.randInt(6, 15);
  const b = U.randInt(1, a - 1), r = a - b;
  const t = U.pick(THINGS);
  const cells = Array(r).fill(item(t.e)).concat(Array(b).fill(crossed(t.e)));
  const eq = level === 3 ? `<div class="equation"><div>${a} − ${b} = ?</div></div>` : '';
  const o = numOptions(r, 0, a + 2, [a, b, r + 1, r - 1].filter((v) => v !== r));
  return Q(`sub|${t.e}|${a}|${b}`, text(`There are ${a} ${t.many}. ${b} ${b === 1 ? 'goes' : 'go'} away. How many ${t.many} are left?`) + eq + rows(cells), o,
    `Count the ${t.many} that are not crossed out. ${a} take away ${b} leaves <b>${r}</b>${level === 3 ? `: ${a} − ${b} = ${r}` : ''}.`,
    `There are ${a} ${t.many}. ${b} ${b === 1 ? 'goes' : 'go'} away. How many ${t.many} are left?`);
}

// ---------- 7. Shapes ----------
function poly(n, r, rot) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const ang = ((rot + (360 / n) * i) * Math.PI) / 180;
    pts.push(`${(50 + r * Math.cos(ang)).toFixed(1)},${(50 + r * Math.sin(ang)).toFixed(1)}`);
  }
  return pts.join(' ');
}
function starPts() {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 19 : 46, ang = ((-90 + 36 * i) * Math.PI) / 180;
    pts.push(`${(50 + r * Math.cos(ang)).toFixed(1)},${(50 + r * Math.sin(ang)).toFixed(1)}`);
  }
  return pts.join(' ');
}
const SHAPES = {
  circle: { name: 'circle', sides: 0, el: '<circle cx="50" cy="50" r="42"/>', about: 'round all the way around, with no straight sides and no corners' },
  square: { name: 'square', sides: 4, el: '<rect x="15" y="15" width="70" height="70"/>', about: '4 straight sides that are all the same length, and 4 corners' },
  triangle: { name: 'triangle', sides: 3, el: '<polygon points="50,10 92,86 8,86"/>', about: '3 straight sides and 3 corners' },
  rectangle: { name: 'rectangle', sides: 4, el: '<rect x="5" y="28" width="90" height="44"/>', about: '4 straight sides (2 long and 2 short) and 4 corners' },
  oval: { name: 'oval', sides: 0, el: '<ellipse cx="50" cy="50" rx="46" ry="28"/>', about: 'like a stretched circle or an egg, with no corners' },
  star: { name: 'star', sides: 10, el: `<polygon points="${starPts()}"/>`, about: '5 pointy tips, like a star in the sky' },
  hexagon: { name: 'hexagon', sides: 6, el: `<polygon points="${poly(6, 44, 0)}"/>`, about: '6 straight sides and 6 corners, like a honeycomb cell' },
  rhombus: { name: 'diamond (rhombus)', sides: 4, el: '<polygon points="50,4 84,50 50,96 16,50"/>', about: '4 sides that are all the same length, tipped over like a kite' },
  pentagon: { name: 'pentagon', sides: 5, el: `<polygon points="${poly(5, 44, -90)}"/>`, about: '5 straight sides and 5 corners, like the outline of a house' },
};
const L1_SHAPES = ['circle', 'square', 'triangle', 'rectangle'];
const ALL_SHAPES = Object.keys(SHAPES);
const SIDED = ['triangle', 'square', 'rectangle', 'rhombus', 'pentagon', 'hexagon'];
function shapeSVG(id, colour, size, rot) {
  const fillC = COLOURS.find((c) => c.name === colour).c;
  return `<svg width="${size}" height="${size}" viewBox="0 0 120 120" role="img" aria-label="a shape"><g transform="translate(10 10)${rot ? ` rotate(${rot} 50 50)` : ''}" fill="${fillC}" stroke="${INK}" stroke-width="3" stroke-linejoin="round">${SHAPES[id].el}</g></svg>`;
}
const SOLIDS = [
  { id: 'sphere', hint: 'a ball', em: ['⚽', '🏀', '🌍', '🍊'], about: 'round all over, so it rolls any way' },
  { id: 'cube', hint: 'a box', em: ['🎲', '🧊', '🎁'], about: 'made of 6 flat squares, so it stacks and slides' },
  { id: 'cylinder', hint: 'a can', em: ['🥫', '🥁', '🧻'], about: 'flat circles on the top and bottom and a curved side, so it rolls and stacks' },
  { id: 'cone', hint: 'a party hat', em: ['🍦'], about: 'a flat circle at one end and a point at the other' },
];

function shapesQ(level) {
  const types = level === 1 ? ['which', 'which', 'sides', 'corners'] : level === 2 ? ['which', 'which', 'sides', 'corners'] : ['which', 'sides', 'corners', 'solid', 'solid'];
  const t = U.pick(types);
  const pal = COLOURS.map((c) => c.name);
  if (t === 'solid') {
    const picks = SOLIDS.map((s) => ({ s, e: U.pick(s.em) }));
    const target = U.pick(picks);
    const o = U.options(target, picks.filter((p) => p !== target), (p) => `<span class="count-item solid">${p.e}</span>`, (p) => p.s.id);
    return Q(`solid|${target.s.id}|${picks.map((p) => p.e).join('')}`,
      text(`Which one is shaped like ${target.s.hint} (a <b>${target.s.id}</b>)?`), o,
      `The <b>${target.e} ${target.s.id}</b> is ${target.s.about}.`,
      `Which one is shaped like ${target.s.hint}, a ${target.s.id}?`);
  }
  const rotFor = (id) => (level === 1 || id === 'circle' || id === 'star' ? 0 : U.pick([0, 0, 90, 180]));
  if (t === 'which') {
    const pool = level === 1 ? L1_SHAPES : ALL_SHAPES;
    const ids = U.distinct(pool, 4), target = ids[0];
    const cols = U.distinct(pal, 4);
    const vals = ids.map((id, i) => ({ id, c: cols[i], r: rotFor(id) }));
    const o = U.options(vals[0], vals.slice(1), (v) => shapeSVG(v.id, v.c, 96, v.r), (v) => v.id);
    const sh = SHAPES[target];
    return Q(`shape|which|${target}|${ids.slice(1).sort().join(',')}`, text(`Which one is a <b>${sh.name}</b>?`), o,
      `${shapeSVG(target, vals[0].c, 48, vals[0].r)} This is the <b>${sh.name}</b>. It has ${sh.about}.`,
      `Which one is a ${sh.name}?`);
  }
  const id = U.pick(level === 1 ? ['triangle', 'square', 'rectangle'] : SIDED);
  const sh = SHAPES[id], n = sh.sides, rot = rotFor(id), col = U.pick(pal);
  const what = t === 'sides' ? 'sides' : 'corners';
  const o = numOptions(n, 1, 8, [3, 4, 5, 6]);
  return Q(`shape|${what}|${id}|${rot}`, text(`How many <b>${what}</b> does this shape have?`) + `<div class="shape-pic">${shapeSVG(id, col, 130, rot)}</div>`, o,
    t === 'sides'
      ? `A ${sh.name} has <b>${n}</b> straight sides. Run your finger along each side and count.`
      : `A ${sh.name} has <b>${n}</b> corners. Touch each pointy corner and count.`,
    `How many ${what} does this shape have?`);
}

// ---------- 8. Patterns ----------
const UNITS = { AB: [0, 1], AAB: [0, 0, 1], ABB: [0, 1, 1], ABC: [0, 1, 2], AABB: [0, 0, 1, 1] };
function dot(c, title) {
  return `<svg width="44" height="44" viewBox="0 0 44 44" role="img" style="display:inline-block;vertical-align:middle"><title>${title}</title><circle cx="22" cy="22" r="19" fill="${c}" stroke="${INK}" stroke-width="2"/></svg>`;
}
function tower(n, colour) {
  const h = n * 22 + 6;
  let s = `<svg width="30" height="${h}" viewBox="0 0 30 ${h}" role="img" style="display:inline-block;vertical-align:bottom;margin:0 4px"><title>${n} ${n === 1 ? 'dot' : 'dots'}</title>`;
  for (let i = 0; i < n; i++) s += `<circle cx="15" cy="${h - 14 - 22 * i}" r="9" fill="${colour}" stroke="${INK}" stroke-width="1.5"/>`;
  return s + '</svg>';
}

function patternsQ(level) {
  const types = level === 1 ? ['AB', 'AB', 'AAB'] : level === 2 ? ['AB', 'AAB', 'ABB', 'ABC'] : ['ABC', 'AABB', 'ABB', 'grow', 'grow', 'missing', 'missing'];
  const t = U.pick(types);
  if (t === 'grow') {
    const d = U.pick([1, 1, 2]), s = d === 2 ? 1 : U.randInt(1, 3);
    const terms = U.range(0, 3).map((i) => s + d * i), ans = s + 4 * d;
    const colour = U.pick(COLOURS).c;
    const o = U.options(ans, near(ans, 1, 10, [ans - d, ans + d, ans + 1, ans - 1, terms[3]]), (n) => tower(n, colour));
    return Q(`pat|grow|${s}|${d}`,
      text('The pattern grows. What comes next?') + `<div class="pattern-row">${terms.map((n) => tower(n, colour)).join('')}${qmark}</div>`, o,
      `Each step has ${d === 1 ? '1 more dot' : '2 more dots'}: ${terms.join(', ')}, then <b>${ans}</b> dots.`,
      `${terms.map((n) => `${n} ${n === 1 ? 'dot' : 'dots'}`).join(', ')}. What comes next?`);
  }
  const unitName = t === 'missing' ? U.pick(['AB', 'AAB', 'ABB', 'ABC']) : t;
  const unit = UNITS[unitName], kinds = Math.max(...unit) + 1;
  const useColours = U.random() < 0.5;
  const pool = useColours
    ? COLOURS.map((c) => ({ id: c.name, name: c.name, html: dot(c.c, c.name) }))
    : THINGS.map((th) => ({ id: th.e, name: th.one, html: item(th.e) }));
  const els = U.distinct(pool, 4);
  const u = unit.length;
  const len = (u === 2 ? 3 : 2) * u + U.rand(u);
  const seq = U.range(0, len - 1).map((i) => els[unit[i % u]]);
  const extra = els.slice(kinds);
  const describe = unit.map((i) => els[i].name).join(', ');
  if (t === 'missing') {
    const full = seq.concat([els[unit[len % u]]]);
    const gap = U.randInt(2, full.length - 3), ans = full[gap];
    const o = U.options(ans, els.filter((e) => e !== ans), (e) => e.html, (e) => e.id);
    const shown = full.map((e, i) => (i === gap ? qmark : e.html)).join('');
    return Q(`pat|miss|${unitName}|${els.slice(0, kinds).map((e) => e.id).join(',')}|${full.length}|${gap}`,
      text('What is <b>missing</b> in the pattern?') + `<div class="pattern-row">${shown}</div>`, o,
      `The pattern goes ${describe}, again and again. The missing one is <b>${ans.name}</b>.`,
      `${full.map((e, i) => (i === gap ? 'something missing' : e.name)).join(', ')}. What is missing?`);
  }
  const ans = els[unit[len % u]];
  const o = U.options(ans, els.slice(0, kinds).filter((e) => e !== ans).concat(extra), (e) => e.html, (e) => e.id);
  return Q(`pat|${unitName}|${els.slice(0, kinds).map((e) => e.id).join(',')}|${len}`,
    text('What comes <b>next</b>?') + `<div class="pattern-row">${seq.map((e) => e.html).join('')}${qmark}</div>`, o,
    `The pattern goes ${describe}, again and again (an ${unitName} pattern). Next comes <b>${ans.name}</b>.`,
    `${seq.map((e) => e.name).join(', ')}. What comes next?`);
}

// ---------- 9. Measuring ----------
const SETS = { 1: [40, 65, 90, 115, 140], 2: [40, 55, 70, 85, 100, 115, 130, 145], 3: [40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140] };
function pencil(L, c) {
  const bodyEnd = 4 + L - 22;
  return `<svg width="150" height="30" viewBox="0 0 150 30" role="img" aria-label="a pencil">`
    + `<rect x="4" y="6" width="10" height="18" rx="3" fill="#f48fb1" stroke="${INK}" stroke-width="1.5"/>`
    + `<rect x="14" y="6" width="${bodyEnd - 14}" height="18" fill="${c}" stroke="${INK}" stroke-width="1.5"/>`
    + `<polygon points="${bodyEnd},6 ${bodyEnd + 22},15 ${bodyEnd},24" fill="#ffe0b2" stroke="${INK}" stroke-width="1.5"/>`
    + `<polygon points="${bodyEnd + 15},11.5 ${bodyEnd + 22},15 ${bodyEnd + 15},18.5" fill="${INK}"/></svg>`;
}
function towerBar(H, c) {
  return `<svg width="70" height="150" viewBox="0 0 70 150" role="img" aria-label="a tower">`
    + `<rect x="15" y="${146 - H}" width="40" height="${H}" fill="${c}" stroke="${INK}" stroke-width="2"/>`
    + `<line x1="2" y1="147" x2="68" y2="147" stroke="${INK}" stroke-width="3"/></svg>`;
}

function measureQ(level) {
  const types = level === 1 ? ['longest', 'shortest'] : level === 2 ? ['longest', 'shortest', 'tallest', 'shortTower'] : ['longest', 'shortest', 'tallest', 'cubes', 'cubes'];
  const t = U.pick(types);
  if (t === 'cubes') {
    const n = U.randInt(2, 9), unit = 22, w = n * unit + 30;
    const c = U.pick(COLOURS.filter((x) => x.name !== 'yellow'));
    const isPencil = U.random() < 0.5;
    let s = `<svg width="${w}" height="66" viewBox="0 0 ${w} 66" role="img" aria-label="measuring with cubes">`;
    if (isPencil) {
      const end = 4 + n * unit - 18;
      s += `<rect x="4" y="6" width="${end - 4}" height="18" fill="${c.c}" stroke="${INK}" stroke-width="1.5"/><polygon points="${end},6 ${4 + n * unit},15 ${end},24" fill="#ffe0b2" stroke="${INK}" stroke-width="1.5"/>`;
    } else {
      s += `<rect x="4" y="6" width="${n * unit}" height="18" rx="9" fill="${c.c}" stroke="${INK}" stroke-width="1.5"/>`;
    }
    for (let i = 0; i < n; i++) s += `<rect x="${4 + i * unit}" y="34" width="${unit}" height="${unit}" fill="#ffca28" stroke="${INK}" stroke-width="1.5"/>`;
    s += '</svg>';
    const obj = isPencil ? 'pencil' : 'ribbon';
    return Q(`meas|cubes|${obj}|${n}`, text(`How many cubes long is the ${obj}?`) + `<div class="measure-pic">${s}</div>`,
      numOptions(n, 1, 12, [n + 1, n - 1, n + 2]),
      `Count the cubes from one end of the ${obj} to the other: the ${obj} is <b>${n}</b> cubes long.`,
      `How many cubes long is the ${obj}? Count the cubes.`);
  }
  const lens = U.distinct(SETS[level], 4);
  const cols = U.distinct(COLOURS.filter((x) => x.name !== 'yellow'), 4);
  const vals = lens.map((L, i) => ({ L, c: cols[i] }));
  const wantMax = t === 'longest' || t === 'tallest';
  const best = vals.reduce((a, b) => ((wantMax ? b.L > a.L : b.L < a.L) ? b : a));
  const tall = t === 'tallest' || t === 'shortTower';
  const render = tall ? (v) => towerBar(v.L, v.c.c) : (v) => pencil(v.L, v.c.c);
  const o = U.options(best, vals.filter((v) => v !== best), render, (v) => String(v.L));
  const word2 = tall ? (wantMax ? 'tallest' : 'shortest') : wantMax ? 'longest' : 'shortest';
  const obj = tall ? 'tower' : 'pencil';
  return Q(`meas|${t}|${lens.slice().sort((a, b) => a - b).join(',')}`, text(`Which ${obj} is the <b>${word2}</b>?`), o,
    tall
      ? `All the towers stand on the same floor, so just look at the tops. <b>The ${best.c.name} tower</b> is the ${word2}.`
      : `All the pencils start at the same place, so look at where they end. <b>The ${best.c.name} pencil</b> is the ${word2}.`,
    `Which ${obj} is the ${word2}?`);
}

// ---------- Topics ----------
export const topics = [
  {
    id: 'mk-count',
    name: 'How Many?',
    emoji: '🍎',
    summary: 'Count a group of pictures and find the number that tells how many.',
    track: 'k',
    levelNames: { 1: 'up to 5', 2: 'up to 10', 3: '6 to 20' },
    learn: `
<div class="card"><h2>One number for each thing</h2>
<p>When we count, we say <b>one number for each thing</b>, and touch each thing only once. 🍎🍎🍎 is 1, 2, <b>3</b>.</p></div>
<div class="card"><h2>The last number tells how many</h2>
<p>After counting, ask your child "So how many are there?" The last number they said is the answer. This big idea is called <i>cardinality</i>.</p></div>
<div class="card"><h2>Rows of 5 help</h2>
<p>Bigger groups are shown in rows of 5. A full row is 5, two full rows are 10, then count on: 11, 12, 13…</p></div>
<div class="tip">💡 Count everything: stairs as you climb, grapes on a plate, socks in the laundry. Let your child touch or move each one as they count.</div>`,
    generate: countQ,
  },
  {
    id: 'mk-numbers',
    name: 'Numbers',
    emoji: '🔢',
    summary: 'Know the numerals, and which number comes before, after and in between.',
    track: 'k',
    levelNames: { 1: 'to 10', 2: 'to 20', 3: 'to 30' },
    learn: `
<div class="card"><h2>Before and after</h2>
<p>The number <b>after</b> is one more: after 7 comes <b>8</b>. The number <b>before</b> is one less: before 7 comes <b>6</b>.</p></div>
<div class="card"><h2>In between</h2>
<p>Between 4 and 6 is <b>5</b>. Say the three numbers out loud: 4, 5, 6.</p></div>
<div class="card"><h2>Reading numerals</h2>
<p>Teen numbers are tricky: 12 and 21 use the same digits. In 12 the 1 comes first ("ten and two").</p></div>
<div class="tip">💡 Make a number line with painter's tape on the floor, 0 to 20. Call out "jump to the number after 9!" and let your child hop there.</div>`,
    generate: numbersQ,
  },
  {
    id: 'mk-compare',
    name: 'More, Fewer, Same',
    emoji: '⚖️',
    summary: 'Compare groups and numbers: which has more, which has fewer, or are they the same?',
    track: 'k',
    levelNames: { 1: 'up to 5', 2: 'up to 10', 3: 'up to 20' },
    learn: `
<div class="card"><h2>More and fewer</h2>
<p>The group with <b>more</b> has the bigger count. The group with <b>fewer</b> has the smaller count. If the counts match, they are the <b>same</b>.</p></div>
<div class="card"><h2>Match them up</h2>
<p>Line up two groups side by side, one with one. The group with things left over has more.</p></div>
<div class="card"><h2>Bigger numbers</h2>
<p>When we count, bigger numbers come later. 9 comes after 6, so 9 is bigger.</p></div>
<div class="tip">💡 At snack time, give two plates different numbers of crackers and ask "Which plate has more? How do you know?"</div>`,
    generate: compareQ,
  },
  {
    id: 'mk-tenframe',
    name: 'Ten Frames',
    emoji: '🔟',
    summary: 'See numbers in a ten frame and find how many more make 10.',
    track: 'k',
    levelNames: { 1: 'up to 5', 2: 'up to 10', 3: '11 to 20' },
    learn: `
<div class="card"><h2>What is a ten frame?</h2>
<p>A box with 2 rows of 5 squares. It holds exactly <b>10</b>. We fill the top row first, from left to right.</p></div>
<div class="card"><h2>See it without counting</h2>
<p>A full top row is 5. A full frame is 10. With 7 dots, children learn to see "5 and 2 more" right away.</p></div>
<div class="card"><h2>Making 10</h2>
<p>The empty squares show how many more make 10. 6 dots leave 4 empty squares, so 6 and 4 make 10.</p></div>
<div class="tip">💡 Draw a ten frame on an egg carton cut to 10 cups, and fill it with buttons or cereal. Ask "How many? How many more to fill it?"</div>`,
    generate: tenframeQ,
  },
  {
    id: 'mk-add',
    name: 'Adding with Pictures',
    emoji: '➕',
    summary: 'Put two groups together and count how many in all.',
    track: 'k',
    levelNames: { 1: 'to 5', 2: 'to 10', 3: 'to 15' },
    learn: `
<div class="card"><h2>Putting together</h2>
<p>Adding means putting groups together. 3 ducks and 2 more ducks make <b>5</b> ducks in all.</p></div>
<div class="card"><h2>Count on</h2>
<p>Start with the bigger group in your head, then count on: "3… 4, 5." No need to start again from 1.</p></div>
<div class="card"><h2>The plus sign</h2>
<p>We write it as 3 + 2 = 5. Say it as "3 and 2 more make 5".</p></div>
<div class="tip">💡 Tell story problems with toys: "4 cars are parked. 3 more drive in. How many cars now?" Let your child act it out.</div>`,
    generate: addQ,
  },
  {
    id: 'mk-sub',
    name: 'Taking Away',
    emoji: '➖',
    summary: 'Take some away from a group and count how many are left.',
    track: 'k',
    levelNames: { 1: 'within 5', 2: 'within 10', 3: 'within 15' },
    learn: `
<div class="card"><h2>Taking away</h2>
<p>When some go away, there are fewer left. 5 balloons, 2 fly away: <b>3</b> are left.</p></div>
<div class="card"><h2>Cross them out</h2>
<p>In the pictures, the ones that go away are faded and crossed out ✖. Count only the ones still there.</p></div>
<div class="card"><h2>The minus sign</h2>
<p>We write it as 5 − 2 = 3. Say it as "5 take away 2 leaves 3".</p></div>
<div class="tip">💡 Line up 8 crackers. Eat 3 together, then count what's left. Tasty math!</div>`,
    generate: subQ,
  },
  {
    id: 'mk-shapes',
    name: 'Shapes',
    emoji: '🔺',
    summary: 'Name flat shapes, count their sides and corners, and spot solid shapes.',
    track: 'k',
    levelNames: { 1: 'basic shapes', 2: 'more shapes', 3: 'solid shapes' },
    learn: `
<div class="card"><h2>Flat shapes</h2>
<p>A <b>triangle</b> has 3 sides. A <b>square</b> has 4 sides that are all the same. A <b>rectangle</b> has 2 long and 2 short sides. A <b>circle</b> is round with no corners.</p></div>
<div class="card"><h2>Sides and corners</h2>
<p>Sides are the straight edges. Corners are where two sides meet. A shape is still the same shape when it is turned around.</p></div>
<div class="card"><h2>Solid shapes</h2>
<p>A ball is a <b>sphere</b>, a dice is a <b>cube</b>, a can is a <b>cylinder</b>, and an ice cream cone is a <b>cone</b>.</p></div>
<div class="tip">💡 Go on a shape hunt around the house: a clock is a circle, a door is a rectangle, a box of tissues is close to a cube.</div>`,
    generate: shapesQ,
  },
  {
    id: 'mk-patterns',
    name: 'Patterns',
    emoji: '🔁',
    summary: 'Find what repeats in a pattern and say what comes next.',
    track: 'k',
    levelNames: { 1: 'AB patterns', 2: 'AAB, ABB, ABC', 3: 'growing and missing' },
    learn: `
<div class="card"><h2>What repeats?</h2>
<p>A pattern has a part that repeats again and again. 🍎🐟🍎🐟 is an <b>AB</b> pattern. 🍎🍎🐟🍎🍎🐟 is an <b>AAB</b> pattern.</p></div>
<div class="card"><h2>Say it out loud</h2>
<p>Reading a pattern aloud makes the beat easy to hear: "red, blue, red, blue…" Then ask "What comes next?"</p></div>
<div class="card"><h2>Growing patterns</h2>
<p>Some patterns grow: 1 dot, 2 dots, 3 dots… Each step has one more.</p></div>
<div class="tip">💡 Make patterns with LEGO colours, clapping and stomping (clap, clap, stomp), or beads on a string.</div>`,
    generate: patternsQ,
  },
  {
    id: 'mk-measure',
    name: 'Measuring',
    emoji: '📏',
    summary: 'Compare lengths and heights, and measure with cubes.',
    track: 'k',
    levelNames: { 1: 'longer and shorter', 2: 'taller and shorter', 3: 'measuring with cubes' },
    learn: `
<div class="card"><h2>Line them up</h2>
<p>To compare lengths fairly, start everything at the <b>same place</b>. Then the one that goes farthest is the <b>longest</b>.</p></div>
<div class="card"><h2>Tall and short</h2>
<p>Things that stand up are <b>tall</b> or <b>short</b>. Stand them on the same floor and look at the tops.</p></div>
<div class="card"><h2>Measuring with cubes</h2>
<p>Lay cubes end to end along a thing, with no gaps. The number of cubes tells how long it is.</p></div>
<div class="tip">💡 Measure your child's shoe, a spoon and a book with LEGO bricks. Which needs the most bricks?</div>`,
    generate: measureQ,
  },
];
