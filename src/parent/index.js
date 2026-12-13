// Parent pages: children (profiles), cloud sign-in, and adding your own questions.
import * as U from '../core/util.js';
import * as S from '../core/store.js';
import * as cloud from '../core/cloud.js';
import { route, dispatch } from '../core/router.js';
import { setView, crumbs, $id } from '../core/ui.js';
import * as C from '../core/completion.js';

// ---------- Children ----------
function profilesPage(mode) {
  const list = S.profiles();
  const active = S.activeProfile();
  setView(`${crumbs([['Children']])}<h1>👧🧒 Who is learning?</h1>
${list.length ? `<div class="profile-grid">${list.map((p) => `<div class="profile-card ${active && active.id === p.id ? 'on' : ''}"><button class="pc-main" type="button" data-pick="${p.id}"><span class="pc-avatar">${p.avatar}</span><b>${U.esc(p.name)}</b><small>${S.GRADES[p.grade] || p.grade}</small></button>
<button class="btn small" type="button" data-edit="${p.id}">✏️ Edit</button></div>`).join('')}</div>` : '<p class="lead">Add each child once. Every child gets their own progress, plan and badges.</p>'}
${C.familyHTML()}
<div class="card" id="form"></div>`);
  const form = (p) => {
    const editing = !!p;
    p = p || { name: '', grade: list.length ? 'k' : 'g3', avatar: S.AVATARS[list.length % S.AVATARS.length] };
    $id('form').innerHTML = `<h2>${editing ? `Edit ${U.esc(p.name)}` : 'Add a child'}</h2><div class="form-grid">
<label>First name or nickname<input id="pName" type="text" value="${U.esc(p.name)}" autocomplete="off" maxlength="30"></label>
<label>Grade<select id="pGrade">${Object.entries(S.GRADES).map(([k, v]) => `<option value="${k}" ${p.grade === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label></div>
<p>Picture: <span class="avatar-pick">${S.AVATARS.map((a) => `<button type="button" class="av ${a === p.avatar ? 'on' : ''}" data-av="${a}">${a}</button>`).join('')}</span></p>
<p class="muted">Kindergarten and Grade 1 get the kindergarten activities; Grade 2 and up get the Grade 3 activities. Either child can open the other track's pages too.</p>
<div class="row"><button class="btn primary" id="pSave" type="button">${editing ? 'Save' : 'Add child'}</button>${editing ? `<button class="btn danger" id="pDel" type="button">Remove ${U.esc(p.name)}</button><button class="btn" id="pCancel" type="button">Cancel</button>` : ''}</div>`;
    let avatar = p.avatar;
    $id('form').querySelectorAll('.av').forEach((b) =>
      b.addEventListener('click', () => {
        avatar = b.dataset.av;
        $id('form').querySelectorAll('.av').forEach((x) => x.classList.toggle('on', x === b));
      }),
    );
    $id('pSave').addEventListener('click', () => {
      const name = $id('pName').value.trim();
      if (!name) return $id('pName').focus();
      if (editing) S.updateProfile(p.id, { name, grade: $id('pGrade').value, avatar });
      else {
        const np = S.addProfile({ name, grade: $id('pGrade').value, avatar });
        S.switchProfile(np.id);
      }
      renderNav();
      profilesPage();
    });
    if (editing) {
      $id('pDel').addEventListener('click', () => {
        if (!confirm(`Remove ${p.name} and all of ${p.name}'s progress on this device?`)) return;
        S.removeProfile(p.id);
        renderNav();
        profilesPage();
      });
      $id('pCancel').addEventListener('click', () => form(null));
    }
  };
  document.querySelectorAll('[data-pick]').forEach((b) =>
    b.addEventListener('click', () => {
      sessionStorage.setItem('learningLab.picked', '1');
      S.switchProfile(b.dataset.pick);
      renderNav();
      location.hash = '#/';
    }),
  );
  document.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => form(list.find((x) => x.id === b.dataset.edit))));
  form(mode === 'add' ? null : null);
}

