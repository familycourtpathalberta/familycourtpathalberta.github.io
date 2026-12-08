import { h, fmtDate, todayISO, statusChip, add } from '../dom.js';
import { computePlan, routeTitle } from '../plan.js';
import { buildRoadmap, currentStepIndex } from '../roadmap.js';
import { eventTitle, countdown, outcomeLabel } from '../calendar.js';
import { unlockPanel } from './case.js';

export function renderHome({ store, go }) {
  const s = store.getState();
  const plan = computePlan(s.intake);
  const steps = buildRoadmap(plan, s.intake, s.dates);
  const done = s.progress.roadmap || {};
  const cur = currentStepIndex(steps, done);
  const started = s.intake.issues.length > 0;

  const root = h('div', { class: 'screen' });

  add(root, h('section', { class: 'hero' },
    h('img', { src: './img/logo-320.jpg', alt: 'Family Court Path — ALBERTA. CLARITY · PATHWAY · ACTION. Your guide to Alberta Family court system.', class: 'hero-logo', width: 200, height: 200 }),
    h('h1', {}, started ? 'Your path' : 'Family court, one step at a time')));

  add(root, h('aside', { class: 'card card-safety', 'aria-label': 'Safety' },
    h('p', {}, h('strong', {}, 'Are you safe? '), 'If you are in danger, call ', h('a', { href: 'tel:911' }, '911'), '. For family violence help 24/7, call or text ', h('a', { href: 'tel:310-1818' }, '310-1818'), '.'),
    h('a', { href: '#safety', class: 'link-strong' }, 'Protection orders and help →')));

  // Locked saved case
  const lockedSlot = h('div');
  add(root, lockedSlot);
  if (!store.isSaved()) store.hasSavedCase().then(has => { if (has) add(lockedSlot, unlockPanel(store, () => go('home'))); });

  // What do I need to do now?
  const nowCard = h('section', { class: 'card card-now', 'aria-labelledby': 'now-h' },
    h('h2', { id: 'now-h' }, 'What do I need to do now?'));
  if (!started) {
    add(nowCard, h('p', {}, 'Answer a few plain questions. We build your path as you go, and nothing is saved unless you choose.'),
      h('a', { href: '#start', class: 'btn btn-primary' }, 'Start: tell us what’s happening'));
  } else if (cur < steps.length) {
    const st = steps[cur];
    add(nowCard, h('p', { class: 'eyebrow' }, `Step ${cur + 1} of ${steps.length}`), h('p', { class: 'now-title' }, st.title));
    if (st.date) add(nowCard, h('p', { class: 'big-date' }, fmtDate(st.date)));
    add(nowCard, h('a', { href: '#path', class: 'btn btn-primary' }, `Go to step ${cur + 1}`));
  } else {
    add(nowCard, h('p', {}, 'You marked every step done. Keep your court dates and stamped forms in My case.'), h('a', { href: '#case', class: 'btn' }, 'Open my case'));
  }
  add(root, nowCard);

  // Always visible until it runs from the Home Screen: how to put it on the phone like an app.
  if (!isStandalone()) {
    add(root, h('section', { class: 'card card-install', 'aria-labelledby': 'inst-h' },
      h('h2', { id: 'inst-h' }, '📲 Put this app on your phone'),
      h('p', {}, 'It is free. It opens from its own icon, like any app, and works even without internet.'),
      installSteps()));
  }

  // Floating welcome: how to use it + put it on the phone. Shown once per visit, closed with "I understand".
  if (!welcomeShown) { welcomeShown = true; showWelcome(); }

  // What has happened in my case?
  const happened = h('section', { class: 'card', 'aria-labelledby': 'hap-h' }, h('h2', { id: 'hap-h' }, 'What has happened in my case?'));
  const doneSteps = steps.filter(x => done[x.id]);
  const upcoming = s.dates.filter(d => d.date >= todayISO()).sort((a, b) => a.date.localeCompare(b.date));
  if (!started && !s.dates.length && !s.notes.length) {
    add(happened, h('p', { class: 'muted' }, 'Nothing yet. As you mark steps done and add court dates, they show up here.'));
  } else {
    const ul = h('ul', { class: 'plain' });
    if (started) add(ul, h('li', {}, `You are working on: ${plan.map(routeTitle).join('; ')}.`));
    doneSteps.forEach((x, i) => add(ul, h('li', {}, '✓ ', x.title)));
    s.dates.filter(d => d.outcome).forEach(d => add(ul, h('li', {}, `Hearing ${fmtDate(d.date)}: `, h('strong', {}, outcomeLabel(d.outcome.type)))));
    if (started && !doneSteps.length) add(ul, h('li', { class: 'muted' }, 'No steps done yet.'));
    if (upcoming.length) add(ul, h('li', {}, 'Next date: ', h('strong', {}, eventTitle(upcoming[0])), ' — ', fmtDate(upcoming[0].date), ` (${countdown(upcoming[0].date, todayISO()).toLowerCase()})`));
    if (s.notes.length) add(ul, h('li', {}, `${s.notes.length} note${s.notes.length === 1 ? '' : 's'} or document record${s.notes.length === 1 ? '' : 's'}.`));
    add(happened, ul, h('a', { href: '#case', class: 'link-strong' }, 'Open my case →'));
  }
  add(root, happened);

  if (started) add(root, h('p', { class: 'center' }, h('a', { href: '#start' }, 'Change my answers')));

  // Report a problem: a real button, not only a small link.
  add(root, h('section', { class: 'card card-report', 'aria-labelledby': 'rep-h' },
    h('h2', { id: 'rep-h' }, 'Found a problem?'),
    h('p', {}, 'Something not working, wrong information or hard to understand? Tell us. You see exactly what is sent before you send it.'),
    h('a', { href: '#report', class: 'btn btn-report btn-big' }, '🐞 Report a problem or bug')));

  add(root, h('p', { class: 'fine' }, 'This app gives legal information, not legal advice. It cannot represent you or promise a result. ', h('a', { href: '#about' }, 'About this app'), ' · ', h('a', { href: '#report' }, 'Report a problem'), ' · ', h('a', { href: '#home', onclick: e => { e.preventDefault(); showWelcome(); } }, 'How to use this app')));
  return root;
}

