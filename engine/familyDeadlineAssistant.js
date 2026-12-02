import {ALBERTA_LEGAL_HOLIDAYS_2026,ALBERTA_LEGAL_HOLIDAYS_2027,PROVISIONAL_HOLIDAYS,createAlbertaKingsBenchCalendar2026To2027,computeDeadline,RULES} from './deadlineService.js';

export const FAMILY_DEADLINES_VERIFIED_AT='2026-09-14';
const HOLIDAYS=new Set([...ALBERTA_LEGAL_HOLIDAYS_2026,...ALBERTA_LEGAL_HOLIDAYS_2027]);
const COVERED_YEARS=[2026,2027];
const PROVISIONAL=new Set(PROVISIONAL_HOLIDAYS);
function nearProvisional(a,b){for(const p of PROVISIONAL){const lo=addDays(p,-4),hi=addDays(p,4);if((a>=lo&&a<=hi)||(b>=lo&&b<=hi))return p}return null}

export const FAMILY_DEADLINE_SCOPE=Object.freeze({
  verifiedAt:FAMILY_DEADLINES_VERIFIED_AT,
  supported:Object.freeze([
    'Statement of Claim response periods',
    'Family Law Act response working period',
    'King’s Bench FPN2 initial response and cross-response/reply periods',
    'MIT booking-link 30-day window',
    'Family Law Act 10-day / 5-day notice-risk thresholds',
    'Selected Family Property Act limitation checks',
    'Exact Court-directed dates copied without recalculation'
  ]),
  boundaries:Object.freeze([
    'The tool does not encode every Alberta family-law deadline.',
    'The bundled Court-closure calendar covers 2026 (verified 2026-09-14) and 2027 (derived from the Interpretation Act, checked 2026-12-02); dates outside it, or near a provisional holiday, fail closed.',
    'A Court order or specific procedural direction can control over a generic rule.',
    'Limitation periods and unusual service facts can require individual legal review.'
  ])
});

function parseDate(s){
  const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s||'')); if(!m) throw new Error('Enter a valid date.');
  const d=new Date(Date.UTC(+m[1],+m[2]-1,+m[3])); if(d.toISOString().slice(0,10)!==s) throw new Error('Enter a valid date.'); return d;
}
function fmt(d){return d.toISOString().slice(0,10)}
function addDays(s,n){const d=parseDate(s);d.setUTCDate(d.getUTCDate()+n);return fmt(d)}
function addMonths(s,n){const d=parseDate(s),day=d.getUTCDate();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+n);const y=d.getUTCFullYear(),m=d.getUTCMonth();const last=new Date(Date.UTC(y,m+1,0)).getUTCDate();d.setUTCDate(Math.min(day,last));return fmt(d)}
const CAL_REASON='The verified court-closure calendar loaded in this build covers 2026 and 2027 only.';
const PROV_REASON=p=>`This date is close to ${p}, a holiday that depends on a 2027 proclamation not yet verified. Confirm the date with the Court registry.`;
function inCoverage(s){return COVERED_YEARS.includes(parseDate(s).getUTCFullYear())}
function isClosed2026(s){const d=parseDate(s);return inCoverage(s)&&(d.getUTCDay()===0||d.getUTCDay()===6||HOLIDAYS.has(s))}
function nextOpen2026(s){let x=s;if(!inCoverage(x))return {ok:false,date:s,reason:CAL_REASON};while(isClosed2026(x)){x=addDays(x,1);if(!inCoverage(x))return {ok:false,date:s,reason:CAL_REASON}}const p=nearProvisional(s,x);if(p)return {ok:false,date:x,reason:PROV_REASON(p)};return {ok:true,date:x,adjusted:x!==s}}
function previousOpen2026(s){let x=s;if(!inCoverage(x))return {ok:false,date:s,reason:CAL_REASON};while(isClosed2026(x)){x=addDays(x,-1);if(!inCoverage(x))return {ok:false,date:s,reason:CAL_REASON}}const p=nearProvisional(s,x);if(p)return {ok:false,date:x,reason:PROV_REASON(p)};return {ok:true,date:x,adjusted:x!==s}}
function daysBefore(s,n){return addDays(s,-n)}

