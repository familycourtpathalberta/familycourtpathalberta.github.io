const STATUS_ORDER={GREEN:0,AMBER:1,RED:2};
const maxStatus=(a,b)=>STATUS_ORDER[b]>STATUS_ORDER[a]?b:a;
const clean=v=>String(v??'').trim();
const n=v=>v===''||v===null||v===undefined?null:(Number.isFinite(Number(v))?Math.max(0,Number(v)):null);
const yes=v=>String(v??'').toUpperCase()==='YES'||v===true;
const SPECIAL_SOURCES=new Set(['BEFORE_RELATIONSHIP','GIFT','INHERITANCE','DAMAGES','NON_PROPERTY_INSURANCE','REPLACED_SOURCE']);

const statusText=s=>s==='GREEN'?'Looks straightforward':s==='AMBER'?'Needs more information':'May need a judge or closer review';
const splitHolding=(owner,value)=>owner==='ME'?{me:value,other:0}:owner==='OTHER'?{me:0,other:value}:owner==='BOTH'?{me:value/2,other:value/2}:null;

function specialWhy(source){
  return ({
    BEFORE_RELATIONSHIP:'You said this was owned before the relationship began.',
    GIFT:'You said this came as a gift from someone other than your partner.',
    INHERITANCE:'You said this came from an inheritance.',
    DAMAGES:'You said this came from a personal-injury / damages payment.',
    NON_PROPERTY_INSURANCE:'You said this came from insurance money that was not paying for damaged property.',
    REPLACED_SOURCE:'You said the current item came from selling or replacing property or money with a special source.'
  })[source]||'The source of this property needs a closer look.';
}

function analyzeAsset(asset,raw={}){
  let status='GREEN';
  const reasons=[];
  const current=n(asset.currentValue),original=n(asset.originalValue);
  const proof=clean(raw.sourceProof)||'UNKNOWN';
  const mixed=clean(raw.mixedWithSharedMoney)||'UNKNOWN';
  const traceProof=clean(raw.traceProof)||'UNKNOWN';
  const path=clean(raw.sourcePath);
  let category='USUALLY_SHARED',label='Usually part of the shared calculation',ordinaryValue=0,protectedCandidate=null,growthReview=null;

  if(asset.disputed){status='RED';category='DISPUTED';label='Disputed — needs closer review';reasons.push('You said there is a disagreement about ownership, value or how this item should be treated.');}
  else if(asset.source==='UNKNOWN'){
    status='AMBER';category='NEEDS_INFO';label='Needs more information';reasons.push('We still need to know when or how this property was acquired.');
  } else if(SPECIAL_SOURCES.has(asset.source)){
    status=maxStatus(status,'AMBER');category='SOURCE_CHECK';label='Needs a source check';reasons.push(specialWhy(asset.source));
    if(current!==null&&original!==null){protectedCandidate=Math.min(current,original);growthReview=Math.max(0,current-protectedCandidate);}
    else if(original!==null){protectedCandidate=original;}
    if(original===null)reasons.push('The value at the important starting point is still missing.');
    if(proof!=='YES')reasons.push(proof==='NO'?'You said you do not currently have records showing the source / starting value.':'We still need to know whether records exist showing the source / starting value.');
    if(mixed==='YES')reasons.push('You said this money or property was mixed with shared money. That makes the paper trail more important.');
    if(asset.source==='REPLACED_SOURCE'||asset.changedForm==='YES'){
      if(!path)reasons.push('Describe what the original property or money turned into.');
      if(traceProof!=='YES')reasons.push(traceProof==='NO'?'You said you do not currently have records showing the path into the current asset.':'We still need to know whether records show the path into the current asset.');
    }
  } else if(asset.source==='PARTNER_GIFT'){
    status='AMBER';category='CLOSER_REVIEW';label='Needs a closer look';reasons.push('You said this was a gift from the other person. A gift between partners is not treated the same as a gift from somebody else, so it should not be put into the protected-source bucket automatically.');
  } else if(asset.source==='AFTER_SEPARATION'){
    status='AMBER';category='CLOSER_REVIEW';label='Needs a timing check';reasons.push('You said this was acquired after separation. Separation by itself does not tell us the final property treatment; the exact timing and case status matter.');
  } else if(asset.source==='DURING_RELATIONSHIP'){
    category='USUALLY_SHARED';label='Usually part of the shared calculation';
    if(current===null){status='AMBER';reasons.push('The current working value is missing.');}
    else ordinaryValue=current;
  } else {
    status='AMBER';category='NEEDS_INFO';label='Needs a closer look';reasons.push('This source does not fit the ordinary shared-property starting point or one of the source categories already checked.');
  }

  if(current===null){status=maxStatus(status,'AMBER');if(!reasons.some(x=>x.includes('current working value')))reasons.push('The current working value is missing.');}
  if(asset.whoOwns==='UNKNOWN') {status=maxStatus(status,'AMBER');reasons.push('Whose name / ownership this is in is still unclear.');}
  return Object.freeze({id:asset.id,description:asset.description,type:asset.type,status,userStatus:statusText(status),category,label,currentValue:current,ordinaryValue,protectedCandidate,growthReview,source:asset.source,whoOwns:asset.whoOwns,whoHasIt:asset.whoHasIt,reasons:Object.freeze([...new Set(reasons)]),sourceFacts:Object.freeze({proof,mixed,traceProof,path}),finalTreatment:false});
}

