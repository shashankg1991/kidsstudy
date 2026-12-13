// Entry point. Starts cloud sync (if set up), adds a parent's own questions to the content, then loads
// every learning module, and sets up the home, progress and parent pages.
import './styles/main.css';
import { route, notFound, start, dispatch } from './core/router.js';
import { setView, crumbs } from './core/ui.js';
import * as S from './core/store.js';
import * as cloud from './core/cloud.js';
import { addItems } from './content.js';
import { modules, addModule } from './core/registry.js';
import * as checkup from './core/checkup.js';
import { today } from './core/track.js';
import * as U from './core/util.js';
import * as C from './core/completion.js';

const PICKED = 'learningLab.picked';

const ORDER = { k: ['plan', 'year', 'phonics', 'spelling', 'math', 'vocab', 'grammar', 'coding', 'science', 'typing'], g3: ['plan', 'year', 'ccat', 'math', 'spelling', 'grammar', 'vocab', 'coding', 'typing', 'science', 'ib'] };

async function boot() {
  await cloud.init();
  // A parent's own questions (saved on this device and, when signed in, in Supabase).
  const custom = {};
  cloud.cachedCustomQuestions().forEach((q) => (custom[q.list_key] = custom[q.list_key] || []).push(q.item));
  Object.entries(custom).forEach(([k, items]) => addItems(k, items));

  const mods = await Promise.all([
    import('./plan/index.js'), import('./ccat/index.js'), import('./ib/index.js'), import('./phonics/index.js'),
    import('./vocab/index.js'), import('./math/index.js'), import('./coding/index.js'), import('./science/index.js'),
    import('./typing/index.js'), import('./yearplan/index.js'), import('./spelling/index.js'), import('./grammar/index.js'),
  ]);
  const parent = await import('./parent/index.js');
  mods.forEach((m) => {
    m.register();
    if (m.info) addModule(m.info);
  });
  checkup.register();
  parent.register();
  parent.renderNav();
  S.on('profile', () => parent.renderNav());

  route('progress', progress);
  route('', home);
  notFound(home);
  start();
  // After a sign-in from another device brings new data, redraw the page.
  cloud.onStatus((s, ev) => ev === 'pulled' && dispatch());
}

function moduleTile(m, t) {
  return `<a class="module-tile" href="${m.href}"><span class="mt-emoji">${m.emoji}</span><span class="mt-who">${(m.who && m.who[t]) || ''}</span><h2>${m.title}</h2><p>${m.text}</p></a>`;
}

