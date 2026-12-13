// Coding: robot maze puzzles. Kindergarten uses arrow blocks; Grade 3 uses forward/turn blocks with loops,
// functions and "if" blocks, and can see the program as Python-style code.
import * as U from '../core/util.js';
import * as C from '../core/completion.js';
import { list } from '../content.js';
import { store, save, activeTrack } from '../core/store.js';
import { route } from '../core/router.js';
import { setView, crumbs, $id, onCleanup } from '../core/ui.js';
import { speak } from '../core/speech.js';
import { track } from '../core/track.js';
import { sample } from '../core/checkup.js';
import { parseLevel, simulate, programFromJSON, makeNode, count, countProgram, toCode } from './engine.js';

const UNITS = list('coding/units');
const LEVELS = list('coding/levels-k').concat(list('coding/levels-g3'));
const levelById = (id) => LEVELS.find((l) => l.id === id);
const unitLevels = (u) => LEVELS.filter((l) => l.unit === u.id);
const trackUnits = (t) => UNITS.filter((u) => u.track === t);

const ICON = { up: '⬆️', down: '⬇️', left: '⬅️', right: '➡️', forward: '⬆️', turnLeft: '↪️', turnRight: '↩️', repeat: '🔁', until: '🔄', if: '❓', F: '🧩' };
const LABEL = { up: 'up', down: 'down', left: 'left', right: 'right', forward: 'forward', turnLeft: 'turn left', turnRight: 'turn right', repeat: 'repeat', until: 'until the flag', if: 'if', F: 'F' };
const COND_LABEL = { wallAhead: 'wall ahead', pathAhead: 'path ahead', onStar: 'on a star' };
const ROT = { N: 0, E: 90, S: 180, W: 270 };

const lvState = (id) => store.coding[id] || null;
const solvedIn = (u) => unitLevels(u).filter((l) => (lvState(l.id) || {}).solved).length;
const starsOf = (n) => '⭐'.repeat(n) + '<span class="dim">☆</span>'.repeat(3 - n);

// ---------- Home ----------
function home(which) {
  const t = which === 'k' || which === 'g3' ? which : activeTrack();
  const other = t === 'k' ? 'g3' : 'k';
  const units = trackUnits(t);
  setView(`${crumbs([['Coding']])}
<section class="hero coding"><h1>🤖 Coding</h1>
<p>Help Robo reach the flag 🏁 by giving it instructions. Coding is putting steps in the right order, repeating them with loops, and fixing mistakes (debugging). Real programmers do the same!</p>
<div class="row"><a class="btn small" href="#/coding/track/${other}">Show ${other === 'k' ? 'kindergarten' : 'Grade 3'} puzzles</a></div></section>
${units.length ? units.map((u) => {
    const ls = unitLevels(u);
    return `<section class="battery coding"><h2><span>${u.emoji} ${u.title}</span> <small>${solvedIn(u)} of ${ls.length} solved</small></h2>
<div class="row"><a class="btn small" href="#/coding/unit/${u.id}">📖 What is it?</a></div>
<div class="level-grid">${ls.map((l, i) => {
      const s = lvState(l.id);
      return `<a class="level-tile ${s && s.solved ? 'solved' : ''}" href="#/coding/level/${l.id}"><b>${i + 1}</b><span>${s && s.solved ? starsOf(s.stars) : ''}</span></a>`;
    }).join('')}</div></section>`;
  }).join('') : '<p class="card">Puzzles are on the way.</p>'}`);
}

function unitPage(id) {
  const u = UNITS.find((x) => x.id === id);
  if (!u) return home();
  const first = unitLevels(u).find((l) => !(lvState(l.id) || {}).solved) || unitLevels(u)[0];
  setView(`<div class="coding">${crumbs([['Coding', '#/coding'], [u.title]])}<h1>${u.emoji} ${u.title}</h1>
<div class="card learn">${u.concept}</div>
<div class="row"><button class="btn" id="read" type="button">🔊 Read to me</button>${first ? `<a class="btn primary big" href="#/coding/level/${first.id}">Start puzzles →</a>` : ''}</div></div>`);
  $id('read').addEventListener('click', () => speak(document.querySelector('.learn').innerText, 'en-CA'));
}

