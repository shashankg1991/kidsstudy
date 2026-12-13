// Non-verbal battery: Figure Matrices, Paper Folding, Figure Classification.
// Pictures are drawn fresh every time. level: 1 easy, 2 medium, 3 hard.
import * as U from '../core/util.js';
import { FIG } from './figures.js';

export const topics = [];
const T = topics;
const svg = (f, s) => FIG.svg(f, s || 84);

// ---------- Figure matrices ----------
const ROT_TEXT = { 90: 'turns a quarter turn clockwise ↻', 180: 'turns a half turn (upside down)', 270: 'turns a quarter turn counter-clockwise ↺' };

function matrixQ(level) {
  for (let tries = 0; tries < 300; tries++) {
    const n = level === 1 ? 1 : level === 2 ? U.pick([1, 2]) : 2;
    const rules = U.shuffle(['fill', 'size', 'count', 'rotate', 'shape']).slice(0, n);
    if (rules.indexOf('rotate') >= 0 && rules.indexOf('shape') >= 0) continue;
    const pool = rules.indexOf('rotate') >= 0 ? FIG.ROTATABLE : rules.indexOf('shape') >= 0 ? FIG.NONROT : FIG.BASIC;
    const A = FIG.rand({ shapes: pool, maxCount: rules.indexOf('count') >= 0 ? 3 : level === 1 ? 1 : 2 });
    const P = {};
    if (rules.indexOf('fill') >= 0) P.fill = U.pick(FIG.FILL_KEYS.filter((f) => f !== A.fill));
    if (rules.indexOf('count') >= 0) P.count = A.count === 3 ? -1 : A.count === 1 ? 1 : U.pick([1, -1]);
    if (rules.indexOf('rotate') >= 0) P.rotate = level === 1 ? U.pick([90, 180]) : U.pick([90, 180, 270]);
    if (rules.indexOf('shape') >= 0) P.shape = U.pick(FIG.NONROT.filter((s) => s !== A.shape));

    const apply = (f, only) => {
      const g = Object.assign({}, f);
      rules.forEach((r) => {
        if (only && only.indexOf(r) < 0) return;
        if (r === 'fill') g.fill = P.fill;
        if (r === 'size') g.big = !g.big;
        if (r === 'count') g.count = g.count + P.count;
        if (r === 'rotate') g.rot = (g.rot + P.rotate) % 360;
        if (r === 'shape') g.shape = P.shape;
      });
      return g;
    };

    // The bottom-left picture differs from the top-left in one way that the rule does not touch.
    const carrier = U.pick(['shape', 'fill', 'size'].filter((c) => rules.indexOf(c) < 0));
    const C = Object.assign({}, A);
    if (carrier === 'shape') {
      C.shape = U.pick(pool.filter((s) => s !== A.shape && s !== P.shape));
      C.rot = FIG.ROTATABLE.indexOf(C.shape) >= 0 ? (FIG.ROTATABLE.indexOf(A.shape) >= 0 ? A.rot : U.pick([0, 90, 180, 270])) : 0;
    } else if (carrier === 'fill') {
      C.fill = U.pick(FIG.FILL_KEYS.filter((f) => f !== A.fill));
    } else {
      C.big = !A.big;
    }
    const B = apply(A), D = apply(C);
    const k = FIG.key;
    if (k(B) === k(A) || k(D) === k(C) || k(D) === k(B) || k(C) === k(A)) continue;

    const ds = [C, B];
    if (n === 2) rules.forEach((r) => ds.push(apply(C, [r])));
    if (P.fill) ds.push(Object.assign({}, D, { fill: U.pick(FIG.FILL_KEYS.filter((f) => f !== P.fill)) }));
    if (P.count) {
      const c2 = D.count - 2 * P.count;
      if (c2 >= 1 && c2 <= 3) ds.push(Object.assign({}, D, { count: c2 }));
    }
    if (P.rotate) [90, 180, 270].filter((x) => x !== P.rotate).forEach((x) => ds.push(Object.assign({}, D, { rot: (C.rot + x) % 360 })));
    if (P.shape) ds.push(Object.assign({}, D, { shape: U.pick(FIG.NONROT.filter((s) => s !== P.shape && s !== C.shape)) }));
    ds.push(Object.assign({}, D, { fill: U.pick(FIG.FILL_KEYS.filter((f) => f !== D.fill)) }));
    ds.push(Object.assign({}, D, { big: !D.big }));

    const o = U.options(D, ds, (f) => svg(f), k);
    if (o.options.length < 4) continue;

    const texts = rules.map((r) => {
      if (r === 'fill') return `changes from ${A.fill} to ${P.fill}`;
      if (r === 'size') return A.big ? 'gets smaller' : 'gets bigger';
      if (r === 'count') return P.count > 0 ? 'gets one more shape' : 'loses one shape';
      if (r === 'rotate') return ROT_TEXT[P.rotate];
      return `changes from a ${A.shape} into a ${P.shape}`;
    });
    return {
      key: 'fm|' + [A, B, C].map(k).join('/'),
      figure: true,
      prompt: `<p class="q-text">The top two pictures go together. Which picture goes with the bottom one <b>in the same way</b>?</p>
<div class="matrix">
<div class="cell">${svg(A)}</div><div class="m-arrow">→</div><div class="cell">${svg(B)}</div>
<div class="cell">${svg(C)}</div><div class="m-arrow">→</div><div class="cell qmark">?</div>
</div>`,
      options: o.options,
      answer: o.answer,
      explain: `In the top row, the picture <b>${texts.join('</b> and <b>')}</b>. Do the same thing to the bottom picture, and keep everything else the same.`,
    };
  }
  throw new Error('matrixQ: could not build a question');
}

