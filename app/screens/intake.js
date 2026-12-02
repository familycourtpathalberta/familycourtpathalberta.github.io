import { h, add, announce, todayISO, extLink, fmtDate } from '../dom.js';
import { FLOW, activeQuestions, answerOf, setAnswer, syncDerived } from '../content/flow.js';
import { computePlan } from '../plan.js';
import { buildRoadmap } from '../roadmap.js';
import { HOW_TO_CHECK } from '../content/checks.js';

let currentId = 'safe';
let editing = false; // true when the person tapped “Change” on one answer
let helpFor = '';

function pathSoFar(intake, final) {
  const steps = buildRoadmap(computePlan(intake), intake);
  if (!steps.length) return null;
  const parts = [];
  for (const st of steps) { const last = parts[parts.length - 1]; if (!last || last.part !== st.part) parts.push({ part: st.part, steps: [st] }); else last.steps.push(st); }
  let n = 0;
  return h('aside', { class: 'sofar' + (final ? ' final' : ''), 'aria-label': 'Your path so far' },
    h('p', { class: 'eyebrow' }, final ? `Your path: ${steps.length} steps, in order` : `Your path so far: ${steps.length} steps`),
    parts.map(p => h('div', { class: 'sofar-part' }, h('p', { class: 'sofar-h' }, p.part),
      h('ol', { start: String(n + 1) }, p.steps.map(st => { n++; return h('li', { class: 'k-' + st.kind }, st.title); })))));
}

export function restartIntake() { currentId = 'safe'; editing = false; }

