// Loads every JSON file under /content at build time.
// Files with the same name before the first dot are joined together, so new questions can go in
// a new file next to the old one: content/ccat/verbal-analogies.more-2.json adds to verbal-analogies.json.
const files = import.meta.glob('../content/**/*.json', { eager: true, import: 'default' });

const groups = {};
Object.keys(files)
  .sort()
  .forEach((path) => {
    const rel = path.replace(/^.*\/content\//, '').replace(/\.json$/, '');
    const dir = rel.split('/').slice(0, -1).join('/');
    const name = rel.split('/').pop().split('.')[0];
    const key = (dir ? dir + '/' : '') + name;
    (groups[key] = groups[key] || []).push(files[path]);
  });

// All items for a list name, e.g. list('ccat/verbal-analogies'). Arrays are joined.
export function list(key) {
  return (groups[key] || []).flatMap((d) => (Array.isArray(d) ? d : [d]));
}

// Adds items from elsewhere (questions a parent added on the site). Must run before the modules load.
// Vocabulary files hold { words: [...] }, so a single word is wrapped.
export function addItems(key, items) {
  const wrapped = key.startsWith('vocab/') ? [{ words: items }] : [items];
  (groups[key] = groups[key] || []).push(...wrapped);
}

// Every file group whose name starts with a prefix, e.g. byPrefix('phonics/sounds').
export function byPrefix(prefix) {
  return Object.keys(groups)
    .filter((k) => k.startsWith(prefix))
    .sort()
    .flatMap((k) => list(k));
}
