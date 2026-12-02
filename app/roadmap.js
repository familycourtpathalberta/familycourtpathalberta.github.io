// One ordered path for ALL selected issues. Every form is its own step with a checklist and a clear signing rule.
// Every instruction here comes from an official source listed in SRC (checked 2026-12-02). Nothing is guessed:
// when a source does not say, the step tells the person exactly what to look for on the form or whom to ask.
import { routeTitle } from './plan.js';
import { STATUS } from './content/intake.js';
import { unsureChecks } from './content/checks.js';
import { eventTitle } from './calendar.js';
import { fmtDate, todayISO } from './dom.js';

export const SRC = {
  FILE_CLAIM: 'https://www.alberta.ca/file-application-claim-in-court',
  RESPOND_FLA: 'https://www.alberta.ca/respond-family-law-act-application',
  RESPOND_DIVORCE: 'https://www.alberta.ca/respond-statement-of-claim-divorce',
  CHILD_SUPPORT: 'https://www.alberta.ca/apply-child-support',
  CHAMBERS: 'https://www.alberta.ca/regular-family-chambers',
  NPP_2026_01: 'https://albertacourts.ca/docs/default-source/qb/npp/family-pre-court-mandatory-requirements-2026-revised.pdf',
  FFP: 'https://www.albertacourts.ca/kb/areas-of-law/family/family-focused-protocol',
  KB_FORMS: 'https://www.albertacourts.ca/kb/areas-of-law/family/family-law-forms',
  PAS: 'https://www.alberta.ca/pas',
  PAS_REGISTER: 'https://justice.training.alberta.ca/',
  MEDIATION: 'https://www.alberta.ca/family-mediation',
  FEE_WAIVER: 'https://www.alberta.ca/waive-filing-fee',
  CJS: 'https://www.alberta.ca/court-and-justice-services',
  CPLEA_SERVE: 'https://www.cplea.ca/wp-content/uploads/ServingCourtDocuments-1.pdf',
  LEGAL_AID: 'https://www.legalaid.ab.ca/',
  SAFETY: '#safety'
};

// ---------- Route families ----------
const FLA_START = ['CHILD_FLA_START', 'CHILD_VARY_RECIPIENT', 'CHILD_VARY_PAYOR', 'SPOUSAL_FLA_START', 'SPOUSAL_VARY_RECIPIENT', 'SPOUSAL_VARY_PAYOR_ORDER', 'PARENTING_FLA_START', 'CONTACT_FLA_START'];
const KB_CLAIM = ['PROPERTY_START', 'PROPERTY_DIVORCE_START', 'DIVORCE_START'];
const KB_DEFENCE = ['PROPERTY_DEFEND', 'PROPERTY_DEFENCE_COUNTERCLAIM', 'PROPERTY_COUNTERCLAIM_ONLY'];
const KB_APPLICATION = ['CHILD_DIVORCE_ACTIVE', 'CHILD_DIVORCE_CHANGE', 'CHILD_DIVORCE_ARREARS', 'SPOUSAL_DIVORCE_ACTIVE', 'SPOUSAL_DIVORCE_CHANGE', 'SPOUSAL_DIVORCE_ARREARS', 'EXISTING_KB_APPLICATION'];
const family = r => FLA_START.includes(r) ? 'FLA_START' : KB_CLAIM.includes(r) ? 'KB_CLAIM' : KB_DEFENCE.includes(r) ? 'KB_DEFENCE'
  : KB_APPLICATION.includes(r) ? 'KB_APPLICATION' : r === 'FLA_RESPONSE' ? 'FLA_RESPONSE' : r === 'MIT_RESPONSE' ? 'MIT_RESPONSE' : r === 'CHILD_ISO' ? 'ISO' : 'OTHER';
// NPP 2026-01: pre-court requirements apply to applications; they do NOT apply to Statements of Claim, protection orders, urgent or interjurisdictional matters.
const NEEDS_PRECOURT = f => f === 'FLA_START' || f === 'KB_APPLICATION';
const FCC_CENTRES = ['Calgary', 'Edmonton', 'Red Deer', 'Grande Prairie'];


