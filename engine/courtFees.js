export const COURT_FEES_VERIFIED_AT='2026-12-02';
export const COURT_FEE_SOURCE=Object.freeze({
  id:'AB-COURT-FEES-2026-12-02',
  authority:'Government of Alberta — Court fees',
  verifiedAt:COURT_FEES_VERIFIED_AT,
  sourceUrl:'https://www.alberta.ca/court-fees',
  note:'Official Alberta court-fees page checked 2026-12-02. Family/divorce form routing is cross-checked against current Court of King’s Bench family forms.'
});
export const FEE_WAIVER_SOURCE=Object.freeze({
  id:'AB-FEE-WAIVER-JULY-2026-CHECKED-2026-12-02',
  authority:'Government of Alberta — Waiving a filing fee',
  verifiedAt:COURT_FEES_VERIFIED_AT,
  sourceUrl:'https://www.alberta.ca/waive-filing-fee',
  formUrl:'https://www.alberta.ca/system/files/cjs-fee-waiver-application-july-2026.pdf',
  formVersion:'July 2026'
});

const fee=(key,label,court,amount,components,forms=[],extra={})=>Object.freeze({
  key,label,court,fee:amount,components:Object.freeze(components.map(x=>Object.freeze([...x]))),forms:Object.freeze(forms),
  source:'Government of Alberta — Court fees',sourceUrl:COURT_FEE_SOURCE.sourceUrl,verifiedAt:COURT_FEES_VERIFIED_AT,
  waiver:amount===0?'N/A':(extra.waiver||'MAY_BE_AVAILABLE'),...extra
});

export const FAMILY_COURT_FEES=Object.freeze({
  FLA_CLAIM:fee('FLA_CLAIM','Start a Family Law Act claim','Alberta Court of Justice or Court of King’s Bench',100,[['Filing fee',100]],['Claim – Family Law Act (FL-10) or applicable Family Application route']),
  FLA_RESPONSE:fee('FLA_RESPONSE','Respond to a Family Law Act claim','Alberta Court of Justice or Court of King’s Bench',0,[['Response filing fee',0]],['Response – Family Law Act (FL-11)']),
  DIVORCE_CLAIM:fee('DIVORCE_CLAIM','Start a divorce','Court of King’s Bench',310,[['Court commencement fee',300],['Federal Central Registry registration',10]],['Statement of Claim for Divorce (FL-01)']),
  DIVORCE_PROPERTY:fee('DIVORCE_PROPERTY','Start divorce and property division together','Court of King’s Bench',310,[['Divorce commencement / registry fee',310]],['Statement of Claim for Divorce and Division of Family Property (FL-03)'],{note:'The combined divorce/property claim uses the divorce commencement fee.'}),
  PROPERTY_CLAIM:fee('PROPERTY_CLAIM','Start a family-property claim','Court of King’s Bench',300,[['Statement of Claim / commencement fee',300]],['Statement of Claim for Division of Family Property (FL-02)']),
  DEFENCE:fee('DEFENCE','File a defence to a divorce / property claim','Court of King’s Bench',100,[['Statement of Defence',100]],['Statement of Defence (FL-04)']),
  COUNTERCLAIM_ONLY:fee('COUNTERCLAIM_ONLY','File a counterclaim','Court of King’s Bench',200,[['Counterclaim',200]],['Applicable counterclaim form (FL-05 / FL-06 / FL-07)'],{note:'The counterclaim fee is in addition to the $100 Statement of Defence fee when both are payable.'}),
  DEFENCE_COUNTERCLAIM:fee('DEFENCE_COUNTERCLAIM','File a defence and counterclaim together','Court of King’s Bench',300,[['Statement of Defence',100],['Counterclaim',200]],['Statement of Defence (FL-04)','Applicable counterclaim form (FL-05 / FL-06 / FL-07)']),
  APPLICATION_EXISTING:fee('APPLICATION_EXISTING','Make an application in an existing case','Court of King’s Bench or applicable Alberta court',100,[['Application in the course of an action or proceeding',100]],['Form depends on the existing case and issue']),
  SET_TRIAL:fee('SET_TRIAL','Set a matter for trial','Court of King’s Bench',600,[['Set matter for trial',600]],['Court-directed trial-setting process']),
  LONG_TRIAL_DAILY:fee('LONG_TRIAL_DAILY','Daily trial fee for a civil trial lasting 5 days or more','Court of King’s Bench',250,[['Daily trial fee',250]],['Applies per trial day where the current fee rule applies'],{waiver:'CHECK_CURRENT_WAIVER_SCOPE',note:'This is a daily fee, not a one-time filing fee.'}),
  FILE_SEARCH:fee('FILE_SEARCH','Search or inspect a court file','Alberta courts',25,[['Search / inspect file',25]],[],{waiver:'NOT_USUALLY_COVERED',note:'Alberta’s fee-waiver information warns that some other costs, including search requests, may still have to be paid.'}),
  EXTRA_PROV_CUSTODY:fee('EXTRA_PROV_CUSTODY','Apply under the Extra-provincial Enforcement of Custody Orders Act','Alberta Court of Justice or Court of King’s Bench',100,[['Application fee',100]],['Process-specific application']),
  APPEAL_APPLICATION:fee('APPEAL_APPLICATION','Make an application during an appeal','Court of Appeal of Alberta',100,[['Application in the course of an appeal',100]],['Does not include an application for permission to appeal']),
  APPEAL_PERMISSION:fee('APPEAL_PERMISSION','Apply for permission to appeal','Court of Appeal of Alberta',600,[['Application for permission to appeal',600]],[]),
  APPEAL_NOTICE:fee('APPEAL_NOTICE','File a Notice of Appeal where permission is not required','Court of Appeal of Alberta',600,[['Notice of Appeal',600]],[])
});

