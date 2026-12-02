// Guided intake: plain-language questions → issues → verified Court Application routes.
// This module is pure (no DOM) so it can be tested in Node.
// Rule: the app never guesses a route. "Not sure" answers produce NEEDS_MORE_INFORMATION
// with what to find out, never a silent default.

export const STATUS = Object.freeze({
  OK: 'LOOKS_STRAIGHTFORWARD',
  INFO: 'NEEDS_MORE_INFORMATION',
  REVIEW: 'MAY_NEED_JUDGE_OR_LEGAL_REVIEW'
});

export const STATUS_LABEL = Object.freeze({
  [STATUS.OK]: 'Looks straightforward',
  [STATUS.INFO]: 'Needs more information',
  [STATUS.REVIEW]: 'May need a judge or legal review'
});

export const RELATIONSHIPS = Object.freeze([
  { value: 'MARRIED', label: 'We are (or were) married' },
  { value: 'AIP', label: 'We lived together but did not marry', hint: 'Adult interdependent partners: usually 3+ years together, or a child together, or a written agreement.' },
  { value: 'CO_PARENTS', label: 'We have a child together but never lived together' },
  { value: 'OTHER', label: 'Something else (for example, I am a grandparent)' },
  { value: 'UNSURE', label: 'I am not sure' }
]);

export const ISSUES = Object.freeze([
  { key: 'SAFETY', label: 'I am afraid of someone in my family, or there is violence or threats' },
  { key: 'PARENTING', label: 'Where the children live, parenting time or decisions about them' },
  { key: 'CONTACT', label: 'Time with a child for someone who is not a guardian (for example, a grandparent)' },
  { key: 'CHILD_SUPPORT', label: 'Child support' },
  { key: 'SPOUSAL', label: 'Spousal or partner support' },
  { key: 'PROPERTY', label: 'Dividing property and debts' },
  { key: 'DIVORCE', label: 'Divorce' },
  { key: 'SERVED', label: 'I was given (served) court papers' }
]);

