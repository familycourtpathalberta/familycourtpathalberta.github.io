import { activeQuestions } from './flow.js';
// "How to check" help for every "I am not sure" answer. All facts from official sources checked 2026-12-02:
// eservices.alberta.ca (King's Bench Civil Search, Court of Justice search scope), albertacourts.ca/kb/contact (CJS numbers),
// alberta.ca/mep-contact (MEP Info Line), alberta.ca/wills-in-alberta + dividing-property-between-unmarried-partners (AIP definition),
// alberta.ca/file-application-claim-in-court (finding the other person), alberta.ca/apply-child-support (where to file).
const KB_SEARCH = 'https://eservices.alberta.ca/court-of-kb-civil-search-request.html';
const KB_CONTACT = 'https://albertacourts.ca/kb/contact';
const MEP = 'https://www.alberta.ca/mep-contact';
const AIP = 'https://www.alberta.ca/dividing-property-between-unmarried-partners';
const CPLEA_STATUS = 'https://family.cplea.ca/article/what-is-your-marital-status/';
const FILE_CLAIM = 'https://www.alberta.ca/file-application-claim-in-court';
const CJS_PHONE = '1-855-738-4747';

const CASE_SEARCH = [
  'Look at any court papers you have. A court case has a court file number and the name of the court on the first page.',
  `King’s Bench (divorce and family files): search by name online with the “Court of King’s Bench Civil Search” on Alberta eServices. You need an Alberta.ca account. It costs $25 to search cases started by a person and $25 to search cases against a person.`,
  `Court of Justice family files are not in that online search. Call Court and Justice Services: ${CJS_PHONE} (Edmonton King’s Bench 780-422-2492, Calgary King’s Bench 403-297-7538).`
];

export const HOW_TO_CHECK = {
  relationship: {
    title: 'Check your relationship type',
    steps: [
      'Married: you had a marriage ceremony that was registered (you can get a marriage certificate).',
      'Adult interdependent partners (Alberta’s word for “common law”): you lived together in a relationship of interdependence for at least 3 years in a row — or for less time with “some permanence” if you have a child together — or you signed an adult interdependent partner agreement.',
      'If none of these fit, choose “We have a child together but never lived together” or “Something else”.'
    ],
    links: [{ label: 'Alberta: adult interdependent partners', href: AIP }, { label: 'CPLEA: what is your marital status', href: CPLEA_STATUS }]
  },
  served: {
    title: 'Check if you were served court papers',
    steps: [
      'Filed court papers show the name of the court (Court of King’s Bench or Alberta Court of Justice), a court file number, and the clerk’s stamp.',
      'Look for words like “Statement of Claim”, “Claim — Family Law Act”, “Application” or “Notice of Hearing” on the first page.',
      `If you are still not sure, call Court and Justice Services: ${CJS_PHONE}. Write down the date you got the papers — deadlines count from that day.`
    ],
    links: [{ label: 'Court contacts', href: KB_CONTACT }]
  },
  papers: {
    title: 'Find out what kind of papers you have',
    steps: [
      'Read the title at the top of the first page and write it down exactly.',
      'Write down the court file number and the date you got the papers.',
      `Call Court and Justice Services (${CJS_PHONE}) and ask what the document is and when you must respond. Some answers are due in 14 or 20 days.`
    ],
    links: [{ label: 'Court contacts', href: KB_CONTACT }]
  },
  caseOpen: { title: 'Check if there is already a court case', steps: CASE_SEARCH, links: [{ label: 'King’s Bench Civil Search (eServices)', href: KB_SEARCH }, { label: 'Court contacts', href: KB_CONTACT }] },
  order_CHILD_SUPPORT: {
    title: 'Check if there is a child support order',
    steps: [
      'Look for a court document titled “Order” or “Judgment” about child support.',
      'If support is paid through the Maintenance Enforcement Program (MEP), call the MEP Info Line: 780-422-5555 (toll-free in Alberta: dial 310-0000 first), or log in to MEP Accounts Online.',
      ...CASE_SEARCH.slice(1)
    ],
    links: [{ label: 'Contact MEP', href: MEP }, { label: 'King’s Bench Civil Search', href: KB_SEARCH }]
  },
  order_SPOUSAL: {
    title: 'Check if there is a spousal or partner support order',
    steps: [
      'Look for a court document titled “Order” or “Judgment” about spousal or partner support.',
      'If support is paid through the Maintenance Enforcement Program (MEP), call the MEP Info Line: 780-422-5555 (toll-free in Alberta: dial 310-0000 first), or log in to MEP Accounts Online.',
      ...CASE_SEARCH.slice(1)
    ],
    links: [{ label: 'Contact MEP', href: MEP }, { label: 'King’s Bench Civil Search', href: KB_SEARCH }]
  },
  otherInAlberta: {
    title: 'Find out where the other person lives',
    steps: [
      'Write down their last address, workplace, and family or friends who may know where they are.',
      'Alberta suggests asking family, friends, former employers, sport or hobby groups, or checking Canada 411.',
      'If you cannot find them, the court can allow other ways to give them the papers (for example registered mail), or an order for substitutional service.'
    ],
    links: [{ label: 'Alberta: serving the other person', href: FILE_CLAIM }]
  },
  judicialCentre: {
    title: 'Choose your court location',
    steps: [
      'If you already have a court file, use the location written on those papers.',
      'If you have never been to court with the other person and no case was started, Alberta says you can file at any court in Alberta — choose the closest one.'
    ],
    links: [{ label: 'Court contacts', href: KB_CONTACT }]
  }
};

// Only questions that still apply: an old “not sure” answer to a question that no longer applies is ignored.
export const unsureChecks = intake => {
  const live = new Set(activeQuestions(intake).map(q => q.id));
  return Object.entries(intake.facts || {}).concat([['relationship', intake.relationship], ['judicialCentre', intake.judicialCentre]])
    .filter(([k, v]) => v === 'UNSURE' && HOW_TO_CHECK[k] && live.has(k)).map(([k]) => ({ id: k, ...HOW_TO_CHECK[k] }));
};
