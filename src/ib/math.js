// Multi-step word problems, generated fresh. level 1 = Grade 3, 2 = Grade 4, 3 = Grade 5.
import * as U from '../core/util.js';

const NAMES = ['Maya', 'Leo', 'Amira', 'Kai', 'Sofia', 'Noah', 'Priya', 'Ethan', 'Zara', 'Omar', 'Lily', 'Ben'];
const money = (c) => '$' + (c / 100).toFixed(2);
function fmtTime(m) {
  m = ((m % 1440) + 1440) % 1440;
  let h = Math.floor(m / 60);
  const mm = m % 60, ap = h >= 12 ? 'p.m.' : 'a.m.';
  h = h % 12 || 12;
  return `${h}:${String(mm).padStart(2, '0')} ${ap}`;
}
function durText(d) {
  const h = Math.floor(d / 60), m = d % 60;
  return [h ? `${h} hour${h > 1 ? 's' : ''}` : '', m ? `${m} minutes` : ''].filter(Boolean).join(' ');
}

// ---------- Math problem solving ----------
function mathQ(level) {
  const types =
    level === 1 ? ['twoStep', 'groups', 'share', 'compareDiff'] :
    level === 2 ? ['twoStep', 'groups', 'shareRem', 'money', 'time', 'rect', 'fraction'] :
    ['money', 'time', 'fraction', 'partWhole', 'rate', 'area2', 'shareRem'];
  const t = U.pick(types);
  const name = U.pick(NAMES), name2 = U.pick(NAMES.filter((n) => n !== name));
  let text, ans, ds, steps, fmt = (v) => String(v);
  if (t === 'twoStep') {
    const a = U.randInt(12, level === 1 ? 40 : 90), b = U.randInt(5, 30), c = U.randInt(3, Math.min(25, a + b - 2));
    const item = U.pick(['stickers', 'marbles', 'cards', 'beads']);
    text = `${name} has ${a} ${item}. ${name} gets ${b} more, then gives ${c} to ${name2}. How many ${item} does ${name} have now?`;
    ans = a + b - c;
    ds = [a + b, a + b + c, a - b + c, ans + 10, ans - 10, ans + 1];
    steps = [`First add the ${item} ${name} got: ${a} + ${b} = ${a + b}.`, `Then take away the ones given away: ${a + b} − ${c} = ${ans}.`];
  } else if (t === 'compareDiff') {
    const a = U.randInt(20, 60), b = U.randInt(5, a - 5);
    text = `${name} read ${a} pages. ${name2} read ${b} pages. How many more pages did ${name} read than ${name2}?`;
    ans = a - b;
    ds = [a + b, ans + 1, ans - 1, ans + 10, a];
    steps = [`"How many more" means find the difference.`, `${a} − ${b} = ${ans}.`];
  } else if (t === 'groups') {
    const g = U.randInt(2, level === 1 ? 5 : 9), e = U.randInt(2, level === 1 ? 10 : 12);
    const [box, thing] = U.pick([['boxes', 'crayons'], ['bags', 'apples'], ['rows', 'chairs'], ['packs', 'juice boxes'], ['teams', 'players']]);
    text = `There are ${g} ${box} with ${e} ${thing} in each. How many ${thing} are there in all?`;
    ans = g * e;
    ds = [g + e, ans + g, ans - e, ans + e, g * (e - 1) + 1];
    steps = [`Equal groups means multiply.`, `${g} × ${e} = ${ans}.`];
  } else if (t === 'share') {
    const k = U.randInt(2, 5), each = U.randInt(2, 10), total = k * each;
    text = `${name} shares ${total} cookies equally among ${k} friends. How many cookies does each friend get?`;
    ans = each;
    ds = [total - k, total + k, each + 1, each - 1, k];
    steps = [`Sharing equally means divide.`, `${total} ÷ ${k} = ${each}.`, `Check: ${k} × ${each} = ${total}. ✔`];
  } else if (t === 'shareRem') {
    const k = U.randInt(3, 8), full = U.randInt(3, 9), rem = U.randInt(1, k - 1), total = k * full + rem;
    if (U.random() < 0.5) {
      text = `${total} students are going on a trip. Each van holds ${k} students. How many vans are needed so that everyone can go?`;
      ans = full + 1;
      ds = [full, full + 2, rem, full - 1];
      steps = [`${total} ÷ ${k} = ${full} with ${rem} left over.`, `${full} vans are full, but the ${rem} student${rem > 1 ? 's' : ''} left over still need a van. So ${full + 1} vans are needed.`];
    } else {
      text = `${name} has ${total} stickers to put in a book, ${k} on each page. After filling as many pages as possible, how many stickers are left over?`;
      ans = rem;
      ds = [full, k - rem, rem + 1, full + 1, k];
      steps = [`${total} ÷ ${k} = ${full} with ${rem} left over.`, `${full} full pages use ${full * k} stickers. ${total} − ${full * k} = ${rem} left over.`];
    }
  } else if (t === 'money') {
    const p1 = Math.round(U.randInt(150, 650) / 5) * 5, p2 = Math.round(U.randInt(50, 300) / 5) * 5;
    const paid = p1 + p2 <= 1000 ? 1000 : 2000;
    text = `${name} buys a book for ${money(p1)} and a pen for ${money(p2)}. ${name} pays with a ${money(paid)} bill. How much change should ${name} get?`;
    ans = paid - p1 - p2;
    ds = [p1 + p2, paid - p1, ans + 100, ans - 10, ans + 10, paid - p2];
    fmt = money;
    steps = [`Total cost: ${money(p1)} + ${money(p2)} = ${money(p1 + p2)}.`, `Change: ${money(paid)} − ${money(p1 + p2)} = ${money(ans)}.`];
  } else if (t === 'time') {
    const start = U.randInt(96, 204) * 5;
    const dur = level === 2 ? U.pick([30, 45, 50, 70, 85, 95]) : U.randInt(13, 40) * 5;
    const act = U.pick(['Soccer practice', 'The movie', 'Swimming lessons', 'The school play']);
    text = `${act} starts at ${fmtTime(start)} and lasts ${durText(dur)}. What time does it end?`;
    ans = start + dur;
    ds = [ans + 60, ans - 60, ans + 10, ans - 10, start + (dur % 60)];
    fmt = fmtTime;
    const h = Math.floor(dur / 60), m = dur % 60;
    steps = [`Start at ${fmtTime(start)}.`];
    if (h) steps.push(`Add ${h} hour${h > 1 ? 's' : ''}: ${fmtTime(start + h * 60)}.`);
    if (m) steps.push(`Add ${m} minutes: ${fmtTime(ans)}. (Tip: go to the next o'clock first, then add the rest.)`);
  } else if (t === 'rect') {
    const L = U.randInt(4, 15), W = U.randInt(2, L - 1);
    if (U.random() < 0.5) {
      text = `A garden shaped like a rectangle is ${L} m long and ${W} m wide. ${name} wants to put a fence all the way around it. How many metres of fence are needed?`;
      ans = 2 * (L + W);
      ds = [L * W, L + W, ans + 2, 2 * L + W];
      fmt = (v) => v + ' m';
      steps = [`"All the way around" means the perimeter: add all 4 sides.`, `${L} + ${W} + ${L} + ${W} = ${ans} m.`];
    } else {
      text = `A rug shaped like a rectangle is ${L} m long and ${W} m wide. What is its area?`;
      ans = L * W;
      ds = [2 * (L + W), L + W, ans + L, ans - W];
      fmt = (v) => v + ' m²';
      steps = [`Area is how many 1-metre squares cover it: length × width.`, `${L} × ${W} = ${ans} m².`];
    }
  } else if (t === 'area2') {
    const a = U.randInt(3, 9), b = U.randInt(2, 6), c = U.randInt(2, 6), d = U.randInt(2, 5);
    text = `A room is made of two rectangles joined together. One part is ${a} m by ${b} m. The other part is ${c} m by ${d} m. What is the total area of the room?`;
    ans = a * b + c * d;
    ds = [a * b, c * d, (a + c) * (b + d), a + b + c + d, ans + 2];
    fmt = (v) => v + ' m²';
    steps = [`Find each part: ${a} × ${b} = ${a * b} m² and ${c} × ${d} = ${c * d} m².`, `Add them: ${a * b} + ${c * d} = ${ans} m².`];
  } else if (t === 'fraction') {
    const den = level === 2 ? U.pick([2, 3, 4, 5]) : U.pick([3, 4, 5, 6, 8]);
    const numr = level === 2 ? 1 : U.randInt(1, den - 1);
    const per = U.randInt(2, 8), total = den * per;
    ans = numr * per;
    text = `There are ${total} marbles in a jar. ${numr}/${den} of them are red. How many marbles are red?`;
    ds = [per, total - ans, ans + per, den, total - per];
    steps = [`Split ${total} into ${den} equal parts: ${total} ÷ ${den} = ${per} in each part.`, numr > 1 ? `${numr}/${den} means ${numr} of those parts: ${numr} × ${per} = ${ans}.` : `1/${den} is one part, so ${per} are red.`];
  } else if (t === 'partWhole') {
    const k = U.randInt(2, 4), small = U.randInt(3, 15), total = small * (k + 1);
    text = `${name} has ${k} times as many stamps as ${name2}. Together they have ${total} stamps. How many stamps does ${name2} have?`;
    ans = small;
    ds = [small * k, Math.round(total / k), total - k, small + k];
    steps = [`Draw a bar model: ${name2} gets 1 box and ${name} gets ${k} boxes. That's ${k + 1} equal boxes in all.`, `${total} ÷ ${k + 1} = ${small}. So ${name2} has ${small}, and ${name} has ${small * k}.`, `Check: ${small} + ${small * k} = ${total}. ✔`];
  } else {
    const r = U.randInt(3, 9), mins = U.randInt(4, 15), total = r * mins;
    text = `A tap fills a tub with ${r} litres of water every minute. How many minutes will it take to fill ${total} litres?`;
    ans = mins;
    ds = [total - r, total + r, mins + 1, mins - 1, r];
    fmt = (v) => v + ' minutes';
    steps = [`Each minute adds ${r} L. How many groups of ${r} make ${total}?`, `${total} ÷ ${r} = ${mins} minutes.`];
  }
  // Keep sensible wrong answers; top up with near misses if there are too few different ones.
  let pool = [...new Set(ds.filter((v) => v > 0 && v !== ans && Number.isInteger(v)))];
  const step = t === 'money' || t === 'time' ? 5 : 1;
  for (let k = 1; pool.length < 3; k++) {
    [ans + k * step, ans - k * step].forEach((v) => { if (v > 0 && pool.indexOf(v) < 0 && pool.length < 3) pool.push(v); });
  }
  const o = U.options(ans, pool, (v) => U.esc(fmt(v)));
  return {
    key: 'mp|' + text.replace(new RegExp(name + '|' + name2, 'g'), ''),
    prompt: `<p class="q-text">${text}</p>`,
    options: o.options,
    answer: o.answer,
    explain: `<ol class="steps">${steps.map((s) => `<li>${s}</li>`).join('')}</ol>`,
    speak: text,
  };
}