// Follow-up questions per issue. Each option value feeds resolveIssue().
export const QUESTIONS = Object.freeze({
  CHILD_SUPPORT: [
    { id: 'situation', text: 'Which is closest to your situation?', options: [
      { value: 'NEW', label: 'There is no child-support order yet, and no divorce case is open' },
      { value: 'DIVORCE_OPEN', label: 'A divorce case is already open in Alberta' },
      { value: 'CHANGE', label: 'There is an order and I want to change it' },
      { value: 'ARREARS', label: 'I want to reduce or cancel unpaid support (arrears)' },
      { value: 'OUTSIDE', label: 'The other parent lives outside Alberta' },
      { value: 'UNSURE', label: 'I am not sure' }
    ] },
    { id: 'orderIn', text: 'Was the order made in a divorce case?', when: a => ['CHANGE', 'ARREARS'].includes(a.situation), options: [
      { value: 'DIVORCE', label: 'Yes, in a divorce case (Court of King’s Bench)' },
      { value: 'OTHER', label: 'No — it was a Family Law Act order or another kind of order' },
      { value: 'UNSURE', label: 'I am not sure' }
    ] },
    { id: 'role', text: 'Do you pay or receive the support?', when: a => a.situation === 'CHANGE' && a.orderIn === 'OTHER', options: [
      { value: 'RECEIVE', label: 'I receive it' },
      { value: 'PAY', label: 'I pay it' }
    ] }
  ],
  SPOUSAL: [
    { id: 'situation', text: 'Which is closest to your situation?', options: [
      { value: 'NEW', label: 'There is no support order yet, and no divorce case is open' },
      { value: 'DIVORCE_OPEN', label: 'A divorce case is already open in Alberta' },
      { value: 'CHANGE', label: 'There is an order and I want to change it' },
      { value: 'ARREARS', label: 'I want to reduce or cancel unpaid support (arrears)' },
      { value: 'OUTSIDE', label: 'The other person lives outside Alberta' },
      { value: 'UNSURE', label: 'I am not sure' }
    ] },
    { id: 'orderIn', text: 'Was the order made in a divorce case?', when: a => ['CHANGE', 'ARREARS'].includes(a.situation), options: [
      { value: 'DIVORCE', label: 'Yes, in a divorce case (Court of King’s Bench)' },
      { value: 'OTHER', label: 'No — it was a Family Law Act order or another kind of order' },
      { value: 'UNSURE', label: 'I am not sure' }
    ] },
    { id: 'role', text: 'Do you pay or receive the support?', when: a => a.situation === 'CHANGE' && a.orderIn === 'OTHER', options: [
      { value: 'RECEIVE', label: 'I receive it' },
      { value: 'PAY', label: 'I pay it' }
    ] }
  ],
  PARENTING: [
    { id: 'situation', text: 'Is a divorce case already open in Alberta?', options: [
      { value: 'NO_DIVORCE', label: 'No' },
      { value: 'DIVORCE_OPEN', label: 'Yes' },
      { value: 'UNSURE', label: 'I am not sure' }
    ] }
  ],
  CONTACT: [],
  PROPERTY: [
    { id: 'situation', text: 'Which is closest to your situation?', options: [
      { value: 'START', label: 'I want to start a property claim (no divorce)' },
      { value: 'START_WITH_DIVORCE', label: 'I want to start a divorce and a property claim together' },
      { value: 'SERVED', label: 'I was served a Statement of Claim and need to respond' },
      { value: 'COUNTERCLAIM_ONLY', label: 'My defence is already dealt with; I only need to file a counterclaim' },
      { value: 'UNSURE', label: 'I am not sure' }
    ] },
    { id: 'counterclaim', text: 'Do you also want to ask for your own property division?', when: a => a.situation === 'SERVED', options: [
      { value: 'NO', label: 'No, I only want to respond' },
      { value: 'YES', label: 'Yes, I want to respond and make my own claim' }
    ] }
  ],
  DIVORCE: [
    { id: 'situation', text: 'Which is closest to your situation?', options: [
      { value: 'START', label: 'I want to start a divorce' },
      { value: 'SERVED', label: 'I was served divorce papers and need to respond' },
      { value: 'UNSURE', label: 'I am not sure' }
    ] }
  ],
  SERVED: [
    { id: 'papers', text: 'What were you given?', options: [
      { value: 'STATEMENT_OF_CLAIM', label: 'A Statement of Claim (divorce or family property)' },
      { value: 'FLA_CLAIM', label: 'A Claim under the Family Law Act' },
      { value: 'MIT_PACKAGE', label: 'A King’s Bench family application / MIT package' },
      { value: 'UNSURE', label: 'I am not sure' }
    ] },
    { id: 'serviceDate', text: 'On what date were you given the papers?', type: 'date', when: a => a.papers && a.papers !== 'UNSURE' },
    { id: 'serviceLocation', text: 'Where were you when you were given them?', when: a => ['STATEMENT_OF_CLAIM', 'FLA_CLAIM'].includes(a.papers), options: [
      { value: 'ALBERTA', label: 'In Alberta' },
      { value: 'CANADA', label: 'In Canada, outside Alberta' },
      { value: 'OUTSIDE_CANADA', label: 'Outside Canada' }
    ] }
  ],
  SAFETY: []
});

