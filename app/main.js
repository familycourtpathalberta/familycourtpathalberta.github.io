import { h, add } from './dom.js';
import * as store from './store.js';
import { renderHome } from './screens/home.js';
import { renderIntake } from './screens/intake.js';
import { renderPath } from './screens/path.js';
import { renderCase } from './screens/case.js';
import { renderTools } from './screens/tools.js';
import { renderSafety } from './screens/safety.js';
import { renderAbout } from './screens/about.js';
import { renderPrint } from './screens/print.js';
import { renderProperty } from './screens/property.js';
import { renderEvidence } from './screens/evidence.js';
import { renderPrep } from './screens/prep.js';
import { renderReport, rememberScreen } from './screens/report.js';
import { installErrorCapture, onError, recordError } from './errors.js';

export { APP_VERSION } from './version.js';

const ROUTES = {
  home: { render: renderHome, title: 'Home', tab: 'home' },
  start: { render: renderIntake, title: 'Tell us what’s happening', tab: 'home' },
  path: { render: renderPath, title: 'What to do now', tab: 'path' },
  case: { render: renderCase, title: 'My case', tab: 'case' },
  tools: { render: renderTools, title: 'Tools', tab: 'tools' },
  safety: { render: renderSafety, title: 'Safety', tab: null },
  about: { render: renderAbout, title: 'About this app', tab: null },
  print: { render: renderPrint, title: 'My checklist', tab: 'path' },
  property: { render: renderProperty, title: 'Property and debts', tab: 'case' },
  evidence: { render: renderEvidence, title: 'Evidence and documents', tab: 'case' },
  prep: { render: renderPrep, title: 'Get ready for court', tab: 'case' },
  report: { render: renderReport, title: 'Report a problem', tab: null }
};

const main = () => document.getElementById('main');

export function go(route) {
  if (location.hash !== '#' + route) location.hash = route; else render();
}

function currentRoute() {
  // Plain #name hashes only (works inside the artifact viewer too): #tools-child-support -> tools / child-support
  const raw = location.hash.replace(/^#/, '');
  const dash = raw.indexOf('-');
  const [name, sub] = ROUTES[raw] ? [raw, ''] : dash > 0 ? [raw.slice(0, dash), raw.slice(dash + 1)] : [raw, ''];
  return { name: ROUTES[name] ? name : 'home', sub: sub || '' };
}

export function render() {
  const { name, sub } = currentRoute();
  const r = ROUTES[name];
  const m = main();
  try { m.replaceChildren(r.render({ sub, go, store })); }
  catch (e) {
    recordError('screen', e.message, '', 0, 0, e.stack);
    m.replaceChildren(h('div', { class: 'screen' }, h('h1', {}, 'Something went wrong'), h('p', {}, 'This screen could not open. Your saved case is not affected.'),
      h('a', { href: '#report-error', class: 'btn btn-primary btn-big' }, 'Report this problem'), h('a', { href: '#home', class: 'btn' }, 'Go home')));
  }
  document.title = `${r.title} · Family Court Path — Alberta`;
  document.querySelectorAll('.tabbar a').forEach(a => {
    const on = a.dataset.tab === r.tab;
    a.classList.toggle('on', on);
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  const heading = m.querySelector('h1');
  if (heading) { heading.setAttribute('tabindex', '-1'); heading.focus({ preventScroll: true }); }
  window.scrollTo(0, 0);
}

// Quick exit: wipe what is on screen and in memory, then leave.
function quickExit() {
  try { store.resetInMemory(); } catch {}
  document.body.replaceChildren();
  location.replace('https://www.google.com/search?q=weather');
}

function shell() {
  const tabs = [
    ['home', 'Home', '⌂'],
    ['path', 'What to do', '➜'],
    ['case', 'My case', '▤'],
    ['tools', 'Tools', '✎']
  ];
  add(document.body, 
    h('a', { href: '#main', class: 'skip' }, 'Skip to content'),
    h('header', { class: 'top' },
      h('a', { href: '#home', class: 'brand', 'aria-label': 'Family Court Path — Alberta, home' },
        h('img', { src: './img/logo-96.png', alt: '', width: 40, height: 40 }),
        h('span', { class: 'brand-text' }, h('strong', {}, 'Family Court Path'), h('span', {}, 'ALBERTA'))),
      h('div', { class: 'top-actions' },
        h('a', { href: '#safety', class: 'btn-safety' }, 'Safety'),
        h('button', { type: 'button', class: 'btn-exit', onclick: quickExit, 'aria-label': 'Quick exit: leave this app now' }, 'Quick exit'))),
    h('main', { id: 'main', tabindex: '-1' }),
    h('nav', { class: 'tabbar', 'aria-label': 'Main' },
      tabs.map(([k, label, icon]) => h('a', { href: '#' + k, dataset: { tab: k } }, h('span', { class: 'ti', 'aria-hidden': 'true' }, icon), h('span', {}, label)))),
    h('div', { id: 'live', class: 'sr-only', 'aria-live': 'polite' }),
    h('div', { id: 'shield', class: 'shield', hidden: true, 'aria-hidden': 'true' }, h('img', { src: './img/logo-192.png', alt: '' }))
  );
}

// Privacy: cover the screen when the app goes to the background; lock a saved case after 10 minutes away.
const LOCK_AFTER_MS = 10 * 60 * 1000;
let hiddenAt = 0;
function privacy() {
  document.addEventListener('visibilitychange', () => {
    const shieldEl = document.getElementById('shield');
    if (document.hidden) { hiddenAt = Date.now(); if (shieldEl) shieldEl.hidden = false; }
    else {
      if (shieldEl) shieldEl.hidden = true;
      if (store.isSaved() && hiddenAt && Date.now() - hiddenAt > LOCK_AFTER_MS) { store.lock(); go('home'); }
    }
  });
}

function boot() {
  shell();
  privacy();
  store.subscribe(() => {}); // screens re-render themselves on actions
  installErrorCapture();
  // When something breaks, offer a one-tap report (no data is sent until the person chooses).
  onError(() => {
    if (document.getElementById('err-toast') || /^#report/.test(location.hash)) return;
    add(document.body, h('div', { id: 'err-toast', class: 'err-toast', role: 'alert' }, h('span', {}, 'Something went wrong.'),
      h('a', { href: '#report-error', onclick: () => document.getElementById('err-toast')?.remove() }, 'Report it'),
      h('button', { type: 'button', 'aria-label': 'Close', onclick: () => document.getElementById('err-toast')?.remove() }, '×')));
  });
  window.addEventListener('hashchange', () => rememberScreen(location.hash));
  window.addEventListener('hashchange', render);
  render();
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

boot();
