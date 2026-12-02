import { getFamilyCourtFee } from './courtFees.js';
import { calculateFamilyDeadline } from './familyDeadlineAssistant.js';

export const COURT_APPLICATION_PACKAGES_VERIFIED_AT='2026-09-14';
export const COURT_APPLICATION_PACKAGE_SOURCES=Object.freeze({
  CHILD_SUPPORT:Object.freeze({label:'Government of Alberta — Apply for child support',url:'https://www.alberta.ca/apply-child-support'}),
  CHILD_CHANGE:Object.freeze({label:'Government of Alberta — Change a court order for child support',url:'https://www.alberta.ca/change-court-order-child-support'}),
  SPOUSAL_SUPPORT:Object.freeze({label:'Government of Alberta — Apply for spousal or partner support',url:'https://www.alberta.ca/apply-spousal-partner-support'}),
  SPOUSAL_CHANGE:Object.freeze({label:'Government of Alberta — Change spousal or partner support',url:'https://www.alberta.ca/change-spousal-partner-support'}),
  FILE_CLAIM:Object.freeze({label:'Government of Alberta — File an application or claim in court',url:'https://www.alberta.ca/file-application-claim-in-court'}),
  RESPOND_FLA:Object.freeze({label:'Government of Alberta — Respond to a Family Law Act Application',url:'https://www.alberta.ca/respond-family-law-act-application'}),
  PARENTING:Object.freeze({label:'Government of Alberta — Apply for a Parenting Order',url:'https://www.alberta.ca/apply-parenting-order'}),
  CONTACT:Object.freeze({label:'Government of Alberta — Apply for a Contact Order',url:'https://www.alberta.ca/apply-contact-order'}),
  ISO:Object.freeze({label:'Government of Alberta — Interjurisdictional support forms',url:'https://www.alberta.ca/interjurisdictional-support-order-forms'}),
  KB_FORMS:Object.freeze({label:'Court of King’s Bench of Alberta — Family Law Forms',url:'https://www.albertacourts.ca/kb/areas-of-law/family/family-law-forms'}),
  KB_PRECOURT:Object.freeze({label:'Court of King’s Bench — 2026 Family Pre-Court Mandatory Requirements',url:'https://www.albertacourts.ca/docs/default-source/qb/npp/family-pre-court-mandatory-requirements-2026-revised.pdf'}),
  FAMILY_JUSTICE_STRATEGY:Object.freeze({label:'Government of Alberta — Family Justice Strategy',url:'https://www.alberta.ca/family-justice-strategy'}),
  FAMILY_KITS:Object.freeze({label:'Government of Alberta — Family law kits',url:'https://www.alberta.ca/family-law-kits'})
});

const form=(title,sourceKey,note='')=>Object.freeze({title,sourceKey,note});
const step=(key,title,detail,kind='ACTION')=>Object.freeze({key,title,detail,kind});
const evidence=(label,required=true)=>Object.freeze({label,required});

const COMMON_STEPS=Object.freeze([
  step('PREPARE','Prepare and review the forms','Fill the current official forms, review every answer and attach the documents the form or route requires.'),
  step('SIGN','Sign / swear only where required','Follow the signature, oath or affirmation block on the official form. Do not treat a saved draft as signed or sworn.'),
  step('FILE','File with the correct Court Registry','Use the Court and location for the actual case. Keep the Court-stamped / accepted copy.'),
  step('COPIES','Prepare the required copies','Keep a filed copy for yourself and enough copies for everyone who must receive the documents.'),
  step('SERVE','Give the required documents to the other person','Use only a service method allowed for this route. Do not mark this complete until service actually happened.'),
  step('PROOF','Complete and file proof of service if required','The person who served the documents completes the proof-of-service form and swears / affirms it when the official process requires that.'),
  step('HEARING','Prepare for the Court date','Organize filed documents, evidence, proof of service, the Court date and your short hearing notes. Bring what the Court requires.')
]);

