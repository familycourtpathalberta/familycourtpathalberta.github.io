const STATUS_ORDER={GREEN:0,AMBER:1,RED:2};
const maxStatus=(a,b)=>STATUS_ORDER[b]>STATUS_ORDER[a]?b:a;
const clean=s=>String(s??'').trim();
const finiteOrNull=v=>v===''||v===null||v===undefined?null:(Number.isFinite(Number(v))?Math.max(0,Number(v)):null);
const yes=v=>v===true||String(v).toLowerCase()==='yes';

export const PROPERTY_ASSET_TYPES=Object.freeze({
  HOME:'Home / real estate',
  LAND:'Land / recreational property',
  VEHICLE:'Vehicle / trailer / recreational vehicle',
  BANK:'Bank account / cash',
  INVESTMENT:'Investment / TFSA / RRSP',
  PENSION:'Pension',
  BUSINESS:'Business / company interest',
  HOUSEHOLD:'Household / personal property',
  INSURANCE:'Insurance / policy value',
  OTHER:'Other property'
});

export const PROPERTY_DEBT_TYPES=Object.freeze({
  MORTGAGE:'Mortgage',
  LINE_OF_CREDIT:'Line of credit',
  CREDIT_CARD:'Credit card',
  VEHICLE_LOAN:'Vehicle loan',
  TAX:'Tax debt',
  BUSINESS_DEBT:'Business debt',
  PERSONAL_LOAN:'Personal loan',
  OTHER:'Other debt'
});

export const PROPERTY_SOURCE_TYPES=Object.freeze({
  DURING_RELATIONSHIP:'Bought / earned while we were together',
  BEFORE_RELATIONSHIP:'Owned before we were together',
  GIFT:'Gift from someone other than my partner',
  INHERITANCE:'Inheritance',
  DAMAGES:'Money from a personal injury / damages settlement',
  NON_PROPERTY_INSURANCE:'Money from insurance that was not paying for damaged property',
  REPLACED_SOURCE:'It came from selling / replacing something from one of the categories above',
  PARTNER_GIFT:'My partner gave it to me',
  AFTER_SEPARATION:'I got it after we separated',
  UNKNOWN:'I am not sure'
});

const specialSource=new Set(['BEFORE_RELATIONSHIP','GIFT','INHERITANCE','DAMAGES','NON_PROPERTY_INSURANCE','REPLACED_SOURCE','PARTNER_GIFT','AFTER_SEPARATION']);

function assetEvidence(a){
  const out=[];
  switch(a.type){
    case 'HOME': case 'LAND': out.push('Land title / purchase documents','Mortgage statement, if any','A reliable current-value document or appraisal');break;
    case 'VEHICLE': out.push('Registration / purchase documents','Loan statement, if any','Reliable current-value information');break;
    case 'BANK': out.push('Bank statements showing the account and balance');break;
    case 'INVESTMENT': out.push('Investment / registered-account statements');break;
    case 'PENSION': out.push('Pension plan statement and any available family-property valuation information');break;
    case 'BUSINESS': out.push('Corporate / partnership ownership records','Recent financial statements and tax records','Any business valuation already obtained');break;
    case 'HOUSEHOLD': out.push('List / photos / receipts for significant items','Reliable value information for higher-value items');break;
    case 'INSURANCE': out.push('Policy and statement showing the current value / proceeds');break;
    default: out.push('Ownership document or statement','Reliable current-value information');
  }
  if(a.source==='BEFORE_RELATIONSHIP')out.push('Records showing you owned it before the relationship and what it was worth around the relevant relationship-start date');
  if(a.source==='GIFT')out.push('Proof the gift came from a third person and records showing its value when received');
  if(a.source==='INHERITANCE')out.push('Estate / inheritance records and records showing the amount or value received');
  if(a.source==='DAMAGES')out.push('Settlement / judgment documents showing what the payment was for');
  if(a.source==='NON_PROPERTY_INSURANCE')out.push('Insurance documents showing what the payment was for');
  if(a.source==='REPLACED_SOURCE')out.push('Records showing the path from the original property or money into the current asset');
  return [...new Set(out)];
}

