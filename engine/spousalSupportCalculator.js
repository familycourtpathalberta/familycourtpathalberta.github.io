export const SSAG_STATUS = Object.freeze({
  STRAIGHTFORWARD:'LOOKS_STRAIGHTFORWARD',
  MORE_INFO:'NEEDS_MORE_INFORMATION',
  JUDGE_REVIEW:'MAY_NEED_JUDGE_OR_LEGAL_REVIEW'
});

const clamp=(v,min,max)=>Math.min(max,Math.max(min,Number(v)||0));
const round2=v=>Math.round((Number(v)+Number.EPSILON)*100)/100;

export function estimateAlbertaEmploymentNet2026({employmentIncome=0,spousalSupportPaid=0,spousalSupportReceived=0}={}){
  const gross=Math.max(0,Number(employmentIncome)||0);
  const paid=Math.max(0,Number(spousalSupportPaid)||0),received=Math.max(0,Number(spousalSupportReceived)||0);
  const cpp1=Math.min(4230.45,Math.max(0,Math.min(gross,74600)-3500)*0.0595);
  const cppBase=Math.min(3519.45,Math.max(0,Math.min(gross,74600)-3500)*0.0495);
  const cppEnh1=Math.max(0,cpp1-cppBase);
  const cpp2=Math.min(416,Math.max(0,Math.min(gross,85000)-74600)*0.04);
  const ei=Math.min(1123.07,Math.min(gross,68900)*0.0163);
  const taxable=Math.max(0,gross-paid+received-cppEnh1-cpp2);
  const fedBrackets=[[58523,.14],[117045,.205],[181440,.26],[258482,.29],[Infinity,.33]];
  const abBrackets=[[61200,.08],[154259,.10],[185111,.12],[246813,.13],[370220,.14],[Infinity,.15]];
  const bracketTax=(income,brackets)=>{let tax=0,prev=0;for(const [top,rate] of brackets){const slice=Math.max(0,Math.min(income,top)-prev);tax+=slice*rate;if(income<=top)break;prev=top;}return tax};
  let bpa=16452;
  if(taxable>181440)bpa=taxable>=258482?14829:16452-(16452-14829)*((taxable-181440)/(258482-181440));
  const cea=Math.min(1501,gross);
  const fedCredits=.14*(bpa+cea+cppBase+ei);
  const abCredits=.08*(22769+cppBase+ei);
  const federal=Math.max(0,bracketTax(taxable,fedBrackets)-fedCredits);
  const alberta=Math.max(0,bracketTax(taxable,abBrackets)-abCredits);
  const incomeTax=federal+alberta;
  const cashNet=gross-incomeTax-cpp1-cpp2-ei-paid+received;
  return{gross,taxable,cpp1:round2(cpp1),cpp2:round2(cpp2),ei:round2(ei),federalTax:round2(federal),albertaTax:round2(alberta),incomeTax:round2(incomeTax),cashNet:round2(cashNet),model:'2026_AB_EMPLOYMENT_WORKING_ESTIMATE'};
}

function solveEqualNetCap(payorIncome,recipientIncome){
  const max=Math.max(0,payorIncome-recipientIncome),f=s=>{
    const p=estimateAlbertaEmploymentNet2026({employmentIncome:payorIncome,spousalSupportPaid:s}).cashNet;
    const r=estimateAlbertaEmploymentNet2026({employmentIncome:recipientIncome,spousalSupportReceived:s}).cashNet;
    return p-r;
  };
  if(f(0)<=0)return 0;let lo=0,hi=max;
  for(let i=0;i<80;i++){const m=(lo+hi)/2;if(f(m)>0)lo=m;else hi=m;}
  return round2((lo+hi)/2);
}