// ---------- Level ----------
function levelPage(id) {
  const lv = levelById(id);
  if (!lv) return home();
  const P = parseLevel(lv);
  const kid = lv.mode === 'arrows';
  const unit = UNITS.find((u) => u.id === lv.unit) || { title: 'Puzzles', emoji: '🤖' };
  const ls = unitLevels(unit);
  const idx = ls.indexOf(lv);
  const next = ls[idx + 1] || LEVELS[LEVELS.indexOf(lv) + 1];
  const prog = programFromJSON(lv.start || (lv.functions ? { main: [], F: [] } : []));
  const best = programFromJSON(lv.solution);
  const bestCount = countProgram(best);
  let cursor = { list: prog.main, index: prog.main.length };
  let fails = 0, timer = null, running = false, showCode = false;

  setView(`<div class="coding">${crumbs([['Coding', '#/coding'], [unit.title, '#/coding/unit/' + unit.id], [`Puzzle ${idx + 1}`]])}
<div class="practice-head"><h1>${unit.emoji} ${idx + 1}. ${U.esc(lv.title)}</h1><div class="row">${lv.maxBlocks ? `<span class="pill" id="count"></span>` : '<span class="pill" id="count"></span>'}</div></div>
${lv.intro ? `<p class="lead">${U.esc(lv.intro)}</p>` : ''}
${lv.start ? '<p class="tip">🐞 This program has a bug. Run it, see what goes wrong, then fix it.</p>' : ''}
<div class="code-layout ${kid ? 'kid' : ''}">
<div><div class="maze" id="maze" style="--cols:${P.w};--rows:${P.h}">${P.rows.map((r, y) => [...r].map((ch, x) => `<div class="cell ${ch === '#' ? 'wall' : ''}" data-xy="${x},${y}">${ch === '#' ? '' : ch === 'G' ? '🏁' : ch === '*' ? '<span class="star">⭐</span>' : ''}</div>`).join('')).join('')}<div class="robot" id="robot">🤖<i class="facing"></i></div></div>
<p class="msg" id="msg"></p></div>
<div class="code-side">
<div class="palette" id="palette">${lv.blocks.map((b) => `<button class="pal pal-${b}" type="button" data-op="${b}">${ICON[b] || ''} ${LABEL[b] || b}</button>`).join('')}</div>
<p class="muted small-note">${kid ? 'Tap the arrows to build Robo\'s path. Tap a block to add after it; ✕ removes it.' : 'Tap a block to add after it, or tap inside a box to add there. ✕ removes a block.'}</p>
<div id="program" class="program"></div>
<div class="row run-row"><button class="btn primary big" id="run" type="button">▶ Run</button><button class="btn" id="reset" type="button">↺ Reset</button><button class="btn" id="clear" type="button">🗑 Clear</button>${kid ? '' : '<button class="btn" id="codeBtn" type="button">&lt;/&gt; Code</button>'}<button class="btn" id="hint" type="button">💡 Hint</button></div>
<pre class="code-view" id="code" hidden></pre>
<div id="after"></div></div></div></div>`);

  const maze = $id('maze'), robot = $id('robot'), msg = $id('msg');
  onCleanup(() => clearTimeout(timer));

  function place(f, instant) {
    robot.style.transition = instant ? 'none' : '';
    robot.style.left = `calc(${f.x} * 100% / ${P.w})`;
    robot.style.top = `calc(${f.y} * 100% / ${P.h})`;
    robot.querySelector('.facing').style.transform = `rotate(${ROT[f.dir]}deg)`;
    robot.classList.toggle('turtle', !kid);
  }
  function resetMaze() {
    clearTimeout(timer);
    running = false;
    maze.querySelectorAll('.star').forEach((s) => s.classList.remove('got'));
    maze.querySelectorAll('.cell.bump').forEach((c) => c.classList.remove('bump'));
    robot.classList.remove('crashed', 'won');
    place({ x: P.start.x, y: P.start.y, dir: P.dir }, true);
    msg.textContent = '';
    document.querySelectorAll('.blk.running').forEach((b) => b.classList.remove('running'));
  }

  // ----- editor -----
  const containers = new Map(); // list id → array
  let listSeq = 0;
  function listHTML(arr, cls) {
    const lid = ++listSeq;
    containers.set(lid, arr);
    const caretHere = (i) => (cursor.list === arr && cursor.index === i ? '<span class="caret"></span>' : '');
    return `<div class="prog-list ${cls || ''} ${cursor.list === arr ? 'target' : ''}" data-lid="${lid}">${arr.map((n, i) => caretHere(i) + nodeHTML(n, lid, i)).join('')}${caretHere(arr.length)}${arr.length ? '' : '<span class="empty-hint">tap to add here</span>'}</div>`;
  }
  function nodeHTML(n, lid, i) {
    const x = `<button class="x" type="button" data-del="${lid}:${i}" title="Remove">✕</button>`;
    if (n.op === 'repeat')
      return `<div class="blk box blk-repeat" data-id="${n.id}" data-at="${lid}:${i}"><div class="blk-head">🔁 repeat <button class="mini" type="button" data-n="${n.id}:-1">−</button><b>${n.n}</b><button class="mini" type="button" data-n="${n.id}:1">+</button> times ${x}</div>${listHTML(n.body)}</div>`;
    if (n.op === 'until') return `<div class="blk box blk-until" data-id="${n.id}" data-at="${lid}:${i}"><div class="blk-head">🔄 repeat until 🏁 ${x}</div>${listHTML(n.body)}</div>`;
    if (n.op === 'if')
      return `<div class="blk box blk-if" data-id="${n.id}" data-at="${lid}:${i}"><div class="blk-head">❓ if <button class="mini cond" type="button" data-cond="${n.id}">${COND_LABEL[n.cond]}</button> ${x}</div>${listHTML(n.then)}<div class="blk-head else">otherwise</div>${listHTML(n.else)}</div>`;
    return `<div class="blk blk-${n.op} ${kid ? 'kid' : ''}" data-id="${n.id}" data-at="${lid}:${i}">${ICON[n.op] || ''}${kid ? '' : ' ' + (LABEL[n.op] || n.op)}${x}</div>`;
  }
  const findNode = (arr, id) => {
    for (const n of arr) {
      if (n.id === id) return n;
      for (const k of ['body', 'then', 'else']) if (n[k]) { const f = findNode(n[k], id); if (f) return f; }
    }
    return null;
  };
  function renderProgram() {
    containers.clear();
    listSeq = 0;
    const el = $id('program');
    el.innerHTML = lv.functions
      ? `<p class="prog-label">Main program</p>${listHTML(prog.main, 'main')}<p class="prog-label">🧩 Function F (runs when you use the F block)</p>${listHTML(prog.F, 'func')}`
      : listHTML(prog.main, 'main');
    const used = countProgram(prog);
    $id('count').textContent = lv.maxBlocks ? `Blocks: ${used} / ${lv.maxBlocks}` : `Blocks: ${used}`;
    $id('count').classList.toggle('over', !!lv.maxBlocks && used > lv.maxBlocks);
    document.querySelectorAll('#palette .pal').forEach((b) => (b.disabled = !!lv.maxBlocks && used >= lv.maxBlocks));
    if (showCode) $id('code').textContent = toCode(prog);
  }
  $id('program').addEventListener('click', (e) => {
    if (running) return;
    const t = e.target;
    if (t.dataset.del) {
      const [lid, i] = t.dataset.del.split(':').map(Number);
      const arr = containers.get(lid);
      arr.splice(i, 1);
      cursor = { list: arr, index: Math.min(i, arr.length) };
      return renderProgram();
    }
    if (t.dataset.n) {
      const [id, d] = t.dataset.n.split(':').map(Number);
      const n = findNode(prog.main.concat(prog.F), id);
      n.n = Math.max(2, Math.min(10, n.n + d));
      return renderProgram();
    }
    if (t.dataset.cond) {
      const n = findNode(prog.main.concat(prog.F), +t.dataset.cond);
      const order = ['wallAhead', 'pathAhead', 'onStar'];
      n.cond = order[(order.indexOf(n.cond) + 1) % order.length];
      return renderProgram();
    }
    const blk = t.closest('.blk');
    const lst = t.closest('.prog-list');
    if (blk && (!lst || blk.contains(lst) === false || t.closest('.blk-head'))) {
      // tapped a block (or a box's header): add after it
      const [lid, i] = blk.dataset.at.split(':').map(Number);
      cursor = { list: containers.get(lid), index: i + 1 };
    } else if (lst) {
      const arr = containers.get(+lst.dataset.lid);
      cursor = { list: arr, index: arr.length };
    }
    renderProgram();
  });
  $id('palette').addEventListener('click', (e) => {
    const b = e.target.closest('.pal');
    if (!b || running) return;
    const n = makeNode(b.dataset.op);
    cursor.list.splice(cursor.index, 0, n);
    if (n.body) cursor = { list: n.body, index: 0 };
    else if (n.then) cursor = { list: n.then, index: 0 };
    else cursor = { list: cursor.list, index: cursor.index + 1 };
    if (kid) speak(LABEL[n.op], 'en-CA', 1);
    resetMaze();
    renderProgram();
  });

  // ----- run -----
  function runProgram() {
    resetMaze();
    if (!prog.main.length) {
      msg.textContent = 'Add some blocks first!';
      return;
    }
    if (lv.maxBlocks && countProgram(prog) > lv.maxBlocks) {
      msg.textContent = `Too many blocks: use ${lv.maxBlocks} or fewer. Can a loop help?`;
      return;
    }
    const res = simulate(lv, prog);
    running = true;
    $id('run').disabled = true;
    let i = 1;
    const speed = kid ? 450 : 300;
    const stepAnim = () => {
      if (i >= res.frames.length) return finish(res);
      const f = res.frames[i++];
      document.querySelectorAll('.blk.running').forEach((b) => b.classList.remove('running'));
      const be = document.querySelector(`.blk[data-id="${f.id}"]`);
      if (be) be.classList.add('running');
      if (f.event === 'crash') {
        robot.classList.add('crashed');
        const c = maze.querySelector(`[data-xy="${f.tx},${f.ty}"]`);
        if (c) c.classList.add('bump');
      } else place(f);
      const sc = maze.querySelector(`[data-xy="${f.x},${f.y}"] .star`);
      if (sc) sc.classList.add('got');
      timer = setTimeout(stepAnim, speed);
    };
    timer = setTimeout(stepAnim, 150);
  }
  function finish(res) {
    running = false;
    $id('run').disabled = false;
    document.querySelectorAll('.blk.running').forEach((b) => b.classList.remove('running'));
    if (res.result === 'success') {
      robot.classList.add('won');
      const used = countProgram(prog);
      const stars = used <= bestCount ? 3 : used <= bestCount + 2 ? 2 : 1;
      const prev = lvState(lv.id) || {};
      store.coding[lv.id] = { solved: true, stars: Math.max(stars, prev.stars || 0), blocks: Math.min(used, prev.blocks || 999), when: new Date().toISOString() };
      save();
      if (!prev.solved) track({ kind: 'done', topic: lv.id });
      msg.innerHTML = `🎉 Robo made it! ${starsOf(stars)}`;
      speak('You did it!', 'en-CA');
      $id('after').innerHTML = `<div class="feedback good"><p class="fb-title">Solved with ${used} block${used === 1 ? '' : 's'}${stars < 3 ? `. Can you do it with ${bestCount}?` : '. Perfect!'}</p>
<div class="row">${next ? `<a class="btn primary" href="#/coding/level/${next.id}">Next puzzle →</a>` : ''}<a class="btn" href="#/coding">All puzzles</a></div></div>`;
      return;
    }
    fails++;
    const why = { crash: 'Bump! Robo hit a wall. 🧱', incomplete: 'Robo stopped before the flag.', timeout: 'Robo walked for too long.', stuck: 'Robo is stuck going round and round.' }[res.result];
    const starsLeft = parseLevel(lv).stars.length && res.frames[res.frames.length - 1].got < parseLevel(lv).stars.length ? ' Remember to collect every ⭐.' : '';
    msg.textContent = why + starsLeft + ' Try again!';
    if (fails >= 3) $id('after').innerHTML = `<details class="card"><summary>Stuck? See one way to solve it (for grown-ups)</summary><pre class="code-view">${U.esc(toCode(best))}</pre></details>`;
  }

  $id('run').addEventListener('click', runProgram);
  $id('reset').addEventListener('click', resetMaze);
  $id('clear').addEventListener('click', () => {
    prog.main.length = 0;
    if (prog.F) prog.F.length = 0;
    cursor = { list: prog.main, index: 0 };
    resetMaze();
    renderProgram();
  });
  $id('hint').addEventListener('click', () => {
    msg.textContent = '💡 ' + (lv.hint || 'Trace the path with your finger first.');
    if (kid) speak(lv.hint || '', 'en-CA');
  });
  if ($id('codeBtn'))
    $id('codeBtn').addEventListener('click', () => {
      showCode = !showCode;
      $id('code').hidden = !showCode;
      renderProgram();
    });
  resetMaze();
  renderProgram();
}

