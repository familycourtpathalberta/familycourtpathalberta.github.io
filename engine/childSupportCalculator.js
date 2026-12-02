export const CHILD_SUPPORT_TABLE_ERAS = Object.freeze({
  FCSG_AB_2025:Object.freeze({id:'FCSG_AB_2025',effectiveFrom:'2025-10-01',effectiveTo:null,threshold:16000,expectedRowsPerChildGroup:135,expectedTotalRows:810}),
  FCSG_AB_2017:Object.freeze({id:'FCSG_AB_2017',effectiveFrom:'2017-11-22',effectiveTo:'2025-09-30',threshold:12000,expectedRowsPerChildGroup:139,expectedTotalRows:834})
});

export function resolveChildSupportTableEra(dateISO){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(dateISO||'')) return {ok:false,code:'INVALID_DATE'};
  if(dateISO>='2025-10-01') return {ok:true,era:CHILD_SUPPORT_TABLE_ERAS.FCSG_AB_2025};
  if(dateISO>='2017-11-22') return {ok:true,era:CHILD_SUPPORT_TABLE_ERAS.FCSG_AB_2017};
  return {ok:false,code:'PRE_2017_TABLE_REQUIRED'};
}

function group(n){n=Number(n);return Number.isInteger(n)&&n>=1?Math.min(n,6):null}
function finite(n){return Number.isFinite(Number(n))}

export function validateChildSupportDataset(rows,era){
 const errors=[];
 if(!era||!era.id) return {ok:false,errors:['Missing era metadata']};
 if(!Array.isArray(rows)) return {ok:false,errors:['Rows are not an array']};
 const seen=new Set();
 for(const r of rows){
   const key=String(r.children)+'|'+String(r.from);
   if(seen.has(key)) errors.push('Duplicate bracket '+key); else seen.add(key);
   if(!Number.isInteger(r.children)||r.children<1||r.children>6) errors.push('Invalid child group at '+key);
   for(const k of ['from','base','plusPct','incomeOver']) if(!finite(r[k])) errors.push('Non-finite '+k+' at '+key);
   if(r.to!==null&&!finite(r.to)) errors.push('Non-finite to at '+key);
   if(finite(r.base)&&Number(r.base)<0) errors.push('Negative base at '+key);
   if(finite(r.plusPct)&&Number(r.plusPct)<0) errors.push('Negative percentage at '+key);
 }
 for(let c=1;c<=6;c++){
   const g=rows.filter(r=>r.children===c).sort((a,b)=>a.from-b.from);
   if(g.length!==era.expectedRowsPerChildGroup){errors.push('Group '+c+': expected '+era.expectedRowsPerChildGroup+' rows, got '+g.length);continue}
   let expected=era.threshold;
   for(const r of g){
     if(r.from!==expected) errors.push('Group '+c+': expected '+expected+', got '+r.from);
     if(r.incomeOver!==r.from) errors.push('Group '+c+': incomeOver mismatch at '+r.from);
     if(r.from<150000){if(r.to!==r.from+999) errors.push('Group '+c+': malformed range at '+r.from);expected=r.from+1000}
     else {if(r.from!==150000||r.to!==null) errors.push('Group '+c+': malformed 150000+ row')}
   }
 }
 // Independent continuity check: the next bracket's basic amount must be the prior basic amount plus the bracket percentage applied to $1,000, rounded to the published whole-dollar basic amount.
 for(let c=1;c<=6;c++){
   const g=rows.filter(r=>r.children===c).sort((a,b)=>a.from-b.from);
   for(let i=0;i<g.length-1;i++){
     const r=g[i],n=g[i+1];
     if(r.from<150000){const expected=Number(r.base)+Number(r.plusPct)*10;if(Math.abs(Number(n.base)-expected)>0.51) errors.push('Group '+c+': basic-amount continuity mismatch after '+r.from);}
   }
 }
 if(rows.length!==era.expectedTotalRows) errors.push('Expected '+era.expectedTotalRows+' total rows, got '+rows.length);
 return {ok:errors.length===0,errors};
}