export const FEE_WAIVER_THRESHOLDS=Object.freeze([
  {people:1,annual:35188,monthly:2932},
  {people:2,annual:43807,monthly:3651},
  {people:3,annual:53857,monthly:4488},
  {people:4,annual:65388,monthly:5449},
  {people:5,annual:74163,monthly:6180},
  {people:6,annual:83643,monthly:6970},
  {people:7,annual:93124,monthly:7760}
].map(Object.freeze));

export const RELATED_CASE_COSTS=Object.freeze([
  Object.freeze({key:'SERVICE',label:'Serving documents',display:'Varies',why:'You may need proof that Court documents were properly served.',appliesTo:['CHILD','SPOUSAL','PROPERTY','COURT_PREP']}),
  Object.freeze({key:'COMMISSIONER_NOTARY',label:'Commissioner / Notary',display:'Varies',why:'Some sworn or affirmed documents may need a commissioner or notary.',appliesTo:['CHILD','SPOUSAL','PROPERTY','COURT_PREP']}),
  Object.freeze({key:'COPIES',label:'Copies / certified copies',display:'Varies',why:'Paper or certified copies may be needed depending on the filing or evidence.',appliesTo:['CHILD','SPOUSAL','PROPERTY','COURT_PREP']}),
  Object.freeze({key:'TRANSCRIPT',label:'Court transcript',display:'Varies',why:'Only needed in some hearings, reviews or appeals.',appliesTo:['COURT_PREP','APPEAL']}),
  Object.freeze({key:'PROPERTY_APPRAISAL',label:'House / land appraisal',display:'Varies',why:'May be useful when real-estate value is disputed.',appliesTo:['PROPERTY']}),
  Object.freeze({key:'BUSINESS_VALUATION',label:'Business valuation',display:'Varies',why:'May be useful when a business interest or its value is disputed.',appliesTo:['PROPERTY','SPOUSAL']}),
  Object.freeze({key:'PENSION_VALUATION',label:'Pension valuation / plan information',display:'Varies',why:'Some pension division questions need plan-specific valuation information.',appliesTo:['PROPERTY']}),
  Object.freeze({key:'EXPERT',label:'Expert report',display:'Varies',why:'Only if expert evidence is actually needed.',appliesTo:['CHILD','SPOUSAL','PROPERTY','COURT_PREP']}),
  Object.freeze({key:'MEDIATION',label:'Mediation / dispute resolution',display:'Free or varies',why:'Some public options may be free; private services can charge.',appliesTo:['CHILD','SPOUSAL','PROPERTY','COURT_PREP']}),
  Object.freeze({key:'LEGAL_HELP',label:'Lawyer / legal help',display:'Varies',why:'Optional or situation-dependent; fees depend on the provider and service.',appliesTo:['CHILD','SPOUSAL','PROPERTY','COURT_PREP']})
]);

export function listFamilyCourtFees(){return Object.values(FAMILY_COURT_FEES).map(x=>({...x,components:x.components.map(y=>[...y]),forms:[...x.forms]}));}
export function listRelatedCaseCosts(context='COURT_PREP'){
  const c=String(context||'COURT_PREP').toUpperCase();
  return RELATED_CASE_COSTS.filter(x=>x.appliesTo.includes(c)||x.appliesTo.includes('COURT_PREP')).map(x=>({...x,appliesTo:[...x.appliesTo]}));
}
export function getFamilyCourtFee(key){
  const x=FAMILY_COURT_FEES[key];
  if(!x)return {ok:false,status:'NEEDS_MORE_INFORMATION',message:'Choose what you are trying to file before relying on a fee amount.',verifiedAt:COURT_FEES_VERIFIED_AT,sourceUrl:COURT_FEE_SOURCE.sourceUrl};
  return {ok:true,status:'LOOKS_STRAIGHTFORWARD',...x,components:x.components.map(y=>[...y]),forms:[...x.forms],notTotalCaseCost:true};
}

