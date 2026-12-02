// Property and debts list (saved with the case). Engines rescued from BUILD 1.63: buildPropertyInventory + analyzePropertyDivision.
// Plain-language rule summary checked 2026-12-02 (CPLEA family.cplea.ca): the Family Property Act applies to spouses and adult
// interdependent partners who separated on or after January 1, 2020; some property can be exempt (before the relationship, gifts
// from someone else, inheritances, damages, some insurance). The app never decides the final division.
import { h, field, money, uid, announce, statusChip, extLink, add } from '../dom.js';
import { PROPERTY_ASSET_TYPES, PROPERTY_DEBT_TYPES, PROPERTY_SOURCE_TYPES, buildPropertyInventory } from '../../engine/propertyInventory.js';
import { analyzePropertyDivision } from '../../engine/propertyDivisionAnalysis.js';

const CPLEA = 'https://family.cplea.ca/?p=322';
const WHO = [['UNKNOWN', 'Not sure'], ['ME', 'Me'], ['OTHER', 'The other person'], ['BOTH', 'Both of us']];
const sel = (pairs, id, v = '') => { const s = h('select', { id }, pairs.map(([k, l]) => h('option', { value: k }, l))); if (v) s.value = v; return s; };
const ent = o => Object.entries(o);
const STATUS = { GREEN: 'LOOKS_STRAIGHTFORWARD', AMBER: 'NEEDS_MORE_INFORMATION', RED: 'MAY_NEED_JUDGE_OR_LEGAL_REVIEW' };
const val = el => { const t = String(el.value).replace(/[,$\s]/g, ''); if (t === '') return null; const v = Number(t); return Number.isFinite(v) && v >= 0 ? v : NaN; };

export function ensureProperty(st) { if (!st.property) st.property = { assets: [], debts: [], startDate: '', separationDate: '' }; return st.property; }

function relType(intake) { return intake.relationship === 'MARRIED' ? 'MARRIED' : intake.relationship === 'AIP' ? 'PARTNERS' : 'UNKNOWN'; }

