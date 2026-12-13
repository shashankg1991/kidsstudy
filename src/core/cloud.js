// Optional Supabase sync. Turned on by two build-time settings (in .env.local or Vercel project settings):
//   VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY
// Without them, the site works the same and keeps everything in this browser.
// A parent signs in with an email link. Children, progress snapshots, every answer, test results,
// reading-log entries and custom questions are stored in tables protected by row-level security
// (see supabase/schema.sql), so each family only sees its own rows.
import * as S from './store.js';
import { onTrack } from './track.js';

const URL_ = import.meta.env.VITE_SUPABASE_URL;
const KEY_ = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const enabled = !!(URL_ && KEY_);

const OUTBOX = 'learningLab.outbox';
const CUSTOM = 'learningLab.customQuestions';
let sb = null;
let user = null;
let status = enabled ? 'Not signed in' : 'Cloud sync is not set up';
const listeners = [];
export const onStatus = (fn) => listeners.push(fn);
const setStatus = (s) => {
  status = s;
  listeners.forEach((fn) => fn(s));
};
export const getStatus = () => status;
export const currentUser = () => user;

function readJSON(k, d) {
  try {
    return JSON.parse(localStorage.getItem(k)) || d;
  } catch (e) {
    return d;
  }
}
const writeJSON = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch (e) {
    /* ignore */
  }
};

// ---------- Outbox: rows waiting to be sent ----------
function queue(table, row) {
  const box = readJSON(OUTBOX, []);
  box.push({ table, row });
  writeJSON(OUTBOX, box.slice(-5000));
  scheduleFlush();
}
let flushTimer = null;
function scheduleFlush() {
  if (!user) return;
  clearTimeout(flushTimer);
  flushTimer = setTimeout(flush, 2500);
}
async function flush() {
  if (!sb || !user) return;
  if (dirty.size) await pushDirty(); // a child's row must exist before rows that point to it
  const box = readJSON(OUTBOX, []);
  if (!box.length) return;
  const byTable = {};
  box.forEach((x) => (byTable[x.table] = byTable[x.table] || []).push(x.row));
  const failed = [];
  for (const [table, rows] of Object.entries(byTable)) {
    for (let i = 0; i < rows.length; i += 200) {
      const chunk = rows.slice(i, i + 200);
      const { error } = await sb.from(table).insert(chunk);
      if (error) {
        console.warn('Supabase insert failed', table, error.message);
        chunk.forEach((row) => failed.push({ table, row }));
      }
    }
  }
  writeJSON(OUTBOX, failed);
  setStatus(failed.length ? `Signed in as ${user.email} · ${failed.length} items waiting to sync` : `Signed in as ${user.email} · synced`);
}

// ---------- Progress snapshots ----------
const dirty = new Set();
let pushTimer = null;
function markDirty(id) {
  dirty.add(id);
  if (!user) return;
  clearTimeout(pushTimer);
  pushTimer = setTimeout(pushDirty, 3000);
}
async function pushDirty() {
  if (!sb || !user) return;
  const ids = [...dirty];
  dirty.clear();
  for (const id of ids) {
    const p = S.profiles().find((x) => x.id === id);
    if (!p) continue;
    const r1 = await sb.from('children').upsert({ id: p.id, name: p.name, grade: p.grade, avatar: p.avatar });
    const r2 = await sb.from('progress').upsert({ child_id: p.id, data: S.profileData(id), updated_at: new Date(S.profileUpdated(id) || Date.now()).toISOString() });
    if (r1.error || r2.error) {
      dirty.add(id);
      console.warn('Supabase sync failed', (r1.error || r2.error).message);
      setStatus(`Signed in as ${user.email} · sync problem: ${(r1.error || r2.error).message}`);
    }
  }
  if (!dirty.size) setStatus(`Signed in as ${user.email} · synced`);
}