const ISO_STEPS=Object.freeze([
  step('PREPARE','Prepare the interjurisdictional support package','Use the exact forms required for the other jurisdiction and the kind of support request.'),
  step('SIGN','Sign / swear only where the ISO form requires it','Follow each form’s signature, oath or notarization instructions. A saved draft is not sworn or notarized.'),
  step('SUBMIT','Submit through the Alberta interjurisdictional support process','Use the current Alberta ISO submission process. Do not personally substitute the ordinary Alberta filing/service route.'),
  step('TRANSMISSION','Let the ISO process handle transmission / service','The designated authorities control transmission and service to the other jurisdiction.'),
  step('RESPOND','Respond to requests for missing information','Keep copies and answer any request from the ISO authority or Court for additional information.'),
  step('HEARING','Prepare for any hearing or further Court step','Organize the submitted forms, evidence, notices and any directions you receive.')
]);

const SUPPORT_FINANCIAL=Object.freeze([
  evidence('Complete tax returns for the past 3 years'),
  evidence('Notices of Assessment for the past 3 years'),
  evidence('Pay stubs or other current-year proof of income')
]);

const CHILD_EVIDENCE=Object.freeze([...SUPPORT_FINANCIAL,evidence('Receipts / records for special or extra child expenses, if you are claiming them',false)]);
const CHILD_CHANGE_RECIPIENT_EVIDENCE=Object.freeze([evidence('Copy of the current child-support order'),evidence('Notices of Assessment for the past 3 years'),evidence('Pay stubs or other current-year proof of income'),evidence('Receipts / records for special or extra child expenses, if relevant',false)]);
const CHILD_CHANGE_PAYOR_EVIDENCE=Object.freeze([evidence('Copy of the current child-support order'),evidence('Complete tax returns for the past 3 years'),evidence('Notices of Assessment for the past 3 years, plus any other years relevant to unpaid support if arrears are being addressed',false),evidence('Pay stubs or other current-year proof of income'),evidence('Debtor’s Statement of Account and income history if asking to reduce / cancel arrears',false),evidence('List of assets and debts if asking to reduce / cancel arrears',false)]);
const SPOUSAL_EVIDENCE=Object.freeze([...SUPPORT_FINANCIAL,evidence('Monthly-expense information and receipts where available'),evidence('List of assets and debts')]);
const PROPERTY_EVIDENCE=Object.freeze([
  evidence('Current statements / documents showing the property and debt values'),
  evidence('Documents showing ownership / account names'),
  evidence('Source records for property owned before the relationship, gifts or inheritances where relied on',false),
  evidence('Documents showing what happened to source money if it was sold, moved or replaced',false),
  evidence('Current financial disclosure required by the applicable Court process',false)
]);

function route(key,label,group,court,feeKey,forms,evidenceList,extra={}){
  return Object.freeze({key,label,group,court,feeKey,forms:Object.freeze(forms),evidence:Object.freeze(evidenceList),steps:COMMON_STEPS,...extra});
}

