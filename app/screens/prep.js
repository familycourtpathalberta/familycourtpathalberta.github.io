// Get ready for a court date. Official content checked 2026-12-02:
//  alberta.ca/courtoom-etiquette (what to bring, finding the courtroom, process, how to address the judge, conduct)
//  alberta.ca/court-procedures (order of a basic hearing; who prepares the order)
//  alberta.ca/respond-application-order-court-kings-bench (bring both copies of your forms and documents)
import { h, field, fmtDate, todayISO, announce, extLink, add } from '../dom.js';
import { computePlan, routeTitle } from '../plan.js';
import { countdown, eventTitle } from '../calendar.js';
import { ISSUES } from '../content/intake.js';

const SRC_ETIQ = 'https://www.alberta.ca/courtoom-etiquette';
const SRC_PROC = 'https://alberta.ca/court-procedures';
const BRING = [
  'One copy of your court documents (King’s Bench: bring both copies of your forms and documents)',
  'Your stamped (filed) copies',
  'A copy of your Affidavit of Service, if you filed one',
  'The evidence you will rely on, in order',
  'This page with your main points',
  'A pen and paper to take notes'
];
const AT_COURT = [
  'Check that your name is on the screen or the paper outside the courtroom. If you are not sure which courtroom, ask a court clerk.',
  'When your matter is called, go to the front and sit at one of the tables. The other side sits on the other side.',
  'When you talk to the judge, stand at the podium in the middle of the room.',
  'Turn off your phone. Do not talk during the session, eat or chew gum. Enter and leave quietly.',
  'Do not bring children.',
  'Be respectful to the other person. Do not argue with the judge.',
  'If you do not understand what the judge ordered, ask the judge to explain.',
  'If you are worried about your safety, tell a sheriff — they can help.'
];
const ORDER = [
  'The applicant introduces themselves, says what they are asking for, and summarizes the facts and reasons.',
  'The judge may ask the applicant questions.',
  'The respondent summarizes their facts and reasons.',
  'The judge may ask the respondent questions.',
  'The applicant answers the respondent’s points.',
  'The judge decides. Both people thank the judge.'
];