// ---------- Figure classification ----------
const PROPS = {
  shape: (f) => f.shape,
  fill: (f) => f.fill,
  count: (f) => f.count,
  sides: (f) => FIG.SIDES[f.shape],
  dir: (f) => (FIG.POINTERS.indexOf(f.shape) >= 0 ? f.rot : null),
};
function common(figs) {
  const c = {};
  Object.keys(PROPS).forEach((p) => {
    const v = PROPS[p](figs[0]);
    if (v === null || v === undefined) return;
    if (figs.every((f) => PROPS[p](f) === v)) c[p] = v;
  });
  return c;
}
const allOf = (f, c) => Object.keys(c).every((p) => PROPS[p](f) === c[p]);
const noneOf = (f, c) => Object.keys(c).every((p) => PROPS[p](f) !== c[p]);

function classQ(level) {
  const targets = level === 1 ? ['shape', 'fill'] : level === 2 ? ['shape', 'fill', 'count'] : ['count', 'sides', 'dir', 'fill'];
  for (let tries = 0; tries < 500; tries++) {
    const target = U.pick(targets);
    let cons;
    if (target === 'shape') { const s = U.pick(FIG.ALL); cons = { shape: s, maxCount: 3 }; }
    if (target === 'fill') { const fl = U.pick(FIG.FILL_KEYS); cons = { fill: fl, shapes: FIG.ALL, maxCount: 3 }; }
    if (target === 'count') { cons = { count: U.randInt(1, 3), shapes: FIG.ALL }; }
    if (target === 'sides') { cons = { shapes: FIG.FOUR, maxCount: 2 }; }
    if (target === 'dir') { cons = { shapes: FIG.POINTERS, rot: U.pick([0, 90, 180, 270]), maxCount: 2 }; }
    const three = [0, 1, 2].map(() => FIG.rand(cons));
    if (new Set(three.map(FIG.key)).size < 3) continue;
    const c = common(three);
    const allowed = target === 'shape' ? ['shape', 'sides'] : [target];
    if (!(target in c)) continue;
    if (Object.keys(c).some((x) => allowed.indexOf(x) < 0)) continue;

    let ans = null;
    for (let i = 0; i < 100 && !ans; i++) {
      const f = FIG.rand(cons);
      if (allOf(f, c) && !three.some((x) => FIG.key(x) === FIG.key(f))) ans = f;
    }
    if (!ans) continue;
    const ds = [];
    for (let i = 0; i < 300 && ds.length < 10; i++) {
      const f = FIG.rand({ shapes: FIG.ALL, maxCount: 3 });
      if (noneOf(f, c)) ds.push(f);
    }
    const o = U.options(ans, ds, (f) => svg(f), FIG.key);
    if (o.options.length < 4) continue;

    let why;
    if (target === 'shape') why = `All three pictures show <b>${FIG.PLURAL[c.shape]}</b>. The answer is the only other one with ${FIG.PLURAL[c.shape]}. The color, size and number don't matter here.`;
    if (target === 'fill') why = `All three are <b>${c.fill}</b>. The answer is the only other ${c.fill} one. The shapes are different, so shape doesn't matter here.`;
    if (target === 'count') why = `Every picture has exactly <b>${c.count} shape${c.count > 1 ? 's' : ''}</b>. The answer is the only other picture with ${c.count}.`;
    if (target === 'sides') why = 'All three shapes have <b>4 straight sides</b>, even though they look different. The answer is the only other 4-sided shape.';
    if (target === 'dir') why = `All three <b>point ${FIG.DIR[c.dir]}</b>. The answer is the only other one pointing ${FIG.DIR[c.dir]}.`;
    return {
      key: 'fc|' + three.map(FIG.key).join('/'),
      figure: true,
      prompt: `<p class="q-text">These three pictures are alike in some way. Which answer goes with them?</p>
<div class="row-figs">${three.map((f) => `<div class="cell">${svg(f)}</div>`).join('')}</div>`,
      options: o.options,
      answer: o.answer,
      explain: why,
    };
  }
  throw new Error('classQ: could not build a question');
}

