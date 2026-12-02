// Remembers the last errors in memory only (never saved, never sent by itself) so a bug report can include them.
// Messages are cut short and anything that looks like an email or phone number is masked.
const MAX = 10;
const list = [];
const listeners = new Set();
const mask = s => String(s || '').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[email]').replace(/\+?\d[\d\s().-]{7,}\d/g, '[number]').slice(0, 600);
const shortStack = st => String(st || '').split('\n').slice(0, 5).map(l => l.replace(/https?:\/\/[^\s)]+\/(app|engine)\//g, '$1/').trim()).join(' | ').slice(0, 600);

export function recordError(kind, message, source = '', line = 0, col = 0, stack = '') {
  const code = 'E-' + Date.now().toString(36).slice(-4).toUpperCase() + Math.random().toString(36).slice(2, 4).toUpperCase();
  const e = { code, at: new Date().toISOString(), screen: location.hash || '#home', kind, message: mask(message), source: String(source || '').replace(/^.*\/(app|engine)\//, '$1/'), line, col, stack: mask(shortStack(stack).replace(/^[A-Za-z]*Error: [^|]*\| ?/, '')) };
  list.push(e); if (list.length > MAX) list.shift();
  listeners.forEach(fn => { try { fn(e); } catch {} });
  return e;
}
export const recentErrors = () => list.slice();
export const onError = fn => { listeners.add(fn); return () => listeners.delete(fn); };
export function installErrorCapture() {
  window.addEventListener('error', ev => {
    if (ev.target && ev.target !== window && (ev.target.src || ev.target.href)) { recordError('resource', 'Could not load ' + String(ev.target.src || ev.target.href).replace(/^.*\//, '')); return; }
    recordError('error', ev.message, ev.filename, ev.lineno, ev.colno, ev.error && ev.error.stack);
  }, true);
  window.addEventListener('unhandledrejection', ev => { const r = ev.reason || {}; recordError('promise', r.message || String(r), '', 0, 0, r.stack); });
}
