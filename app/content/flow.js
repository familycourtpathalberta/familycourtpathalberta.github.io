// Interview flow: ONE question per screen, each shared fact asked ONCE.
// Answers are stored flat in intake.facts and turned into per-issue answers by deriveAnswers().
import { ISSUES as ALL_ISSUES } from './intake.js';

export const ISSUE_CHOICES = ALL_ISSUES.filter(i => i.key !== 'SERVED');
const SUPPORT = ['CHILD_SUPPORT', 'SPOUSAL'];
const has = (intake, ...k) => k.some(x => (intake.issues || []).includes(x));
const f = intake => intake.facts || {};
const served = intake => f(intake).served === 'YES';
const papers = intake => f(intake).papers;

// Each question: id, text, hint?, type ('single'|'multi'|'date'), options, ask(intake) -> boolean
export const FLOW = [
  { id: 'safe', type: 'single', text: 'First: are you safe right now?', hint: 'Your answers stay on this phone. Nothing is saved unless you choose.',
    options: [{ value: 'YES', label: 'Yes, I am safe right now' }, { value: 'NO', label: 'No — I need help now', danger: true }, { value: 'UNSURE', label: 'I am not sure' }], ask: () => true },
  { id: 'relationship', type: 'single', text: 'What is your relationship with the other person?', hint: 'This decides which laws apply.',
    options: [
      { value: 'MARRIED', label: 'We are (or were) married' },
      { value: 'AIP', label: 'We lived together but did not marry', hint: 'Usually 3+ years together, a child together, or a written agreement.' },
      { value: 'CO_PARENTS', label: 'We have a child together but never lived together' },
      { value: 'OTHER', label: 'Something else (for example, I am a grandparent)' },
      { value: 'UNSURE', label: 'I am not sure' }], ask: () => true },
  { id: 'issues', type: 'multi', text: 'What do you need help with?', hint: 'Choose all that apply.', options: ISSUE_CHOICES.map(i => ({ value: i.key, label: i.label })), ask: () => true },
  { id: 'served', type: 'single', text: 'Has the other person given you court papers?',
    options: [{ value: 'YES', label: 'Yes' }, { value: 'NO', label: 'No' }, { value: 'UNSURE', label: 'I am not sure' }], ask: () => true },
  { id: 'papers', type: 'single', text: 'What does the title on the first page say?',
    options: [
      { value: 'STATEMENT_OF_CLAIM', label: '“Statement of Claim” (divorce or family property)' },
      { value: 'FLA_CLAIM', label: '“Claim — Family Law Act”' },
      { value: 'MIT_PACKAGE', label: 'A King’s Bench family application or “MIT” package' },
      { value: 'UNSURE', label: 'Something else / I am not sure' }], ask: served },
  { id: 'serviceDate', type: 'date', text: 'What day were you given the papers?', hint: 'Your deadline counts from this day.', ask: i => served(i) && papers(i) && papers(i) !== 'UNSURE' },
  { id: 'serviceLocation', type: 'single', text: 'Where were you when you got them?',
    options: [{ value: 'ALBERTA', label: 'In Alberta' }, { value: 'CANADA', label: 'In Canada, outside Alberta' }, { value: 'OUTSIDE_CANADA', label: 'Outside Canada' }],
    ask: i => served(i) && ['STATEMENT_OF_CLAIM', 'FLA_CLAIM'].includes(papers(i)) },
  { id: 'caseOpen', type: 'single', text: 'Is there already a court case between you?', hint: 'A court case has a court file number on its papers.',
    options: [
      { value: 'NONE', label: 'No' },
      { value: 'DIVORCE', label: 'Yes — a divorce case at the Court of King’s Bench' },
      { value: 'FLA', label: 'Yes — a Family Law Act case' },
      { value: 'UNSURE', label: 'I am not sure' }],
    ask: i => has(i, 'CHILD_SUPPORT', 'SPOUSAL', 'PARENTING', 'PROPERTY', 'DIVORCE') && !(served(i) && ['STATEMENT_OF_CLAIM', 'FLA_CLAIM'].includes(papers(i))) },
  ...SUPPORT.map(k => ({
    id: 'order_' + k, type: 'single', text: k === 'CHILD_SUPPORT' ? 'Is there already a court order for child support?' : 'Is there already a court order for spousal or partner support?',
    options: [
      { value: 'NONE', label: 'No' },
      { value: 'CHANGE', label: 'Yes — and I want to change the amount' },
      { value: 'ARREARS', label: 'Yes — and I want to lower or cancel unpaid support (arrears)' },
      { value: 'UNSURE', label: 'I am not sure' }],
    ask: i => has(i, k) && !(k === 'SPOUSAL' && i.relationship === 'CO_PARENTS')
  })),
  ...SUPPORT.map(k => ({
    id: 'role_' + k, type: 'single', text: k === 'CHILD_SUPPORT' ? 'Do you pay or receive the child support?' : 'Do you pay or receive the spousal support?',
    options: [{ value: 'RECEIVE', label: 'I receive it' }, { value: 'PAY', label: 'I pay it' }],
    ask: i => has(i, k) && f(i)['order_' + k] === 'CHANGE' && f(i).caseOpen !== 'DIVORCE'
  })),
  { id: 'otherInAlberta', type: 'single', text: 'Does the other person live in Alberta?',
    options: [{ value: 'YES', label: 'Yes' }, { value: 'NO', label: 'No, they live somewhere else' }, { value: 'UNSURE', label: 'I am not sure' }],
    ask: i => has(i, ...SUPPORT) && SUPPORT.some(k => has(i, k) && ['NONE', undefined].includes(f(i)['order_' + k])) },
  { id: 'counterclaim', type: 'single', text: 'Do you also want to ask for your own share of the property?',
    options: [{ value: 'NO', label: 'No, I only want to answer their claim' }, { value: 'YES', label: 'Yes, I want to answer and make my own claim' }],
    ask: i => has(i, 'PROPERTY') && served(i) && papers(i) === 'STATEMENT_OF_CLAIM' },
  { id: 'judicialCentre', type: 'single', text: 'Which court location is closest to you?', hint: 'If you already have a court file, choose that location.',
    options: ['Calgary', 'Edmonton', 'Red Deer', 'Grande Prairie', 'Lethbridge', 'Medicine Hat', 'Fort McMurray', 'Another Alberta location'].map(c => ({ value: c, label: c })).concat([{ value: 'UNSURE', label: 'I am not sure' }]),
    ask: i => (i.issues || []).some(x => x !== 'SAFETY') || served(i) }
];

