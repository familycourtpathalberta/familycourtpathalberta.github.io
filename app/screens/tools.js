import { h, field, money, fmtDate, extLink, todayISO, statusChip, announce, add } from '../dom.js';
import { resolveChildSupportTableEra, calculateChildSupportTableAmount, calculateSection7Proportion } from '../../engine/childSupportCalculator.js';
import { CHILD_SUPPORT_BUNDLES } from '../../engine/childSupportData.js';
import { assessFeeWaiver, listFamilyCourtFees, COURT_FEES_VERIFIED_AT } from '../../engine/courtFees.js';
import { calculateFamilyDeadline } from '../../engine/familyDeadlineAssistant.js';
import { yearEndWarning } from '../plan.js';
import { spousalTool } from './spousal.js';

const TOOLS = [
  ['child-support', 'Child support estimate', 'Monthly table amount from the federal tables used in Alberta.'],
  ['section-7', 'Sharing special child expenses', 'Split costs like child care or activities by income.'],
  ['spousal', 'Spousal or partner support', 'Is support owed? And the federal guideline range, if it is.'],
  ['deadline', 'Response deadline', 'When you must respond after being served.'],
  ['fee-waiver', 'Can I skip the filing fee?', 'Check the low-income fee waiver.'],
  ['fees', 'Court filing fees', 'Official family court fees.']
];

const num = el => { const v = Number(String(el.value).replace(/[,$\s]/g, '')); return Number.isFinite(v) ? v : NaN; };
const ARITH = 'This is an arithmetic estimate. It is not a court decision and not legal advice.';

function out() { return h('div', { class: 'result', role: 'status', 'aria-live': 'polite' }); }

function childSupport() {
  const date = h('input', { type: 'date', value: todayISO() });
  const income = h('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', placeholder: 'For example 60000' });
  const kids = h('select', {}, [1, 2, 3, 4, 5, 6].map(n => h('option', { value: n }, n === 6 ? '6 or more' : String(n))));
  const res = out();
  const form = h('form', { onsubmit: e => {
    e.preventDefault(); res.replaceChildren();
    const inc = num(income);
    if (!Number.isFinite(inc) || inc < 0) { add(res, h('p', { class: 'warn' }, 'Enter the paying parent’s yearly income as a number.')); return; }
    const era = resolveChildSupportTableEra(date.value);
    if (!era.ok) { add(res, statusChip('MAY_NEED_JUDGE_OR_LEGAL_REVIEW', 'May need a judge or legal review'), h('p', {}, 'For support periods before November 22, 2017, older tables apply. This app does not include them.')); return; }
    const bundle = CHILD_SUPPORT_BUNDLES[era.era.id];
    const r = calculateChildSupportTableAmount({ rows: bundle.rows, era: era.era, income: inc, children: Number(kids.value) });
    if (!r.ok) { add(res, h('p', { class: 'warn' }, 'This amount could not be calculated from the official table. Use the Government of Canada look-up.')); return; }
    const tables = era.era.id === 'FCSG_AB_2025' ? '2025 tables (from October 1, 2025)' : '2017 tables (November 22, 2017 – September 30, 2025)';
    add(res, 
      h('p', { class: 'eyebrow' }, 'Estimated monthly table amount'),
      h('p', { class: 'big-num' }, money(r.roundedCents)),
      h('p', {}, `Alberta, ${tables}, ${kids.value === '6' ? '6 or more children' : kids.value + ' child' + (kids.value === '1' ? '' : 'ren')}, payer income ${money(inc)}.`),
      inc < era.era.threshold ? h('p', { class: 'hint' }, `Below ${money(era.era.threshold)} a year the table amount is $0.`) : h('p', { class: 'hint' }, `How: table row ${money(r.row.base)} + ${r.row.plusPct}% of income above ${money(r.row.incomeOver)}.`),
      inc > 150000 ? h('p', { class: 'warn' }, 'Over $150,000 a year, section 4 of the Guidelines lets a court change the amount. This may need legal review.') : null,
      h('p', { class: 'hint' }, 'The table amount can change if parents share time 40% or more, each have a child living with them, there are special expenses, or there is undue hardship.'),
      h('p', { class: 'hint' }, ARITH, ' ', extLink('https://www.justice.gc.ca/eng/fl-df/child-enfant/cst-orpe.html', 'Official Government of Canada look-up')));
    announce('Estimate ready');
  } },
  field('Date the support is for', date, 'The tables changed on October 1, 2025.'),
  field('Paying parent’s yearly income (before tax)', income, 'Usually line 15000 of their tax return.'),
  field('Number of children', kids),
  h('button', { class: 'btn btn-primary', type: 'submit' }, 'Estimate'), res);
  return form;
}