export function calculateChildSupportTableAmount({rows,era,income,children}){
 const c=group(children),inc=Number(income);
 if(!c) return {ok:false,code:'INVALID_CHILD_COUNT'};
 if(!Number.isFinite(inc)||inc<0) return {ok:false,code:'INVALID_INCOME'};
 if(inc<era.threshold) return {ok:true,amount:0,roundedCents:0,formula:'Below applicable table threshold'};
 const r=rows.find(x=>x.children===c&&inc>=x.from&&(x.to===null||inc<=x.to));
 if(!r) return {ok:false,code:'OFFICIAL_ROW_NOT_LOADED'};
 const amount=Number(r.base)+(inc-Number(r.incomeOver))*(Number(r.plusPct)/100);
 if(!Number.isFinite(amount)||amount<0) return {ok:false,code:'INVALID_TABLE_RESULT'};
 return {ok:true,amount,roundedCents:Math.round((amount+Number.EPSILON)*100)/100,row:r,formula:r.base+' + '+r.plusPct+'% × ('+inc+' − '+r.incomeOver+')'};
}

export function evaluateChildSupportBundle(bundle,expectedEra,{requiredSourceHost='laws-lois.justice.gc.ca'}={}){
 const blockers=[];
 if(!bundle||typeof bundle!=='object') return {ready:false,blockers:['BUNDLE_MISSING']};
 if(bundle.manifest?.eraId!==expectedEra.id) blockers.push('ERA_ID_MISMATCH');
 if(bundle.manifest?.effectiveFrom!==expectedEra.effectiveFrom) blockers.push('EFFECTIVE_FROM_MISMATCH');
 if((bundle.manifest?.effectiveTo??null)!==(expectedEra.effectiveTo??null)) blockers.push('EFFECTIVE_TO_MISMATCH');
 let sourceOk=false; try{sourceOk=new URL(bundle.manifest?.sourceUrl).hostname===requiredSourceHost}catch{}
 if(!sourceOk) blockers.push('UNAPPROVED_SOURCE');
 if(bundle.manifest?.digestKind!=='canonical-table-rows-v1-sha256') blockers.push('UNSUPPORTED_DIGEST_KIND');
 if(!/^[a-f0-9]{64}$/i.test(bundle.manifest?.canonicalRowsSha256||'')) blockers.push('CANONICAL_ROWS_HASH_MISSING');
 const integrity=validateChildSupportDataset(bundle.rows,expectedEra);
 if(!integrity.ok) blockers.push(...integrity.errors.map(e=>'DATASET: '+e));
 return {ready:blockers.length===0,blockers,integrity};
}

export function calculateSharedParentingReference({rows,era,incomeA,incomeB,children}){
 const a=calculateChildSupportTableAmount({rows,era,income:incomeA,children});
 const b=calculateChildSupportTableAmount({rows,era,income:incomeB,children});
 if(!a.ok||!b.ok)return{ok:false,code:'TABLE_LOOKUP_FAILED',a,b};
 return{ok:true,status:'AMBER',amountA:a.roundedCents,amountB:b.roundedCents,referenceOffset:Math.round((Math.abs(a.amount-b.amount)+Number.EPSILON)*100)/100,finalDetermination:false};
}

export function calculateSplitParentingAmount({rows,era,incomeA,childrenWithB,incomeB,childrenWithA}){
 const a=calculateChildSupportTableAmount({rows,era,income:incomeA,children:childrenWithB});
 const b=calculateChildSupportTableAmount({rows,era,income:incomeB,children:childrenWithA});
 if(!a.ok||!b.ok)return{ok:false,code:'TABLE_LOOKUP_FAILED',a,b};
 return{ok:true,difference:Math.round((Math.abs(a.amount-b.amount)+Number.EPSILON)*100)/100,direction:a.amount===b.amount?'none':a.amount>b.amount?'A_to_B':'B_to_A',amountA:a.roundedCents,amountB:b.roundedCents};
}