// ---------- Where to get each official form (direct links, checked 2026-12-02) ----------
// Sources: alberta.ca pages apply-child-support, apply-spousal-partner-support, change-court-order-child-support,
// change-spousal-partner-support, apply-parenting-order, apply-contact-order, respond-family-law-act-application,
// and albertacourts.ca/kb/areas-of-law/family/family-law-forms. "xfa" = .xdp form, opens only in Adobe Acrobat Reader on a computer.
const CFR = c => 'https://cfr.forms.gov.ab.ca/Form/' + c;
const ABF = f => 'https://www.alberta.ca/system/files/' + f;
const FORM_LINKS = [
  [/^Claim — Family Law Act/, [['CTS3459', CFR('CTS3459')]]],
  [/^Response — Family Law Act/, [['CTS3460', CFR('CTS3460')]]],
  [/^Statement — Child Support/, [['CTS3469', CFR('CTS3469')]]],
  [/^Recipient’s Statement — Vary Child Support/, [['CTS3470', CFR('CTS3470')]]],
  [/^Payor’s Statement — Vary Child Support/, [['CTS3471', CFR('CTS3471')]]],
  [/^Statement — Spousal/, [['CTS3473', CFR('CTS3473')]]],
  [/^Recipient’s Statement — Vary Spousal/, [['CTS3474', CFR('CTS3474')]]],
  [/^Payor’s Statement — Vary Spousal/, [['CTS3475', CFR('CTS3475')]]],
  [/^Statement — Parenting/, [['CTS3476 — Statement — Parenting', CFR('CTS3476')], ['CTS3502 — Statement — Parenting (Sole Guardian)', CFR('CTS3502')]]],
  [/^Statement — Contact/, [['CTS3461', CFR('CTS3461')]]],
  [/^Affidavit of Service — Applicant/, [['CTS3513', CFR('CTS3513')]]],
  [/^Affidavit of Service — Divorce/, [['CTS3882', CFR('CTS3882.pdf')]]],
  [/^Affidavit of Personal Service/, [['CTS0059', CFR('CTS0059')]]],
  [/^Disclosure Statement/, [['RCA11252', CFR('RCA11252')]]],
  [/^Application for Child Support/, [['King’s Bench application (PDF)', ABF('jus-kb-application-child-support.pdf')]]],
  [/^Application to Change Child Support/, [['King’s Bench application (PDF)', ABF('jus-kb-application-change-child-support-arrears.pdf')]]],
  [/^Application to Reduce or Cancel Arrears/, [['King’s Bench application (PDF)', ABF('jus-kb-application-reduce-or-cancel-arrears.pdf')]]],
  [/^Application for Spousal Support/, [['King’s Bench application (PDF)', ABF('jus-kb-application-spousal-support.pdf')]]],
  [/^Application to Change Spousal Support/, [['King’s Bench application (PDF)', ABF('jus-kb-application-change-spousal-support.pdf')]]],
  [/^FL-01\b/, [['FL-01 (CTS3823)', CFR('CTS3823.pdf')]]],
  [/^FL-02\b/, [['FL-02 (CTS12364)', 'https://formsmgmt.gov.ab.ca/Public/CTS12364.xdp', 'xfa']]],
  [/^FL-03\b/, [['FL-03 (CTS12365)', 'https://formsmgmt.gov.ab.ca/Public/CTS12365.xdp', 'xfa']]],
  [/^FL-04\b/, [['FL-04 (CTS12366)', 'https://formsmgmt.gov.ab.ca/Public/CTS12366.xdp', 'xfa']]],
  [/^FL-05\b/, [['FL-05 (CTS3827)', 'https://formsmgmt.gov.ab.ca/Public/CTS3827.xdp', 'xfa']]],
  [/^FL-06\b/, [['FL-06 (CTS12367)', 'https://formsmgmt.gov.ab.ca/Public/CTS12367.xdp', 'xfa']]],
  [/^FL-07\b/, [['FL-07 (CTS12368)', 'https://formsmgmt.gov.ab.ca/Public/CTS12368.xdp', 'xfa']]]
];
export const PRECOURT_FORMS = {
  FDS: ['CTS13472', CFR('CTS13472.pdf')],
  ADR: ['CTS13473', CFR('CTS13473.pdf')],
  WAIVE: ['CTS13474', CFR('CTS13474.pdf')]
};
export function formLinks(title) {
  const hit = FORM_LINKS.find(([re]) => re.test(title));
  if (!hit) return null;
  return hit[1].map(([code, href, xfa]) => ({ code, href, xfa: xfa === 'xfa' }));
}
const OPEN_PDF = 'Open it in the free Adobe Acrobat Reader app to fill it in. Alberta says fillable forms may not open properly in some phone browsers.';
const OPEN_XFA = 'This official form opens only in Adobe Acrobat Reader on a computer — it usually will not open on a phone. Use a computer (for example at a public library), fill it in, then print it.';

