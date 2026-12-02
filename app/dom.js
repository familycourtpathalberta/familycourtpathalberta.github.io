// Tiny DOM helper. All text goes through textContent (never raw HTML), so user input cannot inject markup.
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, String(v));
  }
  for (const c of children.flat(Infinity)) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

const ALLOWED_HOSTS = ['alberta.ca', 'albertacourts.ca', 'justice.gc.ca', 'laws-lois.justice.gc.ca', 'canada.ca', 'legalaid.ab.ca', 'cplea.ca', 'canlii.org', 'kings-printer.alberta.ca', 'cfr.forms.gov.ab.ca', 'formsmgmt.gov.ab.ca'];

// External links: https only, official hosts only, open outside the app.
export function extLink(url, label) {
  let ok = false;
  try { const u = new URL(url); ok = u.protocol === 'https:' && !u.username && ALLOWED_HOSTS.some(b => u.hostname === b || u.hostname.endsWith('.' + b)); } catch { ok = false; }
  if (!ok) return h('span', { class: 'muted' }, label);
  return h('a', { href: url, target: '_blank', rel: 'noopener noreferrer', class: 'ext' }, label, h('span', { class: 'sr-only' }, ' (opens official website)'));
}

export const money = n => new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);

export function fmtDate(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return iso || '';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-CA', { weekday: 'short', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
}

export const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));

export function statusChip(status, label) {
  const cls = status === 'LOOKS_STRAIGHTFORWARD' ? 'ok' : status === 'NEEDS_MORE_INFORMATION' ? 'info' : 'review';
  const icon = cls === 'ok' ? '✓' : cls === 'info' ? '?' : '!';
  return h('span', { class: `chip chip-${cls}` }, h('span', { 'aria-hidden': 'true' }, icon), ' ', label);
}

export function field(label, input, hint) {
  const id = input.id || 'f' + uid().slice(0, 8);
  input.id = id;
  return h('div', { class: 'field' }, h('label', { for: id }, label), hint ? h('p', { class: 'hint', id: id + '-h' }, hint) : null, input);
}

export function announce(msg) {
  const live = document.getElementById('live');
  if (live) { live.textContent = ''; setTimeout(() => { live.textContent = msg; }, 30); }
}

// Safe append: skips null/undefined/false so they never show up as text.
export function add(el, ...xs) { el.append(...xs.flat(Infinity).filter(x => x !== null && x !== undefined && x !== false)); return el; }