export const COURT_APPLICATION_ROUTES=Object.freeze({
  CHILD_FLA_START:route('CHILD_FLA_START','Start child support — no active divorce case','Child Support','Alberta family court route','FLA_CLAIM',[
    form('Claim — Family Law Act','CHILD_SUPPORT'),form('Statement — Child Support','CHILD_SUPPORT'),form('Affidavit of Service — Applicant','FILE_CLAIM','Completed after service by the person who served the documents.')
  ],CHILD_EVIDENCE,{sourceKeys:['CHILD_SUPPORT','FILE_CLAIM','FAMILY_JUSTICE_STRATEGY'],deadlineType:null,preCourt:'CHECK_IF_APPLICABLE',serviceProof:'Affidavit of Service — Applicant'}),
  CHILD_DIVORCE_ACTIVE:route('CHILD_DIVORCE_ACTIVE','Ask for child support in an active Alberta divorce case','Child Support','Court of King’s Bench','APPLICATION_EXISTING',[
    form('Application for Child Support','CHILD_SUPPORT'),form('Disclosure Statement','CHILD_SUPPORT')
  ],CHILD_EVIDENCE,{sourceKeys:['CHILD_SUPPORT','KB_PRECOURT'],deadlineType:null,preCourt:'CHECK_KB_APPLICATION_REQUIREMENTS',serviceProof:'Use the service / proof process required by the current King’s Bench application route.'}),
  CHILD_DIVORCE_CHANGE:route('CHILD_DIVORCE_CHANGE','Change child support in an existing Alberta divorce file','Child Support','Court of King’s Bench','APPLICATION_EXISTING',[
    form('Application to Change Child Support and Arrears','CHILD_CHANGE'),form('Disclosure Statement','CHILD_CHANGE')
  ],CHILD_CHANGE_PAYOR_EVIDENCE,{sourceKeys:['CHILD_CHANGE','KB_PRECOURT','FAMILY_JUSTICE_STRATEGY'],deadlineType:null,preCourt:'CHECK_KB_APPLICATION_REQUIREMENTS',serviceProof:'Use the service / proof process required by the current King’s Bench change application.'}),
  CHILD_DIVORCE_ARREARS:route('CHILD_DIVORCE_ARREARS','Ask to reduce or cancel child-support arrears in an existing Alberta divorce file','Child Support','Court of King’s Bench','APPLICATION_EXISTING',[
    form('Application to Reduce or Cancel Arrears','CHILD_CHANGE'),form('Disclosure Statement','CHILD_CHANGE')
  ],CHILD_CHANGE_PAYOR_EVIDENCE,{sourceKeys:['CHILD_CHANGE','KB_PRECOURT','FAMILY_JUSTICE_STRATEGY'],deadlineType:null,preCourt:'CHECK_KB_APPLICATION_REQUIREMENTS',serviceProof:'Use the service / proof process required by the current King’s Bench arrears application.'}),

  CHILD_VARY_RECIPIENT:route('CHILD_VARY_RECIPIENT','Ask to increase / change child support — person receiving support','Child Support','Alberta family court route','FLA_CLAIM',[
    form('Claim — Family Law Act','CHILD_CHANGE'),form('Affidavit of Service — Applicant','CHILD_CHANGE'),form('Recipient’s Statement — Vary Child Support','CHILD_CHANGE')
  ],CHILD_CHANGE_RECIPIENT_EVIDENCE,{sourceKeys:['CHILD_CHANGE','FILE_CLAIM','FAMILY_JUSTICE_STRATEGY'],deadlineType:null,preCourt:'CHECK_IF_APPLICABLE',serviceProof:'Affidavit of Service — Applicant'}),
  CHILD_VARY_PAYOR:route('CHILD_VARY_PAYOR','Ask to reduce / change child support — person paying support','Child Support','Alberta family court route','FLA_CLAIM',[
    form('Claim — Family Law Act','CHILD_CHANGE'),form('Affidavit of Service — Applicant','CHILD_CHANGE'),form('Payor’s Statement — Vary Child Support','CHILD_CHANGE')
  ],CHILD_CHANGE_PAYOR_EVIDENCE,{sourceKeys:['CHILD_CHANGE','FILE_CLAIM','FAMILY_JUSTICE_STRATEGY'],deadlineType:null,preCourt:'CHECK_IF_APPLICABLE',serviceProof:'Affidavit of Service — Applicant'}),
  CHILD_ISO:route('CHILD_ISO','Child support when the other parent lives outside Alberta','Child Support','Interjurisdictional route',null,[
    form('Interjurisdictional Support Order application — exact forms depend on the jurisdiction and request','ISO')
  ],CHILD_EVIDENCE,{sourceKeys:['ISO'],deadlineType:null,preCourt:'INTERJURISDICTIONAL',steps:ISO_STEPS,serviceProof:'The ISO process controls transmission / service. Do not substitute the ordinary Alberta service route.'}),

  SPOUSAL_FLA_START:route('SPOUSAL_FLA_START','Start spousal / partner support — no active divorce case','Spousal / Partner Support','Alberta family court route','FLA_CLAIM',[
    form('Claim — Family Law Act','SPOUSAL_SUPPORT'),form('Statement — Spousal / Partner Support','SPOUSAL_SUPPORT'),form('Affidavit of Service — Applicant','SPOUSAL_SUPPORT')
  ],SPOUSAL_EVIDENCE,{sourceKeys:['SPOUSAL_SUPPORT','FILE_CLAIM','FAMILY_JUSTICE_STRATEGY'],deadlineType:null,preCourt:'CHECK_IF_APPLICABLE',serviceProof:'Affidavit of Service — Applicant'}),
  SPOUSAL_DIVORCE_ACTIVE:route('SPOUSAL_DIVORCE_ACTIVE','Ask for spousal support in an active Alberta divorce case','Spousal / Partner Support','Court of King’s Bench','APPLICATION_EXISTING',[
    form('Application for Spousal Support','SPOUSAL_SUPPORT')
  ],SPOUSAL_EVIDENCE,{sourceKeys:['SPOUSAL_SUPPORT','KB_PRECOURT'],deadlineType:null,preCourt:'CHECK_KB_APPLICATION_REQUIREMENTS',serviceProof:'Use the proof-of-service form required by the current King’s Bench application package.'}),
  SPOUSAL_VARY_RECIPIENT:route('SPOUSAL_VARY_RECIPIENT','Ask to increase / change spousal support — person receiving support','Spousal / Partner Support','Alberta family court route','FLA_CLAIM',[
    form('Claim — Family Law Act','SPOUSAL_CHANGE'),form('Affidavit of Service — Applicant','SPOUSAL_CHANGE'),form('Recipient’s Statement — Vary Spousal / Partner Support','SPOUSAL_CHANGE')
  ],SPOUSAL_EVIDENCE,{sourceKeys:['SPOUSAL_CHANGE','FILE_CLAIM','FAMILY_JUSTICE_STRATEGY'],deadlineType:null,preCourt:'CHECK_IF_APPLICABLE',serviceProof:'Affidavit of Service — Applicant'}),
  SPOUSAL_VARY_PAYOR_ORDER:route('SPOUSAL_VARY_PAYOR_ORDER','Ask to reduce / change a spousal-support Court order — person paying support','Spousal / Partner Support','Alberta family court route','FLA_CLAIM',[
    form('Claim — Family Law Act','SPOUSAL_CHANGE'),form('Affidavit of Service — Applicant','SPOUSAL_CHANGE'),form('Payor’s Statement — Vary Spousal / Partner Support','SPOUSAL_CHANGE')
  ],SPOUSAL_EVIDENCE,{sourceKeys:['SPOUSAL_CHANGE','FILE_CLAIM','FAMILY_JUSTICE_STRATEGY'],deadlineType:null,preCourt:'CHECK_IF_APPLICABLE',serviceProof:'Affidavit of Service — Applicant'}),
  SPOUSAL_DIVORCE_CHANGE:route('SPOUSAL_DIVORCE_CHANGE','Change spousal support in an existing divorce file','Spousal / Partner Support','Court of King’s Bench','APPLICATION_EXISTING',[
    form('Application to Change Spousal Support','SPOUSAL_CHANGE')
  ],SPOUSAL_EVIDENCE,{sourceKeys:['SPOUSAL_CHANGE','FAMILY_KITS','KB_PRECOURT'],deadlineType:null,preCourt:'CHECK_KB_APPLICATION_REQUIREMENTS',serviceProof:'Use the proof-of-service form required by the current King’s Bench kit.'}),

  SPOUSAL_DIVORCE_ARREARS:route('SPOUSAL_DIVORCE_ARREARS','Ask to reduce or cancel spousal-support arrears in an existing Alberta divorce file','Spousal / Partner Support','Court of King’s Bench','APPLICATION_EXISTING',[
    form('Application to Reduce or Cancel Arrears','SPOUSAL_CHANGE')
  ],SPOUSAL_EVIDENCE,{sourceKeys:['SPOUSAL_CHANGE','KB_PRECOURT','FAMILY_JUSTICE_STRATEGY'],deadlineType:null,preCourt:'CHECK_KB_APPLICATION_REQUIREMENTS',serviceProof:'Use the service / proof process required by the current King’s Bench arrears application.'}),

  PROPERTY_START:route('PROPERTY_START','Start a family-property division claim','Property & Debts','Court of King’s Bench','PROPERTY_CLAIM',[
    form('FL-02 — Statement of Claim for Division of Family Property','KB_FORMS')
  ],PROPERTY_EVIDENCE,{sourceKeys:['KB_FORMS','KB_PRECOURT'],deadlineType:null,preCourt:'CLAIM_FILING_EXEMPT_FROM_2026_PRECOURT',serviceProof:'Proof of service must match the Rules / current Court process for the filed claim.'}),
  PROPERTY_DIVORCE_START:route('PROPERTY_DIVORCE_START','Start divorce and family-property division together','Property & Debts','Court of King’s Bench','DIVORCE_PROPERTY',[
    form('FL-03 — Statement of Claim for Divorce and Division of Family Property','KB_FORMS')
  ],PROPERTY_EVIDENCE,{sourceKeys:['KB_FORMS','KB_PRECOURT'],deadlineType:null,preCourt:'CLAIM_FILING_EXEMPT_FROM_2026_PRECOURT',serviceProof:'Proof of service must match the Rules / current Court process for the filed claim.'}),
  PROPERTY_DEFEND:route('PROPERTY_DEFEND','Respond to a divorce / family-property Statement of Claim','Property & Debts','Court of King’s Bench','DEFENCE',[
    form('FL-04 — Statement of Defence','KB_FORMS')
  ],PROPERTY_EVIDENCE,{sourceKeys:['KB_FORMS'],deadlineType:'ACTION_RESPONSE',preCourt:'RESPONSE_ROUTE',serviceProof:'Use the current filed-response service process. The app does not invent the method.'}),
  PROPERTY_DEFENCE_COUNTERCLAIM:route('PROPERTY_DEFENCE_COUNTERCLAIM','Respond and make your own family-property claim at the same time','Property & Debts','Court of King’s Bench','DEFENCE_COUNTERCLAIM',[
    form('FL-04 — Statement of Defence','KB_FORMS'),form('FL-06 — Counterclaim for Division of Family Property','KB_FORMS'),form('FL-07 — Counterclaim for Divorce and Division of Family Property, if divorce is also claimed','KB_FORMS','Use the counterclaim form that matches what you are actually asking for.')
  ],PROPERTY_EVIDENCE,{sourceKeys:['KB_FORMS'],deadlineType:'ACTION_RESPONSE',preCourt:'RESPONSE_ROUTE',serviceProof:'Service / delivery must match the current defence/counterclaim process.'}),
  PROPERTY_COUNTERCLAIM_ONLY:route('PROPERTY_COUNTERCLAIM_ONLY','My defence is already dealt with — file the counterclaim only','Property & Debts','Court of King’s Bench','COUNTERCLAIM_ONLY',[
    form('FL-06 — Counterclaim for Division of Family Property','KB_FORMS'),form('FL-07 — Counterclaim for Divorce and Division of Family Property, if divorce is also claimed','KB_FORMS','Use this cost route only if the separate defence filing fee is not also being paid now.')
  ],PROPERTY_EVIDENCE,{sourceKeys:['KB_FORMS'],deadlineType:null,preCourt:'CHECK_KB_APPLICATION_REQUIREMENTS',serviceProof:'Service / delivery must match the current counterclaim process.'}),

  FLA_RESPONSE:route('FLA_RESPONSE','Respond to a Family Law Act claim','Court response','Same Alberta court where the claim was filed','FLA_RESPONSE',[
    form('Response — Family Law Act','RESPOND_FLA'),form('Affidavit of Personal Service / proof of service if required for what you serve','RESPOND_FLA')
  ],Object.freeze([evidence('The Claim — Family Law Act you received'),evidence('Any issue-specific statement / financial disclosure required for the orders you are asking for',false)]),{sourceKeys:['RESPOND_FLA','FAMILY_JUSTICE_STRATEGY'],deadlineType:'FLA_CLAIM_RESPONSE',preCourt:'RESPONSE_ROUTE',serviceProof:'Current Alberta guidance says the Response is filed in the same Court and a proof-of-service form is used for service.'}),
  PARENTING_FLA_START:route('PARENTING_FLA_START','Start a Parenting Order application','Parenting','Alberta family court route','FLA_CLAIM',[
    form('Claim — Family Law Act','PARENTING'),form('Statement — Parenting or Statement — Parenting (Sole Guardian), depending on what you are asking for','PARENTING'),form('Affidavit of Service — Applicant','PARENTING')
  ],Object.freeze([evidence('Existing parenting / guardianship orders or agreements, if any',false),evidence('Documents you rely on for the parenting request',false)]),{sourceKeys:['PARENTING','FILE_CLAIM','FAMILY_JUSTICE_STRATEGY'],deadlineType:null,preCourt:'CHECK_IF_APPLICABLE',serviceProof:'Affidavit of Service — Applicant'}),
  CONTACT_FLA_START:route('CONTACT_FLA_START','Start a Contact Order application','Contact','Alberta family court route','FLA_CLAIM',[
    form('Claim — Family Law Act','CONTACT'),form('Statement — Contact','CONTACT'),form('Affidavit of Service — Applicant','CONTACT')
  ],Object.freeze([evidence('Existing parenting / contact orders or agreements, if any',false),evidence('Documents you rely on for the contact request',false)]),{sourceKeys:['CONTACT','FILE_CLAIM','FAMILY_JUSTICE_STRATEGY'],deadlineType:null,preCourt:'CHECK_IF_APPLICABLE',serviceProof:'Affidavit of Service — Applicant'})
});

