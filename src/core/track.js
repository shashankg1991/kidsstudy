// Records what a child does: every answered question and finished activity.
// Counts per day and module feed the daily plan; each event also goes to the cloud outbox (if signed in).
import { store, save, activeProfile } from './store.js';

export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
// Module = first part of the page address, e.g. '#/math/practice/m3-time' → 'math'.
export const currentModule = () => (location.hash.replace(/^#\/?/, '').split('/')[0] || 'home');

const sinks = [];
export const onTrack = (fn) => sinks.push(fn);

// evt: { kind: 'answer' | 'done' | 'test' | 'reading', module?, topic?, key?, ok?, chosen?, n?, minutes?, ... }
export function track(evt) {
  const p = activeProfile();
  if (!p) return;
  const parts = location.hash.replace(/^#\/?/, '').split('/');
  const e = Object.assign({ module: currentModule(), at: new Date().toISOString() }, evt);
  if (!e.topic) e.topic = parts[2] || parts[1] || null;
  const day = (store.activity[today()] = store.activity[today()] || {});
  const m = (day[e.module] = day[e.module] || { answers: 0, right: 0, done: 0, minutes: 0 });
  if (e.kind === 'answer') {
    m.answers++;
    if (e.ok) m.right++;
  } else if (e.kind === 'done') m.done += e.n || 1;
  if (e.minutes) m.minutes += e.minutes;
  pruneActivity();
  save();
  sinks.forEach((fn) => fn(p.id, e));
}

// Keep about 400 days of daily counts.
function pruneActivity() {
  const days = Object.keys(store.activity).sort();
  if (days.length > 400) days.slice(0, days.length - 400).forEach((d) => delete store.activity[d]);
}