export function assessFeeWaiver({householdSize,grossAnnualIncome,grossMonthlyIncome,businessOrEstate=false,legalAidCertificate=false,joinedPartyCanPay=false}={}){
  if(legalAidCertificate)return {status:'LIKELY_FEE_EXEMPT',title:'You may already have a filing-fee exemption',message:'A Legal Aid certificate can qualify for a court filing-fee exemption. Bring proof when filing.',needsRegistryConfirmation:true,verifiedAt:COURT_FEES_VERIFIED_AT,source:FEE_WAIVER_SOURCE};
  if(businessOrEstate)return {status:'NOT_ELIGIBLE_UNDER_PERSONAL_WAIVER',title:'This personal fee-waiver process does not apply',message:'Alberta says a person representing a business or estate cannot use this personal filing-fee waiver process.',verifiedAt:COURT_FEES_VERIFIED_AT,source:FEE_WAIVER_SOURCE};
  if(joinedPartyCanPay)return {status:'NEEDS_CLOSER_REVIEW',title:'Another joined party may be able to pay the fee',message:'The current official form requires the applicant to declare that no other party joined with them in the action is able to pay the applicable court fees. Confirm this before preparing the waiver package.',needsRegistryConfirmation:true,verifiedAt:COURT_FEES_VERIFIED_AT,source:FEE_WAIVER_SOURCE};
  const rawSize=Number(householdSize);
  if(!Number.isFinite(rawSize)||rawSize<1)return {status:'NEEDS_MORE_INFORMATION',title:'Add your household size',message:'Household size is needed to check the current income threshold.',verifiedAt:COURT_FEES_VERIFIED_AT,source:FEE_WAIVER_SOURCE};
  const size=Math.max(1,Math.floor(rawSize));
  const row=FEE_WAIVER_THRESHOLDS.find(x=>x.people===Math.min(size,7));
  const annual=Number(grossAnnualIncome)||0,monthly=Number(grossMonthlyIncome)||0;
  if(annual<=0&&monthly<=0)return {status:'NEEDS_MORE_INFORMATION',title:'Add household income',message:'Use gross household income before deductions.',threshold:row,verifiedAt:COURT_FEES_VERIFIED_AT,source:FEE_WAIVER_SOURCE};
  const under=annual>0?annual<row.annual:monthly<row.monthly;
  return {status:under?'MAY_QUALIFY':'ABOVE_PUBLISHED_THRESHOLD',title:under?'You may qualify to ask for a fee waiver':'Your income is above the published waiver threshold',message:under?'The Registry still decides the application. You will need the completed form and proof of household income.':'Based only on the income entered, the published income threshold is not met. Other fee-exempt situations may still exist.',threshold:row,needsRegistryConfirmation:true,verifiedAt:COURT_FEES_VERIFIED_AT,source:FEE_WAIVER_SOURCE};
}

export function buildCaseCostPlan({feeKey='',context='COURT_PREP',actualCosts=[]}={}){
  const official=getFamilyCourtFee(feeKey);
  const clean=(Array.isArray(actualCosts)?actualCosts:[]).slice(0,100).map((x,i)=>({id:String(x?.id||`cost-${i+1}`),key:String(x?.key||'OTHER'),label:String(x?.label||'Other cost'),amount:Math.max(0,Number(x?.amount)||0),note:String(x?.note||'')}));
  const variableKnown=clean.reduce((a,x)=>a+x.amount,0);
  const filingKnown=official.ok?Number(official.fee)||0:0;
  return Object.freeze({
    ok:true,feeKey:official.ok?feeKey:null,officialFee:official.ok?official:null,context:String(context||'COURT_PREP').toUpperCase(),actualCosts:Object.freeze(clean.map(Object.freeze)),
    filingKnown,variableKnown,knownTotal:filingKnown+variableKnown,unknownRelatedCosts:Object.freeze(listRelatedCaseCosts(context).filter(x=>!clean.some(c=>c.key===x.key))),
    verifiedAt:COURT_FEES_VERIFIED_AT,sourceUrl:COURT_FEE_SOURCE.sourceUrl,notFinalTotal:true
  });
}

