// Quantitative battery: Number Analogies, Number Puzzles, Number Series.
// Questions are generated fresh each time. level: 1 easy, 2 medium, 3 hard.
import * as U from '../core/util.js';

export const topics = [];
const T = topics;
const num = (v) => `<span class="n">${v}</span>`;

function sign(d) {
  return d >= 0 ? '+' + d : '−' + -d;
}

// ---------- Number series ----------
function seriesQ(level) {
  const types =
    level === 1 ? ['add', 'add', 'sub', 'repeat'] :
    level === 2 ? ['add', 'sub', 'mult', 'grow', 'alt'] :
    ['mult', 'grow', 'alt', 'interleave', 'sub'];
  const t = U.pick(types);
  let seq, rule;
  if (t === 'add') {
    const d = U.randInt(2, level === 1 ? 5 : 9);
    const s = U.randInt(1, 20);
    seq = U.range(0, 5).map((i) => s + i * d);
    rule = `Each number is <b>${d} more</b> than the one before (+${d}).`;
  } else if (t === 'sub') {
    const d = U.randInt(2, level === 1 ? 4 : 8);
    const s = d * 6 + U.randInt(1, 12);
    seq = U.range(0, 5).map((i) => s - i * d);
    rule = `Each number is <b>${d} less</b> than the one before (−${d}).`;
  } else if (t === 'repeat') {
    const len = U.pick([2, 3]);
    const pat = U.distinct(U.range(1, 9), len);
    seq = U.range(0, 6).map((i) => pat[i % len]);
    rule = `The numbers <b>repeat</b>: ${pat.join(', ')}, then ${pat.join(', ')} again, and so on.`;
  } else if (t === 'mult') {
    const k = level === 3 && U.random() < 0.4 ? 3 : 2;
    const s = U.randInt(1, k === 3 ? 2 : 4);
    seq = U.range(0, 4).map((i) => s * Math.pow(k, i));
    rule = k === 2 ? 'Each number is <b>doubled</b> (×2) to get the next one.' : 'Each number is <b>multiplied by 3</b> to get the next one.';
  } else if (t === 'grow') {
    const s = U.randInt(1, 10);
    const d0 = U.randInt(1, 3);
    seq = [s];
    for (let i = 0; i < 5; i++) seq.push(seq[i] + d0 + i);
    rule = `The jumps <b>get bigger by 1</b> each time: +${d0}, +${d0 + 1}, +${d0 + 2}, and so on.`;
  } else if (t === 'alt') {
    const a = U.randInt(3, 9);
    const b = U.randInt(1, a - 1);
    const s = U.randInt(b + 1, 15);
    seq = [s];
    for (let i = 0; i < 6; i++) seq.push(seq[i] + (i % 2 === 0 ? a : -b));
    rule = `The pattern <b>takes turns</b>: +${a}, then −${b}, over and over.`;
  } else {
    const x = U.randInt(1, 5), dx = U.randInt(1, 3), y = U.randInt(10, 20), dy = U.randInt(2, 5);
    seq = [];
    for (let i = 0; i < 4; i++) seq.push(x + i * dx, y + i * dy);
    rule = `<b>Two patterns take turns.</b> Look at every other number: ${x}, ${x + dx}, ${x + 2 * dx}… goes up by ${dx}, and ${y}, ${y + dy}, ${y + 2 * dy}… goes up by ${dy}.`;
  }
  const ans = seq[seq.length - 1];
  const shown = seq.slice(0, -1);
  const last = shown[shown.length - 1];
  const diff = last - shown[shown.length - 2];
  const ds = [ans + 1, ans - 1, ans + 2, ans - 2, last + diff, last - diff, last, ans + diff, shown[shown.length - 2], ans + 10]
    .filter((v) => v >= 0 && v !== ans);
  const o = U.options(ans, ds);
  const showSteps = ['add', 'sub', 'grow', 'alt'].indexOf(t) >= 0;
  const steps = seq.slice(1).map((v, i) => sign(v - seq[i]));
  return {
    key: 'series|' + seq.join(','),
    prompt: `<p class="q-text">What number comes next?</p>
<div class="series">${shown.map((n) => `<span class="num">${n}</span>`).join('')}<span class="num q">?</span></div>`,
    options: o.options,
    answer: o.answer,
    explain: `${rule}${showSteps ? `<div class="jumps">${steps.map((s) => `<span>${s}</span>`).join('')}</div>` : ''} So the next number is <b>${ans}</b>.`,
    speak: `What number comes next? ${shown.join(', ')}`,
  };
}