export function renderPrep({ store }) {
  const root = h('div', { class: 'screen prep' });
  const draw = () => {
    const st = store.getState(); const P = st.prep || {}; const today = todayISO();
    const hearing = (st.dates || []).filter(d => d.source === 'COURT_ORDER' && d.kind === 'HEARING' && d.date >= today && !d.outcome).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')))[0];
    const plan = computePlan(st.intake);
    const asking = plan.filter(p => p.route && p.route !== 'SAFETY').map(p => routeTitle(p));
    const ev = st.evidence || [];
    const save = (k, v) => store.update(s => { s.prep = { ...(s.prep || {}), [k]: v }; });
    const ticks = P.ticks || {};
    const tick = (key, label) => h('li', {}, h('label', {}, h('input', { type: 'checkbox', checked: !!ticks[key], onchange: e => { store.update(s => { s.prep = { ...(s.prep || {}), ticks: { ...((s.prep || {}).ticks || {}), [key]: e.target.checked } }; }); } }), h('span', {}, label)));

    const ask = h('textarea', { id: 'pp-ask', rows: 3, maxlength: 600, placeholder: 'For example: a parenting schedule where the children live with me during the week' }, P.ask || '');
    const pts = [0, 1, 2].map(i => h('textarea', { id: 'pp-pt' + i, rows: 2, maxlength: 400, placeholder: i === 0 ? 'For example: I have been the main caregiver since 2022' : '' }, (P.points || [])[i] || ''));
    const qs = h('textarea', { id: 'pp-q', rows: 3, maxlength: 600, placeholder: 'Questions the judge may ask you, and your short answers' }, P.questions || '');
    const proofs = ev.map(e => h('li', {}, h('label', {}, h('input', { type: 'checkbox', checked: !!(P.proofs || {})[e.id], onchange: x => store.update(s => { s.prep = { ...(s.prep || {}), proofs: { ...((s.prep || {}).proofs || {}), [e.id]: x.target.checked } }; }) }), h('span', {}, e.title + (e.proves ? ' — ' + e.proves : '')))));

    root.replaceChildren(
      h('p', { class: 'no-print' }, h('a', { href: '#case' }, '← My case')),
      h('h1', {}, 'Get ready for court'),
      hearing ? h('div', { class: 'card card-soft' }, h('p', { class: 'eyebrow' }, 'Your next court date'), h('p', { class: 'big-date' }, fmtDate(hearing.date) + (hearing.time ? ' · ' + hearing.time : '')),
        h('p', {}, eventTitle(hearing), hearing.place ? ' — ' + hearing.place : ''), h('p', { class: 'hint' }, countdown(hearing.date, today)))
        : h('div', { class: 'card card-soft' }, h('p', {}, 'No court date in your calendar yet.'), h('a', { href: '#case', class: 'btn btn-small no-print' }, 'Add my court date')),
      h('form', { class: 'card', onsubmit: e => { e.preventDefault(); save('ask', ask.value.trim()); save('points', pts.map(p => p.value.trim())); save('questions', qs.value.trim()); announce('Saved'); draw(); } },
        h('h2', {}, '1. What I am asking the judge for'),
        asking.length ? h('ul', {}, asking.map(t => h('li', {}, t))) : null,
        field('In my own words', ask),
        h('h2', {}, '2. My 3 main points'), h('p', { class: 'hint' }, 'Short facts, not feelings. One idea each.'),
        ...pts.map((p, i) => field(`Point ${i + 1}`, p)),
        h('h2', {}, '3. Questions and my short answers'), field('Write them here', qs),
        h('button', { class: 'btn btn-primary no-print', type: 'submit' }, 'Save my notes')),
      h('section', { class: 'card' }, h('h2', {}, '4. Proof I will show'),
        ev.length ? h('ul', { class: 'checklist' }, proofs) : h('p', {}, 'No evidence saved yet.'),
        h('a', { href: '#evidence', class: 'btn btn-small no-print' }, 'Open my evidence')),
      h('section', { class: 'card' }, h('h2', {}, '5. What to bring'), h('ul', { class: 'checklist' }, BRING.map((t, i) => tick('b' + i, t)))),
      h('section', { class: 'card' }, h('h2', {}, '6. How to talk to the judge'),
        h('ul', {}, h('li', {}, 'Court of Justice: call the judge “Your Honour”.'),
          h('li', {}, 'Court of King’s Bench: call the justice “Justice”. Call an applications judge “Judge” or “Your Honour”.'),
          h('li', {}, 'Your court papers say which court you are in.'))),
      h('section', { class: 'card' }, h('h2', {}, '7. At the courthouse'), h('ul', {}, AT_COURT.map(t => h('li', {}, t)))),
      h('section', { class: 'card' }, h('h2', {}, '8. How a hearing usually goes'), h('ol', {}, ORDER.map(t => h('li', {}, t)))),
      h('section', { class: 'card' }, h('h2', {}, '9. After the hearing'),
        h('ul', {}, h('li', {}, 'Court of Justice: the court prepares the order.'), h('li', {}, 'Court of King’s Bench: an orders clerk may be available to type your order.'),
          h('li', {}, 'Write down every date the judge gives you.'), h('li', {}, 'Then open “My case” and tell the app what happened — your path and calendar update.'))),
      h('div', { class: 'row no-print' }, h('button', { type: 'button', class: 'btn btn-primary', onclick: () => window.print() }, 'Print or save as PDF'), h('a', { href: '#case', class: 'btn' }, 'My case')),
      h('p', { class: 'fine' }, 'From official Alberta pages, checked December 2, 2026: ', extLink(SRC_ETIQ, 'Courtroom etiquette'), ' · ', extLink(SRC_PROC, 'Court procedures')));
  };
  draw();
  return root;
}