export function calculateWithoutChildSsag({payorIncome=0,recipientIncome=0,yearsTogether=0,recipientAge=0,entitlementEstablished=false,incomeComplex=false}={}){
  const p=Math.max(0,Number(payorIncome)||0),r=Math.max(0,Number(recipientIncome)||0),yrs=Math.max(0,Number(yearsTogether)||0),age=Math.max(0,Number(recipientAge)||0);
  const warnings=[];
  if(!entitlementEstablished)return{ok:false,status:SSAG_STATUS.MORE_INFO,code:'ENTITLEMENT_NOT_ESTABLISHED',warnings:['Amount and duration come after entitlement is agreed or decided.']};
  if(p<=r)return{ok:true,status:SSAG_STATUS.MORE_INFO,formula:'WITHOUT_CHILD',lowMonthly:0,midMonthly:0,highMonthly:0,warnings:['The person identified as payor does not have the higher income. Confirm who may pay support and the income figures.'],finalDetermination:false};
  if(yrs<=0)return{ok:false,status:SSAG_STATUS.MORE_INFO,code:'YEARS_REQUIRED',warnings:['Length of cohabitation is needed.']};
  if(p<20000)return{ok:true,status:SSAG_STATUS.JUDGE_REVIEW,formula:'WITHOUT_CHILD',lowMonthly:0,midMonthly:0,highMonthly:0,warnings:['Payor income is below the SSAG $20,000 floor. Formula outcomes are generally not used automatically; exceptional cases can still exist.'],finalDetermination:false};
  if(p<30000)warnings.push('Payor income is between $20,000 and $30,000. Ability-to-pay concerns may justify an amount below the ordinary formula range.');
  if(p>350000)warnings.push('Payor income is above the SSAG $350,000 ceiling. The formula should not be automatically applied to income above the ceiling; individual adjustment is required.');
  if(incomeComplex)warnings.push('Income is not ordinary employment income. Tax/net-income cap estimates need review.');
  const formulaPayor=Math.min(p,350000),diff=Math.max(0,formulaPayor-r),y=Math.min(yrs,25);
  const lowPct=Math.min(.375,.015*y),midPct=Math.min(.4375,.0175*y),highPct=Math.min(.5,.02*y);
  let low=diff*lowPct,mid=diff*midPct,high=diff*highPct;
  const netCap=solveEqualNetCap(formulaPayor,r);
  if(high>netCap){high=netCap;warnings.push('The high end was limited by the net-income equalization cap using the bundled 2026 Alberta employment-income tax estimator.');}
  if(mid>high)mid=(low+high)/2;if(low>high)low=high;
  const indefinite=yrs>=20||(yrs>=5&&(yrs+age)>=65);
  const duration=indefinite?{type:'INDEFINITE_NOT_SPECIFIED',label:'Indefinite (duration not specified)',lowYears:null,highYears:null,reason:yrs>=20?'Relationship lasted 20 years or more.':'Rule of 65 applies.'}:{type:'RANGE',label:`${round2(yrs*.5)} to ${round2(yrs)} years`,lowYears:round2(yrs*.5),highYears:round2(yrs),reason:'0.5 to 1 year of support for each year of cohabitation.'};
  return{ok:true,status:warnings.length?SSAG_STATUS.MORE_INFO:SSAG_STATUS.STRAIGHTFORWARD,formula:'WITHOUT_CHILD',formulaPayorIncome:formulaPayor,incomeDifference:round2(diff),percentages:{low:round2(lowPct*100),mid:round2(midPct*100),high:round2(highPct*100)},lowAnnual:round2(low),midAnnual:round2(mid),highAnnual:round2(high),lowMonthly:round2(low/12),midMonthly:round2(mid/12),highMonthly:round2(high/12),duration,netIncomeCapAnnual:netCap,warnings,advisoryOnly:true,finalDetermination:false};
}

function indiAtSupport({payorIncome,recipientIncome,supportAnnual,payorChildDeduction,recipientChildDeduction,payorSection7,recipientSection7,recipientBenefits}){
  const pTax=estimateAlbertaEmploymentNet2026({employmentIncome:payorIncome,spousalSupportPaid:supportAnnual});
  const rTax=estimateAlbertaEmploymentNet2026({employmentIncome:recipientIncome,spousalSupportReceived:supportAnnual});
  const p=Math.max(0,pTax.cashNet-payorChildDeduction-payorSection7);
  const r=Math.max(0,rTax.cashNet-recipientChildDeduction-recipientSection7+recipientBenefits);
  const combined=p+r;return{payor:p,recipient:r,combined,recipientShare:combined>0?r/combined:0,pTax,rTax};
}
function solveIndiTarget(input,target){
  const zero=indiAtSupport({...input,supportAnnual:0});if(zero.recipientShare>=target)return{supportAnnual:0,...zero};
  let lo=0,hi=Math.max(0,input.payorIncome);let hiState=indiAtSupport({...input,supportAnnual:hi});
  if(hiState.recipientShare<target)return{supportAnnual:hi,...hiState,unreachable:true};
  for(let i=0;i<80;i++){const m=(lo+hi)/2,s=indiAtSupport({...input,supportAnnual:m});if(s.recipientShare<target)lo=m;else hi=m;}
  const amt=(lo+hi)/2;return{supportAnnual:round2(amt),...indiAtSupport({...input,supportAnnual:amt})};
}