// ---------- Number analogies ----------
function analogyQ(level) {
  const rules =
    level === 1 ? ['add', 'sub'] :
    level === 2 ? ['add', 'sub', 'mult', 'half'] :
    ['mult', 'div', 'sub', 'twicePlus', 'add'];
  const r = U.pick(rules);
  let f, txt, pool;
  if (r === 'add') {
    const k = U.randInt(1, level === 1 ? 5 : 9);
    f = (x) => x + k; txt = `add ${k}`; pool = U.range(1, 20);
  } else if (r === 'sub') {
    const k = U.randInt(1, level === 1 ? 5 : 9);
    f = (x) => x - k; txt = `take away ${k}`; pool = U.range(k + 1, k + 20);
  } else if (r === 'mult') {
    const k = U.randInt(2, level === 3 ? 5 : 3);
    f = (x) => x * k; txt = `multiply by ${k}`; pool = U.range(1, 10);
  } else if (r === 'half') {
    f = (x) => x / 2; txt = 'take half (÷ 2)'; pool = U.range(1, 15).map((x) => x * 2);
  } else if (r === 'div') {
    const k = U.randInt(3, 5);
    f = (x) => x / k; txt = `divide by ${k}`; pool = U.range(1, 10).map((x) => x * k);
  } else {
    f = (x) => 2 * x + 1; txt = 'double it, then add 1'; pool = U.range(1, 10);
  }
  const [a, c, e] = U.distinct(pool, 3);
  const b = f(a), d = f(c), ans = f(e);
  const ds = [e + (b - a), e + (d - c), ans + 1, ans - 1, ans + 2, ans - 2, e, e * 2].filter((v) => v >= 0 && v !== ans);
  const o = U.options(ans, ds);
  const tip = ['mult', 'half', 'div', 'twicePlus'].indexOf(r) >= 0
    ? `<br><span class="muted">Tip: adding ${b - a} works for ${a} → ${b}, but check it on ${c} → ${d}. A rule must work for <b>both</b> pairs.</span>`
    : '';
  return {
    key: `nana|${a},${c},${e},${txt}`,
    prompt: `<p class="q-text">The first two pairs follow the same rule. Which number goes with the last one?</p>
<div class="pairs"><span class="pair">${a} → ${b}</span><span class="pair">${c} → ${d}</span><span class="pair">${e} → ?</span></div>`,
    options: o.options,
    answer: o.answer,
    explain: `The rule is <b>${txt}</b>: ${a} → ${b} and ${c} → ${d}. So ${e} → <b>${ans}</b>.${tip}`,
    speak: `${a} goes with ${b}. ${c} goes with ${d}. ${e} goes with what?`,
  };
}