function section7() {
  const a = h('input', { type: 'text', inputmode: 'decimal', placeholder: 'Your yearly income' });
  const b = h('input', { type: 'text', inputmode: 'decimal', placeholder: 'Other parent’s yearly income' });
  const cost = h('input', { type: 'text', inputmode: 'decimal', placeholder: 'Yearly cost of the expense' });
  const offsets = h('input', { type: 'text', inputmode: 'decimal', placeholder: '0', value: '0' });
  const res = out();
  return h('form', { onsubmit: e => {
    e.preventDefault(); res.replaceChildren();
    const [ia, ib, c, o] = [a, b, cost, offsets].map(num);
    if ([ia, ib, c].some(x => !Number.isFinite(x) || x < 0)) { add(res, h('p', { class: 'warn' }, 'Enter all amounts as numbers.')); return; }
    const r = calculateSection7Proportion({ incomeA: ia, incomeB: ib, grossExpense: c, subsidiesBenefitsTaxEffects: Number.isFinite(o) ? o : 0 });
    if (!r.ok) { add(res, h('p', { class: 'warn' }, 'At least one income must be more than $0.')); return; }
    add(res, h('p', { class: 'eyebrow' }, `Net cost ${money(r.netExpense)} a year`),
      h('p', {}, h('strong', {}, 'You: '), `${money(r.shareAAmount)} (${r.shareAPct.toFixed(1)}%)`),
      h('p', {}, h('strong', {}, 'Other parent: '), `${money(r.shareBAmount)} (${r.shareBPct.toFixed(1)}%)`),
      h('p', { class: 'hint' }, 'Whether an expense counts as “special or extraordinary” is decided case by case. ', ARITH));
  } },
  field('Your yearly income', a), field('Other parent’s yearly income', b), field('Yearly cost of the expense', cost, 'For example child care, medical, school or activities.'),
  field('Subsidies, tax credits or benefits that reduce it (yearly)', offsets),
  h('button', { class: 'btn btn-primary', type: 'submit' }, 'Split it'), res);
}

function deadline() {
  const type = h('select', {},
    h('option', { value: 'ACTION_RESPONSE' }, 'Statement of Claim (divorce or family property)'),
    h('option', { value: 'FLA_CLAIM_RESPONSE' }, 'Claim under the Family Law Act'),
    h('option', { value: 'MIT_RESPONSE' }, 'King’s Bench family application (MIT package)'));
  const date = h('input', { type: 'date', max: todayISO() });
  const loc = h('select', {}, h('option', { value: 'ALBERTA' }, 'In Alberta'), h('option', { value: 'CANADA' }, 'In Canada, outside Alberta'), h('option', { value: 'OUTSIDE_CANADA' }, 'Outside Canada'));
  const res = out();
  return h('form', { onsubmit: e => {
    e.preventDefault(); res.replaceChildren();
    if (!date.value) { add(res, h('p', { class: 'warn' }, 'Enter the date you were given the papers.')); return; }
    const r = calculateFamilyDeadline({ type: type.value, serviceDate: date.value, serviceLocation: loc.value });
    if (!r.dueDate) { add(res, statusChip('MAY_NEED_JUDGE_OR_LEGAL_REVIEW', 'May need a judge or legal review'), h('p', {}, r.message || 'This date could not be calculated. Confirm it with the court registry.')); return; }
    add(res, statusChip('LOOKS_STRAIGHTFORWARD', 'Looks straightforward'), h('p', { class: 'eyebrow' }, 'Working deadline'), h('p', { class: 'big-date' }, fmtDate(r.dueDate)),
      h('p', { class: 'hint' }, r.period ? `${r.period} after service. ` : '', r.calendarAdjusted ? 'Moved because of a weekend or holiday. ' : '', `Source: ${r.sourceAuthority}.`),
      yearEndWarning(r.dueDate) ? h('p', { class: 'warn' }, yearEndWarning(r.dueDate)) : null,
      h('p', { class: 'hint' }, 'A court order or a different service situation can change this. When unsure, file earlier, not later.'));
  } },
  field('What were you given?', type), field('Date you were given the papers', date), field('Where were you?', loc, 'Only matters for a Statement of Claim or a Family Law Act claim.'),
  h('button', { class: 'btn btn-primary', type: 'submit' }, 'Calculate'), res);
}