export function renderIntake({ store, go, sub }) {
  const root = h('div', { class: 'screen' });
  if (sub && FLOW.some(q => q.id === sub)) { currentId = sub; editing = true; }
  const draw = () => {
    const intake = store.getState().intake;
    syncDerived(intake);
    const qs = activeQuestions(intake);
    let idx = qs.findIndex(q => q.id === currentId);
    if (idx === -1) idx = currentId === 'done' ? qs.length : 0;
    const done = idx >= qs.length;
    const q = qs[idx];
    // Recompute the question list AFTER the answer: an answer can add or remove later questions.
    const nextQ = () => {
      const fresh = activeQuestions(syncDerived(store.getState().intake));
      const at = fresh.findIndex(x => x.id === q?.id);
      const unanswered = x => { const v = answerOf(store.getState().intake, x.id); return v === undefined || v === '' || (Array.isArray(v) && !v.length); };
      currentId = editing ? (fresh.slice(at + 1).find(unanswered)?.id || 'done') : (fresh[at + 1]?.id || 'done');
      if (currentId === 'done') editing = false;
      draw(); announce('Next question'); window.scrollTo(0, 0);
    };
    const prevQ = () => { currentId = idx > 0 ? qs[idx - 1].id : qs[0].id; if (done) currentId = qs[qs.length - 1].id; draw(); window.scrollTo(0, 0); };
    const set = (id, v) => store.update(st => setAnswer(st.intake, id, v));

    const body = h('div', { class: 'wizard' });
    const total = qs.length;
    add(body, h('div', { class: 'progress small', 'aria-hidden': 'true' }, h('span', { class: 'bar' })),
      h('p', { class: 'step-count' }, done ? 'All questions answered' : `Question ${idx + 1}`));

    if (done) {
      add(body, h('h1', {}, 'Your path is ready'),
        h('p', {}, 'Everything you need to do, in order. We will walk you through it one step at a time, with a checklist for each step.'),
        h('a', { href: '#path', class: 'btn btn-primary btn-big' }, 'Start step 1'),
        h('a', { href: '#print', class: 'btn' }, 'Print or save my checklist'),
        pathSoFar(intake, true),
        h('section', { class: 'card', 'aria-labelledby': 'ans-h' }, h('h2', { id: 'ans-h' }, 'Your answers'),
          h('p', { class: 'hint' }, 'Tap “Change” to fix one answer. Your path updates by itself.'),
          h('ul', { class: 'plain answers' }, qs.map(x => {
            const v = answerOf(intake, x.id);
            const label = x.type === 'multi' ? (v || []).filter(k => k !== 'SERVED').map(k => (x.options.find(o => o.value === k) || {}).label || k).join('; ')
              : x.type === 'date' ? (v ? fmtDate(v) : 'Not known') : ((x.options || []).find(o => o.value === v) || {}).label || '—';
            return h('li', {}, h('p', { class: 'q' }, x.text), h('p', { class: 'a' }, h('strong', {}, label)),
              h('button', { type: 'button', class: 'btn btn-small', 'aria-label': 'Change: ' + x.text, onclick: () => { currentId = x.id; editing = true; draw(); window.scrollTo(0, 0); } }, 'Change'));
          }))),
        h('button', { type: 'button', class: 'btn btn-ghost', onclick: prevQ }, '← Back to the questions'));
    } else {
      add(body, h('h1', {}, q.text));
      if (q.hint) add(body, h('p', { class: 'hint' }, q.hint));
      const cur = answerOf(intake, q.id);
      if (q.type === 'single') {
        add(body, h('div', { class: 'choices', role: 'radiogroup', 'aria-label': q.text }, q.options.map(o =>
          h('button', { type: 'button', role: 'radio', 'aria-checked': String(cur === o.value), class: 'choice' + (cur === o.value ? ' on' : '') + (o.danger ? ' choice-danger' : ''),
            onclick: () => {
              set(q.id, o.value);
              if (q.id === 'safe' && o.value === 'NO') { currentId = 'relationship'; go('safety'); return; }
              if (o.value === 'UNSURE' && HOW_TO_CHECK[q.id]) { helpFor = q.id; draw(); root.querySelector('.howto h2')?.focus(); return; }
              helpFor = '';
              setTimeout(nextQ, 180);
            } },
            h('span', { class: 'dot', 'aria-hidden': 'true' }), h('span', {}, o.label, o.hint ? h('small', {}, o.hint) : null)))));
        if (helpFor === q.id && cur === 'UNSURE') {
          const hc = HOW_TO_CHECK[q.id];
          add(body, h('section', { class: 'howto', 'aria-live': 'polite' },
            h('h2', { tabindex: '-1' }, hc.title),
            h('ol', {}, hc.steps.map(t => h('li', {}, t))),
            h('div', { class: 'row links' }, hc.links.map(l => extLink(l.href, l.label))),
            h('p', { class: 'hint' }, 'When you know, come back and change this answer. We also added this to the top of your path.'),
            h('button', { type: 'button', class: 'btn btn-primary btn-big', onclick: () => { helpFor = ''; nextQ(); } }, 'Continue for now')));
        }
      } else if (q.type === 'multi') {
        const chosen = new Set(cur || []);
        add(body, h('div', { class: 'choices', role: 'group', 'aria-label': q.text }, q.options.map(o =>
          h('button', { type: 'button', role: 'checkbox', 'aria-checked': String(chosen.has(o.value)), class: 'choice multi' + (chosen.has(o.value) ? ' on' : '') + (o.value === 'SAFETY' ? ' choice-danger' : ''),
            onclick: () => { const nx = new Set(answerOf(store.getState().intake, q.id) || []); nx.has(o.value) ? nx.delete(o.value) : nx.add(o.value); set(q.id, [...nx]); draw(); root.querySelector(`[data-v="${o.value}"]`)?.focus(); },
            dataset: { v: o.value } },
            h('span', { class: 'box', 'aria-hidden': 'true' }), h('span', {}, o.label)))));
        add(body, h('button', { type: 'button', class: 'btn btn-primary btn-big', disabled: !(cur || []).filter(x => x !== 'SERVED').length, onclick: nextQ }, 'Next'));
      } else if (q.type === 'date') {
        const inp = h('input', { type: 'date', id: 'q-date', max: todayISO(), value: cur || '' });
        add(body, h('label', { for: 'q-date', class: 'sr-only' }, q.text), inp,
          h('button', { type: 'button', class: 'btn btn-primary btn-big', onclick: () => { if (inp.value) set(q.id, inp.value); nextQ(); } }, inp.value || cur ? 'Next' : 'Next'),
          h('button', { type: 'button', class: 'btn btn-ghost', onclick: () => { set(q.id, ''); nextQ(); } }, 'I don’t know the date'));
      }
      if (idx > 0) add(body, h('button', { type: 'button', class: 'btn btn-ghost back', onclick: prevQ }, '← Back'));
    }
    const live = !done && idx >= 3 ? pathSoFar(intake, false) : null;
    root.replaceChildren(body, live || '');
    const bar = root.querySelector('.progress .bar'); if (bar) bar.style.width = Math.round(100 * (done ? 1 : idx / total)) + '%';
    const h1 = root.querySelector('h1'); if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
  };
  draw();
  return root;
}