export function renderProperty({ store }) {
  const root = h('div', { class: 'screen' });
  const draw = () => {
    const st = store.getState(); const P = st.property || { assets: [], debts: [], startDate: '', separationDate: '' };
    const kids = [h('p', {}, h('a', { href: '#case' }, '← My case')), h('h1', {}, 'Property and debts'),
      h('p', { class: 'lede' }, 'List what you own and owe — together or alone. The app shows what records you need and a simple 50/50 starting point. It does not decide the final split.'),
      h('details', { class: 'card card-soft' }, h('summary', {}, 'How Alberta divides property (short version)'),
        h('ul', {},
          h('li', {}, 'For spouses and adult interdependent partners who separated on or after January 1, 2020, the Family Property Act applies.'),
          h('li', {}, 'Property gained during the relationship is usually shared equally.'),
          h('li', {}, 'Some property may be kept out, up to its value at the start: things owned before the relationship, gifts from someone other than your partner, inheritances, money from a personal-injury claim, and some insurance money.'),
          h('li', {}, 'Growth in value, mixing with shared money, and agreements can change the result. Keep the records.')),
        h('p', {}, extLink(CPLEA, 'Read more (CPLEA)')))];

    // Dates
    const sd = h('input', { type: 'date', id: 'pr-start', value: P.startDate || '' });
    const sp = h('input', { type: 'date', id: 'pr-sep', value: P.separationDate || '' });
    kids.push(h('form', { class: 'card', onsubmit: e => { e.preventDefault(); store.update(s => { const p = ensureProperty(s); p.startDate = sd.value; p.separationDate = sp.value; }); announce('Saved'); draw(); } },
      h('h2', {}, 'Your dates'), field('When you started living together (or married, if earlier)', sd), field('When you separated', sp),
      h('button', { class: 'btn', type: 'submit' }, 'Save dates')));

    // Lists
    const row = (x, isDebt) => h('li', { class: 'prop-item' },
      h('p', {}, h('strong', {}, x.description || (isDebt ? PROPERTY_DEBT_TYPES[x.type] : PROPERTY_ASSET_TYPES[x.type]))),
      h('p', { class: 'hint' }, isDebt
        ? `${PROPERTY_DEBT_TYPES[x.type] || 'Debt'} · balance ${x.balance === null ? 'not known' : money(x.balance)} · in the name of ${(WHO.find(w => w[0] === x.whoOwes) || WHO[0])[1].toLowerCase()} · started ${{ BEFORE: 'before the relationship', DURING: 'during the relationship', AFTER: 'after separation', UNKNOWN: '(not sure when)' }[x.whenStarted]}`
        : `${PROPERTY_ASSET_TYPES[x.type] || 'Property'} · worth ${x.currentValue === null ? 'not known' : money(x.currentValue)} · ${PROPERTY_SOURCE_TYPES[x.source] || ''}`),
      h('button', { type: 'button', class: 'btn btn-small btn-ghost', 'aria-label': 'Remove ' + (x.description || 'item'), onclick: () => { store.update(s => { const p = ensureProperty(s); p[isDebt ? 'debts' : 'assets'] = p[isDebt ? 'debts' : 'assets'].filter(y => y.id !== x.id); }); draw(); } }, 'Remove'));
    const listStart = kids.length;
    kids.push(h('section', { class: 'card' }, h('h2', {}, `What you own (${P.assets.length})`),
      P.assets.length ? h('ul', { class: 'plain' }, P.assets.map(a => row(a, false))) : h('p', { class: 'hint' }, 'Nothing yet.'),
      h('details', { class: 'add-box', open: !P.assets.length }, h('summary', { class: 'btn btn-small' }, '+ Add something you own'), assetForm(store, draw))));
    kids.push(h('section', { class: 'card' }, h('h2', {}, `What you owe (${P.debts.length})`),
      P.debts.length ? h('ul', { class: 'plain' }, P.debts.map(d => row(d, true))) : h('p', { class: 'hint' }, 'Nothing yet.'),
      h('details', { class: 'add-box', open: !P.debts.length && P.assets.length > 0 }, h('summary', { class: 'btn btn-small' }, '+ Add a debt'), debtForm(store, draw))));

    // Summary
    if (P.assets.length || P.debts.length) {
      const inv = buildPropertyInventory({ assets: P.assets, debts: P.debts, relationshipType: relType(st.intake), relationshipBasis: relType(st.intake) === 'PARTNERS' ? 'UNKNOWN' : '', relationshipStartDate: P.startDate, separationDate: P.separationDate });
      const an = analyzePropertyDivision({ inventory: inv, rawInput: { assets: P.assets } });
      const w = an.workingScenario || {};
      kids.splice(listStart, 0, h('section', { class: 'card', 'aria-labelledby': 'pr-sum' }, h('h2', { id: 'pr-sum' }, 'Summary'),
        statusChip(STATUS[an.status] || 'NEEDS_MORE_INFORMATION', an.userStatus || ''), h('p', {}, an.summary || ''),
        h('dl', { class: 'facts' },
          h('dt', {}, 'Known value of what you own'), h('dd', {}, money(inv.totals.knownAssetValue)),
          h('dt', {}, 'Known debts'), h('dd', {}, money(inv.totals.knownDebtBalance)),
          h('dt', {}, 'Usually shared (working number)'), h('dd', {}, money(w.ordinaryNetValue || 0)),
          h('dt', {}, 'Simple 50/50 starting point, each'), h('dd', {}, money(w.equalShareEach || 0)),
          w.possibleSourceProtectedStartingValue ? h('dt', {}, 'May be kept out (needs proof)') : null,
          w.possibleSourceProtectedStartingValue ? h('dd', {}, money(w.possibleSourceProtectedStartingValue)) : null),
        an.workingScenario?.transferText ? h('p', {}, an.workingScenario.transferText) : null,
        inv.reasons?.length ? h('div', {}, h('p', { class: 'eyebrow' }, 'Still missing'), h('ul', {}, inv.reasons.slice(0, 12).map(r => h('li', {}, r)))) : null,
        h('p', { class: 'hint' }, 'Working numbers only. Exemptions, growth in value, agreements and fairness questions can change the result — a judge or a signed agreement decides.')));
      const ev = [...new Set([...(inv.evidence || []).map(e => `${e.for}: ${e.item}`), ...(an.evidence || [])])];
      if (ev.length) kids.push(h('section', { class: 'card' }, h('h2', {}, 'Records to gather'),
        h('ul', { class: 'checklist plainlist' }, ev.map(t => h('li', {}, t))),
        h('p', {}, h('a', { href: '#evidence', class: 'btn btn-small' }, 'Add records to my evidence'))));
    }
    root.replaceChildren(...kids);
  };
  draw();
  return root;
}