// ---------- Check-up: predict where Robo stops ----------
function miniMaze(lv, P, marks) {
  return `<div class="maze mini" style="--cols:${P.w};--rows:${P.h}">${P.rows.map((r, y) => [...r].map((ch, x) => {
    const m = marks[x + ',' + y];
    return `<div class="cell ${ch === '#' ? 'wall' : ''}">${m ? `<b class="mark">${m}</b>` : ch === 'R' ? (lv.mode === 'arrows' ? '🤖' : `<span class="rob" style="transform:rotate(${ROT[P.dir]}deg)">⬆️</span>`) : ch === 'G' ? '🏁' : ''}</div>`;
  }).join('')).join('')}</div>`;
}
function predictQ(lv) {
  const P = parseLevel(lv);
  const full = programFromJSON(lv.solution);
  // Run part of the solution, so the stopping point is somewhere in the maze.
  const cut = Math.max(1, U.randInt(Math.ceil(full.main.length / 2), full.main.length));
  const prog = { main: full.main.slice(0, cut), F: full.F };
  const res = simulate(lv, prog);
  if (res.result === 'crash') return null;
  const end = res.end;
  const floor = [];
  P.rows.forEach((r, y) => [...r].forEach((ch, x) => ch !== '#' && !(x === end.x && y === end.y) && !(x === P.start.x && y === P.start.y) && floor.push(x + ',' + y)));
  if (floor.length < 3) return null;
  const cells = U.shuffle([end.x + ',' + end.y].concat(U.shuffle(floor).slice(0, 3)));
  const marks = {};
  cells.forEach((c, i) => (marks[c] = 'ABCD'[i]));
  const answer = cells.indexOf(end.x + ',' + end.y);
  const code = lv.mode === 'arrows' ? `<div class="arrow-prog">${flat(prog.main).map((o) => ICON[o] || o).join(' ')}</div>` : `<pre class="code-view">${U.esc(toCode(prog))}</pre>`;
  return {
    key: 'predict|' + lv.id + '|' + cut,
    prompt: `<p class="q-text">Robo runs this program. Where does it stop?</p><div class="predict">${miniMaze(lv, P, marks)}${code}</div>`,
    options: ['A', 'B', 'C', 'D'].map((l) => `<span class="letter-opt small">${l}</span>`),
    answer,
    big: true,
    explain: `<p>Robo stops on <b>${'ABCD'[answer]}</b>. Follow the blocks one at a time with your finger.</p>`,
    speak: 'Robo runs this program. Where does it stop?',
  };
}
function flat(list) {
  return list.flatMap((n) => (n.op === 'repeat' ? [`🔁${n.n}(`, ...flat(n.body), ')'] : [n.op]));
}

