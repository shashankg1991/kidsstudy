// Robot maze engine. Levels and programs follow content/coding/*.json (see the README "Coding levels" section).
// Grid: '#' wall, '.' floor, 'R' start, 'G' goal, '*' star. Outside the grid is a wall.
// Success: the moment the robot stands on G with every star collected.

export const DIRS = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
const ORDER = ['N', 'E', 'S', 'W'];
const ABS = { up: 'N', down: 'S', left: 'W', right: 'E' };
export const MAX_STEPS = 1000;

export function parseLevel(lv) {
  const rows = lv.grid;
  const h = rows.length, w = rows[0].length;
  let start = null, goal = null;
  const stars = [];
  rows.forEach((r, y) =>
    [...r].forEach((ch, x) => {
      if (ch === 'R') start = { x, y };
      if (ch === 'G') goal = { x, y };
      if (ch === '*') stars.push(x + ',' + y);
    }),
  );
  return { w, h, rows, start, goal, stars, dir: lv.dir || 'E' };
}
export const isWall = (P, x, y) => x < 0 || y < 0 || x >= P.w || y >= P.h || P.rows[y][x] === '#';

// ---------- Program nodes ----------
// JSON form (in level files): "forward" | {"repeat":n,"do":[…]} | {"until":"goal","do":[…]} | {"if":cond,"then":[…],"else":[…]} | "F"
// Editor form: { op, id, n?, cond?, body?, then?, else? }
let nextId = 1;
export function fromJSON(list) {
  return (list || []).map((x) => {
    const id = nextId++;
    if (typeof x === 'string') return { op: x, id };
    if (x.repeat !== undefined) return { op: 'repeat', id, n: x.repeat, body: fromJSON(x.do) };
    if (x.until !== undefined) return { op: 'until', id, body: fromJSON(x.do) };
    if (x.if !== undefined) return { op: 'if', id, cond: x.if, then: fromJSON(x.then), else: fromJSON(x.else) };
    return { op: String(x), id };
  });
}
export const programFromJSON = (p) => (Array.isArray(p) ? { main: fromJSON(p), F: [] } : { main: fromJSON((p || {}).main), F: fromJSON((p || {}).F) });
export const makeNode = (op) => {
  const id = nextId++;
  if (op === 'repeat') return { op, id, n: 2, body: [] };
  if (op === 'until') return { op, id, body: [] };
  if (op === 'if') return { op, id, cond: 'wallAhead', then: [], else: [] };
  return { op, id };
};

export function count(list) {
  return list.reduce((s, n) => s + 1 + (n.body ? count(n.body) : 0) + (n.then ? count(n.then) : 0) + (n.else ? count(n.else) : 0), 0);
}
export const countProgram = (prog) => count(prog.main) + count(prog.F || []);

// ---------- Run ----------
// Returns { frames: [{x, y, dir, got, id, event}], result: 'success'|'crash'|'incomplete'|'timeout'|'stuck', end }
export function simulate(lv, prog) {
  const P = parseLevel(lv);
  let x = P.start.x, y = P.start.y, dir = P.dir;
  const got = new Set();
  const frames = [{ x, y, dir, got: 0, id: null }];
  let steps = 0, result = null;
  const STOP = {};
  const won = () => x === P.goal.x && y === P.goal.y && got.size === P.stars.length;
  const ahead = () => isWall(P, x + DIRS[dir][0], y + DIRS[dir][1]);

  function move(d, id) {
    const nx = x + DIRS[d][0], ny = y + DIRS[d][1];
    steps++;
    if (isWall(P, nx, ny)) {
      frames.push({ x, y, dir, got: got.size, id, event: 'crash', tx: nx, ty: ny });
      result = 'crash';
      throw STOP;
    }
    x = nx;
    y = ny;
    if (P.stars.includes(x + ',' + y)) got.add(x + ',' + y);
    frames.push({ x, y, dir, got: got.size, id });
    if (won()) {
      result = 'success';
      throw STOP;
    }
    if (steps >= MAX_STEPS) {
      result = 'timeout';
      throw STOP;
    }
  }
  function turn(by, id) {
    steps++;
    dir = ORDER[(ORDER.indexOf(dir) + by + 4) % 4];
    frames.push({ x, y, dir, got: got.size, id });
    if (steps >= MAX_STEPS) {
      result = 'timeout';
      throw STOP;
    }
  }
  function test(cond) {
    if (cond === 'wallAhead') return ahead();
    if (cond === 'pathAhead') return !ahead();
    if (cond === 'onStar') return P.stars.includes(x + ',' + y);
    return false;
  }
  function run(list, depth) {
    for (const n of list) {
      if (ABS[n.op]) {
        dir = ABS[n.op];
        move(dir, n.id);
      } else if (n.op === 'forward') move(dir, n.id);
      else if (n.op === 'turnLeft') turn(-1, n.id);
      else if (n.op === 'turnRight') turn(1, n.id);
      else if (n.op === 'repeat') for (let k = 0; k < n.n; k++) run(n.body, depth);
      else if (n.op === 'until') {
        let guard = 0;
        while (!won()) {
          const before = steps;
          run(n.body, depth);
          if (steps === before || ++guard > MAX_STEPS) {
            result = 'stuck';
            throw STOP;
          }
        }
      } else if (n.op === 'if') run(test(n.cond) ? n.then : n.else, depth);
      else if (n.op === 'F' && depth === 0) run(prog.F || [], 1);
    }
  }
  try {
    run(prog.main, 0);
    result = won() ? 'success' : 'incomplete';
  } catch (e) {
    if (e !== STOP) throw e;
  }
  return { frames, result, end: { x, y, dir } };
}

// ---------- Code view (Python-style) ----------
const PY = { up: 'move_up()', down: 'move_down()', left: 'move_left()', right: 'move_right()', forward: 'forward()', turnLeft: 'turn_left()', turnRight: 'turn_right()', F: 'F()' };
const COND = { wallAhead: 'wall_ahead()', pathAhead: 'path_ahead()', onStar: 'on_star()' };
function lines(list, ind) {
  const pad = '    '.repeat(ind);
  if (!list.length) return [pad + 'pass'];
  return list.flatMap((n) => {
    if (n.op === 'repeat') return [`${pad}for i in range(${n.n}):`, ...lines(n.body, ind + 1)];
    if (n.op === 'until') return [`${pad}while not at_goal():`, ...lines(n.body, ind + 1)];
    if (n.op === 'if') return [`${pad}if ${COND[n.cond]}:`, ...lines(n.then, ind + 1), ...(n.else.length ? [`${pad}else:`, ...lines(n.else, ind + 1)] : [])];
    return [pad + (PY[n.op] || n.op)];
  });
}
export function toCode(prog) {
  const out = [];
  if (prog.F && prog.F.length) out.push('def F():', ...lines(prog.F, 1), '');
  out.push(...(prog.main.length ? lines(prog.main, 0) : ['# empty: add some blocks!']));
  return out.join('\n');
}