// The child chip in the header. With two or more children it opens a menu to switch child.
export function renderNav() {
  const el = document.getElementById('who');
  if (!el) return;
  const p = S.activeProfile();
  const list = S.profiles();
  el.innerHTML = p ? `<span class="who-avatar">${p.avatar}</span> ${U.esc(p.name)}${list.length > 1 ? ' ▾' : ''}` : '➕ Add a child';
  el.title = p ? 'Switch child' : 'Add a child';
  let menu = document.getElementById('whoMenu');
  if (menu) menu.remove();
  if (list.length < 2) {
    el.onclick = null;
    return;
  }
  menu = document.createElement('div');
  menu.id = 'whoMenu';
  menu.className = 'who-menu';
  menu.hidden = true;
  menu.innerHTML = `${list.map((x) => `<button type="button" data-to="${U.esc(x.id)}" class="${p && p.id === x.id ? 'on' : ''}"><span class="who-avatar">${x.avatar}</span> ${U.esc(x.name)} <small>${S.GRADES[x.grade] || ''}</small></button>`).join('')}<a href="#/profiles">⚙️ Manage children</a>`;
  el.insertAdjacentElement('afterend', menu);
  el.onclick = (e) => {
    e.preventDefault();
    menu.hidden = !menu.hidden;
  };
  menu.addEventListener('click', (e) => {
    const b = e.target.closest('[data-to]');
    menu.hidden = true;
    if (!b) return;
    sessionStorage.setItem('learningLab.picked', '1');
    S.switchProfile(b.dataset.to);
    renderNav();
    if (location.hash === '#/' || location.hash === '') dispatch();
    else location.hash = '#/';
  });
  if (!renderNav.closer) {
    renderNav.closer = true;
    document.addEventListener('click', (e) => {
      const m = document.getElementById('whoMenu');
      if (m && !m.hidden && !e.target.closest('#whoMenu, #who')) m.hidden = true;
    });
  }
}