export function feeKeyForChildCourtRoute(route){
  const r=String(route||'').toUpperCase();
  if(r==='FLA_NEW')return 'FLA_CLAIM';
  if(r==='DIVORCE_ACTIVE')return 'APPLICATION_EXISTING';
  return null;
}
export function feeKeyForSpousalCourtPath(routeInfo={}){
  const forms=(routeInfo?.forms||[]).join(' | ').toLowerCase();
  if(forms.includes('claim — family law act')||forms.includes('claim - family law act'))return 'FLA_CLAIM';
  if(forms.includes('application for spousal support')||forms.includes('application to change spousal support'))return 'APPLICATION_EXISTING';
  return null;
}
export function feeKeyForPropertyCourtPath(routeInfo={}){
  const forms=(routeInfo?.forms||[]).join(' | ').toLowerCase();
  if(forms.includes('fl-03'))return 'DIVORCE_PROPERTY';
  if(forms.includes('fl-02'))return 'PROPERTY_CLAIM';
  if(forms.includes('fl-04')&&(forms.includes('fl-06')||forms.includes('fl-07')))return 'DEFENCE_COUNTERCLAIM';
  if(forms.includes('fl-04'))return 'DEFENCE';
  if(forms.includes('fl-06')||forms.includes('fl-07'))return 'COUNTERCLAIM_ONLY';
  return null;
}


export function buildFeeWaiverPackage({feeKey='',householdSize,grossAnnualIncome,grossMonthlyIncome,businessOrEstate=false,legalAidCertificate=false,joinedPartyCanPay=false,partnerInHousehold=false,unemployed=false}={}){
  const fee=getFamilyCourtFee(feeKey);
  const assessment=assessFeeWaiver({householdSize,grossAnnualIncome,grossMonthlyIncome,businessOrEstate,legalAidCertificate,joinedPartyCanPay});
  const eligibilityReady=['MAY_QUALIFY','LIKELY_FEE_EXEMPT'].includes(assessment.status);
  const canPrepare=eligibilityReady&&fee.ok;
  const docs=[
    'Completed official Application for Fee Waiver and Statement of Finances',
    'Most recent tax return or Notice of Assessment, OR pay stubs / other proof of income from the last 3 months for all income sources'
  ];
  if(partnerInHousehold)docs.push('Spouse / common-law partner / adult interdependent partner: pay stubs or other proof of income from the last 3 months for all income sources');
  if(unemployed)docs.push('Proof of the source and amount of current income, such as Employment Insurance or social-assistance documentation');
  docs.push('Any other documents needed to explain the household financial situation');
  const filingContext=fee.ok?`${fee.label} — published filing fee ${fee.fee}`:'Exact filing route still needs confirmation before relying on a filing-fee amount';
  return Object.freeze({
    ok:canPrepare,
    status:assessment.status,
    title:canPrepare?'Fee-waiver package ready for review':(!fee.ok&&eligibilityReady?'Confirm what you are filing first':assessment.title),
    assessment:Object.freeze(structuredClone(assessment)),
    preparedAnswers:Object.freeze({householdSize:Number(householdSize)||null,grossAnnualIncome:Number(grossAnnualIncome)||null,grossMonthlyIncome:Number(grossMonthlyIncome)||null,businessOrEstate:!!businessOrEstate,legalAidCertificate:!!legalAidCertificate,joinedPartyCanPay:!!joinedPartyCanPay,partnerInHousehold:!!partnerInHousehold,unemployed:!!unemployed}),
    feeKey:fee.ok?feeKey:null,
    filingFee:fee.ok?fee.fee:null,
    filingLabel:fee.ok?fee.label:null,
    filingContext,
    officialForm:Object.freeze({title:'Application for Fee Waiver and Statement of Finances',url:FEE_WAIVER_SOURCE.formUrl,version:FEE_WAIVER_SOURCE.formVersion}),
    instructions:Object.freeze([
      'Use this only when you are asking to waive a Court filing fee because paying it would be difficult.',
      'Submit the fee-waiver application at the same Court Registry where you plan to file the documents whose filing fee you want waived.',
      'The Registry decides whether the filing fee is waived.',
      'The official form includes a solemn declaration before a Commissioner for Oaths. Follow the form / Registry instructions and do not treat this app as the commissioning step.',
      'If granted, the current July 2026 form records an expiry date six months from the date of granting.',
      'A filing-fee waiver does not automatically remove other costs such as searches, photocopies, service, commissioning, valuations or legal help.',
      'This is different from asking the Court to waive or defer Family Focused Protocol / pre-court mandatory requirements.'
    ]),
    documentChecklist:Object.freeze(docs),
    packageSections:Object.freeze([
      'Official fee-waiver form',
      'Plain-language filing context and current published fee',
      'Household-size and income check used by this app',
      'Proof-of-income checklist',
      'Submission instruction: same Court Registry as the filing',
      'Commissioner-for-Oaths reminder for the form declaration',
      'Reminder that the Registry makes the decision'
    ]),
    sameRegistryRequired:true,
    registryDecisionRequired:true,
    notFiled:true,
    notApproved:true,
    verifiedAt:COURT_FEES_VERIFIED_AT,
    source:FEE_WAIVER_SOURCE
  });
}
