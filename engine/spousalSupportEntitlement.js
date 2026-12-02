export const SPOUSAL_SUPPORT_STATUS = Object.freeze({
  STRAIGHTFORWARD: 'LOOKS_STRAIGHTFORWARD',
  MORE_INFO: 'NEEDS_MORE_INFORMATION',
  JUDGE_REVIEW: 'MAY_NEED_JUDGE_OR_LEGAL_REVIEW'
});

function yn(v){return ['yes','no','unknown','not_sure','disputed'].includes(v)?v:'unknown'}

export function resolveSpousalSupportLaw(input={}){
  const relationship=input.relationshipType||'UNKNOWN';
  const divorce=input.divorceStatus||'UNKNOWN';
  const aipBasis=input.aipBasis||'UNKNOWN';
  if(relationship==='MARRIED'){
    if(divorce==='ACTIVE'||divorce==='DIVORCED')return{ok:true,law:'DIVORCE_ACT',label:'Federal Divorce Act',reason:'The parties are married and a divorce case is active or the parties are already divorced.'};
    if(divorce==='NONE')return{ok:true,law:'ALBERTA_FLA',label:'Alberta Family Law Act',reason:'The parties are married but no divorce action has been started.'};
    return{ok:false,law:'UNKNOWN',label:'Law not confirmed',reason:'We need to know whether a divorce action has been started.'};
  }
  if(relationship==='ADULT_INTERDEPENDENT'){
    if(['THREE_YEARS','CHILD','AGREEMENT'].includes(aipBasis))return{ok:true,law:'ALBERTA_FLA',label:'Alberta Family Law Act',reason:'The relationship information entered fits one of the common Adult Interdependent Partner routes used for Alberta partner-support claims.'};
    if(aipBasis==='NO')return{ok:false,law:'ALBERTA_FLA_REVIEW',label:'Alberta Family Law Act — relationship status needs review',reason:'The relationship information entered does not identify a qualifying Adult Interdependent Partner basis.'};
    return{ok:false,law:'ALBERTA_FLA_REVIEW',label:'Alberta Family Law Act — relationship status needs review',reason:'We need more information to confirm whether the relationship meets the Adult Interdependent Partner definition.'};
  }
  return{ok:false,law:'UNKNOWN',label:'Law not confirmed',reason:'We need to confirm whether the parties are married or may be Adult Interdependent Partners.'};
}