function analyzeDebt(debt){
  let status='GREEN';const reasons=[];const balance=n(debt.balance);
  let category='WORKING_SHARED_DEBT',label='Included in the working shared-debt math',workingDebt=0;
  if(debt.disputed){status='RED';category='DISPUTED';label='Disputed — needs closer review';reasons.push('You said there is a disagreement about whether this debt should be included or who should carry it.');}
  else if(debt.whenStarted==='DURING'){
    if(!clean(debt.purpose)){status='AMBER';category='NEEDS_INFO';label='Needs more information';reasons.push('We need to know what the borrowed money was used for before including it in a simple working scenario.');}
    else if(balance===null){status='AMBER';category='NEEDS_INFO';label='Needs more information';reasons.push('The current balance is missing.');}
    else workingDebt=balance;
  } else if(debt.whenStarted==='UNKNOWN'){
    status='AMBER';category='NEEDS_INFO';label='Needs more information';reasons.push('We still need to know when this debt started.');
  } else {
    status='AMBER';category='CLOSER_REVIEW';label='Needs a closer look';reasons.push(debt.whenStarted==='BEFORE'?'This debt started before the relationship.':'This debt started after separation. It should not be silently put into a simple shared-debt calculation.');
  }
  if(debt.whoOwes==='UNKNOWN'){status=maxStatus(status,'AMBER');reasons.push('Whose name / responsibility the debt is in is still unclear.');}
  return Object.freeze({id:debt.id,description:debt.description,type:debt.type,status,userStatus:statusText(status),category,label,balance,workingDebt,whoOwes:debt.whoOwes,whenStarted:debt.whenStarted,purpose:debt.purpose,reasons:Object.freeze([...new Set(reasons)]),finalTreatment:false});
}

function fairnessAssessment(factors={}){
  const picked=Object.entries(factors).filter(([,v])=>!!v).map(([k])=>k);
  let status='GREEN';const reasons=[];
  const map={
    contributions:'You reported unusually important money, work or effort connected to a particular property, business or farm.',
    agreement:'You reported an agreement about property. Its wording and enforceability need to be checked before relying on a simple split.',
    transferred:'You reported that significant property may have been sold, given away or moved. This can require a closer Court/evidence review.',
    dissipated:'You reported that significant property or money may have been spent, hidden or wasted. This can require a closer Court/evidence review.',
    tax:'You reported that a sale or transfer could create a significant tax cost.',
    apart:'You reported that some property was acquired while you were already living separate and apart.',
    other:'You reported another unusual property issue.'
  };
  for(const k of picked){reasons.push(map[k]||k);status=maxStatus(status,['transferred','dissipated'].includes(k)?'RED':'AMBER');}
  return {picked,status,reasons};
}

