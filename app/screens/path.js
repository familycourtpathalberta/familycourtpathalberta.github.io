import { h, add, extLink, fmtDate, announce, todayISO } from '../dom.js';
import { computePlan } from '../plan.js';
import { buildRoadmap, currentStepIndex } from '../roadmap.js';

const linkEl = l => l.href.startsWith('#') ? h('a', { href: l.href, class: 'btn btn-small' }, l.label) : extLink(l.href, l.label);

function stepBody(st, store, rerender) {
  const body = h('div', { class: 'step-body' });
  if (st.date) {
    add(body, h('p', { class: 'big-date' }, fmtDate(st.date)));
    if (st.date < todayISO()) add(body, h('p', { class: 'warn' }, 'This date may have passed. Call the court registry or Legal Aid Alberta today.'));
  }
  const dl = st.links.filter(l => /^Download/.test(l.label));
  if (dl.length) add(body, h('div', { class: 'download-box' },
    h('p', { class: 'eyebrow' }, dl.length > 1 ? 'Get your form — pick the one that fits you' : 'Get your form'),
    ...dl.map(l => { const a = extLink(l.href, '⬇ ' + l.label); a.classList.add('btn', 'btn-primary', 'btn-download'); return a; }),
    h('p', { class: 'hint' }, 'Official Government of Alberta form — always the current version.')));
  if (st.sign) add(body, h('div', { class: 'sign-rule' + (st.sign.tag.startsWith('Do NOT') ? ' sworn' : '') }, h('strong', {}, st.sign.tag), h('p', {}, st.sign.text)));
  st.lines.forEach(t => add(body, h('p', {}, t)));
  if (st.note) add(body, h('p', { class: 'hint' }, st.note));
  if (st.checklist.length) {
    const ticks = store.getState().progress.ticks || {};
    add(body, h('p', { class: 'eyebrow' }, 'Checklist'), h('ul', { class: 'checklist' }, st.checklist.map((t, i) => {
      const key = st.id + '#' + i;
      return h('li', {}, h('label', {}, h('input', { type: 'checkbox', checked: !!ticks[key], dataset: { k: key }, onchange: e => {
        store.update(s => { s.progress.ticks = { ...(s.progress.ticks || {}) }; if (e.target.checked) s.progress.ticks[key] = true; else delete s.progress.ticks[key]; });
        rerender(); document.querySelector(`[data-k="${CSS.escape(key)}"]`)?.focus();
      } }), h('span', {}, t)));
    })));
  }
  const rest = st.links.filter(l => !/^Download/.test(l.label));
  if (rest.length) add(body, h('div', { class: 'row links' }, rest.map(linkEl)));
  return body;
}

export function renderPath({ store }) {
  const root = h('div', { class: 'screen' });
  let open = null;
  const draw = () => {
    const s = store.getState();
    const plan = computePlan(s.intake);
    const steps = buildRoadmap(plan, s.intake, s.dates);
    const done = s.progress.roadmap || {};
    const cur = currentStepIndex(steps, done);
    const kids = [h('h1', {}, 'Your path')];
    if (!plan.length) {
      kids.push(h('div', { class: 'card' }, h('p', {}, 'Answer a few questions and we will build your path, step by step.'), h('a', { href: '#start', class: 'btn btn-primary' }, 'Start')));
      root.replaceChildren(...kids); return;
    }
    const doneCount = steps.filter(x => done[x.id]).length;
    kids.push(h('p', { class: 'lede' }, `${steps.length} steps, in order. Do one at a time.`),
      h('div', { class: 'progress', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(steps.length), 'aria-valuenow': String(doneCount), 'aria-label': 'Steps done' }, h('span', { class: 'bar' })),
      h('p', { class: 'hint' }, `${doneCount} of ${steps.length} done`),
      h('div', { class: 'row' }, h('a', { href: '#print', class: 'btn btn-small' }, 'Print or save my checklist'), h('a', { href: '#case', class: 'btn btn-small' }, 'Add a court date or order')));

    const ol = h('ol', { class: 'path' });
    let lastPart = '';
    const ticks = s.progress.ticks || {};
    steps.forEach((st, i) => {
      if (st.part !== lastPart) { lastPart = st.part; add(ol, h('li', { class: 'part', 'aria-hidden': 'false' }, h('h2', {}, st.part))); }
      const isDone = !!done[st.id];
      const isCur = i === cur;
      const expanded = isCur || open === st.id;
      const ticked = st.checklist.filter((_, j) => ticks[st.id + '#' + j]).length;
      const li = h('li', { class: ['stone', isDone ? 'done' : '', isCur ? 'current' : '', 'k-' + st.kind].join(' ') });
      add(li, h('button', { type: 'button', class: 'stone-head', 'aria-expanded': String(expanded), onclick: () => { open = open === st.id ? null : st.id; draw(); } },
        h('span', { class: 'num', 'aria-hidden': 'true' }, isDone ? '✓' : String(i + 1)),
        h('span', { class: 'stone-title' }, isCur ? h('span', { class: 'now' }, 'Do this now') : null, st.title,
          st.sign && !expanded ? h('span', { class: 'mini ' + (st.sign.tag.startsWith('Do NOT') ? 'sworn' : '') }, st.sign.tag) : null,
          st.checklist.length && !isDone ? h('span', { class: 'mini' }, `${ticked}/${st.checklist.length}`) : null,
          isDone ? h('span', { class: 'sr-only' }, ' — done') : null)));
      if (expanded) {
        add(li, stepBody(st, store, draw));
        const allTicked = st.checklist.length === 0 || ticked === st.checklist.length;
        add(li, h('button', { type: 'button', class: 'btn ' + (isDone ? '' : 'btn-primary'), onclick: () => {
          store.update(x => { x.progress.roadmap = { ...(x.progress.roadmap || {}) }; if (isDone) delete x.progress.roadmap[st.id]; else x.progress.roadmap[st.id] = true; });
          open = null; announce(isDone ? `Step ${i + 1} reopened` : `Step ${i + 1} done. Next step.`); draw();
          root.querySelector('.stone.current .stone-head')?.focus();
        } }, isDone ? 'Undo — I have not done this' : allTicked ? 'Done — next step ✓' : `I did this ✓ (${ticked} of ${st.checklist.length} ticked)`));
      }
      add(ol, li);
    });
    kids.push(ol);
    if (cur >= steps.length) kids.push(h('div', { class: 'card card-soft' }, h('p', {}, 'You marked every step done. Keep your stamped forms and court dates in “My case”.')));
    kids.push(h('p', { class: 'center' }, h('a', { href: '#print', class: 'btn' }, 'Print or save my checklist')), h('p', { class: 'center' }, h('a', { href: '#start' }, 'Change my answers')));
    if (!store.isSaved()) kids.push(h('div', { class: 'card card-soft' }, h('p', {}, 'Your path is not saved yet. If you close the app it will be gone.'), h('a', { href: '#case', class: 'btn' }, 'Save on this device')));
    root.replaceChildren(...kids);
    const bar = root.querySelector('.progress .bar'); if (bar) bar.style.width = Math.round(100 * doneCount / steps.length) + '%';
  };
  draw();
  return root;
}