export function calculateWithChildSsagWorking({payorIncome=0,recipientIncome=0,payorChildDeductionAnnual=0,recipientChildDeductionAnnual=0,payorSection7Annual=0,recipientSection7Annual=0,recipientBenefitsAnnual=0,yearsTogether=0,yearsUntilYoungestFullTimeSchool=0,yearsUntilYoungestFinishesHighSchool=0,entitlementEstablished=false,incomeComplex=false,childArrangement='UNKNOWN'}={}){
  const p=Math.max(0,Number(payorIncome)||0),r=Math.max(0,Number(recipientIncome)||0),yrs=Math.max(0,Number(yearsTogether)||0);
  if(!entitlementEstablished)return{ok:false,status:SSAG_STATUS.MORE_INFO,code:'ENTITLEMENT_NOT_ESTABLISHED',warnings:['Amount and duration come after entitlement is agreed or decided.']};
  if(p<=r)return{ok:false,status:SSAG_STATUS.MORE_INFO,code:'HIGHER_INCOME_NOT_CONFIRMED',formula:'WITH_CHILD',warnings:['Confirm which person has the higher income before using the children-involved calculation.'],finalDetermination:false};
  const arrangement=String(childArrangement||'UNKNOWN').toUpperCase();
  const variantMessage={
    SHARED:'The children spend a lot of time with both of you. That uses a different support calculation, so the basic children-involved range should not be shown here.',
    SPLIT:'Some children live mainly with each of you. That uses a different support calculation, so the basic children-involved range should not be shown here.',
    PRIMARY_PAYOR:'The children live mostly with the higher-income person. That uses a different support calculation, so the basic children-involved range should not be shown here.',
    ADULT_CHILD:'All dependent children are adults. The ordinary children-involved calculation may not fit and needs a closer look.',
    UNKNOWN:'We need to know where the children usually live before choosing the correct support calculation.'
  };
  if(arrangement!=='PRIMARY_RECIPIENT')return{ok:false,status:SSAG_STATUS.JUDGE_REVIEW,code:'WITH_CHILD_VARIANT_REQUIRED',variant:arrangement,formula:'WITH_CHILD',warnings:[variantMessage[arrangement]||variantMessage.UNKNOWN],advisoryOnly:true,finalDetermination:false};
  if(p<20000)return{ok:false,status:SSAG_STATUS.JUDGE_REVIEW,code:'BELOW_FLOOR',formula:'WITH_CHILD',warnings:['The higher income is below the usual $20,000 calculation floor. A normal range should not be shown automatically; exceptional cases can still exist.'],advisoryOnly:true,finalDetermination:false};
  const warnings=['With-child SSAG calculations depend on net incomes, tax effects, child support, deductions, benefits and credits. This build uses a transparent 2026 Alberta employment-income estimator and must be reviewed when actual tax/benefit information differs.'];
  if(p<30000)warnings.push('The higher income is between $20,000 and $30,000. Ability-to-pay concerns may justify an amount below the ordinary formula range.');
  if(incomeComplex)warnings.push('Complex/non-employment income requires a more detailed income and tax review before relying on the range.');
  if(p>350000)warnings.push('Payor income is above the SSAG ceiling; individual adjustment is required.');
  const base={payorIncome:Math.min(p,350000),recipientIncome:r,payorChildDeduction:Math.max(0,Number(payorChildDeductionAnnual)||0),recipientChildDeduction:Math.max(0,Number(recipientChildDeductionAnnual)||0),payorSection7:Math.max(0,Number(payorSection7Annual)||0),recipientSection7:Math.max(0,Number(recipientSection7Annual)||0),recipientBenefits:Math.max(0,Number(recipientBenefitsAnnual)||0)};
  const low=solveIndiTarget(base,.40),mid=solveIndiTarget(base,.43),high=solveIndiTarget(base,.46);
  if(low.unreachable||mid.unreachable||high.unreachable)warnings.push('One or more INDI targets could not be reached within the working ability-to-pay bound.');
  const schoolLow=Math.max(0,Number(yearsUntilYoungestFullTimeSchool)||0),schoolHigh=Math.max(0,Number(yearsUntilYoungestFinishesHighSchool)||0);
  const lowYears=Math.max(yrs*.5,schoolLow),highYears=Math.max(yrs,schoolHigh);
  const duration={type:'INITIAL_INDEFINITE_WITH_LIMITS',label:`Initial order usually indefinite; working cumulative limits ${round2(lowYears)} to ${round2(highYears)} years`,lowYears:round2(lowYears),highYears:round2(highYears),reason:'Longer of the relationship-length test and the age-of-children test at each end.'};
  const needsCloserReview=incomeComplex||p<30000||p>350000||low.unreachable||mid.unreachable||high.unreachable;
  return{ok:true,status:needsCloserReview?SSAG_STATUS.JUDGE_REVIEW:SSAG_STATUS.MORE_INFO,formula:'WITH_CHILD',childArrangement:'PRIMARY_RECIPIENT',lowAnnual:round2(low.supportAnnual),midAnnual:round2(mid.supportAnnual),highAnnual:round2(high.supportAnnual),lowMonthly:round2(low.supportAnnual/12),midMonthly:round2(mid.supportAnnual/12),highMonthly:round2(high.supportAnnual/12),recipientSharePct:{low:round2(low.recipientShare*100),mid:round2(mid.recipientShare*100),high:round2(high.recipientShare*100)},duration,warnings,workingTaxModel:'2026 Alberta employment-income estimate',advisoryOnly:true,finalDetermination:false};
}



