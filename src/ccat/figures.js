// Draws the shapes used by the non-verbal puzzles as SVG.
import * as U from '../core/util.js';

export const FIG = (function () {
  const FILLS = { white: '#ffffff', gray: '#a3aab5', dark: '#1f2937' };
  const FILL_KEYS = Object.keys(FILLS);
  const ROTATABLE = ['arrow', 'triangle', 'trapezoid'];
  const POINTERS = ['arrow', 'triangle'];
  const BASIC = ['circle', 'square', 'triangle', 'diamond', 'pentagon', 'hexagon', 'star', 'arrow', 'trapezoid'];
  const NONROT = BASIC.filter((s) => ROTATABLE.indexOf(s) < 0);
  const FOUR = ['square', 'diamond', 'trapezoid', 'rectangle'];
  const ALL = BASIC.concat(['rectangle']);
  const SIDES = {
    circle: null, star: null, square: 4, rectangle: 4, diamond: 4, trapezoid: 4,
    triangle: 3, pentagon: 5, hexagon: 6, arrow: 7,
  };
  const PLURAL = {
    circle: 'circles', square: 'squares', rectangle: 'rectangles', diamond: 'diamonds',
    trapezoid: 'trapezoids', triangle: 'triangles', pentagon: 'pentagons', hexagon: 'hexagons',
    arrow: 'arrows', star: 'stars',
  };
  const DIR = { 0: 'up', 90: 'right', 180: 'down', 270: 'left' };

  function pts(list) {
    return list.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
  }
  function regular(n, cx, cy, r, start) {
    const a = [];
    for (let i = 0; i < n; i++) {
      const t = ((start + (360 * i) / n) * Math.PI) / 180;
      a.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]);
    }
    return a;
  }
  function starPts(cx, cy, r) {
    const a = [];
    for (let i = 0; i < 10; i++) {
      const rr = i % 2 ? r * 0.45 : r;
      const t = ((-90 + 36 * i) * Math.PI) / 180;
      a.push([cx + rr * Math.cos(t), cy + rr * Math.sin(t)]);
    }
    return a;
  }

  function shapeEl(shape, cx, cy, r, rot, fill) {
    const st = `fill="${FILLS[fill]}" stroke="#111827" stroke-width="2.5" stroke-linejoin="round"`;
    const tr = rot ? ` transform="rotate(${rot} ${cx} ${cy})"` : '';
    let p;
    switch (shape) {
      case 'circle':
        return `<circle cx="${cx}" cy="${cy}" r="${(r * 0.9).toFixed(1)}" ${st}/>`;
      case 'square':
        p = [[cx - r * 0.8, cy - r * 0.8], [cx + r * 0.8, cy - r * 0.8], [cx + r * 0.8, cy + r * 0.8], [cx - r * 0.8, cy + r * 0.8]];
        break;
      case 'rectangle':
        p = [[cx - r, cy - r * 0.55], [cx + r, cy - r * 0.55], [cx + r, cy + r * 0.55], [cx - r, cy + r * 0.55]];
        break;
      case 'diamond':
        p = regular(4, cx, cy, r, -90);
        break;
      case 'triangle':
        p = regular(3, cx, cy + r * 0.12, r, -90);
        break;
      case 'pentagon':
        p = regular(5, cx, cy + r * 0.05, r, -90);
        break;
      case 'hexagon':
        p = regular(6, cx, cy, r, 0);
        break;
      case 'star':
        p = starPts(cx, cy + r * 0.05, r);
        break;
      case 'arrow':
        p = [[cx, cy - r], [cx + r * 0.8, cy - r * 0.05], [cx + r * 0.3, cy - r * 0.05], [cx + r * 0.3, cy + r],
          [cx - r * 0.3, cy + r], [cx - r * 0.3, cy - r * 0.05], [cx - r * 0.8, cy - r * 0.05]];
        break;
      case 'trapezoid':
        p = [[cx - r * 0.5, cy - r * 0.6], [cx + r * 0.5, cy - r * 0.6], [cx + r, cy + r * 0.6], [cx - r, cy + r * 0.6]];
        break;
    }
    return `<polygon points="${pts(p)}" ${st}${tr}/>`;
  }

  const LAYOUT = { 1: [[50, 50]], 2: [[28, 50], [72, 50]], 3: [[29, 31], [71, 31], [50, 72]] };
  const RADIUS = { 1: { big: 36, small: 20 }, 2: { big: 19, small: 12 }, 3: { big: 17, small: 11 } };

  function describe(s) {
    const c = s.count || 1;
    const name = c > 1 ? PLURAL[s.shape] : s.shape;
    const dir = POINTERS.indexOf(s.shape) >= 0 ? ' pointing ' + DIR[s.rot || 0] : '';
    return `${c} ${s.big ? 'big' : 'small'} ${s.fill} ${name}${dir}`;
  }

  function svg(spec, size) {
    size = size || 88;
    const c = spec.count || 1;
    const r = RADIUS[c][spec.big ? 'big' : 'small'];
    const body = LAYOUT[c].map(([x, y]) => shapeEl(spec.shape, x, y, r, spec.rot || 0, spec.fill)).join('');
    return `<svg class="fig" viewBox="0 0 100 100" width="${size}" height="${size}" role="img" aria-label="${U.esc(describe(spec))}">${body}</svg>`;
  }

  function key(s) {
    return [s.shape, s.fill, s.big ? 1 : 0, s.count || 1, s.rot || 0].join('|');
  }

  // A random figure. Options: shape, shapes, fill, big, count, maxCount, rot.
  function rand(o) {
    o = o || {};
    const shape = o.shape || U.pick(o.shapes || BASIC);
    return {
      shape,
      fill: o.fill || U.pick(FILL_KEYS),
      big: o.big !== undefined ? o.big : U.random() < 0.5,
      count: o.count || U.randInt(1, o.maxCount || 1),
      rot: ROTATABLE.indexOf(shape) >= 0 ? (o.rot !== undefined ? o.rot : U.pick([0, 90, 180, 270])) : 0,
    };
  }

  return { FILLS, FILL_KEYS, ROTATABLE, POINTERS, BASIC, NONROT, FOUR, ALL, SIDES, PLURAL, DIR, svg, key, rand, describe };
})();