// ---------- Paper folding ----------
let markerId = 0;
const S = (u) => 10 + u * 80;

function paperSVG(o) {
  const size = o.size || 96;
  const reg = o.reg || { x0: 0, x1: 1, y0: 0, y1: 1 };
  const id = 'ah' + ++markerId;
  let s = `<svg class="paper" viewBox="0 0 100 100" width="${size}" height="${size}" role="img" aria-label="${o.label || 'paper'}">`;
  s += `<defs><marker id="${id}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#ef4444"/></marker></defs>`;
  if (o.reg) s += '<rect x="10" y="10" width="80" height="80" fill="none" stroke="#cbd5e1" stroke-dasharray="3 3"/>';
  s += `<rect x="${S(reg.x0)}" y="${S(reg.y0)}" width="${(reg.x1 - reg.x0) * 80}" height="${(reg.y1 - reg.y0) * 80}" fill="#fff6cc" stroke="#334155" stroke-width="2"/>`;
  if (o.fold) {
    const { line, dir } = o.fold;
    if (line.axis === 'x') {
      const x = S(line.at), cy = S((reg.y0 + reg.y1) / 2), w = ((reg.x1 - reg.x0) * 80) / 4;
      const from = dir === 'L' ? x - w : x + w, to = dir === 'L' ? x + w : x - w;
      s += `<line x1="${x}" y1="${S(reg.y0)}" x2="${x}" y2="${S(reg.y1)}" stroke="#64748b" stroke-width="1.5" stroke-dasharray="4 3"/>`;
      s += `<path d="M${from},${cy} Q${x},${cy - 20} ${to},${cy}" fill="none" stroke="#ef4444" stroke-width="2.5" marker-end="url(#${id})"/>`;
    } else {
      const y = S(line.at), cx = S((reg.x0 + reg.x1) / 2), h = ((reg.y1 - reg.y0) * 80) / 4;
      const from = dir === 'T' ? y - h : y + h, to = dir === 'T' ? y + h : y - h;
      s += `<line x1="${S(reg.x0)}" y1="${y}" x2="${S(reg.x1)}" y2="${y}" stroke="#64748b" stroke-width="1.5" stroke-dasharray="4 3"/>`;
      s += `<path d="M${cx},${from} Q${cx + 18},${y} ${cx},${to}" fill="none" stroke="#ef4444" stroke-width="2.5" marker-end="url(#${id})"/>`;
    }
  }
  (o.holes || []).forEach(([x, y]) => {
    s += `<circle cx="${S(x)}" cy="${S(y)}" r="5" fill="#ffffff" stroke="#111827" stroke-width="2"/>`;
  });
  return s + '</svg>';
}