function debtEvidence(d){
  const out=['Current statement showing the balance and whose name the debt is in'];
  if(['MORTGAGE','VEHICLE_LOAN','LINE_OF_CREDIT'].includes(d.type))out.push('Loan / credit agreement and security documents');
  if(d.type==='TAX')out.push('CRA / tax authority statement or assessment showing the amount owing');
  if(d.type==='BUSINESS_DEBT')out.push('Business records showing who owes the debt and what it was used for');
  return out;
}

export function buildPropertyInventory(input={}){
  const assets=Array.isArray(input.assets)?input.assets:[];
  const debts=Array.isArray(input.debts)?input.debts:[];
  if(!assets.length&&!debts.length)return Object.freeze({ok:false,code:'EMPTY_INVENTORY',status:'AMBER',userStatus:'Needs more information',summary:'Add at least one thing you own or one debt before we build the inventory.'});

  let status='GREEN';
  const reasons=[];
  const evidence=[];
  const special=[];
  let knownAssets=0,knownDebts=0,unknownValues=0;

  const normalizedAssets=assets.map((raw,i)=>{
    const a={
      id:clean(raw.id)||`asset-${i+1}`,
      type:clean(raw.type)||'OTHER',
      description:clean(raw.description)||PROPERTY_ASSET_TYPES[clean(raw.type)]||'Property item',
      currentValue:finiteOrNull(raw.currentValue),
      whoOwns:clean(raw.whoOwns)||'UNKNOWN',
      whoHasIt:clean(raw.whoHasIt)||'UNKNOWN',
      source:clean(raw.source)||'UNKNOWN',
      originalValue:finiteOrNull(raw.originalValue),
      changedForm:clean(raw.changedForm)||'UNKNOWN',
      disputed:yes(raw.disputed)
    };
    if(a.currentValue===null){unknownValues++;status=maxStatus(status,'AMBER');reasons.push(`${a.description}: current value is still unknown.`)} else knownAssets+=a.currentValue;
    if(a.whoOwns==='UNKNOWN'){status=maxStatus(status,'AMBER');reasons.push(`${a.description}: ownership is not clear yet.`)}
    if(a.source==='UNKNOWN'){status=maxStatus(status,'AMBER');reasons.push(`${a.description}: we do not yet know when or how it was acquired.`)}
    if(a.disputed){status=maxStatus(status,'RED');reasons.push(`${a.description}: ownership, value or treatment is disputed.`)}
    if(specialSource.has(a.source)){
      status=maxStatus(status,'AMBER');
      const needsOriginal=['BEFORE_RELATIONSHIP','GIFT','INHERITANCE'].includes(a.source);
      if(needsOriginal&&a.originalValue===null)reasons.push(`${a.description}: the value at the important starting point is missing.`);
      if(a.source==='REPLACED_SOURCE'&&a.changedForm==='UNKNOWN')reasons.push(`${a.description}: we need to know what the original property or money became.`);
      if(a.source==='PARTNER_GIFT')reasons.push(`${a.description}: a gift from the other person is not treated the same as a gift from a third party.`);
      if(a.source==='AFTER_SEPARATION')reasons.push(`${a.description}: property acquired after separation needs a timing / case-status check before deciding how it is treated.`);
      special.push({id:a.id,description:a.description,source:a.source,reason:'This item may need different treatment because of when or how it was acquired. The app will not label it finally until the source, value and records are verified.',needsTracing:a.source==='REPLACED_SOURCE'||a.changedForm==='YES'});
    }
    for(const item of assetEvidence(a))evidence.push({forId:a.id,for:a.description,item});
    return Object.freeze(a);
  });

  const normalizedDebts=debts.map((raw,i)=>{
    const d={
      id:clean(raw.id)||`debt-${i+1}`,
      type:clean(raw.type)||'OTHER',
      description:clean(raw.description)||PROPERTY_DEBT_TYPES[clean(raw.type)]||'Debt',
      balance:finiteOrNull(raw.balance),
      whoOwes:clean(raw.whoOwes)||'UNKNOWN',
      whenStarted:clean(raw.whenStarted)||'UNKNOWN',
      purpose:clean(raw.purpose),
      disputed:yes(raw.disputed)
    };
    if(d.balance===null){unknownValues++;status=maxStatus(status,'AMBER');reasons.push(`${d.description}: current balance is still unknown.`)} else knownDebts+=d.balance;
    if(d.whoOwes==='UNKNOWN'){status=maxStatus(status,'AMBER');reasons.push(`${d.description}: we do not yet know whose name / responsibility the debt is in.`)}
    if(d.whenStarted==='UNKNOWN'){status=maxStatus(status,'AMBER');reasons.push(`${d.description}: we do not yet know when the debt started.`)}
    if(d.disputed){status=maxStatus(status,'RED');reasons.push(`${d.description}: responsibility for this debt is disputed.`)}
    for(const item of debtEvidence(d))evidence.push({forId:d.id,for:d.description,item});
    return Object.freeze(d);
  });

  const relationshipType=clean(input.relationshipType)||'UNKNOWN';
  const relationshipBasis=clean(input.relationshipBasis)||'UNKNOWN';
  if(relationshipType==='UNKNOWN'){status=maxStatus(status,'AMBER');reasons.push('We still need to know whether you were married or lived together as partners.')}
  if(relationshipType==='PARTNERS'&&relationshipBasis==='UNKNOWN'){status=maxStatus(status,'AMBER');reasons.push('We need a little more information about the relationship before deciding which Alberta property rules may apply.')}
  if(!clean(input.relationshipStartDate)){status=maxStatus(status,'AMBER');reasons.push('The relationship start date is missing. That date can matter for property acquired earlier.')}

  const userStatus=status==='GREEN'?'Looks straightforward':status==='AMBER'?'Needs more information':'May need a judge or closer review';
  const summary=status==='GREEN'
    ?'You have a usable first inventory. The next step is to check how each item should be treated and what evidence supports the values.'
    :status==='AMBER'
      ?'The inventory is started, but some values, ownership details or source information still need to be filled in before relying on a division estimate.'
      :'At least one ownership, value or debt issue is disputed. We can still organize the property and evidence, but the app should not make a final legal decision.';

  return Object.freeze({
    ok:true,status,userStatus,summary,
    relationship:Object.freeze({type:relationshipType,basis:relationshipBasis,startDate:clean(input.relationshipStartDate),separationDate:clean(input.separationDate)}),
    assets:Object.freeze(normalizedAssets),debts:Object.freeze(normalizedDebts),
    totals:Object.freeze({knownAssetValue:knownAssets,knownDebtBalance:knownDebts,knownNetValue:knownAssets-knownDebts,unknownValueCount:unknownValues}),
    itemsThatMayNeedDifferentTreatment:Object.freeze(special),
    reasons:Object.freeze([...new Set(reasons)]),
    evidence:Object.freeze(evidence),
    finalPropertyDivision:false,
    legalGuardrails:Object.freeze({
      currentValueIsWorkingOnly:true,
      specialSourceNotFinalClassification:true,
      sourceRule:'Property owned before the relationship, third-party gifts, inheritances, certain damages awards and certain non-property insurance proceeds can receive different treatment under Alberta family-property law. The exact protected value and any growth/replacement property still require the statutory analysis and evidence.',
      valuationRule:'Current values are useful for organizing the file, but the legal valuation date can be different and must be confirmed for the actual proceeding.'
    })
  });
}