export function listCourtApplicationRoutes(){return Object.values(COURT_APPLICATION_ROUTES).map(r=>structuredClone(r));}

function preCourtSummary(code,ctx={}){
  const centre=String(ctx.judicialCentre||'').trim().toLowerCase();
  const designated=['calgary','edmonton','red deer','grande prairie'].some(x=>centre===x);
  if(code==='CLAIM_FILING_EXEMPT_FROM_2026_PRECOURT')return {status:'EXEMPT_FOR_FILING_STEP',title:'This claim-filing step is listed as an exception to the 2026 King’s Bench pre-court requirements',items:[],note:'Later applications for relief can still engage pre-court requirements. Re-check before the next Court step.'};
  if(code==='INTERJURISDICTIONAL')return {status:'PROCESS_SPECIFIC',title:'The interjurisdictional process controls',items:[],note:'Do not substitute ordinary Alberta pre-court / service steps for the ISO process.'};
  if(code==='RESPONSE_ROUTE')return {status:'REVIEW',title:'Response route — check only the requirements that apply to the relief you seek',items:[],note:'The app will not delay a response deadline while checking optional or later steps.'};
  if(!designated)return {status:'CHECK_IF_APPLICABLE',title:'Check whether any pre-court requirements apply in your location / Court route',items:[],note:'The 2026 King’s Bench mandatory-requirements notice specifically applies in Calgary, Edmonton, Red Deer and Grande Prairie; other routes may have different requirements.'};
  const items=[];
  if(ctx.childUnder18)items.push('Parenting After Separation course, if applicable');
  if(ctx.selfRepresented&&ctx.dependentChildren)items.push('Meeting with a Family Court Counsellor, if applicable');
  items.push('Financial disclosure where required');
  items.push('Alternative Dispute Resolution if issues are disputed, unless an exception / waiver / deferral applies');
  return {status:'CHECK_REQUIRED',title:'Pre-court requirements may apply before seeking relief',items,note:'Use the current Court rules / notice and any waiver or urgency process. Do not confuse this with the filing-fee waiver.'};
}