export const mathTopic = {
  id: 'ib-math',
  battery: 'ib',
  name: 'Math Problem Solving',
  emoji: '🧮',
  summary: 'Word problems with more than one step: read carefully, plan, solve and check.',
  levelNames: { 1: 'Grade 3', 2: 'Grade 4', 3: 'Grade 5' },
  learn: `
<div class="card"><h2>Why this matters</h2>
<p>Strong problem solving helps with school math marks, and some boards' IB applications include a math problem-solving task. The trick is not doing sums fast. It's working out <b>which</b> sums to do.</p></div>
<div class="card"><h2>The 5 steps</h2><ol class="steps">
<li><b>Read</b> the whole problem twice.</li>
<li><b>Find the question.</b> What exactly do they want? Underline it.</li>
<li><b>Pick out the numbers you need.</b> Some problems have numbers you don't need!</li>
<li><b>Plan</b>: draw a picture or a bar model, then decide: add, subtract, multiply or divide? Some problems need two steps.</li>
<li><b>Solve and check.</b> Does the answer make sense? Put it back into the story.</li></ol></div>
<div class="card"><h2>Clue words</h2><table class="tbl"><thead><tr><th>If the problem says…</th><th>Usually means</th></tr></thead><tbody>
<tr><td>in all, altogether, total, more (gets more)</td><td>add</td></tr>
<tr><td>left, how many more than, difference, gives away</td><td>subtract</td></tr>
<tr><td>each, groups of, rows of, times as many</td><td>multiply</td></tr>
<tr><td>shared equally, each gets, how many groups</td><td>divide</td></tr>
<tr><td>all the way around</td><td>perimeter (add the sides)</td></tr>
<tr><td>covers, surface</td><td>area (length × width)</td></tr></tbody></table></div>
<div class="tip">💡 <b>Leftovers matter.</b> If 26 kids need vans that hold 6, that's 4 full vans and 2 kids left over, so you need <b>5</b> vans!</div>`,
  generate: mathQ,
};