export function assessSpousalSupportEntitlement(input={}){
  const law=resolveSpousalSupportLaw(input);
  const yearsTogether=Math.max(0,Number(input.yearsTogether)||0);
  const facts={
    careerImpact:yn(input.careerImpact),
    caregivingImpact:yn(input.caregivingImpact),
    supportedOtherCareer:yn(input.supportedOtherCareer),
    financialNeed:yn(input.financialNeed),
    standardDrop:yn(input.standardDrop),
    economicInterdependence:yn(input.economicInterdependence),
    supportAgreement:yn(input.supportAgreement),
    entitlementStatus:yn(input.entitlementStatus)
  };
  const compensatory=[];
  if(facts.careerImpact==='yes')compensatory.push('One person says the relationship affected their work, career or earning ability.');
  if(facts.caregivingImpact==='yes')compensatory.push('One person took on significant child-care or family responsibilities that may have affected finances or earning ability.');
  if(facts.supportedOtherCareer==='yes')compensatory.push('One person says they helped the other person build a career, business or earning capacity.');
  const nonComp=[];
  if(facts.financialNeed==='yes')nonComp.push('The person asking for support reports financial need after separation.');
  if(facts.standardDrop==='yes')nonComp.push('The person asking for support reports a significant decline from the relationship standard of living.');
  if(facts.economicInterdependence==='yes')nonComp.push('The relationship involved meaningful financial dependence or interdependence.');
  const contractual=[];
  if(facts.supportAgreement==='yes')contractual.push('There is an agreement, order or arrangement dealing with spousal/partner support.');

  const unknowns=[];
  if(!law.ok)unknowns.push(law.reason);
  if(yearsTogether<=0)unknowns.push('How long the parties lived together is missing.');
  for(const [key,label] of [
    ['careerImpact','career or earning impact'],['caregivingImpact','child-care/family-role impact'],['financialNeed','current financial need'],['economicInterdependence','financial dependence/interdependence']
  ]) if(facts[key]==='unknown'||facts[key]==='not_sure') unknowns.push(`More information is needed about ${label}.`);
  if(facts.entitlementStatus==='unknown'||facts.entitlementStatus==='not_sure')unknowns.push('Entitlement has not yet been agreed or decided.');

  const positiveBases=[];
  if(compensatory.length)positiveBases.push('compensatory');
  if(nonComp.length)positiveBases.push('non-compensatory');
  if(contractual.length)positiveBases.push('contractual');

  let status=SPOUSAL_SUPPORT_STATUS.MORE_INFO;
  let headline='Needs more information';
  let explanation='The app can organize the facts, but entitlement is not yet established.';
  let ssagReady=false;

  if(facts.entitlementStatus==='yes'&&law.ok){
    status=SPOUSAL_SUPPORT_STATUS.STRAIGHTFORWARD;
    headline='Looks straightforward';
    explanation='Entitlement has been identified as agreed or already decided. The next step can be an amount-and-duration estimate using the Spousal Support Advisory Guidelines, subject to the correct formula and complete financial information.';
    ssagReady=true;
  } else if(facts.entitlementStatus==='disputed'||facts.entitlementStatus==='no'){
    status=SPOUSAL_SUPPORT_STATUS.JUDGE_REVIEW;
    headline='May need a judge or legal review';
    explanation='Entitlement is disputed or denied. The app can show the facts that may support or weaken the claim, but it cannot decide the legal issue.';
  } else if(!law.ok){
    status=SPOUSAL_SUPPORT_STATUS.MORE_INFO;
    headline='Needs more information';
    explanation='The legal route is not confirmed yet. We need to identify the relationship and court process before moving to amount and duration.';
  } else if(positiveBases.length===0 && unknowns.filter(x=>x!=='Entitlement has not yet been agreed or decided.').length===0){
    status=SPOUSAL_SUPPORT_STATUS.JUDGE_REVIEW;
    headline='May need a judge or legal review';
    explanation='The answers do not identify a clear compensatory, non-compensatory or contractual basis. An income difference by itself does not establish entitlement.';
  } else if(positiveBases.length>0){
    status=SPOUSAL_SUPPORT_STATUS.MORE_INFO;
    headline='Needs more information';
    explanation='Some facts could support a spousal-support claim, but entitlement has not been agreed or decided. The next step is to fill the remaining gaps and prepare the evidence.';
  }

  const incomeA=Math.max(0,Number(input.incomeA)||0),incomeB=Math.max(0,Number(input.incomeB)||0);
  const incomeGap=Math.abs(incomeA-incomeB);
  const evidence=[
    'Relationship start/end dates and proof of the length of cohabitation',
    'Recent income disclosure for both people',
    'Tax returns and Notices of Assessment / Reassessment',
    'Current pay stubs or other current income proof'
  ];
  if(compensatory.length)evidence.push('Documents showing work, education, career changes, child-care roles or contributions to the other person’s career/business');
  if(nonComp.length)evidence.push('Current budget, housing costs, debts and other documents showing financial need or changed standard of living');
  if(contractual.length)evidence.push('Any separation agreement, support agreement, court order or written arrangement about support');

  return{
    ok:true,
    law,
    yearsTogether,
    incomeA,incomeB,incomeGap,
    status,headline,explanation,
    bases:{compensatory,nonCompensatory:nonComp,contractual},
    positiveBases,
    unknowns,
    evidence,
    ssagReady,
    advisoryGuidelinesOnly:true,
    finalEntitlementDecision:false,
    rules:{incomeGapAloneIsNotEntitlement:true,entitlementBeforeSsag:true}
  };
}

export function buildSpousalSupportConnectors(result={}){
  return [
    {target:'CHILD_SUPPORT',label:'Child Support',allowed:['childSupportAmount','parentingContext','childRelatedCosts'],rule:'Child support can materially affect spousal-support calculations and receives priority where both are at issue. Do not overwrite a verified child-support result.'},
    {target:'PROPERTY_EQUALIZATION',label:'Property / Equalization',allowed:['relationshipDates','agreements','pensionOrPropertyContext'],rule:'Property information may matter to context and exceptions, but property division must not be silently converted into spousal support.'},
    {target:'EVIDENCE',label:'Evidence',allowed:['financialDisclosure','relationshipEvidence','careerAndCaregivingEvidence'],rule:'Only user-confirmed documents/evidence are carried forward.'},
    {target:'COURT_PREP',label:'Prepare for Court',allowed:['lawRoute','entitlementFacts','missingInformation','evidenceChecklist'],rule:'The app may prepare facts and evidence but cannot decide disputed entitlement or mark a document filed/sworn.'}
  ];
}