// Extra verified route not present in the rescued engine (divorce on its own).
// Sources: albertacourts.ca family-law-forms (FL-01, checked 2026-12-02); alberta.ca/court-fees ($310, checked 2026-12-02).
export const EXTRA_ROUTES = Object.freeze({
  DIVORCE_START: Object.freeze({
    key: 'DIVORCE_START', label: 'Start a divorce', group: 'Divorce', court: 'Court of King’s Bench', feeKey: 'DIVORCE_CLAIM',
    forms: [{ title: 'FL-01 — Statement of Claim for Divorce', url: 'https://www.albertacourts.ca/kb/areas-of-law/family/family-law-forms' }],
    evidence: [{ label: 'Your marriage certificate — check the Court’s divorce instructions for what is accepted', required: true }],
    note: 'If you also want property divided, the combined form FL-03 may fit better. Parenting and support can also be asked for in a divorce.'
  }),
  // Source: Court of King’s Bench FFP Guide, November 2026 update (14 days from service). Checked 2026-12-02.
  MIT_RESPONSE: Object.freeze({
    key: 'MIT_RESPONSE', label: 'Respond to a King’s Bench family application (MIT package)', group: 'Court response', court: 'Court of King’s Bench', feeKey: null,
    forms: [{ title: 'Response package as described in the Family Focused Protocol Guide', url: 'https://www.albertacourts.ca/kb/areas-of-law/family/family-focused-protocol' }],
    evidence: [{ label: 'The MIT package you received, with the date you received it', required: true }],
    note: 'The Court’s November 2026 guide says the responding person has 14 days from service to prepare, file and serve a response package, if they wish to respond.',
    deadlineType: 'MIT_RESPONSE'
  }),
  EXISTING_KB_APPLICATION: Object.freeze({
    key: 'EXISTING_KB_APPLICATION', label: 'Ask for parenting orders inside your open divorce case', group: 'Parenting', court: 'Court of King’s Bench', feeKey: 'APPLICATION_EXISTING',
    forms: [{ title: 'The application form for your case stage — see the Court’s family forms and the Family Focused Protocol', url: 'https://www.albertacourts.ca/kb/areas-of-law/family/family-law-forms' }],
    evidence: [{ label: 'Your court file number and any orders already made', required: true }],
    note: 'Most King’s Bench family matters now go through the Family Focused Protocol (since January 2, 2026). Check which step your case is at before filing.'
  })
});

export function visibleQuestions(issue, answers = {}) {
  return (QUESTIONS[issue] || []).filter(q => !q.when || q.when(answers));
}

export function issueComplete(issue, answers = {}) {
  return visibleQuestions(issue, answers).every(q => answers[q.id] !== undefined && answers[q.id] !== '');
}

const r = (route, status = STATUS.OK, extra = {}) => ({ route, status, ...extra });
const info = (why, findOut) => ({ route: null, status: STATUS.INFO, why, findOut });
const review = (why, route = null) => ({ route, status: STATUS.REVIEW, why });

