// Report a problem. Nothing is sent automatically: the person sees exactly what will be sent, then their own email app
// (or Copy / Share) sends it. Case details (answers, dates, evidence, notes) are NEVER included.
import { h, field, announce, add } from '../dom.js';
import { APP_VERSION, REPORT_EMAIL } from '../version.js';
import { recentErrors } from '../errors.js';

async function cacheName() { try { return (await caches.keys()).filter(k => k.startsWith('fcpa2-')).join(', ') || 'none'; } catch { return 'not available'; } }

const fmtErr = e => [`Error code: ${e.code}`, `When: ${e.at}`, `Screen: ${e.screen}`, `Type: ${e.kind}`, `Message: ${e.message}`,
  e.source ? `Where in the app: ${e.source} line ${e.line}, column ${e.col}` : '', e.stack ? `Trace: ${e.stack}` : ''].filter(Boolean).join('\n');

export function errorSection() {
  const errs = recentErrors();
  if (!errs.length) return 'No error was recorded by the app.';
  const last = errs[errs.length - 1];
  return [fmtErr(last), ...(errs.length > 1 ? ['', `Earlier errors (${errs.length - 1}):`, ...errs.slice(0, -1).reverse().map(e => `${e.code} · ${e.at} · ${e.screen} · ${e.message}${e.source ? ` (${e.source}:${e.line})` : ''}`)] : [])].join('\n');
}

export async function technicalInfo(store, fromScreen) {
  const st = store.getState();
  const standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  return [
    `App: Family Court Path — Alberta ${APP_VERSION}`,
    `Offline files: ${await cacheName()}`,
    `Screen when reported: ${fromScreen || '#home'}`,
    `Time: ${new Date().toISOString()}`,
    `Device / browser: ${navigator.userAgent}`,
    `Screen size: ${innerWidth}×${innerHeight} @${devicePixelRatio}x · ${standalone ? 'installed app' : 'browser'} · ${navigator.onLine ? 'online' : 'offline'} · ${navigator.language}`,
    `Case saved on this device: ${store.isSaved() ? 'yes' : 'no'} · questions answered: ${Object.keys(st.intake.facts || {}).length} · court dates: ${(st.dates || []).length}`
  ].join('\n');
}

export const buildMailto = (subject, body) => `mailto:${REPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body).replace(/%0A/g, '%0D%0A')}`;

// The error and the technical information always come first, so they are never cut off by a long description.
export function composeReport({ kind, what, doing, tech, errorText, techText, limit = Infinity }) {
  const head = [`Type: ${kind}`, ...(tech ? ['', '--- Error ---', errorText, '', '--- App and device ---', techText] : [])].join('\n');
  let user = ['', '--- From the person ---', 'What happened:', String(what || '').trim() || '(not written)', '', 'What I was trying to do:', String(doing || '').trim() || '(not written)'].join('\n');
  if (head.length + user.length > limit) user = user.slice(0, Math.max(0, limit - head.length - 60)) + '\n[shortened — use Copy report for the full text]';
  return head + '\n' + user;
}

let lastScreen = '#home';
export const rememberScreen = hash => { if (!/^#report/.test(hash || '')) lastScreen = hash || '#home'; };

export function renderReport({ store, sub }) {
  const root = h('div', { class: 'screen' });
  const what = h('textarea', { id: 'rp-what', rows: 4, maxlength: 1500, placeholder: 'For example: I tapped “Save what happened” and nothing changed.' });
  const doing = h('textarea', { id: 'rp-doing', rows: 3, maxlength: 800, placeholder: 'For example: adding the new date after my hearing was postponed' });
  const kind = h('select', { id: 'rp-kind' }, ['Something does not work (bug)', 'Wrong or outdated information', 'Hard to understand', 'Idea or suggestion'].map(t => h('option', { value: t }, t)));
  const tech = h('input', { type: 'checkbox', id: 'rp-tech', checked: true });
  const preview = h('pre', { class: 'report-preview', id: 'rp-preview', tabindex: '0' });
  const msg = h('p', { role: 'status', class: 'hint' });
  const from = lastScreen;
  let techText = '';
  const errs = recentErrors();
  if (sub === 'error' && errs.length) { kind.value = 'Something does not work (bug)'; what.value = `The app showed “Something went wrong” (error ${errs[errs.length - 1].code}).`; }
  // The error and the technical information always come first, so they are never cut off by a long description.
  const LIMIT = 1800;
  const body = (limit = Infinity) => composeReport({ kind: kind.value, what: what.value, doing: doing.value, tech: tech.checked, errorText: errorSection(), techText, limit });
  const refresh = () => { preview.textContent = body(); };
  [what, doing, kind, tech].forEach(el => el.addEventListener('input', refresh));
  tech.addEventListener('change', refresh);
  technicalInfo(store, from).then(t => { techText = t; refresh(); });
  const subject = () => `Family Court Path ${APP_VERSION} — ${kind.value}`;
  const send = () => {
    if (!REPORT_EMAIL) { msg.textContent = 'Email is not set up in this test version. Use “Copy report” or “Share”.'; return; }
    location.href = buildMailto(subject(), body(LIMIT));
  };
  const copy = async () => { try { await navigator.clipboard.writeText(subject() + '\n\n' + body()); msg.textContent = 'Copied. Paste it into an email or message.'; } catch { msg.textContent = 'Could not copy. Select the text in the box and copy it.'; } announce(msg.textContent); };
  const share = async () => { if (!navigator.share) { msg.textContent = 'Sharing is not available here. Use Copy report.'; return; } try { await navigator.share({ title: subject(), text: body() }); } catch {} };
  add(root,
    h('h1', {}, 'Report a problem'),
    h('p', { class: 'lede' }, 'Tell us what went wrong. You will see exactly what is sent before you send it.'),
    h('p', { class: 'warn' }, 'Do not write names, addresses or details about your case. Your answers, dates, evidence and notes are never included.'),
    h('div', { class: 'card' },
      field('What kind of problem?', kind), field('What happened?', what), field('What were you trying to do?', doing),
      errs.length ? h('div', { class: 'card card-soft' }, h('p', { class: 'eyebrow' }, 'The error'), h('p', {}, h('strong', {}, errs[errs.length - 1].message)), h('p', { class: 'hint' }, `Code ${errs[errs.length - 1].code} · screen ${errs[errs.length - 1].screen}`)) : null,
      h('label', { class: 'check' }, tech, h('span', {}, 'Include the error and technical information (app version, screen, phone model)')),
      h('p', { class: 'eyebrow' }, 'This is exactly what will be sent'), preview,
      h('p', { class: 'hint' }, `“Send by email” opens your own email app, addressed to ${REPORT_EMAIL}. Nothing is sent until you tap Send there.`),
      h('div', { class: 'row' },
        h('button', { type: 'button', class: 'btn btn-primary', onclick: send }, 'Send by email'),
        h('button', { type: 'button', class: 'btn', onclick: copy }, 'Copy report'),
        h('button', { type: 'button', class: 'btn', onclick: share }, 'Share…')), msg));
  refresh();
  return root;
}
