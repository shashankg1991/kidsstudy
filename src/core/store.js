// Saved progress, one set per child, kept in this browser's localStorage (and synced to Supabase when signed in).
// `store` is the active child's data. Modules import it once; switching child refills the same object.
const KEY = 'learningLab.v2';
const OLD_KEYS = ['learningLab.v1', 'ccatPrep.v1'];

export const GRADES = { k: 'Kindergarten', g1: 'Grade 1', g2: 'Grade 2', g3: 'Grade 3', g4: 'Grade 4', g5: 'Grade 5', g6: 'Grade 6' };
export const AVATARS = ['🦊', '🐼', '🦁', '🐯', '🐨', '🐸', '🦄', '🐙', '🦉', '🐢', '🚀', '⭐'];
// Content comes in two tracks: kindergarten-level and Grade-3-level.
export const trackOf = (grade) => (grade === 'k' || grade === 'g1' ? 'k' : 'g3');

export const defaults = () => ({
  topics: {}, mocks: [], level: 1, seen: {}, roundLen: 10, fullTests: {},
  phonics: {}, vocab: {}, writing: [], tests: {}, coding: {}, typing: {}, science: {}, math: {}, spelling: {}, grammar: {},
  reading: [], activity: {}, plan: null, milestones: {}, sessionsDone: {},
});

function read(k) {
  try {
    return JSON.parse(localStorage.getItem(k));
  } catch (e) {
    return null;
  }
}

const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'p-' + Date.now() + '-' + Math.random().toString(16).slice(2));

// db: { profiles: [{id, name, grade, avatar}], active, data: {id: storeData}, updated: {id: ms} }
const db = read(KEY) || { profiles: [], active: null, data: {}, updated: {} };
db.updated = db.updated || {};

// First run after the upgrade: the old single-child progress becomes a Grade 3 profile.
if (!db.profiles.length) {
  const old = OLD_KEYS.map(read).find(Boolean);
  if (old && Object.keys(old).length) {
    const id = uid();
    db.profiles.push({ id, name: 'Grade 3 learner', grade: 'g3', avatar: '🦊' });
    db.data[id] = old;
    db.active = id;
  }
}
if (db.active && !db.profiles.some((p) => p.id === db.active)) db.active = null;
if (!db.active && db.profiles.length) db.active = db.profiles[0].id;

export const store = Object.assign(defaults(), db.active ? db.data[db.active] : {});

const listeners = { save: [], profile: [] };
export const on = (ev, fn) => listeners[ev].push(fn);

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch (e) {
    /* storage may be blocked or full; progress just isn't kept */
  }
}

export function save() {
  if (!db.active) return;
  db.data[db.active] = store;
  db.updated[db.active] = Date.now();
  persist();
  listeners.save.forEach((fn) => fn(db.active));
}

export const profiles = () => db.profiles;
export const activeProfile = () => db.profiles.find((p) => p.id === db.active) || null;
export const activeTrack = () => {
  const p = activeProfile();
  return p ? trackOf(p.grade) : 'g3';
};

export function switchProfile(id) {
  if (db.active) db.data[db.active] = Object.assign({}, store);
  Object.keys(store).forEach((k) => delete store[k]);
  db.active = id;
  Object.assign(store, defaults(), db.data[id] || {});
  persist();
  listeners.profile.forEach((fn) => fn(id));
}

export function addProfile(p) {
  const prof = { id: p.id || uid(), name: p.name, grade: p.grade, avatar: p.avatar || AVATARS[db.profiles.length % AVATARS.length] };
  db.profiles.push(prof);
  db.data[prof.id] = db.data[prof.id] || defaults();
  db.updated[prof.id] = Date.now();
  persist();
  listeners.save.forEach((fn) => fn(prof.id, 'profile'));
  if (!db.active) switchProfile(prof.id);
  return prof;
}

export function updateProfile(id, patch) {
  const p = db.profiles.find((x) => x.id === id);
  if (!p) return;
  Object.assign(p, patch);
  db.updated[id] = Date.now();
  persist();
  listeners.save.forEach((fn) => fn(id, 'profile'));
}

export function removeProfile(id) {
  db.profiles = db.profiles.filter((p) => p.id !== id);
  delete db.data[id];
  delete db.updated[id];
  if (db.active === id) {
    db.active = null;
    Object.keys(store).forEach((k) => delete store[k]);
    Object.assign(store, defaults());
    if (db.profiles.length) switchProfile(db.profiles[0].id);
  }
  persist();
}

export function resetAll() {
  const keep = { level: store.level, roundLen: store.roundLen };
  Object.keys(store).forEach((k) => delete store[k]);
  Object.assign(store, defaults(), keep);
  save();
}

// For cloud sync: read and replace a child's saved data.
export const profileData = (id) => (id === db.active ? store : db.data[id]);
export const profileUpdated = (id) => db.updated[id] || 0;
export function replaceFromCloud(prof, data, updatedMs) {
  let p = db.profiles.find((x) => x.id === prof.id);
  if (!p) db.profiles.push((p = { id: prof.id }));
  Object.assign(p, { name: prof.name, grade: prof.grade, avatar: prof.avatar });
  if (data) {
    db.data[prof.id] = Object.assign(defaults(), data);
    db.updated[prof.id] = updatedMs;
    if (db.active === prof.id) {
      Object.keys(store).forEach((k) => delete store[k]);
      Object.assign(store, db.data[prof.id]);
    }
  }
  if (!db.active) switchProfile(prof.id);
  persist();
}
