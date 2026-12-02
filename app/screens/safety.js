import { h, extLink, fmtDate, add } from '../dom.js';
import { EMERGENCY, HELPLINES, PROTECTION_ORDERS, SAFETY_NOTES, SAFETY_CHECKED_AT } from '../content/safety.js';

export function renderSafety() {
  const root = h('div', { class: 'screen' });
  add(root, 
    h('h1', {}, 'Safety first'),
    h('a', { href: 'tel:' + EMERGENCY.tel, class: 'btn btn-danger btn-big' }, EMERGENCY.label),
    h('section', { class: 'card', 'aria-labelledby': 'hl-h' }, h('h2', { id: 'hl-h' }, 'Talk to someone now'),
      h('ul', { class: 'plain helplines' }, HELPLINES.map(l => h('li', {},
        h('p', {}, h('strong', {}, l.name)), h('p', { class: 'hint' }, l.detail),
        h('div', { class: 'row' },
          h('a', { href: 'tel:' + l.tel.replace(/[^0-9]/g, ''), class: 'btn btn-small' }, 'Call ' + l.tel),
          l.sms ? h('a', { href: 'sms:' + l.sms.replace(/[^0-9]/g, ''), class: 'btn btn-small' }, 'Text ' + l.sms) : null))))),
    h('section', { class: 'card', 'aria-labelledby': 'po-h' }, h('h2', { id: 'po-h' }, 'Protection orders in Alberta'),
      h('p', { class: 'hint' }, 'Status for this part: ', h('strong', {}, 'May need a judge or legal review'), '. A justice or Justice of the Peace decides these orders.'),
      PROTECTION_ORDERS.map(o => h('details', {}, h('summary', {}, o.name),
        h('p', {}, o.simple), h('p', {}, h('strong', {}, 'Who: '), o.who),
        h('ul', {}, o.how.map(x => h('li', {}, x))),
        o.after ? h('p', {}, h('strong', {}, 'After: '), o.after) : null,
        h('p', {}, extLink(o.source, 'Official Alberta page'))))),
    h('section', { class: 'card card-soft' }, h('ul', {}, SAFETY_NOTES.map(n => h('li', {}, n)))),
    h('section', { class: 'card', 'aria-labelledby': 'cont-h' }, h('h2', { id: 'cont-h' }, 'When you are ready'),
      h('p', {}, 'You can keep building your court path. Safety will stay as step 1.'),
      h('a', { href: '#start', class: 'btn btn-primary btn-big' }, 'Continue my court path')),
    h('p', { class: 'fine' }, `Phone numbers and steps checked on official Government of Alberta pages on ${fmtDate(SAFETY_CHECKED_AT)}.`)
  );
  return root;
}