function feeWaiver() {
  const size = h('select', {}, [1, 2, 3, 4, 5, 6, 7].map(n => h('option', { value: n }, n === 7 ? '7 or more' : String(n))));
  const inc = h('input', { type: 'text', inputmode: 'decimal', placeholder: 'For example 40000' });
  const la = h('input', { type: 'checkbox' });
  const res = out();
  return h('form', { onsubmit: e => {
    e.preventDefault(); res.replaceChildren();
    const r = assessFeeWaiver({ householdSize: Number(size.value), grossAnnualIncome: num(inc), legalAidCertificate: la.checked });
    const st = r.status === 'MAY_QUALIFY' || r.status === 'LIKELY_FEE_EXEMPT' ? ['LOOKS_STRAIGHTFORWARD', 'Looks straightforward'] : r.status === 'NEEDS_MORE_INFORMATION' ? ['NEEDS_MORE_INFORMATION', 'Needs more information'] : ['MAY_NEED_JUDGE_OR_LEGAL_REVIEW', 'May need a judge or legal review'];
    add(res, statusChip(...st), h('h3', {}, r.title), h('p', {}, r.message),
      r.threshold ? h('p', { class: 'hint' }, `Published limit for ${r.threshold.people}${r.threshold.people === 7 ? '+' : ''} ${r.threshold.people === 1 ? 'person' : 'people'}: under ${money(r.threshold.annual)} a year.`) : null,
      h('p', {}, extLink('https://www.alberta.ca/waive-filing-fee', 'How to apply (official page)'), ' · ', extLink('https://www.alberta.ca/system/files/cjs-fee-waiver-application-july-2026.pdf', 'Application form (July 2026)')));
  } },
  field('People in your household (including you)', size), field('Household yearly income before deductions', inc),
  h('label', { class: 'check' }, la, ' I have a Legal Aid certificate'),
  h('button', { class: 'btn btn-primary', type: 'submit' }, 'Check'), res);
}

function fees() {
  return h('div', {},
    h('ul', { class: 'plain fees' }, listFamilyCourtFees().map(f => h('li', {}, h('span', {}, f.label, h('span', { class: 'hint block' }, f.court)), h('strong', {}, f.fee === 0 ? 'No fee' : money(f.fee))))),
    h('p', { class: 'hint' }, `Checked against the official page on ${fmtDate(COURT_FEES_VERIFIED_AT)}. `, extLink('https://www.alberta.ca/court-fees', 'Official Alberta court fees')));
}

const RENDER = { 'child-support': childSupport, 'section-7': section7, spousal: spousalTool, deadline, 'fee-waiver': feeWaiver, fees };

export function renderTools({ sub }) {
  const root = h('div', { class: 'screen' });
  const t = TOOLS.find(x => x[0] === sub);
  if (t) {
    add(root, h('p', {}, h('a', { href: '#tools' }, '← All tools')), h('h1', {}, t[1]), h('p', { class: 'lede' }, t[2]), h('div', { class: 'card' }, RENDER[t[0]]()));
    return root;
  }
  add(root, h('h1', {}, 'Tools'), h('p', { class: 'lede' }, 'Quick calculators. Nothing you type here is saved.'),
    h('ul', { class: 'tool-list' }, TOOLS.map(([k, title, desc]) => h('li', {}, h('a', { href: '#tools-' + k, class: 'card tool' }, h('strong', {}, title), h('span', { class: 'hint' }, desc))))),
    h('p', { class: 'center' }, h('a', { href: '#report', class: 'btn btn-report' }, '🐞 Report a problem or bug')));
  return root;
}
