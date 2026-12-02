import { h, extLink } from '../dom.js';
import { APP_VERSION } from '../version.js';

export function renderAbout() {
  return h('div', { class: 'screen' },
    h('h1', {}, 'About this app'),
    h('div', { class: 'card' },
      h('p', {}, h('strong', {}, 'Family Court Path — ALBERTA'), ' gives plain-language legal information for people going through family court in Alberta without a lawyer.'),
      h('p', {}, 'It is not legal advice and it does not represent you. It cannot promise a result. It does not fill, sign, file or serve court documents for you, and it never marks anything as filed or accepted by the court.'),
      h('p', {}, 'When the app is not sure, it says so: “Needs more information” or “May need a judge or legal review”. It does not guess.'),
      h('h2', {}, 'Your privacy'),
      h('p', {}, 'There is no account. Nothing is sent to a server. If you choose to save, your case is encrypted on this device with your passphrase.'),
      h('h2', {}, 'Where the information comes from'),
      h('ul', {},
        h('li', {}, extLink('https://www.albertacourts.ca/kb/areas-of-law/family', 'Court of King’s Bench of Alberta — Family')),
        h('li', {}, extLink('https://www.alberta.ca/court-fees', 'Government of Alberta — Court fees')),
        h('li', {}, extLink('https://www.justice.gc.ca/eng/fl-df/child-enfant/ft-tf.html', 'Government of Canada — Federal Child Support Tables')),
        h('li', {}, extLink('https://www.alberta.ca/family-violence-find-supports', 'Government of Alberta — Family violence supports'))),
      h('h2', {}, 'Free and low-cost legal help'),
      h('ul', {},
        h('li', {}, extLink('https://www.legalaid.ab.ca/', 'Legal Aid Alberta')),
        h('li', {}, extLink('https://family.cplea.ca/', 'CPLEA Family Law (plain-language guides)')))),
    h('p', {}, h('a', { href: '#report', class: 'btn' }, 'Report a problem')),
    h('p', { class: 'fine' }, 'Version ' + APP_VERSION));
}
