// Screens of the app by the address after #: "" home, "s/<id>" a screen, "s/<id>/settings", "app", "guide", "connect".
const routes = [];
let current = null;
export const route = (re, fn) => routes.push({ re, fn });
export const go = (path, replace) => { const url = '#/' + path; if (replace) history.replaceState(null, '', url); else location.hash = url; if (replace) render(); };
export const back = () => (history.length > 1 ? history.back() : go('', true));

export function render() {
  const path = location.hash.replace(/^#\/?/, '');
  for (const r of routes) {
    const m = r.re.exec(path);
    if (m) { if (current && current.leave) current.leave(); current = r.fn(...m.slice(1)) || null; return; }
  }
  go('', true);
}
export function startRouter() { window.addEventListener('hashchange', render); render(); }