export function assessSpousalRangeChangeFactors(input={}){
  const yes=v=>v===true||String(v||'').toLowerCase()==='yes';
  const hasChildren=!!input.hasDependentChildren;
  const factors=[];
  const evidence=[];
  const nextActions=[];
  const add=(code,title,why,level='MORE_INFO',docs=[],actions=[])=>{
    factors.push({code,title,why,level});
    for(const d of docs)if(!evidence.includes(d))evidence.push(d);
    for(const a of actions)if(!nextActions.includes(a))nextActions.push(a);
  };

  if(yes(input.complexIncome))add(
    'COMPLEX_INCOME',
    'Income is harder to work out',
    'Business, self-employment, bonuses, commissions, investments or income that changes a lot can make the income number used in the range unreliable.',
    'MORE_INFO',
    ['Tax returns and Notices of Assessment / Reassessment','Business or corporate financial records, if applicable','Recent pay records, contracts, commission/bonus records or other proof of current income'],
    ['VERIFY_INCOME']
  );
  if(yes(input.incomeChanged))add(
    'INCOME_CHANGED',
    'Someone’s income changed a lot',
    'A major job, income, retirement or work-capacity change can make an older range stale. The calculation should be run again using reliable current income.',
    'MORE_INFO',
    ['Proof of the income change and when it happened','Recent pay records or current income documents'],
    ['RECALCULATE']
  );
  if(yes(input.priorSupport))add(
    'PRIOR_SUPPORT',
    'There are support obligations from another relationship',
    'Money already required for children or a former partner from an earlier relationship can affect how much is realistically available and may require a calculation adjustment.',
    'MORE_INFO',
    ['Existing child or spousal support orders / agreements from the earlier relationship','Proof of amounts actually being paid'],
    ['VERIFY_PRIOR_SUPPORT']
  );
  if(yes(input.heavyFamilyDebt))add(
    'HEAVY_FAMILY_DEBT',
    'One person is carrying unusually large family debt',
    'Debt does not automatically reduce support. It may matter in limited situations, especially where family debts are unusually large compared with the assets left after separation.',
    'JUDGE_REVIEW',
    ['A full list of family debts and assets','Statements showing current debt balances and required payments','Property-division documents showing who received which assets and debts'],
    ['REVIEW_DEBT_AND_PROPERTY']
  );
  if(yes(input.temporaryHousingCosts))add(
    'TEMPORARY_HOUSING_COSTS',
    'One person is temporarily carrying major family bills',
    'Mortgage, housing or other major family payments while property is being sold or sorted out can matter to a short-term support decision.',
    'MORE_INFO',
    ['Mortgage / rent statements and proof of payment','Statements for major family bills being paid','Information about the expected sale or property-resolution timing'],
    ['REVIEW_TEMPORARY_CASH_FLOW']
  );
  if(yes(input.illnessDisability))add(
    'ILLNESS_DISABILITY',
    'Health seriously affects someone’s ability to work',
    'A serious or long-term illness or disability can affect both the amount and how long support may be needed. A simple range may not capture that well.',
    'JUDGE_REVIEW',
    ['Medical or functional information that actually relates to ability to work or become self-supporting','Employment or disability-benefit records, if relevant'],
    ['REVIEW_WORK_CAPACITY']
  );
  if(yes(input.careerSacrifice))add(
    'MAJOR_CAREER_SACRIFICE',
    'There was a major career or education sacrifice',
    'If one person gave up an important career, education or earning opportunity for the relationship or the other person’s career, the ordinary range may not fully reflect what happened.',
    'JUDGE_REVIEW',
    ['Employment and education history','Documents showing the career or education opportunity that was given up','Evidence of moves, caregiving or unpaid work that supported the other person’s career or business'],
    ['REVIEW_RELATIONSHIP_IMPACT']
  );
  if(yes(input.basicNeedsHardship))add(
    'BASIC_NEEDS',
    'The lower-income person cannot cover basic living costs',
    'In some shorter relationships, the ordinary numbers can be too low to cover basic needs for a reasonable transition period. This needs a closer look rather than an automatic increase.',
    'JUDGE_REVIEW',
    ['Current monthly budget and housing costs','Current income and benefit records','Documents showing essential living expenses'],
    ['REVIEW_BASIC_NEEDS']
  );
  if(yes(input.nonTaxableOrForeignIncome))add(
    'NON_TAXABLE_OR_FOREIGN',
    'The higher income has unusual tax treatment',
    'If a large part of the income is tax-free, earned outside Canada, or support payments do not receive the usual tax treatment, the normal calculation can give a misleading result.',
    'MORE_INFO',
    ['Documents showing where the income comes from and whether it is taxable','Tax returns or professional tax information for the relevant country / income source'],
    ['VERIFY_TAX_TREATMENT']
  );
  if(yes(input.specialNeedsChild))add(
    'SPECIAL_NEEDS_CHILD',
    'A child has significant special needs',
    'A child’s special needs can affect a parent’s ability to work, caregiving demands and how long support may reasonably continue.',
    'JUDGE_REVIEW',
    ['Documents showing the child’s care or support needs','Information about caregiving time and its effect on work','Child-related expense and benefit records'],
    ['OPEN_CHILD_SUPPORT','REVIEW_CAREGIVING']
  );
  if(yes(input.parentingRoleCosts))add(
    'PARENTING_ROLE_COSTS',
    'The lower-income parent needs help maintaining an important parenting role',
    'In some situations, a very low result can make it hard for a lower-income parent to maintain meaningful parenting time. This is not an automatic adjustment and needs closer review.',
    'JUDGE_REVIEW',
    ['Parenting schedule or order','Travel / housing / access costs that affect parenting time'],
    ['OPEN_CHILD_SUPPORT','REVIEW_PARENTING_COSTS']
  );
  if(yes(input.propertyOrPension))add(
    'PROPERTY_OR_PENSION',
    'A pension or major property payment is involved',
    'Property and support are separate. A large property payment or a pension already divided can still affect income, assets or whether the same income is being counted twice, so it should be reviewed instead of automatically changing support.',
    'MORE_INFO',
    ['Property agreement / order','Pension division or valuation documents','Documents showing investment or pension income now available'],
    ['OPEN_PROPERTY_CONTEXT']
  );
  if(yes(input.newPartnerOrSecondFamily))add(
    'NEW_PARTNER_OR_SECOND_FAMILY',
    'Someone has a new partner or another family to support',
    'A new relationship or second family does not automatically end or change support. It can matter depending on the reason support was ordered and the actual financial circumstances.',
    'MORE_INFO',
    ['Current household information only where it is actually relevant','Any new support obligations for children'],
    ['REVIEW_CHANGED_CIRCUMSTANCES']
  );
  if(yes(input.childSupportChanged))add(
    'CHILD_SUPPORT_CHANGED',
    'Child support ended, dropped or is about to change',
    'When child support changes, the spousal-support calculation may need to be run again using a different approach.',
    'MORE_INFO',
    ['Current child-support order / agreement','Proof of the new child-support amount or end date'],
    ['OPEN_CHILD_SUPPORT','RECALCULATE']
  );
  if(hasChildren && yes(input.childSupportUncertain))add(
    'CHILD_SUPPORT_UNCERTAIN',
    'The child-support numbers are not settled',
    'Because money for the children comes first, uncertain child-support or extra-child-expense numbers can make the spousal-support range unreliable.',
    'MORE_INFO',
    ['Verified child-support calculation or current order / agreement','Proof of extra child expenses and each parent’s share, if applicable'],
    ['OPEN_CHILD_SUPPORT']
  );

  let status=SSAG_STATUS.STRAIGHTFORWARD;
  if(factors.some(x=>x.level==='JUDGE_REVIEW'))status=SSAG_STATUS.JUDGE_REVIEW;
  else if(factors.length)status=SSAG_STATUS.MORE_INFO;

  const headline=status===SSAG_STATUS.STRAIGHTFORWARD?'Looks straightforward':status===SSAG_STATUS.JUDGE_REVIEW?'May need a judge or closer review':'Needs more information';
  const explanation=status===SSAG_STATUS.STRAIGHTFORWARD
    ?'None of the additional situations you checked appear to require a special adjustment. The working range can be used as a starting point, subject to accurate income and the facts already entered.'
    :status===SSAG_STATUS.JUDGE_REVIEW
      ?'One or more things you selected may not fit neatly inside the ordinary range. The app can prepare the facts and documents, but it should not automatically move the number up or down.'
      :'One or more things you selected could change the calculation or make the current numbers unreliable. The app should verify those facts before you rely on the range.';

  return{
    ok:true,status,headline,explanation,factors,evidence,nextActions,
    rangeCanBeReliedOnAsStartingPoint:status===SSAG_STATUS.STRAIGHTFORWARD,
    requiresRecalculation:nextActions.includes('RECALCULATE'),
    requiresChildSupportReview:nextActions.includes('OPEN_CHILD_SUPPORT'),
    requiresPropertyContext:nextActions.includes('OPEN_PROPERTY_CONTEXT')||nextActions.includes('REVIEW_DEBT_AND_PROPERTY'),
    finalDetermination:false
  };
}