const FOLD_TEXT = { L: 'the left side is folded over to the right', R: 'the right side is folded over to the left', T: 'the top is folded down', B: 'the bottom is folded up' };

function paperQ(level) {
  for (let tries = 0; tries < 200; tries++) {
    // Easy: 1 fold. Medium: 2 folds in any direction. Hard: 3 folds (at most 2 across the same direction).
    let folds;
    if (level === 1) folds = [U.pick(['L', 'R', 'T', 'B'])];
    else if (level === 2) folds = [U.pick(['L', 'R', 'T', 'B']), U.pick(['L', 'R', 'T', 'B'])];
    else {
      const axes = U.pick([['x', 'x', 'y'], ['x', 'y', 'x'], ['y', 'x', 'x'], ['y', 'y', 'x'], ['y', 'x', 'y'], ['x', 'y', 'y']]);
      folds = axes.map((a) => (a === 'x' ? U.pick(['L', 'R']) : U.pick(['T', 'B'])));
    }
    let reg = { x0: 0, x1: 1, y0: 0, y1: 1 };
    const regs = [reg], lines = [];
    folds.forEach((f) => {
      const r = Object.assign({}, reg);
      if (f === 'L' || f === 'R') {
        const m = (r.x0 + r.x1) / 2;
        lines.push({ axis: 'x', at: m });
        if (f === 'L') r.x0 = m; else r.x1 = m;
      } else {
        const m = (r.y0 + r.y1) / 2;
        lines.push({ axis: 'y', at: m });
        if (f === 'T') r.y0 = m; else r.y1 = m;
      }
      reg = r;
      regs.push(r);
    });
    const cells = (a, b) => [1, 3, 5, 7].map((k) => k / 8).filter((c) => c > a && c < b);
    const spots = [];
    cells(reg.x0, reg.x1).forEach((x) => cells(reg.y0, reg.y1).forEach((y) => spots.push([x, y])));
    const punches = U.distinct(spots, spots.length > 1 && U.random() < 0.5 ? 2 : 1);
    const keyH = (h) => h.map((p) => p.map((v) => v.toFixed(3)).join(',')).sort().join(';');
    const dedupe = (h) => {
      const seen = new Set();
      return h.filter((p) => { const kk = keyH([p]); if (seen.has(kk)) return false; seen.add(kk); return true; });
    };
    const unfold = (holes, ls) => {
      let h = holes.slice();
      for (let i = ls.length - 1; i >= 0; i--) {
        const L = ls[i];
        h = h.concat(h.map(([x, y]) => (L.axis === 'x' ? [2 * L.at - x, y] : [x, 2 * L.at - y])));
      }
      return dedupe(h);
    };
    const inside = (h) => h.every(([x, y]) => x > 0 && x < 1 && y > 0 && y < 1);
    const correct = unfold(punches, lines);
    // Wrong answers: forgetting to unfold some folds, or mirroring across the wrong line.
    const ds = [punches.slice(), unfold(punches, lines.slice(-1))];
    if (lines.length > 1) ds.push(unfold(punches, lines.slice(0, 1)), unfold(punches, lines.slice(1)), unfold(punches, lines.slice(0, -1)));
    ds.push(unfold(punches, lines.map((L) => ({ axis: L.axis === 'x' ? 'y' : 'x', at: L.at }))));
    ds.push(correct.map(([x, y]) => [1 - x, 1 - y]));
    [[0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]].forEach(([dx, dy]) => {
      const sh = correct.map(([x, y]) => [x + dx, y + dy]);
      if (inside(sh)) ds.push(sh);
    });
    const o = U.options(correct, ds, (h) => paperSVG({ holes: h, size: 84, label: `paper with ${h.length} holes` }), keyH);
    if (o.options.length < 4) continue;

    const steps = folds.map((f, i) => `<div class="step"><div class="cell">${paperSVG({ reg: regs[i], fold: { line: lines[i], dir: f }, label: FOLD_TEXT[f] })}</div><span>${i + 1}. Fold</span></div>`);
    steps.push(`<div class="step"><div class="cell">${paperSVG({ reg: regs[folds.length], holes: punches, label: `folded paper with ${punches.length} hole${punches.length > 1 ? 's' : ''} punched` })}</div><span>${folds.length + 1}. Punch</span></div>`);
    return {
      key: 'pf|' + folds.join('') + '|' + keyH(punches),
      figure: true,
      prompt: `<p class="q-text">A square of paper is folded, then ${punches.length > 1 ? 'two holes are' : 'a hole is'} punched through it. What will it look like when it is <b>opened up</b>?</p>
<div class="steps-row">${steps.join('<div class="m-arrow">→</div>')}</div>`,
      options: o.options,
      answer: o.answer,
      explain: `First ${folds.map((f) => FOLD_TEXT[f]).join(', then ')}. Now open it back up one fold at a time, starting with the last fold. Each time you unfold, every hole gets a <b>mirror copy</b> on the other side of that fold line. ${punches.length} hole${punches.length > 1 ? 's' : ''} punched, ${folds.length} fold${folds.length > 1 ? 's' : ''}: the holes double ${folds.length === 1 ? 'once' : folds.length + ' times'} → <b>${correct.length} holes</b>.`,
    };
  }
  throw new Error('paperQ: could not build a question');
}

