// Every learning module registers here, so the home page, daily plan and check-ups can find it.
// A module: { id, href, emoji, title, text, tracks: ['k','g3'], who?: {k:'…', g3:'…'},
//             checkups?(track) → [{ id, title, emoji, desc, ready: true | 'reason it is locked', build() → questions, pass? }] }
export const modules = [];
export const addModule = (m) => modules.push(m);
export const moduleById = (id) => modules.find((m) => m.id === id);