export function buildPropertyInventoryConnectors(inventory){
  if(!inventory?.ok)return [];
  return Object.freeze([
    Object.freeze({target:'EVIDENCE',label:'Evidence',allowed:['assetAndDebtList','ownershipRecords','valueRecords','sourceRecords'],rule:'Documents support the inventory; they do not automatically prove admissibility, value or legal treatment.'}),
    Object.freeze({target:'SPOUSAL_SUPPORT',label:'Spousal / Partner Support',allowed:['majorDebtContext','pensionContext','temporaryPropertyPaymentContext'],rule:'Property and support stay separate. Carry context only where the support analysis specifically calls for it.'}),
    Object.freeze({target:'CHILD_SUPPORT',label:'Child Support',allowed:['noneByDefault'],rule:'Do not change child support because of a property result unless a separate child-support rule requires that information.'}),
    Object.freeze({target:'COURT_PREP',label:'Court preparation',allowed:['relationshipDates','inventorySummary','disputedItems','evidenceGaps'],rule:'Prepare the property issue and evidence without deciding disputed ownership, value, exemption or division.'}),
    Object.freeze({target:'DEADLINES',label:'Case path & deadlines',allowed:['relationshipType','relationshipStartDate','separationDate'],rule:'Dates may trigger a separate limitation/deadline review. Never invent a filing deadline from the inventory alone.'})
  ]);
}