function assetForm(store, draw) {
  const type = sel(ent(PROPERTY_ASSET_TYPES), 'as-type', 'HOME');
  const desc = h('input', { type: 'text', id: 'as-desc', maxlength: 100, placeholder: 'For example: house on 5th Street' });
  const value = h('input', { type: 'text', inputmode: 'decimal', id: 'as-val', placeholder: 'Leave empty if not known' });
  const owns = sel(WHO, 'as-own'); const has = sel(WHO, 'as-has');
  const source = sel(ent(PROPERTY_SOURCE_TYPES), 'as-src', 'DURING_RELATIONSHIP');
  const orig = h('input', { type: 'text', inputmode: 'decimal', id: 'as-orig', placeholder: 'Value when the relationship started or when received' });
  const origBox = h('div', { hidden: true }, field('Value at the start (if you know it)', orig));
  source.addEventListener('change', () => { origBox.hidden = !['BEFORE_RELATIONSHIP', 'GIFT', 'INHERITANCE', 'DAMAGES', 'NON_PROPERTY_INSURANCE', 'REPLACED_SOURCE'].includes(source.value); });
  const disputed = sel([['no', 'No'], ['yes', 'Yes']], 'as-dis');
  const msg = h('p', { class: 'warn', role: 'alert' });
  return h('form', { class: 'sub-form', onsubmit: e => {
    e.preventDefault(); msg.textContent = '';
    const v = val(value), o = val(orig);
    if (Number.isNaN(v) || Number.isNaN(o)) { msg.textContent = 'Write amounts as numbers, like 25000.'; return; }
    store.update(s => { ensureProperty(s).assets.push({ id: uid(), type: type.value, description: desc.value.trim(), currentValue: v, whoOwns: owns.value, whoHasIt: has.value, source: source.value, originalValue: o, disputed: disputed.value }); });
    announce('Added'); draw();
  } }, h('h3', {}, 'Add something you own'), field('Type', type), field('Short description', desc), field('What it is worth today ($)', value),
  field('Whose name is it in?', owns), field('Who has it now?', has), field('How did you get it?', source), origBox, field('Do you disagree about it?', disputed),
  h('button', { class: 'btn btn-primary', type: 'submit' }, 'Add to the list'), msg);
}

function debtForm(store, draw) {
  const type = sel(ent(PROPERTY_DEBT_TYPES), 'db-type', 'MORTGAGE');
  const desc = h('input', { type: 'text', id: 'db-desc', maxlength: 100, placeholder: 'For example: Visa card' });
  const bal = h('input', { type: 'text', inputmode: 'decimal', id: 'db-bal', placeholder: 'Leave empty if not known' });
  const owes = sel(WHO, 'db-owe');
  const when = sel([['UNKNOWN', 'Not sure'], ['BEFORE', 'Before the relationship'], ['DURING', 'During the relationship'], ['AFTER', 'After we separated']], 'db-when');
  const purpose = h('input', { type: 'text', id: 'db-pur', maxlength: 120, placeholder: 'For example: bought the family car' });
  const disputed = sel([['no', 'No'], ['yes', 'Yes']], 'db-dis');
  const msg = h('p', { class: 'warn', role: 'alert' });
  return h('form', { class: 'sub-form', onsubmit: e => {
    e.preventDefault(); msg.textContent = '';
    const b = val(bal); if (Number.isNaN(b)) { msg.textContent = 'Write the balance as a number, like 4500.'; return; }
    store.update(s => { ensureProperty(s).debts.push({ id: uid(), type: type.value, description: desc.value.trim(), balance: b, whoOwes: owes.value, whenStarted: when.value, purpose: purpose.value.trim(), disputed: disputed.value }); });
    announce('Added'); draw();
  } }, h('h3', {}, 'Add a debt'), field('Type', type), field('Short description', desc), field('Balance today ($)', bal),
  field('Whose name is it in?', owes), field('When did it start?', when), field('What was the money used for?', purpose), field('Do you disagree about it?', disputed),
  h('button', { class: 'btn btn-primary', type: 'submit' }, 'Add to the list'), msg);
}