// ---------- Cloud ----------
function accountPage() {
  const user = cloud.currentUser();
  setView(`${crumbs([['Cloud sync']])}<h1>☁️ Cloud sync (Supabase)</h1>
${!cloud.enabled ? `<div class="card"><h2>Not set up yet</h2>
<p>Right now, progress is saved only in this browser. With Supabase, a parent signs in and every child's progress, every answer, test results, reading log and your own questions are kept safely online and shared across devices.</p>
<ol class="steps">
<li>Create a free project at <a href="https://supabase.com" target="_blank" rel="noopener">supabase.com</a>.</li>
<li>In the project, open <b>SQL Editor</b>, paste the file <code>supabase/schema.sql</code> from this project and press <b>Run</b>.</li>
<li>Under <b>Authentication › URL Configuration</b>, set the Site URL to this site's address (and add <code>http://localhost:5173</code> for testing).</li>
<li>Under <b>Project Settings › API</b>, copy the <b>Project URL</b> and the <b>anon public</b> key.</li>
<li>Put them in a file <code>.env.local</code> in the project folder (and in Vercel › Project › Settings › Environment Variables):<pre class="code-view">VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ…</pre></li>
<li>Rebuild or redeploy. This page will then show a sign-in box.</li></ol>
<p class="muted">The anon key is safe to put in a website: the tables only let a signed-in parent see their own family's rows. Never use the <b>service_role</b> key here.</p></div>`
    : user ? `<div class="card"><h2>Signed in</h2><p>${U.esc(user.email)}</p><p class="muted" id="cStatus">${U.esc(cloud.getStatus())}</p>
<div class="row"><button class="btn" id="cOut" type="button">Sign out</button></div>
<p class="muted">Every child on this device is synced to your account. On another device, sign in with the same email to see them.</p></div>`
    : `<div class="card"><h2>Sign in</h2><p>Enter a parent's email. We'll send a link; open it on this device to sign in. No password needed.</p>
<div class="row"><input id="cEmail" type="email" placeholder="parent@example.com" autocomplete="email" style="min-width:260px"><button class="btn primary" id="cIn" type="button">Send sign-in link</button></div><p id="cMsg" class="muted"></p>
<p class="muted">Before signing in, progress stays on this device. After signing in, it is copied to your account.</p></div>`}`);
  if ($id('cOut'))
    $id('cOut').addEventListener('click', async () => {
      await cloud.signOut();
      accountPage();
    });
  if ($id('cIn'))
    $id('cIn').addEventListener('click', async () => {
      const email = $id('cEmail').value.trim();
      if (!/^\S+@\S+\.\S+$/.test(email)) return ($id('cMsg').textContent = 'Please enter an email address.');
      $id('cMsg').textContent = 'Sending…';
      const { error } = await cloud.signIn(email);
      $id('cMsg').textContent = error ? 'Could not send: ' + error.message : '📧 Check your email and open the link on this device.';
    });
}

// ---------- Add your own questions ----------
const KINDS = {
  'ccat/verbal-analogies': { label: 'CCAT: verbal analogy', fields: [['a', 'Word A (e.g. puppy)'], ['b', 'Word B (e.g. dog)'], ['c', 'Word C (e.g. kitten)'], ['answer', 'Answer (e.g. cat)'], ['wrong', 'Three wrong answers, comma-separated', 'list'], ['why', 'Why (one sentence)']] },
  'ccat/sentence-completion': { label: 'CCAT: sentence completion', fields: [['sentence', 'Sentence with ___ for the blank'], ['answer', 'Answer'], ['wrong', 'Three wrong answers, comma-separated', 'list'], ['why', 'Why']] },
  'ccat/verbal-classification': { label: 'CCAT: verbal classification', fields: [['words', 'Three words that belong together, comma-separated', 'list'], ['answer', 'A fourth word that belongs'], ['wrong', 'Three words that do not belong, comma-separated', 'list'], ['why', 'Why']] },
  'vocab/en-k': { label: 'Words: English, kindergarten', vocab: true },
  'vocab/en-g3': { label: 'Words: English, Grade 3', vocab: true },
  'vocab/fr-k': { label: 'Words: French, kindergarten', vocab: true },
  'vocab/fr-g3': { label: 'Words: French, Grade 3', vocab: true },
};
const VOCAB_FIELDS = [['word', 'Word (French words with le/la/un/une)'], ['meaning', 'Meaning (in English)'], ['example', 'Example sentence'], ['exampleMeaning', 'Example in English (French only, optional)', 'opt'], ['emoji', 'Emoji (optional)', 'opt'], ['topic', 'Topic (e.g. animals)', 'opt']];

function adminPage(kindKey) {
  const key = KINDS[kindKey] ? kindKey : Object.keys(KINDS)[0];
  const kind = KINDS[key];
  const fields = kind.vocab ? VOCAB_FIELDS : kind.fields;
  const mine = cloud.cachedCustomQuestions();
  setView(`${crumbs([['Add questions']])}<h1>➕ Add your own questions</h1>
<p class="muted">Your questions join the built-in ones after the page reloads. ${cloud.enabled ? (cloud.currentUser() ? 'They are saved to your Supabase account.' : 'Sign in under Cloud sync to keep them online; for now they stay on this device.') : 'They stay on this device (set up Cloud sync to keep them online).'} To add many at once, add a JSON file under <code>content/</code> instead (see the README).</p>
<div class="chips">${Object.entries(KINDS).map(([k, v]) => `<a class="chip ${k === key ? 'on' : ''}" href="#/admin/${encodeURIComponent(k)}">${v.label}</a>`).join('')}</div>
<div class="card"><h2>${kind.label}</h2><div class="form-grid">${fields.map(([f, label]) => `<label>${label}<input type="text" data-f="${f}" autocomplete="off"></label>`).join('')}</div>
<div class="row"><button class="btn primary" id="qAdd" type="button">Add</button><span id="qMsg" class="muted"></span></div></div>
<div class="card"><h2>Your questions (${mine.length})</h2>${mine.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>List</th><th>Item</th><th></th></tr></thead><tbody>${mine.slice().reverse().map((q) => `<tr><td>${U.esc((KINDS[q.list_key] || {}).label || q.list_key)}</td><td><small>${U.esc(JSON.stringify(q.item)).slice(0, 160)}</small></td><td><button class="btn small" type="button" data-rm="${q.id}">✕</button></td></tr>`).join('')}</tbody></table></div><div class="row"><button class="btn" id="reload" type="button">↻ Reload to use them</button></div>` : '<p class="muted">None yet.</p>'}</div>`);
  $id('qAdd').addEventListener('click', () => {
    const item = {};
    for (const [f, label, type] of fields) {
      const v = document.querySelector(`[data-f="${f}"]`).value.trim();
      if (!v && type !== 'opt') return ($id('qMsg').textContent = `Please fill in: ${label}`);
      if (!v) continue;
      item[f] = type === 'list' ? v.split(',').map((s) => s.trim()).filter(Boolean) : v;
    }
    if (item.wrong && item.wrong.length !== 3) return ($id('qMsg').textContent = 'Give exactly three wrong answers.');
    if (item.words && item.words.length !== 3) return ($id('qMsg').textContent = 'Give exactly three words that belong together.');
    if (item.sentence && !/_{2,}/.test(item.sentence)) return ($id('qMsg').textContent = 'Put ___ where the blank goes.');
    if (item.wrong && new Set(item.wrong.concat(item.answer)).size !== 4) return ($id('qMsg').textContent = 'The answer and the wrong answers must all be different.');
    if (item.why && !/<b>/.test(item.why)) item.why = item.why.replace(new RegExp(`\\b(${item.answer.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})\\b`, 'i'), '<b>$1</b>');
    cloud.addCustomQuestion(key, item);
    adminPage(key);
    $id('qMsg').textContent = '✅ Added. Reload to use it.';
  });
  document.querySelectorAll('[data-rm]').forEach((b) =>
    b.addEventListener('click', () => {
      cloud.removeCachedQuestion(isNaN(+b.dataset.rm) ? b.dataset.rm : +b.dataset.rm);
      adminPage(key);
    }),
  );
  if ($id('reload')) $id('reload').addEventListener('click', () => location.reload());
}

export function register() {
  route('profiles', profilesPage);
  route('account', accountPage);
  route('admin', adminPage);
  cloud.onStatus((s, ev) => {
    const el = document.getElementById('cStatus');
    if (el) el.textContent = s;
    if (ev === 'pulled') renderNav();
  });
}