export function calculateSection7Proportion({incomeA,incomeB,grossExpense,childContribution=0,subsidiesBenefitsTaxEffects=0}){
 const a=Math.max(0,Number(incomeA)||0),b=Math.max(0,Number(incomeB)||0),gross=Math.max(0,Number(grossExpense)||0),child=Math.max(0,Number(childContribution)||0),offsets=Math.max(0,Number(subsidiesBenefitsTaxEffects)||0);
 const net=Math.max(0,gross-child-offsets),combined=a+b;
 if(combined<=0)return{ok:false,code:'NO_COMBINED_INCOME',netExpense:net};
 const shareA=a/combined,shareB=b/combined;
 return{ok:true,netExpense:net,shareAPct:shareA*100,shareBPct:shareB*100,shareAAmount:net*shareA,shareBAmount:net*shareB,eligibilityDetermined:false};
}

export const SECTION7_CATEGORIES=Object.freeze({
 CHILD_CARE:'Child care',MEDICAL_INSURANCE:'Medical/dental insurance premiums',HEALTH:'Health-related expenses',EDUCATION:'Extraordinary education',POST_SECONDARY:'Post-secondary education',EXTRACURRICULAR:'Extraordinary extracurricular activities',OTHER:'Other / needs review'
});

export function assessGuidelineIncome({t1TotalIncome,scheduleIIIAdjustment=0,sourceType='tax',threeYearIncomes=[],confirmed=true}={}){
 const t1=Number(t1TotalIncome),adj=Number(scheduleIIIAdjustment||0);
 if(!Number.isFinite(t1)||t1<0||!Number.isFinite(adj))return{ok:false,code:'INVALID_INCOME_INPUT'};
 const adjusted=Math.max(0,t1+adj),warnings=[];let status='GREEN',reviewRequired=false;
 const complex=['self','corp','irregular','estimate','imputed','nonresident'].includes(sourceType);
 if(complex){status=sourceType==='estimate'?'RED':'AMBER';reviewRequired=true;warnings.push('Guideline income needs sections 17–20 / Schedule III review before it can be treated as final.');}
 if(!confirmed){status='RED';reviewRequired=true;warnings.push('Income is not confirmed by reliable disclosure.');}
 const yrs=(Array.isArray(threeYearIncomes)?threeYearIncomes:[]).map(Number).filter(Number.isFinite);
 if(yrs.length>=2){const min=Math.min(...yrs),max=Math.max(...yrs);if(max-min>Math.max(5000,Math.abs(adjusted)*0.15)){if(status==='GREEN')status='AMBER';reviewRequired=true;warnings.push('Multi-year income varies materially; a pattern-of-income review may be required.');}}
 return{ok:true,status,adjustedIncome:adjusted,t1TotalIncome:t1,scheduleIIIAdjustment:adj,reviewRequired,warnings,finalDetermination:!reviewRequired};
}

export function assessSection7Expense({category='OTHER',eligibility='unclear',necessity='unclear',reasonableness='unclear',grossExpense=0,childContribution=0,subsidiesBenefitsTaxEffects=0,incomeA=0,incomeB=0}={}){
 const arithmetic=calculateSection7Proportion({incomeA,incomeB,grossExpense,childContribution,subsidiesBenefitsTaxEffects});
 if(!arithmetic.ok)return arithmetic;
 const recognized=Object.prototype.hasOwnProperty.call(SECTION7_CATEGORIES,category);
 const confirmed=eligibility==='confirmed'&&necessity==='confirmed'&&reasonableness==='confirmed'&&recognized&&category!=='OTHER';
 const warnings=[];if(!recognized||category==='OTHER')warnings.push('Expense category needs legal review.');
 if(eligibility!=='confirmed')warnings.push('Legal eligibility as a special or extraordinary expense is not established.');
 if(necessity!=='confirmed')warnings.push('Necessity in relation to the child’s best interests is not established.');
 if(reasonableness!=='confirmed')warnings.push('Reasonableness in relation to the family’s means and spending pattern is not established.');
 return{...arithmetic,status:confirmed?'GREEN':'AMBER',category,categoryLabel:SECTION7_CATEGORIES[category]||SECTION7_CATEGORIES.OTHER,finalDetermination:false,warnings};
}

