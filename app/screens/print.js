import { h, add, fmtDate, todayISO, announce } from '../dom.js';
import { computePlan } from '../plan.js';
import { buildRoadmap } from '../roadmap.js';

// A printable, savable checklist of the whole path. iPhone: Print → pinch out (or Share) → Save to Files as PDF.
export function pathAsText(steps, ticks = {}, done = {}) {
  const out = ['FAMILY COURT PATH — ALBERTA', 'My checklist — made ' + fmtDate(todayISO()), 'Legal information, not legal advice.', ''];
  let part = '';
  steps.forEach((st, i) => {
    if (st.part !== part) { part = st.part; out.push('', '== ' + part.toUpperCase() + ' =='); }
    out.push(`${done[st.id] ? '[x]' : '[ ]'} ${i + 1}. ${st.title}${st.date ? ' — ' + fmtDate(st.date) : ''}`);
    if (st.sign) out.push(`      ! ${st.sign.tag}: ${st.sign.text}`);
    st.lines.forEach(l => out.push('      ' + l));
    st.checklist.forEach((c, j) => out.push(`      ${ticks[st.id + '#' + j] ? '[x]' : '[ ]'} ${c}`));
    st.links.filter(l => !l.href.startsWith('#')).forEach(l => out.push(`      ${l.label}: ${l.href}`));
  });
  return out.join('\n');
}

export function renderPrint({ store }) {
  const s = store.getState();
  const steps = buildRoadmap(computePlan(s.intake), s.intake, s.dates);
  const ticks = s.progress.ticks || {};
  const done = s.progress.roadmap || {};
  const root = h('div', { class: 'screen print-sheet' });
  if (!steps.length) {
    add(root, h('h1', {}, 'My checklist'), h('div', { class: 'card' }, h('p', {}, 'Answer the questions first. Then your full checklist appears here.'), h('a', { href: '#start', class: 'btn btn-primary' }, 'Start')));
    return root;
  }
  const msg = h('p', { class: 'hint', role: 'status' });
  add(root,
    h('div', { class: 'no-print' },
      h('h1', {}, 'Print or save my checklist'),
      h('p', {}, 'Your whole path on one sheet, with boxes to tick. On iPhone, “Print” lets you print it or save it as a PDF in Files.'),
      h('div', { class: 'stack' },
        h('button', { type: 'button', class: 'btn btn-primary btn-big', onclick: () => {
          try { window.print(); } catch { msg.textContent = 'Printing is not available here. Use “Copy as text” instead.'; }
        } }, 'Print or save as PDF'),
        h('button', { type: 'button', class: 'btn', onclick: async () => {
          const text = pathAsText(steps, ticks, done);
          try { await navigator.clipboard.writeText(text); msg.textContent = 'Copied. Paste it in Notes, Messages or an email.'; announce('Copied'); }
          catch { msg.textContent = 'Copy is not available here.'; }
        } }, 'Copy as text'),
        navigator.share ? h('button', { type: 'button', class: 'btn', onclick: async () => {
          try { await navigator.share({ title: 'My family court checklist', text: pathAsText(steps, ticks, done) }); }
          catch (e) { if (e?.name !== 'AbortError') msg.textContent = 'Sharing is not available here. Use “Copy as text”.'; }
        } }, 'Share…') : null),
      msg,
      h('p', { class: 'warn' }, 'Your checklist can show private details about your case. Keep the paper or file somewhere safe.')),
    h('header', { class: 'sheet-head' },
      h('img', { src: './img/logo-96.png', alt: '', width: 48, height: 48 }),
      h('div', {}, h('strong', {}, 'Family Court Path — ALBERTA'), h('span', {}, `My checklist · ${fmtDate(todayISO())}`))));

  let part = '';
  const ol = h('ol', { class: 'sheet' });
  steps.forEach((st, i) => {
    if (st.part !== part) { part = st.part; add(ol, h('li', { class: 'sheet-part' }, h('h2', {}, part))); }
    const li = h('li', { class: 'sheet-step' + (done[st.id] ? ' done' : '') },
      h('p', { class: 'sheet-title' }, h('span', { class: 'cb', 'aria-hidden': 'true' }, done[st.id] ? '☑' : '☐'), ` ${i + 1}. ${st.title}`, st.date ? h('strong', {}, ' — ' + fmtDate(st.date)) : null));
    if (st.sign) add(li, h('p', { class: 'sheet-sign' }, h('strong', {}, st.sign.tag + ': '), st.sign.text));
    st.lines.forEach(t => add(li, h('p', {}, t)));
    if (st.checklist.length) add(li, h('ul', {}, st.checklist.map((c, j) => h('li', {}, h('span', { class: 'cb', 'aria-hidden': 'true' }, ticks[st.id + '#' + j] ? '☑' : '☐'), ' ', c))));
    const ext = st.links.filter(l => !l.href.startsWith('#'));
    if (ext.length) add(li, h('p', { class: 'sheet-links' }, ext.map(l => h('span', {}, l.label + ': ', h('a', { href: l.href, target: '_blank', rel: 'noopener noreferrer' }, l.href)))));
    add(ol, li);
  });
  add(root, ol, h('p', { class: 'fine' }, 'Legal information, not legal advice. Check every form on the official site before you file. Emergency: 911 · Family Violence Info Line: 310-1818.'));
  return root;
}