// ---------- Number puzzles ----------
function puzzleQ(level) {
  const types =
    level === 1 ? ['add', 'sub'] :
    level === 2 ? ['add', 'sub', 'balance', 'symbol'] :
    ['balance', 'symbol', 'symbol2', 'mult'];
  const t = U.pick(types);
  let lines, ans, ds, explain, speak;
  if (t === 'add') {
    const a = U.randInt(2, 12);
    ans = U.randInt(1, 12);
    const b = a + ans;
    const form = U.pick([`${a} + ? = ${b}`, `? + ${a} = ${b}`, `${b} = ${a} + ?`]);
    lines = [form];
    ds = [a + b, b, a, ans + 1, ans - 1];
    explain = `What number added to ${a} makes ${b}? Count up from ${a} to ${b}, or work out ${b} − ${a} = <b>${ans}</b>. Check: ${a} + ${ans} = ${b}. ✔`;
  } else if (t === 'sub') {
    const a = U.randInt(10, 25);
    ans = U.randInt(1, a - 1);
    const b = a - ans;
    lines = [`${a} − ? = ${b}`];
    ds = [a + b, b, ans + 1, ans - 1, ans + 2];
    explain = `How much do you take away from ${a} to leave ${b}? ${a} − ${b} = <b>${ans}</b>. Check: ${a} − ${ans} = ${b}. ✔`;
  } else if (t === 'balance') {
    const b = U.randInt(2, 12), c = U.randInt(2, 12);
    const a = U.randInt(1, b + c - 1);
    ans = b + c - a;
    lines = [`${a} + ? = ${b} + ${c}`];
    ds = [b + c, a + b + c, ans + 1, ans - 1, ans + 2];
    explain = `Both sides must be equal, like a balanced seesaw. The right side is ${b} + ${c} = ${b + c}. What plus ${a} makes ${b + c}? <b>${ans}</b>.`;
  } else if (t === 'symbol') {
    const n = U.randInt(2, 9);
    const sym = U.pick(['■', '▲', '●', '★']);
    const twice = U.random() < 0.5;
    ans = U.randInt(1, 10);
    const total = (twice ? 2 * n : n) + ans;
    lines = [`${sym} = ${n}`, twice ? `${sym} + ${sym} + ? = ${total}` : `${sym} + ? = ${total}`];
    ds = [total - n, total, n, ans + 1, ans - 1, total + n].filter((v) => v !== ans);
    explain = `Swap each ${sym} for ${n}: ${twice ? `${n} + ${n} = ${2 * n}` : `${sym} is ${n}`}. Then ${twice ? 2 * n : n} + ? = ${total}, so ? = <b>${ans}</b>.`;
  } else if (t === 'symbol2') {
    const n = U.randInt(2, 6), extra = U.randInt(1, 4);
    ans = 2 * n + extra;
    lines = [`■ = ${n}`, `▲ = ■ + ${extra}`, `▲ + ■ = ?`];
    ds = [n + extra, 2 * n, ans + 1, ans - 1, n + n + extra + extra];
    explain = `First find ▲: it is ■ + ${extra} = ${n} + ${extra} = ${n + extra}. Then ▲ + ■ = ${n + extra} + ${n} = <b>${ans}</b>.`;
  } else {
    const k = U.randInt(2, 5);
    ans = U.randInt(2, 10);
    const b = k * ans;
    lines = [`? × ${k} = ${b}`];
    ds = [b - k, b + k, k, ans + 1, ans - 1];
    explain = `What number times ${k} makes ${b}? ${b} ÷ ${k} = <b>${ans}</b>. Check: ${ans} × ${k} = ${b}. ✔`;
  }
  speak = 'Which number should replace the question mark? ' + lines.join('. ').replace(/\?/g, 'question mark');
  const o = U.options(ans, ds.filter((v) => v >= 0 && v !== ans));
  return {
    key: 'np|' + lines.join(';'),
    prompt: `<p class="q-text">Which number should replace the <b>?</b></p>
<div class="equation">${lines.map((l) => `<div>${l}</div>`).join('')}</div>`,
    options: o.options,
    answer: o.answer,
    explain,
    speak,
  };
}

T.push({
  id: 'q-analogies',
  battery: 'quant',
  name: 'Number Analogies',
  emoji: '↔️',
  summary: 'Pairs of numbers follow a secret rule. Find the rule and use it on a new number.',
  learn: `
<div class="card"><h2>What it looks like</h2>
<div class="pairs demo"><span class="pair">3 → 6</span><span class="pair">5 → 10</span><span class="pair">7 → ?</span></div>
<p>Each pair follows the <b>same rule</b>. Here the rule is "double it" (× 2), so 7 → <b>14</b>.</p></div>
<div class="card"><h2>How to solve it</h2><ol class="steps">
<li><b>Look at the first pair.</b> How do you get from the first number to the second? (3 → 6: "add 3"? "double"?)</li>
<li><b>Test it on the second pair.</b> "Add 3" gives 5 → 8. ✘ "Double" gives 5 → 10. ✔</li>
<li><b>Use the rule that works for both</b> on the last number: 7 doubled is 14.</li></ol></div>
<div class="card"><h2>Rules to try</h2><table class="tbl"><thead><tr><th>Rule</th><th>Example</th></tr></thead><tbody>
<tr><td>Add a number</td><td>4 → 7, 10 → 13 (+3)</td></tr>
<tr><td>Take away a number</td><td>9 → 5, 12 → 8 (−4)</td></tr>
<tr><td>Multiply</td><td>2 → 6, 4 → 12 (×3)</td></tr>
<tr><td>Half / divide</td><td>8 → 4, 20 → 10 (÷2)</td></tr>
<tr><td>Two steps</td><td>3 → 7, 5 → 11 (double, then +1)</td></tr></tbody></table></div>
<div class="tip">💡 If the numbers grow a <b>lot</b>, think multiply. If they grow a <b>little</b>, think add. And always check the rule on <b>both</b> pairs.</div>`,
  generate: analogyQ,
});