T.push({
  id: 'n-matrices',
  battery: 'nonverbal',
  name: 'Figure Matrices',
  emoji: '🧩',
  summary: 'The top pictures change in some way. Make the same change to the bottom picture.',
  learn: `
<div class="card"><h2>What it looks like</h2>
<p>You see a box with four spaces. The top row shows a picture and how it <b>changes</b>. The bottom row starts with a new picture and a <b>?</b>. You pick the picture that changes in the <b>same way</b>.</p>
<div class="matrix demo">
<div class="cell">${FIG.svg({ shape: 'circle', fill: 'white', big: true, count: 1, rot: 0 }, 70)}</div><div class="m-arrow">→</div><div class="cell">${FIG.svg({ shape: 'circle', fill: 'dark', big: true, count: 1, rot: 0 }, 70)}</div>
<div class="cell">${FIG.svg({ shape: 'square', fill: 'white', big: true, count: 1, rot: 0 }, 70)}</div><div class="m-arrow">→</div><div class="cell">${FIG.svg({ shape: 'square', fill: 'dark', big: true, count: 1, rot: 0 }, 70)}</div>
</div>
<p>The white circle turns dark, so the white square turns dark too.</p></div>
<div class="card"><h2>How to solve it</h2><ol class="steps">
<li><b>Look only at the top row.</b> Say out loud what changed: "It got darker."</li>
<li><b>Go through the checklist</b> below so you don't miss a second change.</li>
<li><b>Do the same change</b> to the bottom-left picture in your head.</li>
<li><b>Cross out</b> answers that are wrong in any way. Be careful: some wrong answers make only <i>part</i> of the change.</li></ol></div>
<div class="card"><h2>The change checklist</h2><table class="tbl"><thead><tr><th>Ask yourself</th><th>Example</th></tr></thead><tbody>
<tr><td>Did the <b>shape</b> change?</td><td>circle → square</td></tr>
<tr><td>Did the <b>shading</b> change?</td><td>white → gray → dark</td></tr>
<tr><td>Did the <b>size</b> change?</td><td>big → small</td></tr>
<tr><td>Did the <b>number</b> change?</td><td>1 star → 2 stars</td></tr>
<tr><td>Did it <b>turn</b>?</td><td>arrow up → arrow right (a quarter turn)</td></tr></tbody></table></div>
<div class="tip">💡 Sometimes <b>two</b> things change at once, like bigger <i>and</i> darker. Check every item on the list!</div>`,
  generate: matrixQ,
});