export const DEADLINE_TYPES=Object.freeze({
  ACTION_RESPONSE:'Statement of Claim — divorce / family property',
  FLA_CLAIM_RESPONSE:'New Family Law Act claim',
  MIT_RESPONSE:'King’s Bench MIT / initial family application response',
  MIT_CROSS_RESPONSE:'Response / reply after a cross-application',
  MIT_BOOKING_LINK:'Use an MIT booking link / certification email',
  FLA_HEARING_RESPONSE_NOTICE:'Family Law Act response materials before hearing',
  FLA_HEARING_REPLY_NOTICE:'Reply to respondent’s additional request before hearing',
  PROPERTY_AIP_LIMIT:'Adult interdependent partner — possible property claim limitation',
  PROPERTY_SPOUSE_SEPARATION_LIMIT:'Married spouse — possible separation-based property limitation',
  PROPERTY_TRANSFER_LIMIT:'Property transfer / gift that may defeat a claim',
  COURT_DIRECTED:'Exact date written in a Court order / notice'
});

function actionResponse(serviceDate,serviceLocation){
  let raw,period;
  if(serviceLocation==='ALBERTA'){raw=addDays(serviceDate,20);period='20 days';}
  else if(serviceLocation==='CANADA'){raw=addMonths(serviceDate,1);period='1 month';}
  else if(serviceLocation==='OUTSIDE_CANADA'){raw=addMonths(serviceDate,2);period='2 months';}
  else return {ok:false,status:'NEEDS_MORE_INFORMATION',title:'Where were you served?',message:'The response period changes depending on where service happened.'};
  const adj=nextOpen2026(raw); if(!adj.ok)return {ok:false,status:'MAY_NEED_CLOSER_REVIEW',title:'Calendar year needs a fresh source check',message:adj.reason,rawDueDate:raw};
  return {ok:true,status:'LOOKS_STRAIGHTFORWARD',title:'Working response deadline',dueDate:adj.date,rawDueDate:raw,calendarAdjusted:adj.adjusted,period,sourceAuthority:'Alberta Rules of Court rr. 3.31, 13.3 and 13.4; current Alberta divorce-response guidance',verifiedAt:FAMILY_DEADLINES_VERIFIED_AT,hardDeadline:true};
}

function flaClaimResponse(serviceDate,serviceLocation,courtDate){
  const base=actionResponse(serviceDate,serviceLocation); if(!base.ok)return base;
  const out={...base,title:'Working Family Law Act response date',sourceAuthority:'Alberta.ca — Respond to a Family Law Act Application; Alberta Rules of Court rr. 12.18–12.19',hardDeadline:false,notes:['Current Alberta guidance says to prepare within the 20-day / 1-month / 2-month period unless extra time is agreed. The hearing date and service requirements still matter.']};
  if(courtDate){const risk=daysBefore(courtDate,10);out.hearingNoticeRiskDate=risk;out.notes.push(`Rule 12.19 says less than 10 days’ notice before the hearing is presumed prejudicial; ${risk} is the 10-day-before date entered for this hearing.`)}
  return out;
}