// ---------- Forms: how to fill and how to sign ----------
const SIGN = {
  SWEAR: { tag: 'Do NOT sign yet', text: 'After you print it, do NOT sign it. This form must be sworn (or affirmed): you sign it only in front of a Commissioner for Oaths — free at the courthouse. Bring photo ID.' },
  SIGN: { tag: 'Sign it yourself', text: 'Sign and date it where the form asks. It does not need a Commissioner for Oaths.' },
  CHECK: { tag: 'Check the signature box', text: 'After you print it, look at the signature box at the end. If it says “sworn” or “affirmed before me”, do NOT sign — sign only in front of a Commissioner for Oaths. If it does not, sign and date it.' }
};
function formRule(title) {
  if (/^Affidavit of (Personal )?Service/i.test(title)) return 'AFTER_SERVICE';
  if (/Statement — (Child|Parenting|Spousal|Contact)|Recipient’s Statement|Payor’s Statement|Reply Statement|^Affidavit/i.test(title)) return 'SWEAR';
  // No official page states the signing rule for claims, pleadings or responses, so the app shows the form-based rule.
  return 'CHECK';
}
function formChecklist(title, fam) {
  const list = [];
  if (fam === 'FLA_START' || fam === 'KB_APPLICATION') list.push('Write the court file number at the top, if you already have one');
  if (/^Claim — Family Law Act/.test(title)) list.push('Your full name and address, and the other person’s', 'Each child’s full name and birth date', 'Tick every order you are asking for', 'Leave the “Notice to Respondent” part — you fill it in with the clerk when you file');
  if (/^Statement —|Recipient’s Statement|Payor’s Statement/.test(title)) list.push('Explain the facts in your own words, clearly and truthfully', 'Attach every document you mention in it', 'Number every page and write the total number of pages, including attachments', 'Stop before the signature — you sign it in front of the Commissioner for Oaths');
  if (/Child Support/.test(title)) list.push('Use your last 3 years of tax returns, Notices of Assessment and this year’s pay stubs', 'List special expenses (child care, medical, activities) with receipts if you have them');
  if (/^FL-0[1-3]\b/.test(title)) list.push('Leave the court file number blank — the clerk gives you one when you file', 'Your names, your marriage details and your children’s details', 'What you are asking the court for');
  if (/^FL-04|Statement of Defence/.test(title)) list.push('Copy the court file number from the Statement of Claim you received', 'Say what you agree and disagree with in their claim');
  if (/^FL-0[5-7]\b/.test(title)) list.push('Copy the court file number from the Statement of Claim you received', 'Say what you are asking for in your own claim');
  if (/^Response — Family Law Act/.test(title)) list.push('Tick whether you agree or disagree with each order they asked for', 'To ask for other orders, tick the boxes in Part II and write a short statement in item 5 for each');
  if (!list.length) list.push('Fill in every part that applies to you');
  return list;
}

// ---------- Step helpers ----------
const step = (o) => ({ checklist: [], links: [], lines: [], ...o });

function precourtSteps(issues, centre, safety, part) {
  const out = [];
  const kids = issues.some(k => ['PARENTING', 'CONTACT', 'CHILD_SUPPORT'].includes(k));
  const money = issues.some(k => ['CHILD_SUPPORT', 'SPOUSAL', 'PROPERTY'].includes(k));
  if (safety) out.push(step({ id: 'PRE-SAFETY', part, kind: 'review', title: 'If there is violence: you may not have to do these steps',
    lines: ['These steps do not apply to protection orders or to applications the court allows to go ahead urgently.', 'You can ask the court to waive or delay them — for example if there is a no-contact order or the other person refuses to take part. The form is “Request to Waive/Defer Mandatory Requirements”.'],
    links: [{ label: 'Download form CTS13474 (waive/defer)', href: PRECOURT_FORMS.WAIVE[1] }, { label: 'Court notice NPP 2026-01', href: SRC.NPP_2026_01 }, { label: 'Safety help', href: SRC.SAFETY }] }));
  if (kids) out.push(step({ id: 'PRE-PAS', part, kind: 'do', title: 'Take the free Parenting After Separation (PAS) course online',
    lines: ['Required before you file when children under 18 are affected. If you took it in the last 2 years, you do not need to take it again.'],
    checklist: ['Create an Alberta.ca account (needed to register)', 'Register at the Resolution Services Learning Centre', 'Finish the course at your own pace', 'Print or save your Certificate of Completion — you file it with the court and give a copy to the other person'],
    links: [{ label: 'Register for PAS (free)', href: SRC.PAS_REGISTER }, { label: 'About the PAS course', href: SRC.PAS }] }));
  if (kids && FCC_CENTRES.includes(centre)) out.push(step({ id: 'PRE-FCC', part, kind: 'do', title: 'Meet with a Family Court Counsellor (free)',
    lines: [`Required in ${centre} if you do not have a lawyer and children are involved. The counsellor helps you list your issues, explains financial disclosure and can help with a waiver.`],
    checklist: ['Contact Court and Justice Services or the court registry to book the meeting', money ? 'Bring your financial documents to the meeting' : 'Bring a list of the issues you want to solve', 'Get the certificate signed by the counsellor — you file it with your court documents', 'After the meeting, give the other person the list of issues and the information package'],
    links: [{ label: 'Court and Justice Services', href: SRC.CJS }] }));
  if (money) out.push(step({ id: 'PRE-FDS', part, kind: 'do', title: 'Complete your Financial Disclosure Statement (form CTS13472)',
    lines: ['Required when child support, spousal or partner support, or property is part of your case. Both of you must finish disclosure before mediation.'],
    checklist: ['Download form CTS13472 (blue button at the top of this step)', 'Fill it in and attach your supporting documents in the same order as the form', 'Check that recent documents are not more than 6 months old when you file', 'Print it', 'After printing: check the signature box — if it says “sworn” or “affirmed before me”, do NOT sign until you are in front of the Commissioner for Oaths; otherwise sign and date it', 'Keep a copy — you will file it, serve it, and file proof that you served it'],
    links: [{ label: 'Download form CTS13472', href: PRECOURT_FORMS.FDS[1] }] }));
  out.push(step({ id: 'PRE-ADR', part, kind: 'do', title: 'Try mediation (or another approved way to settle) first',
    lines: ['Required within the 6 months before you file. You must talk about every issue you will take to court.', 'Free government mediation is available if one parent earns $60,000 a year or less, there is at least one dependent child, and both of you agree to take part.'],
    checklist: ['Choose an option: free Family Mediation (if eligible), a private mediator, or another option the court accepts', 'Make reasonable attempts to get the other person to take part — write down what you tried', 'Attend mediation and discuss all your issues', 'Download the “Participation in Alternative Dispute Resolution” form CTS13473 (blue button at the top of this step)', 'Both of you fill it in, print it and sign it', 'If you settle everything, ask Resolution Services to help turn it into a Consent Order'],
    links: [{ label: 'Download form CTS13473', href: PRECOURT_FORMS.ADR[1] }, { label: 'Free Family Mediation', href: SRC.MEDIATION }, { label: 'Court notice NPP 2026-01', href: SRC.NPP_2026_01 }] }));
  return out;
}