function checkups(t) {
  return trackUnits(t).map((u) => {
    const solved = unitLevels(u).filter((l) => (lvState(l.id) || {}).solved);
    return {
      id: 'coding-' + u.id,
      title: u.title,
      emoji: u.emoji,
      desc: '8 questions: read a program and work out where Robo stops.',
      ready: solved.length >= 3 ? true : `Solve 3 puzzles in this unit first (${solved.length} so far).`,
      build: () => sample(() => predictQ(U.pick(unitLevels(u))), 8, 60),
    };
  });
}

export function register() {
  route('coding', () => home());
  route('coding/track', home);
  route('coding/unit', unitPage);
  route('coding/level', levelPage);
}

export const info = {
  progress: (t, d) =>
    trackUnits(t).map((u) => {
      const lv = unitLevels(u);
      return C.item(u.id, u.title, lv.length ? lv.filter((l) => ((d.coding || {})[l.id] || {}).solved).length / lv.length : 0, '#/coding/unit/' + u.id);
    }),
  id: 'coding',
  href: '#/coding',
  emoji: '🤖',
  title: 'Coding',
  tracks: ['k', 'g3'],
  who: { k: 'Arrow puzzles', g3: 'Loops, functions and if' },
  text: 'Guide Robo through mazes: sequences, loops, debugging, functions and conditions, with a code view for Grade 3.',
  checkups,
};