// Kept in memory only: nothing about this visit is written to the phone (the app promises not to save anything unless asked).
let welcomeShown = false;

const isStandalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;

// Step-by-step install instructions for the phone the person is using (both when we cannot tell).
function installSteps() {
  const ua = navigator.userAgent || '';
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const android = /Android/.test(ua);
  const iosBlock = h('div', { class: 'install-os' },
    h('p', { class: 'eyebrow' }, 'iPhone or iPad'),
    h('ol', {},
      h('li', {}, 'Open this page in ', h('strong', {}, 'Safari'), '.'),
      h('li', {}, 'Tap ', h('strong', {}, 'Share'), ' (the square with the arrow pointing up, at the bottom or top of the screen).'),
      h('li', {}, 'Scroll down and tap ', h('strong', {}, 'Add to Home Screen'), '.'),
      h('li', {}, 'Tap ', h('strong', {}, 'Add'), '. The “Court Path AB” icon appears on your Home Screen.')));
  const androidBlock = h('div', { class: 'install-os' },
    h('p', { class: 'eyebrow' }, 'Android'),
    h('ol', {},
      h('li', {}, 'Open this page in ', h('strong', {}, 'Chrome'), '.'),
      h('li', {}, 'Tap ', h('strong', {}, '⋮'), ' (three dots, top right).'),
      h('li', {}, 'Tap ', h('strong', {}, 'Install app'), ' or ', h('strong', {}, 'Add to Home screen'), '.'),
      h('li', {}, 'Tap ', h('strong', {}, 'Install'), ' or ', h('strong', {}, 'Add'), '. The icon appears with your other apps.')));
  return h('div', {}, ...(ios ? [iosBlock] : android ? [androidBlock] : [iosBlock, androidBlock]));
}

function showWelcome() {
  if (document.querySelector('.welcome')) return;
  if (!document.getElementById('welcome-css')) document.head.append(h('link', { id: 'welcome-css', rel: 'stylesheet', href: './app/welcome.css' }));
  const standalone = isStandalone();
  const prev = document.activeElement;
  const close = () => { overlay.remove(); document.removeEventListener('keydown', onKey); if (prev && prev.focus) prev.focus(); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  const ok = h('button', { type: 'button', class: 'btn btn-primary btn-big', onclick: close }, 'I understand');
  const box = h('div', { class: 'welcome-box', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'welcome-h' },
    // Installing comes first; once it runs from the Home Screen, only the how-to shows.
    standalone ? null : [
      h('h2', { id: 'welcome-h' }, 'Put it on your phone like an app'),
      h('p', {}, 'It opens from its own icon and works even without internet.'),
      installSteps()],
    standalone ? h('h2', { id: 'welcome-h' }, 'How to use this app') : h('h3', {}, 'How to use this app'),
    h('ol', {},
      h('li', {}, 'Tap ', h('strong', {}, 'Start'), ' and answer a few plain questions about your situation.'),
      h('li', {}, 'Get your path: the forms you need (with links to the official ones), signing rules, steps before court, deadlines and court dates.'),
      h('li', {}, 'Follow it one step at a time and mark each step done in ', h('strong', {}, 'What to do'), '.'),
      h('li', {}, 'Optional: save your case with a passphrase. It stays encrypted on this phone. Nothing is sent anywhere.')),
    ok);
  const overlay = h('div', { class: 'welcome', onclick: e => { if (e.target === overlay) close(); } }, box);
  document.addEventListener('keydown', onKey);
  document.body.append(overlay);
  ok.focus({ preventScroll: true }); box.scrollTop = 0;
}