function packageSteps(item, part, centre, seenEvidence) {
  const fam = family(item.route);
  const title = routeTitle(item);
  const forms = item.package ? item.package.forms.map(f => ({ title: f.title, url: f.source?.url || SRC.KB_FORMS, note: f.note || '' }))
    : (item.extra?.forms || []).map(f => ({ title: f.title, url: f.url || SRC.KB_FORMS, note: '' }));
  const fillForms = forms.filter(f => formRule(f.title) !== 'AFTER_SERVICE');
  const afterService = forms.filter(f => formRule(f.title) === 'AFTER_SERVICE');
  const out = [];
  const id = s => `${item.route}:${s}`;

  // Documents
  const ev = (item.package?.evidence || item.extra?.evidence || []).filter(e => !seenEvidence.has(e.label));
  ev.forEach(e => seenEvidence.add(e.label));
  if (ev.length) out.push(step({ id: id('DOCS'), part, kind: 'do', title: 'Get these documents ready',
    checklist: ev.map(e => e.label + (e.required ? '' : ' (if it applies)')),
    links: [...(/^PROPERTY_/.test(item.route) ? [{ label: 'List my property and debts', href: '#property' }] : []), ...(/^SPOUSAL_/.test(item.route) ? [{ label: 'Estimate spousal support', href: '#tools-spousal' }] : []), ...(/^CHILD_/.test(item.route) ? [{ label: 'Estimate child support', href: '#tools-child-support' }] : []), { label: 'Save them in my evidence', href: '#evidence' }] }));

  // One step per form
  fillForms.forEach((f, i) => {
    const rule = formRule(f.title);
    const fl = formLinks(f.title);
    const xfa = fl && fl.some(l => l.xfa);
    const get = fl ? (fl.length > 1 ? `Download the one that fits you: ${fl.map(l => l.code.split(' — ')[0]).join(' or ')} (blue buttons at the top of this step)` : `Download the official form ${fl[0].code} (blue button at the top of this step)`)
      : 'Open the official forms page (blue button at the top of this step) and download the current form';
    const signLast = rule === 'SWEAR'
      ? 'After printing: do NOT sign it — keep it unsigned until you are in front of the Commissioner for Oaths'
      : 'After printing: check the signature box — if it says “sworn” or “affirmed before me”, do NOT sign until you are in front of the Commissioner for Oaths; otherwise sign and date it';
    out.push(step({ id: id('FORM' + i), part, kind: 'form', title: `Fill in form ${i + 1} of ${fillForms.length}: ${f.title}`,
      sign: SIGN[rule], note: f.note, lines: [xfa ? OPEN_XFA : fl ? OPEN_PDF : ''].filter(Boolean),
      checklist: [get, ...formChecklist(f.title, fam), ...(/^Response — Family Law Act/.test(f.title) && item.alsoAsk?.length ? [`You also want ${item.alsoAsk.join(', ')}: tick the box for each in Part II and write a short statement for each in item 5 — you do not file a separate Claim`] : []), 'Print it', signLast],
      links: fl ? fl.map(l => ({ label: (fl.length > 1 ? 'Download ' + l.code : 'Download form ' + l.code), href: l.href })) : [{ label: 'Official forms page', href: f.url }] }));
  });

  // Swear
  const sworn = fillForms.filter(f => formRule(f.title) === 'SWEAR');
  const checkForms = fillForms.filter(f => formRule(f.title) === 'CHECK');
  if (sworn.length || checkForms.length) out.push(step({ id: id('SWEAR'), part, kind: 'do', title: 'Go to a Commissioner for Oaths and swear your forms',
    lines: ['Commissioners are free at the courthouse (also lawyers and notaries). At the Court of King’s Bench, Resolution Services can do it for free.', 'After a form is sworn, do not add documents or change anything.'],
    checklist: [...sworn.map(f => `Bring “${f.title}” unsigned, with all its attachments`), ...checkForms.map(f => `Bring “${f.title}” if its signature box says “sworn” or “affirmed”`), 'Bring photo ID', 'Sign each one in front of the commissioner'],
    links: [{ label: 'Where it says so (alberta.ca)', href: SRC.FILE_CLAIM }] }));

  // Copies
  const copies = fam === 'FLA_START' || fam === 'KB_APPLICATION'
    ? ['The original', 'One copy for you', 'One copy for each other party', 'One extra copy for the judge']
    : fam === 'KB_CLAIM' ? ['The original', 'One copy for you', 'One copy for the other person']
    : fam === 'KB_DEFENCE' || fam === 'FLA_RESPONSE' ? ['The original', 'Two copies'] : ['The original and enough copies for you and every other party'];
  out.push(step({ id: id('COPIES'), part, kind: 'do', title: 'Make copies', checklist: copies }));

  // Fee
  if (item.fee) {
    const amount = item.fee.ok ? (item.fee.fee === 0 ? 'No filing fee for this one.' : `Filing fee: $${item.fee.fee}.`) : 'Ask the registry for the fee.';
    out.push(step({ id: id('FEE'), part, kind: 'do', title: 'Pay the filing fee — or ask not to pay it', lines: [amount, 'If your income is low, apply for a fee waiver before you file.'],
      checklist: item.fee.ok && item.fee.fee === 0 ? [] : ['Check the fee waiver (Tools → “Can I skip the filing fee?”)', 'Bring payment (cash, debit or credit) or your fee-waiver papers to the court'],
      links: [{ label: 'Fee waiver (alberta.ca)', href: SRC.FEE_WAIVER }] }));
  }

  // File
  const where = item.package?.court || item.extra?.court || '';
  const fileLines = { FLA_START: ['Ask the clerk to book a court date. The other person needs at least 20 days to respond (1 month if you ask for financial information).', 'Fill in the “Notice to Respondent” part with the clerk.', 'The clerk keeps the original and gives you 2 stamped copies back.'],
    KB_CLAIM: ['The clerk gives you a court file number and returns your stamped copies.'],
    KB_DEFENCE: ['File at the Court of King’s Bench. The clerk keeps the original and stamps your copies.', 'Do this before your deadline.'],
    FLA_RESPONSE: ['File at the same court where their claim was filed. The clerk keeps the original and stamps your copy.', 'Do this before your deadline.'],
    KB_APPLICATION: ['Most King’s Bench family applications now go in an “MIT package” under the Family Focused Protocol. Include your PAS certificate, counsellor certificate, financial disclosure and ADR form where they apply.'],
    MIT_RESPONSE: ['File your response package within 14 days of being served, as the Family Focused Protocol Guide explains.'] }[fam] || ['File it with the court office that handles your case.'];
  out.push(step({ id: id('FILE'), part, kind: 'do', title: `File it at the court${where ? ': ' + where : ''}${centre ? ' — ' + centre : ''}`, lines: fileLines,
    checklist: ['Bring the original and all copies', 'Get every copy stamped', 'Keep your stamped copy safe — it proves you filed'],
    links: [{ label: 'Where it says so', href: fam === 'FLA_START' ? SRC.FILE_CLAIM : fam === 'FLA_RESPONSE' ? SRC.RESPOND_FLA : fam === 'KB_DEFENCE' ? SRC.RESPOND_DIVORCE : SRC.FFP }] }));

  // Serve
  const serveLines = fam === 'FLA_START'
    ? ['The stamped copy must be handed to the other person — by you, a friend, or a process server (paid).', 'If you cannot find them, the court can allow other ways, like registered mail.']
    : fam === 'KB_CLAIM'
    ? ['A family member, a friend or a process server hands the stamped copy to the other person.', 'A Statement of Claim for Divorce must be personally served (handed to them).']
    : ['Give a stamped copy to the other person — or to their lawyer if they have one — before the court date.'];
  out.push(step({ id: id('SERVE'), part, kind: 'do', title: 'Give (serve) the stamped copy to the other person', lines: serveLines,
    checklist: ['Decide who will deliver it (it can be a friend or a process server)', 'Write down the date, time and address where it was delivered', 'If you are afraid of the other person, ask Legal Aid or the registry about safe ways to serve'] }));

  // Proof of service
  const divorceClaim = ['DIVORCE_START', 'PROPERTY_DIVORCE_START'].includes(item.route);
  const proofForm = afterService[0]?.title || (fam === 'KB_DEFENCE' || fam === 'FLA_RESPONSE' ? 'Affidavit of Personal Service (CTS0059)' : divorceClaim ? 'Affidavit of Service — Divorce (CTS3882)' : 'Affidavit of Service');
  const pl = formLinks(proofForm);
  out.push(step({ id: id('PROOF'), part, kind: 'form', title: `Fill in and file the proof of service: ${proofForm}`,
    sign: { tag: 'Do NOT sign yet — sworn by the person who delivered it', text: 'The person who delivered the papers fills it in, prints it, and signs it only in front of a Commissioner for Oaths.' },
    checklist: [pl ? `Download the official form ${pl[0].code} (blue button at the top of this step)` : 'Open the official forms page (blue button at the top of this step) and download the Affidavit of Service that matches your claim', 'Fill in who delivered the documents', 'The date they were delivered', 'The address where the other person got them', 'Print it', 'After printing: the person who delivered it does NOT sign it yet — they sign only in front of the Commissioner for Oaths', 'File the original with the clerk before the court date — bring a copy to court'],
    links: [pl ? { label: 'Download form ' + pl[0].code, href: pl[0].href } : { label: 'Official forms page', href: SRC.KB_FORMS }, { label: 'Where it says so', href: fam === 'FLA_RESPONSE' ? SRC.RESPOND_FLA : SRC.FILE_CLAIM }] }));
  return out;
}