T.push({
  id: 'n-paper',
  battery: 'nonverbal',
  name: 'Paper Folding',
  emoji: '📄',
  summary: 'Paper is folded and a hole is punched. Picture where the holes will be when it opens.',
  learn: `
<div class="card"><h2>What it looks like</h2>
<p>A square piece of paper is <b>folded</b> (the red arrow shows which way), then a hole is <b>punched</b> through all the layers. You pick what the paper looks like when it is <b>unfolded</b>.</p>
<div class="steps-row demo">
<div class="step"><div class="cell">${paperSVG({ reg: { x0: 0, x1: 1, y0: 0, y1: 1 }, fold: { line: { axis: 'x', at: 0.5 }, dir: 'L' } })}</div><span>1. Fold</span></div><div class="m-arrow">→</div>
<div class="step"><div class="cell">${paperSVG({ reg: { x0: 0.5, x1: 1, y0: 0, y1: 1 }, holes: [[0.625, 0.375]] })}</div><span>2. Punch</span></div><div class="m-arrow">→</div>
<div class="step"><div class="cell">${paperSVG({ holes: [[0.625, 0.375], [0.375, 0.375]] })}</div><span>3. Open</span></div></div>
<p>The punch goes through <b>two layers</b>, so there are <b>two holes</b>, one on each side of the fold, like a mirror.</p></div>
<div class="card"><h2>How to solve it</h2><ol class="steps">
<li><b>Count the folds.</b> 1 fold makes 2 layers (2 holes). 2 folds make 4 layers (4 holes).</li>
<li><b>Unfold backwards</b>, starting with the last fold.</li>
<li>Each time you unfold, <b>copy every hole like a mirror</b> across the fold line. A hole close to the fold line gets a copy close to it on the other side.</li>
<li><b>Count the holes</b> in each answer first. That rules out a lot of them fast.</li></ol></div>
<div class="tip">✂️ <b>Try it for real!</b> Fold a sheet of paper, poke a hole with a pencil, and unfold it. Doing it a few times makes these questions much easier.</div>`,
  generate: paperQ,
});

T.push({
  id: 'n-classify',
  battery: 'nonverbal',
  name: 'Figure Classification',
  emoji: '🔷',
  summary: 'Three pictures are alike in some way. Find the picture that belongs with them.',
  learn: `
<div class="card"><h2>What it looks like</h2>
<p>You see three pictures that are alike in some way. You pick the answer that is alike in the <b>same way</b>.</p>
<div class="row-figs demo">
<div class="cell">${FIG.svg({ shape: 'star', fill: 'dark', big: true, count: 1, rot: 0 }, 70)}</div>
<div class="cell">${FIG.svg({ shape: 'circle', fill: 'dark', big: false, count: 2, rot: 0 }, 70)}</div>
<div class="cell">${FIG.svg({ shape: 'square', fill: 'dark', big: true, count: 1, rot: 0 }, 70)}</div></div>
<p>The shapes are all different, but they are <b>all dark</b>. So the answer is the only dark picture.</p></div>
<div class="card"><h2>How to solve it</h2><ol class="steps">
<li><b>Find what is the SAME</b> in all three pictures. Go through the list: shape, shading, number of shapes, number of sides, which way it points.</li>
<li><b>Ignore what is different.</b> If the shapes are all different, shape is not the rule.</li>
<li><b>Check each answer</b> against the rule. Only one fits.</li></ol></div>
<div class="tip">💡 The rule can be sneaky. A square, a diamond and a trapezoid look different, but they all have <b>4 sides</b>.</div>`,
  generate: classQ,
});