T.push({
  id: 'q-puzzles',
  battery: 'quant',
  name: 'Number Puzzles',
  emoji: '⚖️',
  summary: 'Find the missing number that makes both sides equal.',
  learn: `
<div class="card"><h2>What it looks like</h2>
<div class="equation demo"><div>? + 4 = 7 + 3</div></div>
<p>The <b>?</b> is a missing number. Both sides of the <b>=</b> must be worth the same, like a balanced seesaw. 7 + 3 = 10, and 6 + 4 = 10, so ? = <b>6</b>.</p></div>
<div class="card"><h2>How to solve it</h2><ol class="steps">
<li><b>Work out the side without the ?</b> first.</li>
<li><b>Ask: what number makes the other side equal?</b></li>
<li><b>Undo the sum.</b> If something was <i>added</i>, take it away. If something was <i>taken away</i>, think about the gap.</li>
<li><b>Check</b> by putting your answer back in place of the ?.</li></ol></div>
<div class="card"><h2>Shapes that stand for numbers</h2>
<div class="equation demo"><div>■ = 5</div><div>■ + ? = 9</div></div>
<p>Swap the ■ for 5 first: 5 + ? = 9, so ? = <b>4</b>. If one shape is built from another (▲ = ■ + 2), find that shape's number first.</p></div>
<div class="tip">💡 Watch the sign: <b>+</b>, <b>−</b> and <b>×</b> look different but are easy to misread when you rush.</div>`,
  generate: puzzleQ,
});

T.push({
  id: 'q-series',
  battery: 'quant',
  name: 'Number Series',
  emoji: '🔢',
  summary: 'Numbers follow a pattern. Work out what comes next.',
  learn: `
<div class="card"><h2>What it looks like</h2>
<div class="series demo"><span class="num">2</span><span class="num">5</span><span class="num">8</span><span class="num">11</span><span class="num q">?</span></div>
<p>Each number is 3 more than the one before, so the next is <b>14</b>.</p></div>
<div class="card"><h2>How to solve it</h2><ol class="steps">
<li><b>Write the jump</b> between each pair of numbers: +3, +3, +3.</li>
<li><b>Look for a pattern in the jumps.</b> Are they all the same? Getting bigger? Taking turns?</li>
<li><b>Use the pattern</b> to make one more jump.</li>
<li>If the jumps make no sense, try <b>multiplying</b> or look at <b>every other number</b>.</li></ol></div>
<div class="card"><h2>Patterns to look for</h2><table class="tbl"><thead><tr><th>Pattern</th><th>Example</th></tr></thead><tbody>
<tr><td>Same jump</td><td>4, 7, 10, 13 → 16 (+3 each time)</td></tr>
<tr><td>Going down</td><td>20, 16, 12, 8 → 4 (−4 each time)</td></tr>
<tr><td>Repeating</td><td>3, 8, 3, 8, 3 → 8</td></tr>
<tr><td>Growing jumps</td><td>1, 2, 4, 7, 11 → 16 (+1, +2, +3, +4, +5)</td></tr>
<tr><td>Taking turns</td><td>5, 9, 7, 11, 9 → 13 (+4, −2, +4, −2)</td></tr>
<tr><td>Doubling</td><td>3, 6, 12, 24 → 48 (×2)</td></tr>
<tr><td>Two patterns mixed</td><td>1, 10, 2, 12, 3, 14 → 4</td></tr></tbody></table></div>
<div class="tip">💡 Writing the jumps above the numbers on scrap paper makes the pattern pop out.</div>`,
  generate: seriesQ,
});