export function activeQuestions(intake) { return FLOW.filter(q => q.ask(intake)); }

export function answerOf(intake, id) {
  if (id === 'relationship') return intake.relationship;
  if (id === 'issues') return intake.issues;
  if (id === 'judicialCentre') return intake.judicialCentre;
  return f(intake)[id];
}

export function setAnswer(intake, id, value) {
  if (id === 'relationship') intake.relationship = value;
  else if (id === 'issues') intake.issues = value;
  else if (id === 'judicialCentre') intake.judicialCentre = value;
  else intake.facts = { ...f(intake), [id]: value };
  if (id === 'safe' && (value === 'UNSURE' || value === 'NO') && !intake.issues.includes('SAFETY')) intake.issues = ['SAFETY', ...intake.issues];
  syncDerived(intake);
}

// Turn the shared facts into the per-issue answers that resolveIssue() understands.
export function syncDerived(intake) {
  const F = f(intake);
  // Not safe (or not sure) → Safety always stays in the path, even if the issue list is changed later.
  if (['NO', 'UNSURE'].includes(F.safe) && !(intake.issues || []).includes('SAFETY')) intake.issues = ['SAFETY', ...(intake.issues || [])];
  const issues = (intake.issues || []).filter(k => k !== 'SERVED');
  const a = {};
  const servedSoC = F.served === 'YES' && F.papers === 'STATEMENT_OF_CLAIM';
  const servedFLA = F.served === 'YES' && F.papers === 'FLA_CLAIM';
  const caseOpen = servedSoC ? 'DIVORCE' : servedFLA ? 'FLA' : F.caseOpen;
  for (const k of SUPPORT) {
    if (!issues.includes(k)) continue;
    const order = F['order_' + k];
    const orderIn = caseOpen === 'DIVORCE' ? 'DIVORCE' : caseOpen === 'FLA' || caseOpen === 'NONE' ? 'OTHER' : 'UNSURE';
    let situation;
    if (order === 'CHANGE') situation = 'CHANGE';
    else if (order === 'ARREARS') situation = 'ARREARS';
    else if (order === 'UNSURE' || !order && k === 'SPOUSAL' && intake.relationship === 'CO_PARENTS') situation = 'UNSURE';
    else if (F.otherInAlberta === 'NO') situation = 'OUTSIDE';
    else if (F.otherInAlberta === 'UNSURE' || !caseOpen || caseOpen === 'UNSURE') situation = 'UNSURE';
    else situation = caseOpen === 'DIVORCE' ? 'DIVORCE_OPEN' : 'NEW';
    a[k] = { situation, orderIn, role: F['role_' + k] };
  }
  if (issues.includes('PARENTING')) a.PARENTING = { situation: caseOpen === 'DIVORCE' ? 'DIVORCE_OPEN' : ['NONE', 'FLA'].includes(caseOpen) ? 'NO_DIVORCE' : 'UNSURE' };
  if (issues.includes('PROPERTY')) {
    a.PROPERTY = servedSoC ? { situation: 'SERVED', counterclaim: F.counterclaim }
      : caseOpen === 'NONE' ? { situation: issues.includes('DIVORCE') && intake.relationship === 'MARRIED' ? 'START_WITH_DIVORCE' : 'START' }
      : { situation: 'UNSURE' };
  }
  if (issues.includes('DIVORCE')) {
    a.DIVORCE = servedSoC ? { situation: 'SERVED' }
      : caseOpen === 'NONE' ? { situation: issues.includes('PROPERTY') && intake.relationship === 'MARRIED' ? 'COMBINED_WITH_PROPERTY' : 'START' }
      : caseOpen === 'DIVORCE' ? { situation: 'ALREADY_OPEN' } : { situation: 'UNSURE' };
  }
  if (F.served === 'YES') a.SERVED = { papers: F.papers, serviceDate: F.serviceDate, serviceLocation: F.serviceLocation };
  // SERVED is not a menu choice any more; it is added when the person says they were served.
  const keep = issues.filter(k => k !== 'SERVED');
  intake.issues = F.served === 'YES' ? [...keep, 'SERVED'] : keep;
  intake.answers = a;
  return intake;
}