// Two-way merge: newer snapshot wins for each child.
async function pull() {
  setStatus('Syncing…');
  const { data: kids, error } = await sb.from('children').select('id,name,grade,avatar');
  if (error) return setStatus('Could not read from Supabase: ' + error.message);
  const { data: prog } = await sb.from('progress').select('child_id,data,updated_at');
  const remote = Object.fromEntries((prog || []).map((r) => [r.child_id, r]));
  for (const k of kids || []) {
    const r = remote[k.id];
    const rt = r ? Date.parse(r.updated_at) : 0;
    if (!S.profiles().some((p) => p.id === k.id) || rt > S.profileUpdated(k.id)) S.replaceFromCloud(k, r ? r.data : null, rt);
    else if (S.profileUpdated(k.id) > rt) dirty.add(k.id);
  }
  // Children made on this device before signing in.
  S.profiles().forEach((p) => !(kids || []).some((k) => k.id === p.id) && dirty.add(p.id));
  await pushDirty();
  await flush(); // send questions added on this device first, then read the full list back
  await loadCustomQuestions();
  listeners.forEach((fn) => fn(status, 'pulled'));
}

// ---------- Custom questions ----------
export const cachedCustomQuestions = () => readJSON(CUSTOM, []);
async function loadCustomQuestions() {
  if (!sb || !user) return;
  const { data, error } = await sb.from('custom_questions').select('id,list_key,item,active').eq('active', true);
  if (!error) writeJSON(CUSTOM, (data || []).map((r) => ({ id: r.id, list_key: r.list_key, item: r.item })));
}
export async function addCustomQuestion(listKey, item) {
  const row = { list_key: listKey, item, local_id: 'q-' + Date.now() };
  const cache = cachedCustomQuestions();
  cache.push({ id: row.local_id, list_key: listKey, item });
  writeJSON(CUSTOM, cache);
  if (enabled) queue('custom_questions', { list_key: listKey, item });
}
export function removeCachedQuestion(id) {
  writeJSON(CUSTOM, cachedCustomQuestions().filter((q) => q.id !== id));
  if (sb && user && !String(id).startsWith('q-')) sb.from('custom_questions').update({ active: false }).eq('id', id).then(() => {});
}

// ---------- Auth ----------
export async function signIn(email) {
  if (!sb) return { error: { message: 'Cloud sync is not set up' } };
  return sb.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname } });
}
export async function signOut() {
  if (sb) await sb.auth.signOut();
}

// Called once at start-up, before the learning modules load (so custom questions can join the content).
export async function init() {
  // Events go to the outbox even before sign-in; they are sent once a parent signs in.
  S.on('save', (id) => enabled && markDirty(id));
  onTrack((childId, e) => {
    if (!enabled) return;
    if (e.kind === 'answer') queue('attempts', { child_id: childId, module: e.module, topic: e.topic || null, question_key: e.key || null, correct: !!e.ok, chosen: e.chosen ?? null, at: e.at });
    else if (e.kind === 'test') queue('test_results', { child_id: childId, test_id: e.testId, title: e.title, score: e.score, total: e.total, passed: !!e.passed, detail: e.detail || null, at: e.at });
    else if (e.kind === 'reading') queue('reading_log', { child_id: childId, day: e.day, title: e.title, author: e.author || null, minutes: e.readMinutes || e.minutes || 0, how: e.how || null, note: e.note || null });
  });
  if (!enabled) return;
  try {
    const { createClient } = await import('@supabase/supabase-js');
    sb = createClient(URL_, KEY_);
    const { data } = await sb.auth.getSession();
    user = (data.session && data.session.user) || null;
    sb.auth.onAuthStateChange((event, session) => {
      const was = user;
      user = (session && session.user) || null;
      if (user && !was) pull();
      if (!user) setStatus('Not signed in');
    });
    if (user) await pull();
  } catch (e) {
    console.warn('Supabase did not start', e);
    setStatus('Could not reach Supabase (offline?). Progress is kept on this device.');
  }
}