function sourceList(routeInfo){return routeInfo.sourceKeys.map(k=>COURT_APPLICATION_PACKAGE_SOURCES[k]).filter(Boolean).map(x=>({...x}));}
function deadlineFor(routeInfo,input={}){
  if(!routeInfo.deadlineType)return {ok:false,status:'NO_AUTOMATIC_DEADLINE',title:'No automatic deadline calculated from this package',message:'If a Court document, service event, order or hearing creates a deadline, use the Deadlines tool with the actual trigger.'};
  return calculateFamilyDeadline({type:routeInfo.deadlineType,serviceDate:input.serviceDate,serviceLocation:input.serviceLocation,courtDate:input.courtDate});
}

export function buildCourtApplicationPackage({routeKey='',caseContext={},deadlineInput={},feeWaiverPackage=null,linkedFacts=[],linkedEvidence=[]}={}){
  const r=COURT_APPLICATION_ROUTES[routeKey];
  if(!r)return Object.freeze({ok:false,status:'NEEDS_MORE_INFORMATION',title:'Choose what you are trying to do',message:'The app will not guess the Court route or forms.',verifiedAt:COURT_APPLICATION_PACKAGES_VERIFIED_AT});
  const fee=r.feeKey?getFamilyCourtFee(r.feeKey):{ok:false,status:'NEEDS_MORE_INFORMATION',message:'The exact filing fee is not mapped for this route yet.'};
  const deadline=deadlineFor(r,deadlineInput);
  const waiverMatches=!!(feeWaiverPackage?.ok&&r.feeKey&&feeWaiverPackage.feeKey===r.feeKey);
  const preCourt=preCourtSummary(r.preCourt,caseContext);
  const missing=[];
  if(!caseContext.judicialCentre&&r.court!=='Interjurisdictional route')missing.push('Court location / judicial centre');
  if(r.deadlineType&&(!deadlineInput.serviceDate||!deadlineInput.serviceLocation))missing.push('Date and place where the claim / Statement of Claim was served, if you want the response deadline calculated');
  const steps=r.steps.map(x=>({...x,status:'OPEN'}));
  return Object.freeze({
    ok:true,status:missing.length?'NEEDS_MORE_INFORMATION':'READY_FOR_REVIEW',routeKey:r.key,title:r.label,group:r.group,court:r.court,
    forms:r.forms.map(x=>({...x,source:COURT_APPLICATION_PACKAGE_SOURCES[x.sourceKey]||null})),evidence:r.evidence.map(x=>({...x})),
    linkedFacts:Object.freeze((linkedFacts||[]).map(String)),linkedEvidence:Object.freeze((linkedEvidence||[]).map(String)),
    fee:Object.freeze(structuredClone(fee)),feeWaiver:Object.freeze({included:waiverMatches,packageId:waiverMatches?(feeWaiverPackage.id||null):null,status:waiverMatches?'COMPANION_PACKAGE_READY':(fee.ok&&fee.fee>0?'CHECK_IF_NEEDED':'NOT_NEEDED_OR_UNMAPPED')}),
    deadline:Object.freeze(structuredClone(deadline)),preCourt:Object.freeze(structuredClone(preCourt)),serviceProof:r.serviceProof,
    steps:Object.freeze(steps.map(Object.freeze)),missing:Object.freeze(missing),sources:Object.freeze(sourceList(r).map(Object.freeze)),
    verifiedAt:COURT_APPLICATION_PACKAGES_VERIFIED_AT,notFiled:true,notServed:true,notSworn:true,notAccepted:true,notCourtOrder:true
  });
}

