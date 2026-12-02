// Spousal / partner support: entitlement first, then the federal Spousal Support Advisory Guidelines (SSAG) range.
// Engines rescued from BUILD 1.63. SSAG facts checked 2026-12-02 on justice.gc.ca (without-child formula: 1.5–2% of the
// gross income difference per year together, up to 50%; duration 0.5–1 year per year, indefinite at 20+ years or the rule of 65).
import { h, field, money, extLink, statusChip, add } from '../dom.js';
import { assessSpousalSupportEntitlement } from '../../engine/spousalSupportEntitlement.js';
import { calculateWithoutChildSsag } from '../../engine/spousalSupportCalculator.js';

const SSAG_URL = 'https://justice.gc.ca/eng/rp-pr/fl-lf/spousal-epoux/spag/p7a.html';
const YNU = [['', 'Choose…'], ['yes', 'Yes'], ['no', 'No'], ['not_sure', 'Not sure']];
const sel = (opts, id) => h('select', { id }, opts.map(([v, l]) => h('option', { value: v }, l)));
const num = el => { const v = Number(String(el.value).replace(/[,$\s]/g, '')); return Number.isFinite(v) ? v : NaN; };

export function spousalTool() {
  const rel = sel([['', 'Choose…'], ['MARRIED', 'We are (or were) married'], ['ADULT_INTERDEPENDENT', 'We lived together but did not marry'], ['UNKNOWN', 'Not sure']], 'sp-rel');
  const divorce = sel([['UNKNOWN', 'Not sure'], ['NONE', 'No divorce case yet'], ['ACTIVE', 'A divorce case is open'], ['DIVORCED', 'We are already divorced']], 'sp-div');
  const aip = sel([['UNKNOWN', 'Not sure'], ['THREE_YEARS', 'We lived together 3 years or more'], ['CHILD', 'We lived together and have a child together'], ['AGREEMENT', 'We signed an adult interdependent partner agreement'], ['NO', 'None of these']], 'sp-aip');
  const years = h('input', { type: 'text', inputmode: 'decimal', id: 'sp-years', placeholder: 'For example 12' });
  const age = h('input', { type: 'text', inputmode: 'numeric', id: 'sp-age', placeholder: 'For example 45' });
  const high = h('input', { type: 'text', inputmode: 'decimal', id: 'sp-high', placeholder: 'For example 90000' });
  const low = h('input', { type: 'text', inputmode: 'decimal', id: 'sp-low', placeholder: 'For example 30000' });
  const kids = sel([['', 'Choose…'], ['no', 'No'], ['yes', 'Yes']], 'sp-kids');
  const Q = [
    ['careerImpact', 'Did the relationship hurt the career, work or earning ability of the person asking for support?'],
    ['caregivingImpact', 'Did that person take on most of the child care or home responsibilities?'],
    ['supportedOtherCareer', 'Did that person help the other build a career, education or business?'],
    ['financialNeed', 'Does that person now struggle to cover basic needs?'],
    ['standardDrop', 'Did their standard of living drop a lot after separating?'],
    ['economicInterdependence', 'Did you depend on each other financially during the relationship?'],
    ['supportAgreement', 'Is there a written agreement about spousal or partner support?'],
    ['entitlementStatus', 'Has the other person agreed, or a judge decided, that support must be paid?']
  ].map(([k, t]) => [k, t, sel(YNU, 'sp-' + k)]);
  const res = h('div', { class: 'result', role: 'status', 'aria-live': 'polite' });
  const relBox = h('div');
  const showRel = () => relBox.replaceChildren(...(rel.value === 'MARRIED' ? [field('Is there a divorce case?', divorce)] : rel.value === 'ADULT_INTERDEPENDENT' ? [field('Which of these fits your relationship?', aip, 'This decides if Alberta treats you as adult interdependent partners.')] : []));
  rel.addEventListener('change', showRel);

  const range = (r, hypothetical) => {
    if (!r.ok) return h('p', { class: 'warn' }, (r.warnings || [])[0] || 'We could not calculate this.');
    return h('div', { class: 'card card-soft' },
      h('p', { class: 'eyebrow' }, hypothetical ? 'IF support is owed — guideline range per month' : 'Guideline range per month'),
      h('p', { class: 'big-num' }, `${money(r.lowMonthly)} – ${money(r.highMonthly)}`),
      h('p', {}, `Middle of the range: ${money(r.midMonthly)} a month.`),
      h('p', {}, h('strong', {}, 'How long: '), r.duration ? r.duration.label : '—', r.duration?.reason ? ' — ' + r.duration.reason : ''),
      h('p', { class: 'hint' }, `How: ${r.percentages ? `${r.percentages.low}% to ${r.percentages.high}%` : ''} of the yearly income difference (${money(r.incomeDifference || 0)}), based on ${years.value} years together.`),
      ...(r.warnings || []).map(w => h('p', { class: 'warn' }, w)),
      h('p', { class: 'hint' }, 'These are advisory guidelines, not law. A judge can decide a different amount. Taxes are estimated for regular employment income only.'));
  };

  const form = h('form', { onsubmit: e => {
    e.preventDefault(); res.replaceChildren();
    const y = num(years), a = num(age), hi = num(high), lo = num(low);
    if (!rel.value) return add(res, h('p', { class: 'warn' }, 'Choose your relationship.'));
    if (!Number.isFinite(y) || y <= 0) return add(res, h('p', { class: 'warn' }, 'Enter how many years you lived together (a number, like 12).'));
    if (!Number.isFinite(hi) || !Number.isFinite(lo) || hi < 0 || lo < 0) return add(res, h('p', { class: 'warn' }, 'Enter both yearly incomes as numbers.'));
    if (!kids.value) return add(res, h('p', { class: 'warn' }, 'Answer whether you have dependent children.'));
    const answers = Object.fromEntries(Q.map(([k, , s]) => [k, s.value || 'unknown']));
    const ent = assessSpousalSupportEntitlement({ relationshipType: rel.value, divorceStatus: divorce.value, aipBasis: aip.value, yearsTogether: y, incomeA: hi, incomeB: lo, ...answers });
    add(res,
      h('p', { class: 'eyebrow' }, 'Step 1 — Is support owed?'),
      statusChip(ent.status, ent.headline || ''),
      h('p', {}, ent.explanation || ''),
      ent.law ? h('p', { class: 'hint' }, 'Law that likely applies: ', h('strong', {}, ent.law.label), '. ', ent.law.reason) : null,
      (ent.bases?.compensatory?.length || ent.bases?.nonCompensatory?.length || ent.bases?.contractual?.length)
        ? h('div', {}, h('p', { class: 'eyebrow' }, 'Reasons that can support a claim'), h('ul', {}, [...(ent.bases.compensatory || []), ...(ent.bases.nonCompensatory || []), ...(ent.bases.contractual || [])].map(t => h('li', {}, t)))) : null,
      ent.unknowns?.length ? h('div', {}, h('p', { class: 'eyebrow' }, 'Still to find out'), h('ul', {}, ent.unknowns.map(t => h('li', {}, t)))) : null,
      ent.evidence?.length ? h('div', {}, h('p', { class: 'eyebrow' }, 'Documents to gather'), h('ul', {}, ent.evidence.map(t => h('li', {}, t)))) : null,
      h('p', { class: 'eyebrow' }, 'Step 2 — How much and how long'));
    if (kids.value === 'yes') {
      add(res, statusChip('MAY_NEED_JUDGE_OR_LEGAL_REVIEW', 'May need a judge or legal review'),
        h('p', {}, 'With dependent children, the guideline formula depends on child support, taxes and government benefits for both of you. This app does not calculate it, so it does not give you a number that could be wrong.'),
        h('p', {}, 'Calculate child support first (Tools → Child support estimate). Then ask Legal Aid Alberta, a family lawyer, or the Family Court Counsellor for an official guideline calculation.'));
      return;
    }
    const decided = answers.entitlementStatus === 'yes';
    const calc = () => calculateWithoutChildSsag({ payorIncome: hi, recipientIncome: lo, yearsTogether: y, recipientAge: Number.isFinite(a) ? a : 0, entitlementEstablished: true });
    if (decided) add(res, range(calc(), false));
    else {
      const box = h('div');
      add(res, h('p', {}, 'The guidelines only give an amount once support is agreed or decided by a judge.'), box,
        h('button', { type: 'button', class: 'btn', onclick: ev => { ev.target.remove(); box.replaceChildren(range(calc(), true)); } }, 'Show what the guidelines would say IF support is owed'));
    }
  } },
  h('p', { class: 'hint' }, 'Nothing you type here is saved.'),
  field('Your relationship', rel), relBox,
  field('Years you lived together (include time before marriage)', years),
  field('Age of the person asking for support, when you separated', age),
  field('Yearly income of the person with the HIGHER income', high, 'Before tax (line 15000 of the tax return).'),
  field('Yearly income of the person with the LOWER income', low),
  field('Do you have children who still depend on you?', kids),
  h('p', { class: 'eyebrow' }, 'About the person asking for support'),
  ...Q.map(([, t, s]) => field(t, s)),
  h('button', { class: 'btn btn-primary btn-big', type: 'submit' }, 'Check'),
  res,
  h('p', { class: 'fine' }, 'Source: Spousal Support Advisory Guidelines, Department of Justice Canada. ', extLink(SSAG_URL, 'Read the formula')));
  showRel();
  return form;
}