const ORDER_CHECKLIST = {
  HEARING: ['Confirm the date, time and courtroom (or online link)', 'Bring all your stamped forms and filed proofs of service', 'Bring your documents in order and a short list of what you are asking for', 'Arrive early'],
  FILE_BY: ['Prepare the document the order names', 'If it is an affidavit or statement, swear it in front of a Commissioner for Oaths', 'File it at the court before the date', 'Keep the stamped copy', 'If the order says to serve it, serve it and file the proof of service'],
  SERVE_BY: ['Give the documents to the person the order names, before the date, the way the order says', 'Write down the date, time and address', 'The person who served fills in and swears the Affidavit of Service, then file it'],
  RESPOND_BY: ['Prepare your response', 'File it at the court before the date', 'Serve it on the other person', 'File the proof of service'],
  DISCLOSE_BY: ['Gather every document the order lists', 'Give them by the date, the way the order says', 'Keep a copy and write down when and how you gave them'],
  ATTEND_BY: ['Register or book a spot', 'Attend before the date', 'Keep your certificate or proof that you attended'],
  OTHER: ['Read the order again', 'Do exactly what it says, before the date', 'Keep proof that you did it']
};

export function buildRoadmap(plan, intake = {}, dates = []) {
  const steps = [];
  const issues = intake.issues || [];
  const centre = intake.judicialCentre && intake.judicialCentre !== 'UNSURE' ? intake.judicialCentre : '';
  const safety = plan.some(p => p.issue === 'SAFETY');

  if (safety) steps.push(step({ id: 'SAFETY', part: 'Safety first', kind: 'safety', title: 'Make sure you are safe',
    lines: ['If you are in danger, call 911.', 'Family Violence Info Line, 24/7: call or text 310-1818.', 'An Emergency Protection Order can be asked for through police, at the Alberta Court of Justice, or by phone.'],
    links: [{ label: 'Open the Safety page', href: SRC.SAFETY }] }));

  // What the judge ordered: authoritative, copied exactly, in date order.
  const orders = (dates || []).filter(d => d.source === 'COURT_ORDER').sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
  const orderedResponse = orders.some(o => o.kind === 'RESPOND_BY');
  const today = todayISO();
  const MEP = 'https://www.alberta.ca/mep-contact';
  const OUTCOME_STEPS = {
    INTERIM_ORDER: { title: 'Get a copy of the temporary order and follow it', checklist: ['Ask the clerk how to get a copy of the order', 'Read it carefully — it applies now, until a later decision', 'Add every date or task in it to your calendar (My case → Add what the judge ordered)', 'If it includes support, you can register it with the Maintenance Enforcement Program (MEP) — either person can register'], links: [{ label: 'Maintenance Enforcement Program', href: MEP }] },
    FINAL_ORDER: { title: 'Get a copy of the final order and follow it', checklist: ['Ask the clerk how to get a copy of the order', 'Read it carefully and do what it says', 'Add every date or task in it to your calendar', 'If it includes support, you can register it with the Maintenance Enforcement Program (MEP) — either person can register', 'If you disagree with it, talk to a lawyer or Legal Aid right away — time limits to appeal are short'], links: [{ label: 'Maintenance Enforcement Program', href: MEP }, { label: 'Legal Aid Alberta', href: SRC.LEGAL_AID }] },
    AGREEMENT: { title: 'Turn your agreement into a consent order', checklist: ['Write down exactly what you both agreed', 'Ask Resolution Services (free for people without a lawyer) to help prepare the Consent Order', 'Both of you sign it', 'File it at the court and keep a copy'], links: [{ label: 'Court notice NPP 2026-01', href: SRC.NPP_2026_01 }] },
    DIRECTIONS: { title: 'Do what the judge told you to do', checklist: ['Add each instruction and its date to your calendar (My case → Add what the judge ordered)', 'Do each one before its date', 'Keep proof of everything you did'] },
    NOT_HEARD: { title: 'Find out what happened and your next date', checklist: ['Call the court registry or Court and Justice Services today: 1-855-738-4747', 'Ask if any order was made and what your next date is', 'Add the new date to your calendar'], links: [{ label: 'Court contacts', href: 'https://albertacourts.ca/kb/contact' }] }
  };
  for (const o of orders) {
    if (o.kind === 'HEARING' && o.date < today && !o.outcome) {
      steps.push(step({ id: 'OUTCOME-ASK:' + o.id, part: 'What the judge ordered', kind: 'info', title: `Tell us what happened at your hearing on ${fmtDate(o.date)}`,
        lines: ['Was it postponed? Did the judge make an order or give you dates? Your path and calendar update from your answer.'], links: [{ label: 'Answer in My case', href: '#case' }] }));
      continue;
    }
    if (o.outcome) {
      const os = OUTCOME_STEPS[o.outcome.type];
      if (os) steps.push(step({ id: 'OUTCOME:' + o.id, part: 'What the judge ordered', kind: 'do', title: os.title, lines: [`After your hearing on ${fmtDate(o.date)}.`, o.outcome.note || ''].filter(Boolean), checklist: os.checklist, links: os.links || [] }));
      continue;
    }
    steps.push(step({ id: 'ORDER:' + o.id, part: 'What the judge ordered', kind: o.kind === 'HEARING' ? 'hearing' : 'deadline', title: eventTitle(o), date: o.date,
      lines: [o.time ? `Time: ${o.time}` : '', o.place ? `Where: ${o.place}` : '', o.countedFrom ? `Counted as ${o.countedFrom} — check it against the order.` : '',
        o.kind === 'RESPOND_BY' ? 'This date comes from the court order. It replaces the date the app calculated.' : 'The exact words of the order control. If anything here is different from the order, follow the order.'].filter(Boolean),
      checklist: ORDER_CHECKLIST[o.kind] || ORDER_CHECKLIST.OTHER, links: o.kind === 'HEARING' ? [{ label: 'Get ready for court', href: '#prep' }] : [] }));
  }

  for (const p of plan.filter(p => p.deadline?.dueDate && !orderedResponse).sort((a, b) => a.deadline.dueDate.localeCompare(b.deadline.dueDate))) {
    steps.push(step({ id: 'DEADLINE:' + p.route, part: 'Your deadline', kind: 'deadline', title: 'Write down your deadline', date: p.deadline.dueDate,
      lines: [`Your answer to the papers must be filed and served by this date: ${routeTitle(p)}.`, p.yearEnd || '', 'If you cannot meet it, talk to Legal Aid or the registry right away.'].filter(Boolean),
      checklist: ['Put this date in your phone calendar', 'Do the “Answer the papers” steps below first'] }));
  }
  for (const p of plan.filter(p => p.deadline && !p.deadline.dueDate)) {
    steps.push(step({ id: 'DEADLINE-CHECK:' + p.issue, part: 'Your deadline', kind: 'info', title: 'Confirm your deadline with the court',
      lines: [p.deadline.message || 'We could not calculate your deadline.'], checklist: ['Call the court registry today and ask by what date you must respond'] }));
  }
  // Everything the person was not sure about: how to check it, with a checklist.
  for (const c of unsureChecks(intake)) {
    steps.push(step({ id: 'CHECK:' + c.id, part: 'Find out what you were not sure about', kind: 'info', title: c.title, checklist: c.steps, links: [{ label: 'I found out — change this answer', href: '#start-' + c.id }, ...(c.links || [])],
      lines: ['When you know the answer, tap “I found out — change this answer”. Your path updates by itself.'] }));
  }
  for (const p of plan.filter(p => !p.route)) {
    steps.push(step({ id: 'FIND:' + p.issue, part: 'Before you start', kind: p.status === STATUS.REVIEW ? 'review' : 'info', title: `Find out more: ${p.label}`,
      lines: [p.why, p.findOut].filter(Boolean),
      links: p.status === STATUS.REVIEW ? [{ label: 'Legal Aid Alberta', href: SRC.LEGAL_AID }] : [{ label: 'Change my answers', href: '#start' }] }));
  }
  for (const p of plan.filter(p => p.route && p.route !== 'SAFETY' && p.status === STATUS.REVIEW)) {
    steps.push(step({ id: 'REVIEW:' + p.route, part: 'Before you start', kind: 'review', title: `Get legal help first: ${routeTitle(p)}`,
      lines: [p.why || 'This part usually needs a lawyer, Legal Aid or the court to look at your exact situation.'], links: [{ label: 'Legal Aid Alberta', href: SRC.LEGAL_AID }] }));
  }

  // Packages: responses with deadlines first, then new claims (no pre-court steps), then applications (pre-court steps first).
  let active = plan.filter(p => p.route && p.route !== 'SAFETY' && family(p.route) !== 'OTHER');
  // One Family Law Act Claim can ask for several orders: merge all new FLA claims into ONE filing (one Claim, one fee, one service).
  const flaItems = active.filter(p => family(p.route) === 'FLA_START' && p.package);
  if (flaItems.length > 1) {
    const seenT = new Set(); const forms = []; const ev = []; const seenE = new Set();
    for (const p of flaItems) {
      for (const f of p.package.forms) if (!seenT.has(f.title)) { seenT.add(f.title); forms.push(f); }
      for (const e of p.package.evidence || []) if (!seenE.has(e.label)) { seenE.add(e.label); ev.push(e); }
    }
    forms.sort((a, b) => (/^Affidavit of Service/.test(a.title) ? 1 : 0) - (/^Affidavit of Service/.test(b.title) ? 1 : 0));
    const SHORT = { CHILD_FLA_START: 'child support', SPOUSAL_FLA_START: 'spousal or partner support', PARENTING_FLA_START: 'a parenting order', CONTACT_FLA_START: 'a contact order',
      CHILD_VARY_RECIPIENT: 'a change to child support', CHILD_VARY_PAYOR: 'a change to child support', SPOUSAL_VARY_RECIPIENT: 'a change to spousal support', SPOUSAL_VARY_PAYOR_ORDER: 'a change to spousal support' };
    const names = [...new Set(flaItems.map(p => SHORT[p.route] || routeTitle(p)))];
    const merged = { ...flaItems[0], mergedTitle: 'One Family Law Act claim for ' + (names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0]),
      package: { ...flaItems[0].package, forms, evidence: ev } };
    active = [merged, ...active.filter(p => !flaItems.includes(p))];
  }
  const rank = p => p.deadline?.dueDate ? 0 : family(p.route) === 'KB_CLAIM' ? 1 : NEEDS_PRECOURT(family(p.route)) ? 2 : 3;
  const ordered = active.slice().sort((a, b) => rank(a) - rank(b));
  const seenEvidence = new Set();
  let precourtDone = false;
  for (const item of ordered) {
    const fam = family(item.route);
    const part = (item.deadline?.dueDate ? 'Answer the papers: ' : '') + (item.mergedTitle || routeTitle(item));
    if (NEEDS_PRECOURT(fam) && !precourtDone) { steps.push(...precourtSteps(issues, centre, safety, 'Before court: required steps')); precourtDone = true; }
    if (fam === 'ISO') {
      steps.push(step({ id: item.route + ':ISO', part, kind: 'do', title: 'Use the interjurisdictional support process', lines: ['Support from someone outside Alberta goes through Alberta’s interjurisdictional support office, not the normal filing and serving steps.'],
        links: (item.package?.forms || []).map(f => ({ label: 'Official forms', href: f.source?.url || SRC.KB_FORMS })).slice(0, 1) }));
      continue;
    }
    steps.push(...packageSteps(item, part, centre, seenEvidence));
  }

  if (active.length && !orders.some(o => o.kind === 'HEARING')) steps.push(step({ id: 'HEARING', part: 'Court', kind: 'do', title: 'Get ready for your court date', links: [{ label: 'Get ready for court', href: '#prep' }],
    checklist: ['Add your court date in “My case”', 'Bring all your stamped forms and filed proofs of service', 'Bring your documents, in order', 'Write a short list of what you are asking the judge for'] }));
  return steps;
}

export function currentStepIndex(steps, done = {}) {
  const i = steps.findIndex(s => !done[s.id]);
  return i === -1 ? steps.length : i;
}