export function buildSpousalRangeReviewConnectors(review={}){
  const connectors=[
    {target:'EVIDENCE',label:'Evidence',allowed:['factorReview','evidenceChecklist'],rule:'Carry only user-confirmed facts and documents.'},
    {target:'COURT_PREP',label:'Prepare for Court',allowed:['factorReview','workingRange','evidenceGaps'],rule:'Do not automatically turn a flagged circumstance into a higher or lower support amount.'}
  ];
  if(review.requiresChildSupportReview)connectors.push({target:'CHILD_SUPPORT',label:'Child Support',allowed:['childSupportChange','childRelatedCosts','specialNeedsContext'],rule:'Child support remains separate and must be verified before it changes the spousal-support working range.'});
  if(review.requiresPropertyContext)connectors.push({target:'PROPERTY_EQUALIZATION',label:'Property / Equalization',allowed:['debtAndAssetContext','pensionContext','propertyPaymentContext'],rule:'Property and support remain separate; property information is context only unless the applicable legal analysis says otherwise.'});
  return connectors;
}

export function buildSpousalAmountConnectors(result={}){
  return [
    {target:'CHILD_SUPPORT',label:'Child Support',allowed:['verifiedTableAmount','section7Contribution','parentingArrangement'],rule:'Child support has priority and must remain separately calculated. Use only verified child-support inputs.'},
    {target:'PROPERTY_EQUALIZATION',label:'Property / Equalization',allowed:['relationshipDates','agreementContext'],rule:'Do not convert property results into support automatically.'},
    {target:'EVIDENCE',label:'Evidence',allowed:['incomeDisclosure','taxRecords','childSupportRecords','agreementOrOrder'],rule:'Only user-confirmed evidence is carried forward.'},
    {target:'COURT_PREP',label:'Prepare for Court',allowed:['entitlementAssessment','ssagRange','durationRange','warnings','evidenceGaps'],rule:'Ranges are advisory and are not a Court order or final entitlement decision.'}
  ];
}