export function analyzePropertyDivision({inventory,rawInput={},fairnessFactors={}}={}){
  if(!inventory?.ok)return Object.freeze({ok:false,status:'AMBER',userStatus:'Needs more information',summary:'Build the property and debt inventory first.'});
  let status=inventory.status||'GREEN';
  const rawAssets=new Map((rawInput.assets||[]).map(x=>[x.id,x]));
  const assets=inventory.assets.map(a=>analyzeAsset(a,rawAssets.get(a.id)||{}));
  const debts=inventory.debts.map(analyzeDebt);
  const fair=fairnessAssessment(fairnessFactors);status=maxStatus(status,fair.status);
  for(const x of [...assets,...debts])status=maxStatus(status,x.status);

  const ordinaryAssets=assets.reduce((s,x)=>s+(x.category==='USUALLY_SHARED'&&x.status!=='RED'?(x.ordinaryValue||0):0),0);
  const workingDebts=debts.reduce((s,x)=>s+(x.category==='WORKING_SHARED_DEBT'&&x.status!=='RED'?(x.workingDebt||0):0),0);
  const workingNet=ordinaryAssets-workingDebts;
  const equalShare=workingNet/2;
  const sourceCandidate=assets.reduce((s,x)=>s+(x.protectedCandidate||0),0);
  const growthReview=assets.reduce((s,x)=>s+(x.growthReview||0),0);

  let holdingsComplete=true,me=0,other=0;
  for(const x of assets.filter(x=>x.category==='USUALLY_SHARED'&&x.status!=='RED'&&x.currentValue!==null)){
    const h=splitHolding(x.whoHasIt,x.currentValue);if(!h){holdingsComplete=false;continue}me+=h.me;other+=h.other;
  }
  for(const x of debts.filter(x=>x.category==='WORKING_SHARED_DEBT'&&x.status!=='RED'&&x.balance!==null)){
    const h=splitHolding(x.whoOwes,x.balance);if(!h){holdingsComplete=false;continue}me-=h.me;other-=h.other;
  }
  const transfer=holdingsComplete?me-equalShare:null;
  const transferText=transfer===null?'We need clearer information about who currently holds the ordinary property / debts before showing a balancing-payment example.':Math.abs(transfer)<0.01?'If each person kept the ordinary property and debts currently shown, no balancing payment is suggested by the simple 50/50 math.':transfer>0?`If each person kept the ordinary property and debts currently shown, the simple 50/50 math would point to about ${Math.abs(transfer).toFixed(2)} moving from you to the other person.`:`If each person kept the ordinary property and debts currently shown, the simple 50/50 math would point to about ${Math.abs(transfer).toFixed(2)} moving from the other person to you.`;

  const evidence=[];
  for(const a of assets){
    if(a.category==='SOURCE_CHECK'){
      evidence.push(`${a.description}: records showing the original source and value.`);
      if(a.source==='REPLACED_SOURCE'||a.sourceFacts.path)evidence.push(`${a.description}: statements / sale / purchase records showing the path from the original property or money into the current asset.`);
      if(a.sourceFacts.mixed==='YES')evidence.push(`${a.description}: statements showing when shared money was added or mixed.`);
    }
    if(a.currentValue===null)evidence.push(`${a.description}: reliable current-value information.`);
  }
  for(const d of debts){if(d.balance===null)evidence.push(`${d.description}: current balance statement.`);if(!clean(d.purpose))evidence.push(`${d.description}: records showing what the borrowed money was used for.`);}
  if(fairnessFactors.agreement)evidence.push('Any written property / cohabitation / separation agreement and proof of independent legal advice if available.');
  if(fairnessFactors.transferred||fairnessFactors.dissipated)evidence.push('Statements, transfer records and a dated explanation of the property or money that was sold, moved, given away, spent or is missing.');
  if(fairnessFactors.tax)evidence.push('Tax estimate or professional information about the likely tax cost of sale / transfer.');

  const summary=status==='GREEN'?'The ordinary property and debt information is complete enough to show a simple working 50/50 starting point. The app still does not make the final division.':status==='AMBER'?'We can show a working starting point, but some source, value, debt or fairness questions need more information before relying on it.':'A disputed or potentially serious property issue was identified. We can organize the math and evidence, but a simple 50/50 result should not be treated as the answer.';

  return Object.freeze({ok:true,status,userStatus:statusText(status),summary,assets:Object.freeze(assets),debts:Object.freeze(debts),fairness:Object.freeze(fair),workingScenario:Object.freeze({ordinaryAssetValue:ordinaryAssets,workingDebtValue:workingDebts,ordinaryNetValue:workingNet,equalShareEach:equalShare,possibleSourceProtectedStartingValue:sourceCandidate,valueChangeNeedingSeparateReview:growthReview,holdingsComplete,meOrdinaryNetHeld:me,otherOrdinaryNetHeld:other,workingBalancingTransfer:transfer,transferText}),evidence:Object.freeze([...new Set(evidence)]),guardrails:Object.freeze({equalShareIsStartingPointOnly:true,specialSourceValuesAreCandidatesOnly:true,growthNotAutomaticallyFiftyFifty:true,debtTreatmentIsWorkingAssumptionOnly:true,valuationDateNotChosenByCurrentValue:true,finalPropertyDivision:false}),finalPropertyDivision:false});
}

export function buildPropertyDivisionConnectors(analysis){
  if(!analysis?.ok)return [];
  return Object.freeze([
    Object.freeze({target:'EVIDENCE',label:'Evidence',allowed:['itemTreatment','sourcePath','valueGaps','debtPurpose','fairnessFactors'],rule:'Evidence supports the property analysis but does not automatically prove value, ownership or legal treatment.'}),
    Object.freeze({target:'COURT_PREP',label:'Court preparation',allowed:['workingScenario','disputedItems','fairnessFactors','evidenceGaps'],rule:'Court prep may use the organized facts and math but must not present a working scenario as a Court determination.'}),
    Object.freeze({target:'SPOUSAL_SUPPORT',label:'Spousal / Partner Support',allowed:['pensionContext','majorPropertyPaymentContext','majorDebtContext'],rule:'Carry only property context specifically relevant to the support analysis. Never use a property working split to alter support automatically.'}),
    Object.freeze({target:'DEADLINES',label:'Case path & deadlines',allowed:['relationshipDates','relationshipType','transferFlags'],rule:'Use the dates and transfer flags to trigger a separate verified deadline review. Never invent a limitation date from this analysis.'})
  ]);
}
