// A tiny hash router: '#/ccat/learn/v-analogies' calls the handler registered for 'ccat/learn' with ['v-analogies'].
const routes = [];
let fallback = () => {};

export function route(prefix, handler) {
  routes.push({ prefix, handler });
  routes.sort((a, b) => b.prefix.length - a.prefix.length);
}
export function notFound(handler) {
  fallback = handler;
}

export function go(hash) {
  if (location.hash === hash) dispatch();
  else location.hash = hash;
}

export function dispatch() {
  const path = location.hash.replace(/^#\/?/, '');
  document.querySelectorAll('.nav a').forEach((a) => {
    const v = a.dataset.v;
    a.classList.toggle('active', v === 'home' ? path === '' : path === v || path.startsWith(v + '/'));
  });
  for (const r of routes) {
    if (path === r.prefix || path.startsWith(r.prefix + '/')) {
      const rest = path.slice(r.prefix.length).split('/').filter(Boolean).map(decodeURIComponent);
      return r.handler(...rest);
    }
  }
  fallback();
}

export function start() {
  window.addEventListener('hashchange', dispatch);
  dispatch();
}