export function suggestCourtApplicationRoute(state={}){
  const child=[...(state.childSupportCourtPrep||[])].reverse()[0];
  if(child){if(child.route==='FLA_NEW')return 'CHILD_FLA_START';if(child.route==='DIVORCE_ACTIVE')return 'CHILD_DIVORCE_ACTIVE';if(child.route==='ISO')return 'CHILD_ISO';}
  const sp=[...(state.spousalSupportCourtPrep||[])].reverse()[0];
  if(sp?.routeInfo?.forms){const s=sp.routeInfo.forms.join(' | ').toLowerCase();if(s.includes('claim — family law act')&&s.includes('recipient'))return 'SPOUSAL_VARY_RECIPIENT';if(s.includes('claim — family law act')&&s.includes('payor'))return 'SPOUSAL_VARY_PAYOR_ORDER';if(s.includes('claim — family law act'))return 'SPOUSAL_FLA_START';if(s.includes('application to change spousal support'))return 'SPOUSAL_DIVORCE_CHANGE';if(s.includes('application for spousal support'))return 'SPOUSAL_DIVORCE_ACTIVE';}
  const prop=[...(state.propertyCourtPrep||[])].reverse()[0];
  if(prop?.courtPath?.forms){const s=prop.courtPath.forms.join(' | ').toLowerCase();if(s.includes('fl-03'))return 'PROPERTY_DIVORCE_START';if(s.includes('fl-02'))return 'PROPERTY_START';if(s.includes('fl-04')&&(s.includes('fl-06')||s.includes('fl-07')))return 'PROPERTY_DEFENCE_COUNTERCLAIM';if(s.includes('fl-04'))return 'PROPERTY_DEFEND';if(s.includes('fl-06')||s.includes('fl-07'))return 'PROPERTY_COUNTERCLAIM_ONLY';}
  return '';
}