export function assessAdultChildSupport({hasAdultChild=false,dependencyReason='unknown',guidelineApproach='unknown'}={}){
 if(!hasAdultChild)return{ok:true,status:'GREEN',reviewRequired:false,finalDetermination:true,warnings:[]};
 const warnings=['A child at or over the age of majority requires a separate entitlement/amount review.'];
 if(dependencyReason==='unknown')warnings.push('The reason the adult child may remain entitled to support is unresolved.');
 if(guidelineApproach==='unknown')warnings.push('It is unresolved whether ordinary Guideline treatment remains appropriate for the adult child.');
 return{ok:true,status:'RED',reviewRequired:true,finalDetermination:false,warnings};
}

function monthKey(d){return d.toISOString().slice(0,7)}
function firstOfMonth(iso){const d=new Date(iso+'T00:00:00Z');if(Number.isNaN(d.getTime()))return null;return new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1));}
export function buildRetroactiveTableEstimate({rowsByEra,startDate,endDate,income,children}={}){
 const start=firstOfMonth(startDate),end=firstOfMonth(endDate);if(!start||!end||start>end)return{ok:false,code:'INVALID_PERIOD'};
 const months=[];let total=0;for(let d=new Date(start);d<=end;d=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,1))){
   const dateISO=d.toISOString().slice(0,10),resolved=resolveChildSupportTableEra(dateISO);if(!resolved.ok)return{ok:false,code:resolved.code,months};
   const rows=rowsByEra?.[resolved.era.id];if(!rows)return{ok:false,code:'OFFICIAL_ROW_NOT_LOADED',months};
   const calc=calculateChildSupportTableAmount({rows,era:resolved.era,income,children});if(!calc.ok)return{ok:false,code:calc.code,months};
   months.push({month:monthKey(d),eraId:resolved.era.id,amount:calc.roundedCents});total+=calc.roundedCents;
 }
 return{ok:true,status:'AMBER',months,total:Math.round((total+Number.EPSILON)*100)/100,finalDetermination:false,warnings:['This is period-by-period table arithmetic only. It does not decide the legally correct retroactive start date, income findings, variation, credits, delay, hardship, or other discretionary issues.']};
}

export function calculateArrearsLedger({entries=[]}={}){
 if(!Array.isArray(entries)||!entries.length)return{ok:false,code:'NO_LEDGER_ENTRIES'};
 let due=0,paid=0;const normalized=[];
 for(const e of entries){const d=Number(e.due),p=Number(e.paid);if(!Number.isFinite(d)||d<0||!Number.isFinite(p)||p<0)return{ok:false,code:'INVALID_LEDGER_ENTRY'};due+=d;paid+=p;normalized.push({date:e.date||null,due:d,paid:p,balance:d-p,authority:e.authority||'USER_ENTERED'});}
 return{ok:true,status:'AMBER',totalDue:Math.round(due*100)/100,totalPaid:Math.round(paid*100)/100,arithmeticBalance:Math.round((due-paid)*100)/100,entries:normalized,finalDetermination:false,warnings:['Arithmetic balance is only reliable if the underlying support amounts, effective dates, credits and payment history are authoritative and complete.']};
}

export function buildChildSupportConnectors(result={}){
 const common={source:'CHILD_SUPPORT_CALCULATOR',calculationId:result.id||null,calculatedAt:result.at||null,calculationDate:result.date||null,status:result.level||result.status||'UNKNOWN',finalDetermination:false};
 return Object.freeze({
  SPOUSAL_SUPPORT:{...common,enabled:true,provides:['guidelineIncomeA','guidelineIncomeB','childSupportTableAmount','section7Contribution','parentingArrangement'],rule:'Use only as an input/context record; spousal entitlement, range and duration remain independently determined.'},
  PROPERTY_EQUALIZATION:{...common,enabled:true,provides:['partyIncomeContext','supportObligationContext'],rule:'Context only. Never change property classification, exemptions, tracing or equalization automatically.'},
  COURT_FEES:{...common,enabled:true,provides:['proceedingIssue','calculationDate'],rule:'Routing context only. Fee amounts require a separate current Court source and effective-date gate.'},
  DEADLINES:{...common,enabled:true,provides:['issue','calculationDate','reviewFlags'],rule:'May create a review/task trigger. Never invent a filing/service deadline from a calculator result.'}
 });
}