function home() {
  const p = S.activeProfile();
  if (!p) {
    setView(`<section class="hero home"><h1>🎒 Learning Lab</h1>
<p>Short, friendly practice for every child in the family: reading sounds, words in English and French, math, coding, science, typing, CCAT and IB prep.</p>
<div class="row"><a class="btn primary big" href="#/profiles">➕ Add your children to start</a></div></section>
<div class="grid modules">${modules.filter((m) => m.id !== 'plan').map((m) => moduleTile(m, 'g3')).join('')}</div>`);
    return;
  }
  // With two or more children, ask who is learning once per browser session.
  const all = S.profiles();
  if (all.length > 1 && !sessionStorage.getItem(PICKED)) {
    setView(`<section class="hero home picker"><h1>👋 Who's learning?</h1>
<div class="pick-grid">${all.map((x) => {
      const d = Object.assign(S.defaults(), S.profileData(x.id) || {});
      const dp = C.dayProgress(d, S.trackOf(x.grade));
      return `<button class="pick" type="button" data-id="${U.esc(x.id)}"><span class="pick-av">${x.avatar}</span><b>${U.esc(x.name)}</b><small>${S.GRADES[x.grade] || ''}</small>${C.bar(dp.pct, dp.pct >= 1 ? 'good' : '')}<small>Today: ${C.pct(dp.pct)}</small></button>`;
    }).join('')}</div>
<p><a href="#/profiles">Manage children</a></p></section>${C.familyHTML()}`);
    document.querySelectorAll('.pick').forEach((b) => b.addEventListener('click', () => {
      sessionStorage.setItem(PICKED, '1');
      S.switchProfile(b.dataset.id);
      home();
    }));
    return;
  }
  const t = S.activeTrack();
  const mine = ORDER[t].map((id) => modules.find((m) => m.id === id)).filter(Boolean);
  const others = modules.filter((m) => !mine.includes(m));
  const day = S.store.activity[today()] || {};
  const doneToday = Object.values(day).reduce((s, m) => s + (m.answers || 0) + (m.done || 0), 0);
  const badges = checkup.allCheckups().flatMap((g) => g.list).filter((c) => (c.resultOf ? (c.resultOf() || {}).passed : (checkup.result(c.id) || {}).passed)).length;
  setView(`<section class="hero home"><h1>${p.avatar} Hi, ${U.esc(p.name)}!</h1>
<p>${doneToday ? `You've done ${doneToday} things today. Keep going!` : 'Ready to learn something new today?'} · 🏅 ${badges} badge${badges === 1 ? '' : 's'}</p>
<div class="row"><a class="btn primary big" href="#/plan">📅 Today's plan</a><a class="btn big" href="#/checkups">🏅 Check-ups</a>${S.profiles().length > 1 ? '<a class="btn" href="#/profiles">🔁 Switch child</a>' : ''}</div></section>
${modules.filter((m) => m.homeCard).map((m) => m.homeCard()).join('')}
<div class="grid modules">${mine.filter((m) => m.id !== 'plan').map((m) => moduleTile(m, t)).join('')}</div>
${others.length ? `<h2 class="muted-head">More</h2><div class="grid modules small">${others.map((m) => moduleTile(m, t === 'k' ? 'g3' : 'k')).join('')}</div>` : ''}
<p class="muted center">Saved ${cloud.currentUser() ? 'to your account and this device' : 'on this device'}. <a href="#/progress">Progress report</a> · <a href="#/account">Cloud sync</a> · <a href="#/admin">Add questions</a></p>`);
}

function progress() {
  const p = S.activeProfile();
  if (!p) return home();
  const st = S.store;
  const t = st.topics;
  const lists = [];
  for (const m of modules) if (m.id !== 'plan') lists.push(m);
  // Practice topics (CCAT, IB, math) with rounds and accuracy.
  const rows = Object.entries(t).map(([id, s]) => {
    const acc = s.total ? Math.round((s.correct / s.total) * 100) + '%' : '–';
    return `<tr><td>${U.esc(id)}</td><td>${s.attempts}</td><td>${s.best === null || s.best === undefined ? '–' : `${s.best}/${s.n || 10}`}</td><td>${acc}</td><td>${s.when ? new Date(s.when).toLocaleDateString() : ''}</td></tr>`;
  });
  const days = Object.keys(st.activity).sort().slice(-30);
  const perModule = {};
  days.forEach((d) => Object.entries(st.activity[d]).forEach(([m, v]) => {
    const x = (perModule[m] = perModule[m] || { answers: 0, right: 0, done: 0, minutes: 0, days: 0 });
    x.answers += v.answers || 0; x.right += v.right || 0; x.done += v.done || 0; x.minutes += v.minutes || 0; x.days++;
  }));
  const groups = checkup.allCheckups();
  const tests = Object.keys(st.fullTests || {}).sort((a, b) => a - b);
  setView(`${crumbs([['Progress']])}<h1>📈 ${p.avatar} ${U.esc(p.name)}: progress report</h1>
<p class="muted">${S.GRADES[p.grade]}${S.profiles().length > 1 ? ' · switch child with the name at the top' : ''}</p>
${C.completionHTML(p, st)}
${C.familyHTML()}
<div class="card"><h2>Last 30 days by area</h2>${Object.keys(perModule).length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Area</th><th>Days active</th><th>Questions</th><th>Right</th><th>Activities done</th><th>Reading minutes</th></tr></thead><tbody>${Object.entries(perModule).map(([m, v]) => {
    const mod = modules.find((x) => x.id === m);
    return `<tr><td>${mod ? mod.emoji + ' ' + mod.title : m === 'reading' ? '📚 Reading' : m}</td><td>${v.days}</td><td>${v.answers}</td><td>${v.answers ? Math.round((v.right / v.answers) * 100) + '%' : '–'}</td><td>${v.done}</td><td>${v.minutes || ''}</td></tr>`;
  }).join('')}</tbody></table></div>` : '<p class="muted">Nothing yet.</p>'}</div>
<div class="card"><h2>🏅 Check-ups</h2>${groups.length ? groups.map((g) => `<p><b>${g.m.emoji} ${g.m.title}:</b> ${g.list.map((c) => `${U.esc(c.title)} ${checkup.badge(c.id, c)}`).join(' · ')}</p>`).join('') : '<p class="muted">None yet.</p>'}</div>
${tests.length ? `<div class="card"><h2>⏱️ CCAT full tests</h2><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Test</th><th>All 170</th><th>💬 Verbal</th><th>🔢 Quantitative</th><th>🔷 Non-verbal</th></tr></thead><tbody>${tests.map((n) => {
    const r = st.fullTests[n];
    const c = (k) => (r[k] ? `${r[k].best}/${r[k].total}` : '–');
    return `<tr><td>Full Test ${n}</td><td>${c('full')}</td><td>${c('verbal')}</td><td>${c('quant')}</td><td>${c('nonverbal')}</td></tr>`;
  }).join('')}</tbody></table></div></div>` : ''}
<div class="card"><h2>Practice topics</h2>${rows.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Topic</th><th>Rounds</th><th>Best</th><th>Right overall</th><th>Last</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>` : '<p class="muted">Nothing practised yet.</p>'}</div>
<div class="card"><h2>Other</h2><ul>
<li>🤖 Coding puzzles solved: <b>${Object.values(st.coding).filter((x) => x.solved).length}</b></li>
<li>⌨️ Typing: ${Object.keys(st.typing).filter((k) => /^t\d+$/.test(k) && st.typing[k].passed).length} lessons passed${st.typing.speed ? `, best speed ${st.typing.speed.wpm} wpm` : ''}${st.typing.find ? `, find-the-letter best ${st.typing.find.score}/15` : ''}</li>
<li>🔢 Fact sprints: ${Object.entries(st.math.sprint || {}).map(([k, v]) => `${k} best ${v.best}`).join(', ') || 'none yet'}</li>
<li>🔬 Science units read: <b>${Object.values(st.science).filter((x) => x.read).length}</b>, experiments tried: ${Object.values(st.science).filter((x) => x.tried).length}</li>
<li>📚 Reading log: ${st.reading.length} entries, ${st.reading.reduce((s, r) => s + (+r.minutes || 0), 0)} minutes in all</li>
<li>🔤 Letter sounds played: ${Object.keys(st.phonics).filter((k) => !k.startsWith('letters')).length}</li></ul></div>
<div class="card"><h2>Start over</h2><p class="muted">Clears ${U.esc(p.name)}'s progress on this device${cloud.currentUser() ? ' and, at the next sync, online' : ''}.</p><button class="btn danger" id="reset" type="button">Reset ${U.esc(p.name)}'s progress</button></div>`);
  document.getElementById('reset').addEventListener('click', () => {
    if (confirm(`Clear all of ${p.name}'s progress?`)) {
      S.resetAll();
      progress();
    }
  });
}

boot();