// Returns {route, status, why?, findOut?, deadlineInput?}
export function resolveIssue(issue, a = {}, relationship = 'UNSURE') {
  switch (issue) {
    case 'SAFETY':
      return { route: 'SAFETY', status: STATUS.REVIEW, why: 'Your safety comes first. Protection orders are decided by a justice or a Justice of the Peace.' };
    case 'CONTACT':
      return r('CONTACT_FLA_START');
    case 'PARENTING':
      if (a.situation === 'NO_DIVORCE') return r('PARENTING_FLA_START');
      if (a.situation === 'DIVORCE_OPEN') return review('With a divorce case open, parenting is usually asked for inside that King’s Bench case. The exact application depends on the case stage.', 'EXISTING_KB_APPLICATION');
      return info('We need to know whether a divorce case is open.', 'Check any court papers you have. A divorce case has a King’s Bench court file number and a “Statement of Claim for Divorce”.');
    case 'CHILD_SUPPORT':
    case 'SPOUSAL': {
      const C = issue === 'CHILD_SUPPORT';
      if (!C && relationship === 'CO_PARENTS') return review('Spousal or partner support usually depends on having been married or adult interdependent partners.');
      switch (a.situation) {
        case 'NEW': return r(C ? 'CHILD_FLA_START' : 'SPOUSAL_FLA_START');
        case 'DIVORCE_OPEN': return r(C ? 'CHILD_DIVORCE_ACTIVE' : 'SPOUSAL_DIVORCE_ACTIVE');
        case 'OUTSIDE': return C ? r('CHILD_ISO', STATUS.REVIEW) : review('Support from someone outside Alberta uses the interjurisdictional process. The forms depend on where the other person lives.');
        case 'CHANGE':
          if (a.orderIn === 'DIVORCE') return r(C ? 'CHILD_DIVORCE_CHANGE' : 'SPOUSAL_DIVORCE_CHANGE');
          if (a.orderIn === 'OTHER') {
            if (a.role === 'RECEIVE') return r(C ? 'CHILD_VARY_RECIPIENT' : 'SPOUSAL_VARY_RECIPIENT');
            if (a.role === 'PAY') return r(C ? 'CHILD_VARY_PAYOR' : 'SPOUSAL_VARY_PAYOR_ORDER');
            return info('We need to know whether you pay or receive the support.', 'Look at your order: it names the person who pays.');
          }
          return info('The forms to change an order depend on the kind of order.', 'Find your order. The title says if it was made under the Divorce Act or the Family Law Act, and which court made it.');
        case 'ARREARS':
          if (a.orderIn === 'DIVORCE') return r(C ? 'CHILD_DIVORCE_ARREARS' : 'SPOUSAL_DIVORCE_ARREARS', STATUS.REVIEW);
          if (a.orderIn === 'OTHER') return review('Reducing arrears on a non-divorce order needs the exact order and court confirmed before choosing forms.');
          return info('The forms depend on the kind of order.', 'Find your order and check whether it was made in a divorce case.');
        default:
          return info('We need a little more about your situation.', 'Gather any court orders or papers you have. Legal Aid Alberta or a family law information centre can help you read them.');
      }
    }
    case 'PROPERTY':
      if (!['MARRIED', 'AIP'].includes(relationship)) return review('Alberta’s Family Property Act applies to spouses and adult interdependent partners. Your relationship type needs to be confirmed first.');
      switch (a.situation) {
        case 'START': return r('PROPERTY_START');
        case 'START_WITH_DIVORCE': return relationship === 'MARRIED' ? r('PROPERTY_DIVORCE_START') : review('Divorce only applies to married spouses.');
        case 'SERVED': return a.counterclaim === 'YES' ? r('PROPERTY_DEFENCE_COUNTERCLAIM') : a.counterclaim === 'NO' ? r('PROPERTY_DEFEND') : info('Do you want to make your own claim too?', 'Decide whether you only respond or also ask for your own property division.');
        case 'COUNTERCLAIM_ONLY': return r('PROPERTY_COUNTERCLAIM_ONLY');
        default: return info('We need to know where you are in the process.', 'Check whether you were served a Statement of Claim and its date.');
      }
    case 'DIVORCE':
      if (relationship !== 'MARRIED' && relationship !== 'UNSURE') return review('Divorce only applies to people who are legally married.');
      if (relationship === 'UNSURE') return info('Divorce is only for people who are legally married.', 'Check if you have a marriage certificate or registration. If you were never legally married, you do not need a divorce — the other parts of your path still apply.');
      if (a.situation === 'START') return r('DIVORCE_START');
      if (a.situation === 'COMBINED_WITH_PROPERTY') return r('PROPERTY_DIVORCE_START');
      if (a.situation === 'ALREADY_OPEN') return info('Your divorce case is already open at the Court of King’s Bench.', 'Find your court file number on your papers. Call the court registry or Court and Justice Services (1-855-738-4747) and ask what the next step is in your divorce case and whether any date is already set.');
      if (a.situation === 'SERVED') return r('PROPERTY_DEFEND');
      return info('We need to know if you are starting or responding.', 'Check whether you received a “Statement of Claim for Divorce”.');
    case 'SERVED': {
      const deadlineInput = { serviceDate: a.serviceDate, serviceLocation: a.serviceLocation };
      if (a.papers === 'STATEMENT_OF_CLAIM') return r('PROPERTY_DEFEND', STATUS.OK, { deadlineInput });
      if (a.papers === 'FLA_CLAIM') return r('FLA_RESPONSE', STATUS.OK, { deadlineInput });
      if (a.papers === 'MIT_PACKAGE') return r('MIT_RESPONSE', STATUS.OK, { deadlineInput, deadlineType: 'MIT_RESPONSE' });
      return info('The deadline depends on which papers you received.', 'Read the title at the top of the first page. Write down the date you received them. Do not wait — some responses are due in 14 or 20 days.');
    }
    default:
      return info('Unknown issue.', '');
  }
}

// Preserve every selected issue. Ordering puts safety first, then anything with a deadline.
export function buildPlan(intake = {}) {
  const issues = (intake.issues || []).filter(k => ISSUES.some(i => i.key === k));
  const order = k => (k === 'SAFETY' ? 0 : k === 'SERVED' ? 1 : 2);
  return issues
    .slice()
    .sort((x, y) => order(x) - order(y))
    .map(k => ({ issue: k, label: ISSUES.find(i => i.key === k).label, ...resolveIssue(k, (intake.answers || {})[k] || {}, intake.relationship || 'UNSURE') }));
}