function mitDeadline(serviceDate,ruleKey,label){
  const rawCheck=addDays(serviceDate,RULES[ruleKey].days);
  if(!inCoverage(serviceDate)||!inCoverage(rawCheck))return {ok:false,status:'MAY_NEED_CLOSER_REVIEW',title:'Calendar year needs a fresh source check',message:CAL_REASON};
  let c;try{c=computeDeadline(RULES[ruleKey],serviceDate,createAlbertaKingsBenchCalendar2026To2027());}catch(e){return {ok:false,status:'MAY_NEED_CLOSER_REVIEW',title:'Calendar year needs a fresh source check',message:CAL_REASON}}
  const prov=nearProvisional(c.rawDueDate,c.dueDate);if(prov)return {ok:false,status:'MAY_NEED_CLOSER_REVIEW',title:'Confirm this date with the registry',message:PROV_REASON(prov),rawDueDate:c.rawDueDate};
  // Mixed case: a weekend pushes the date forward onto/over a legal holiday, while FPN 2 para. 46 moves holiday deadlines back. The sources do not settle this, so fail closed.
  if(c.dueDate>c.rawDueDate){for(let x=addDays(c.rawDueDate,1);x<=c.dueDate;x=addDays(x,1)){if(HOLIDAYS.has(x))return {ok:false,status:'MAY_NEED_CLOSER_REVIEW',title:'Confirm this date with the registry',message:`Day ${RULES[ruleKey].days} falls on a weekend next to a legal holiday (${x}). The rules move weekend dates forward but holiday dates back, so confirm the exact date with the Court registry. Do not wait — file as early as you can.`,rawDueDate:c.rawDueDate};}}
  return {ok:true,status:'LOOKS_STRAIGHTFORWARD',title:label,dueDate:c.dueDate,rawDueDate:c.rawDueDate,calendarAdjusted:c.calendarAdjusted,adjustmentReason:c.adjustmentReason||'',sourceAuthority:RULES[ruleKey].sourceAuthority,verifiedAt:FAMILY_DEADLINES_VERIFIED_AT,hardDeadline:true,notes:['Family Practice Note 2 paragraph 46 moves a deadline that falls on a legal holiday to the working day immediately before. Other filing-office closures are handled separately.']};
}

function mitBookingDeadline(receivedDate){
  if(!receivedDate)return {ok:false,status:'NEEDS_MORE_INFORMATION',title:'When did you receive the booking link?',message:'The 30-day booking window starts from receipt of the certification email / booking link.'};
  const due=addDays(receivedDate,30);
  return {ok:true,status:'LOOKS_STRAIGHTFORWARD',title:'Use the MIT booking link by this date',dueDate:due,rawDueDate:due,calendarAdjusted:false,period:'30 days',sourceAuthority:RULES.CMO_BOOKING_30.sourceAuthority,verifiedAt:FAMILY_DEADLINES_VERIFIED_AT,hardDeadline:true,notes:['Current Family Focused Protocol guidance says the booking link must be used within 30 days of receipt. This is a booking-expiry date, not a hearing date.']};
}

function hearingNotice(courtDate,days,label,sourceAuthority){
  const raw=daysBefore(courtDate,days); const adj=previousOpen2026(raw); if(!adj.ok)return {ok:false,status:'MAY_NEED_CLOSER_REVIEW',title:'Calendar year needs a fresh source check',message:adj.reason};
  return {ok:true,status:'NEEDS_MORE_INFORMATION',title:label,dueDate:adj.date,rawDueDate:raw,calendarAdjusted:adj.adjusted,sourceAuthority,verifiedAt:FAMILY_DEADLINES_VERIFIED_AT,hardDeadline:false,notes:[`This is a caution / notice threshold, not a guaranteed absolute deadline. The Court can direct a different date.`]};
}

