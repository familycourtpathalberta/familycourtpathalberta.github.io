// Combines the intake answers with the verified engines into one plan per selected issue.
import { buildPlan, EXTRA_ROUTES, STATUS, STATUS_LABEL } from './content/intake.js';
import { buildCourtApplicationPackage, COURT_APPLICATION_ROUTES } from '../engine/courtApplicationPackages.js';
import { getFamilyCourtFee } from '../engine/courtFees.js';
import { calculateFamilyDeadline } from '../engine/familyDeadlineAssistant.js';

const RANK = { [STATUS.OK]: 0, [STATUS.INFO]: 1, [STATUS.REVIEW]: 2 };
const worst = (...s) => s.filter(Boolean).sort((a, b) => RANK[b] - RANK[a])[0] || STATUS.INFO;

function mapEngineStatus(s) {
  if (!s) return null;
  if (s === 'READY_FOR_REVIEW' || s === 'LOOKS_STRAIGHTFORWARD') return STATUS.OK;
  if (s === 'NEEDS_MORE_INFORMATION') return STATUS.INFO;
  return STATUS.REVIEW; // MAY_NEED_CLOSER_REVIEW, MAY_NEED_JUDGE_OR_LEGAL_REVIEW, anything unknown -> fail closed
}

// Government offices close Dec 24 – Jan 1 (alberta.ca/courts, checked 2026-12-02).
export function yearEndWarning(iso) {
  if (!iso) return '';
  const md = iso.slice(5);
  return md >= '12-24' || md <= '01-01' ? 'Government court offices usually close from December 24 to January 1. Call the registry and file early.' : '';
}

export function computePlan(intake = {}) {
  const ctx = { judicialCentre: intake.judicialCentre && intake.judicialCentre !== 'UNSURE' ? intake.judicialCentre : '' };
  const sv = (intake.answers || {}).SERVED;
  const servedInput = sv && sv.serviceDate ? { serviceDate: sv.serviceDate, serviceLocation: sv.serviceLocation } : null;
  let items = buildPlan(intake).filter(i => !i.skip);
  // One filing per route: the same package chosen by two issues is shown once; a defence with counterclaim replaces a plain defence.
  if (items.some(i => i.route === 'PROPERTY_DEFENCE_COUNTERCLAIM')) items = items.filter(i => i.route !== 'PROPERTY_DEFEND');
  // Served with a Family Law Act claim: new orders are asked for inside the Response (Part II), not with a second Claim.
  const FLA_NEW = { CHILD_FLA_START: 'child support', SPOUSAL_FLA_START: 'spousal or partner support', PARENTING_FLA_START: 'parenting orders', CONTACT_FLA_START: 'a contact order' };
  if (items.some(i => i.route === 'FLA_RESPONSE')) {
    const also = items.filter(i => FLA_NEW[i.route]).map(i => FLA_NEW[i.route]);
    items = items.filter(i => !FLA_NEW[i.route]).map(i => i.route === 'FLA_RESPONSE' ? { ...i, alsoAsk: [...new Set(also)] } : i);
  }
  const seen = new Set();
  items = items.filter(i => !i.route || (seen.has(i.route) ? false : (seen.add(i.route), true)));
  return items.map(item => {
    if (!item.deadlineInput && servedInput && ['PROPERTY_DEFEND', 'PROPERTY_DEFENCE_COUNTERCLAIM', 'FLA_RESPONSE', 'MIT_RESPONSE'].includes(item.route)) item = { ...item, deadlineInput: servedInput };
    const out = { ...item, package: null, extra: null, deadline: null, fee: null };
    if (item.route && COURT_APPLICATION_ROUTES[item.route]) {
      out.package = buildCourtApplicationPackage({ routeKey: item.route, caseContext: ctx, deadlineInput: item.deadlineInput || {} });
      out.fee = out.package.fee;
      if (out.package.deadline && out.package.deadline.status !== 'NO_AUTOMATIC_DEADLINE') out.deadline = out.package.deadline;
      out.status = worst(item.status, mapEngineStatus(out.package.status), out.deadline ? mapEngineStatus(out.deadline.status) : null);
    } else if (item.route && EXTRA_ROUTES[item.route]) {
      const x = EXTRA_ROUTES[item.route];
      out.extra = x;
      out.fee = x.feeKey ? getFamilyCourtFee(x.feeKey) : null;
      if (x.deadlineType && item.deadlineInput?.serviceDate) {
        out.deadline = calculateFamilyDeadline({ type: x.deadlineType, serviceDate: item.deadlineInput.serviceDate });
      } else if (x.deadlineType) {
        out.deadline = { ok: false, status: 'NEEDS_MORE_INFORMATION', title: 'When were you served?', message: 'Enter the date you received the papers to see the deadline.' };
      }
      out.status = worst(item.status, out.deadline ? mapEngineStatus(out.deadline.status) : null);
    }
    if (item.issue === 'SERVED' && item.route && !item.deadlineInput?.serviceDate) out.status = worst(out.status, STATUS.INFO);
    out.statusLabel = STATUS_LABEL[out.status];
    out.yearEnd = out.deadline?.dueDate ? yearEndWarning(out.deadline.dueDate) : '';
    return out;
  });
}

export function routeTitle(item) {
  if (item.route === 'SAFETY') return 'Get safe first';
  if (item.package?.title) return item.package.title;
  if (item.extra?.label) return item.extra.label;
  return item.label;
}

export function routeSteps(item) {
  if (item.package?.steps) return item.package.steps;
  if (item.extra) return [
    { key: 'PREPARE', title: 'Prepare and review the forms', detail: 'Use the current official forms. Review every answer.' },
    { key: 'FILE', title: 'File with the Court', detail: 'Keep the Court-stamped copy.' },
    { key: 'SERVE', title: 'Give the documents to the other person', detail: 'Use a service method allowed for this step. Do not mark this done until it actually happened.' }
  ];
  return [];
}

// "What do I need to do now?" — safety first, then the nearest deadline, then the first open step.
export function nextAction(plan, progress = {}, today) {
  if (!plan.length) return { kind: 'START', text: 'Tell us what is happening so we can show your path.' };
  const safety = plan.find(p => p.issue === 'SAFETY');
  if (safety) return { kind: 'SAFETY', text: 'Make sure you are safe. See emergency help and protection orders.' };
  const dated = plan.filter(p => p.deadline?.dueDate).sort((a, b) => a.deadline.dueDate.localeCompare(b.deadline.dueDate));
  if (dated.length) {
    const d = dated[0];
    const overdue = today && d.deadline.dueDate < today;
    return { kind: 'DEADLINE', item: d, text: `${overdue ? 'This date may have passed: ' : 'Your earliest deadline: '}${routeTitle(d)}`, date: d.deadline.dueDate, overdue };
  }
  const needInfo = plan.find(p => p.status === STATUS.INFO);
  if (needInfo) return { kind: 'INFO', item: needInfo, text: needInfo.findOut || needInfo.why || 'Answer a few more questions.' };
  for (const p of plan) {
    const open = routeSteps(p).find(s => (progress[p.route] || {})[s.key] !== 'DONE_BY_USER');
    if (open) return { kind: 'STEP', item: p, text: `${routeTitle(p)}: ${open.title}` };
  }
  return { kind: 'DONE', text: 'You marked every step done. Check your court dates and keep your documents organized.' };
}