function propertyLimit(type,input){
  let raw,title,authority,notes=[];
  if(type==='PROPERTY_AIP_LIMIT'){
    if(!input.knowledgeDate)return {ok:false,status:'NEEDS_MORE_INFORMATION',title:'When did you know the relationship had ended?',message:'The statutory period is tied to when you first knew, or should have known, you had become a former adult interdependent partner.'};
    raw=addMonths(input.knowledgeDate,24);title='Possible last day to start the property claim';authority='Family Property Act s. 6.1(1)';notes.push('This uses the date you entered for when you first knew or should have known the adult interdependent relationship had ended.');
  } else if(type==='PROPERTY_SPOUSE_SEPARATION_LIMIT'){
    if(!input.separationDate)return {ok:false,status:'NEEDS_MORE_INFORMATION',title:'Add the separation date',message:'Some spouse property claims use a 2-year separation period, but divorce/nullity/judicial-separation proceedings can change the route.'};
    raw=addMonths(input.separationDate,24);title='Possible separation-based property limitation date';authority='Family Property Act s. 6(2)';notes.push('This is only the separation-based branch. If divorce/nullity/judicial-separation proceedings have been started, section 6(1) can operate differently.');
  } else {
    if(!input.separationDate||!input.transferDate)return {ok:false,status:'NEEDS_MORE_INFORMATION',title:'Add both dates',message:'This branch needs the separation date and the date of the transfer / gift.'};
    const a=addMonths(input.separationDate,24),b=addMonths(input.transferDate,12);raw=a<b?a:b;title='Possible earlier property-transfer limitation date';authority='Family Property Act ss. 6(3) or 6.1(2), depending on relationship';notes.push(`The statute uses the earlier of ${a} (2 years after separation / relationship-end basis entered) and ${b} (1 year after transfer). Exact statutory branch still depends on the relationship and claim.`);
  }
  const adj=nextOpen2026(raw);if(!adj.ok)return {ok:false,status:'MAY_NEED_JUDGE_OR_LEGAL_REVIEW',title:'Possible limitation date — fresh calendar check required',message:adj.reason,rawDueDate:raw,sourceAuthority:authority};
  return {ok:true,status:'MAY_NEED_JUDGE_OR_LEGAL_REVIEW',title,dueDate:adj.date,rawDueDate:raw,calendarAdjusted:adj.adjusted,sourceAuthority:authority,verifiedAt:FAMILY_DEADLINES_VERIFIED_AT,hardDeadline:true,notes:[...notes,'Limitation periods can be fact-sensitive. Do not wait for the displayed date if the facts are uncertain.']};
}

export function calculateFamilyDeadline(input={}){
  const type=input.type;
  try{
    if(type==='ACTION_RESPONSE')return actionResponse(input.serviceDate,input.serviceLocation);
    if(type==='FLA_CLAIM_RESPONSE')return flaClaimResponse(input.serviceDate,input.serviceLocation,input.courtDate);
    if(type==='MIT_RESPONSE')return mitDeadline(input.serviceDate,'FPN2_INITIAL_RESPONSE_14','Respond to the initial King’s Bench family application / MIT materials');
    if(type==='MIT_CROSS_RESPONSE')return mitDeadline(input.triggerDate||input.serviceDate,'FPN2_REPLY_7','Response / reply after the cross-application');
    if(type==='MIT_BOOKING_LINK')return mitBookingDeadline(input.bookingDate);
    if(type==='FLA_HEARING_RESPONSE_NOTICE')return hearingNotice(input.courtDate,10,'10-day notice-risk date for response materials','Alberta Rules of Court r. 12.19(2)');
    if(type==='FLA_HEARING_REPLY_NOTICE')return hearingNotice(input.courtDate,5,'5-day notice-risk date for reply materials','Alberta Rules of Court r. 12.21(2)');
    if(type==='PROPERTY_AIP_LIMIT'||type==='PROPERTY_SPOUSE_SEPARATION_LIMIT'||type==='PROPERTY_TRANSFER_LIMIT')return propertyLimit(type,input);
    if(type==='COURT_DIRECTED'){
      if(!input.exactDate)return {ok:false,status:'NEEDS_MORE_INFORMATION',title:'Enter the exact date written by the Court',message:'The app will copy the Court-directed date exactly; it will not recalculate it.'};
      parseDate(input.exactDate);return {ok:true,status:'LOOKS_STRAIGHTFORWARD',title:'Court-directed date',dueDate:input.exactDate,rawDueDate:input.exactDate,calendarAdjusted:false,sourceAuthority:input.sourceText||'Date entered from Court order / notice',verifiedAt:FAMILY_DEADLINES_VERIFIED_AT,hardDeadline:true,notes:['Copied exactly from the Court document you identified. The app does not move or extend a Court-directed date.']};
    }
    return {ok:false,status:'NEEDS_MORE_INFORMATION',title:'Choose what happened',message:'We need the document / event type before calculating anything.'};
  }catch(e){return {ok:false,status:'NEEDS_MORE_INFORMATION',title:'Check the dates entered',message:e.message};}
}
