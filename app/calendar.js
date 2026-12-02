// Court dates, court orders and phone-calendar export (.ics with reminders). Pure functions: testable in Node.

// What a judge (or the court) can order. "Court-directed dates are copied exactly; the app never recalculates them."
export const ORDER_KINDS = Object.freeze([
  { value: 'HEARING', label: 'Court date / hearing', verb: 'Go to court' },
  { value: 'FILE_BY', label: 'File a document by a date', verb: 'File' },
  { value: 'SERVE_BY', label: 'Serve (give) documents by a date', verb: 'Serve' },
  { value: 'RESPOND_BY', label: 'Respond by a date', verb: 'Respond' },
  { value: 'DISCLOSE_BY', label: 'Give financial or other documents by a date', verb: 'Give documents' },
  { value: 'ATTEND_BY', label: 'Attend a course, mediation or meeting by a date', verb: 'Attend' },
  { value: 'OTHER', label: 'Something else the order says', verb: 'Do' }
]);
export const kindLabel = k => (ORDER_KINDS.find(x => x.value === k) || { label: 'Date' }).label;

export function addDaysISO(iso, n) {
  const [y, m, d] = iso.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + Number(n)));
  return t.toISOString().slice(0, 10);
}
export function daysUntil(iso, today) {
  const a = Date.UTC(...today.split('-').map((v, i) => i === 1 ? v - 1 : +v));
  const b = Date.UTC(...iso.split('-').map((v, i) => i === 1 ? v - 1 : +v));
  return Math.round((b - a) / 86400000);
}
export function countdown(iso, today) {
  const n = daysUntil(iso, today);
  if (n === 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  if (n > 1) return `In ${n} days`;
  if (n === -1) return 'Yesterday';
  return `${-n} days ago`;
}

// Every dated thing in one list: court-order items, the app's calculated deadlines, and the person's own dates.
export function allDates(state, calculated = []) {
  const own = (state.dates || []).filter(d => d.source !== 'CALCULATED');
  const orderedResponse = own.some(d => d.source === 'COURT_ORDER' && d.kind === 'RESPOND_BY');
  const calc = orderedResponse ? [] : calculated; // a court order replaces the app's calculated response date
  return [...calc, ...own].sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
}

// ---------- iCalendar (.ics) ----------
// Alberta moved to permanent Alberta Time (UTC-6) on November 1, 2026 (alberta.ca/albertas-new-time-system, checked 2026-12-02).
// Times are written in UTC so phones that have not received the time-zone update still show the right local time.
export const ALBERTA_UTC_OFFSET_HOURS = -6;
export function albertaToUTC(iso, hhmm) {
  const [y, m, d] = iso.split('-').map(Number); const [hh, mm] = hhmm.split(':').map(Number);
  return new Date(Date.UTC(y, m - 1, d, hh - ALBERTA_UTC_OFFSET_HOURS, mm)).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}
const esc = s => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
// RFC 5545: lines are at most 75 OCTETS; never split a multi-byte character (for example “—”).
const enc = new TextEncoder();
const fold = line => {
  const out = []; let cur = ''; let bytes = 0;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    if (bytes + b > 75) { out.push(cur); cur = ' '; bytes = 1; }
    cur += ch; bytes += b;
  }
  out.push(cur); return out.join('\r\n');
};
const stamp = now => now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

export function eventTitle(d) {
  if (d.source === 'COURT_ORDER') return `${(ORDER_KINDS.find(k => k.value === d.kind) || ORDER_KINDS[6]).verb}: ${d.what || kindLabel(d.kind)}`;
  return d.label || 'Family court date';
}

export function toICS(dates, now = new Date()) {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Family Court Path Alberta//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  for (const d of dates) {
    const day = d.date.replace(/-/g, '');
    const title = eventTitle(d);
    const desc = [d.source === 'COURT_ORDER' ? 'From a court order — the exact wording of the order controls.' : d.source === 'CALCULATED' ? 'Calculated by Family Court Path — confirm with the court registry.' : 'Added by you.',
      d.place ? 'Where: ' + d.place : '', d.note || ''].filter(Boolean).join('\n');
    lines.push('BEGIN:VEVENT', `UID:${d.id}@familycourtpath.alberta`, `DTSTAMP:${stamp(now)}`);
    if (d.time && /^\d{2}:\d{2}$/.test(d.time)) {
      lines.push(`DTSTART:${albertaToUTC(d.date, d.time)}`, `DURATION:PT1H`);
    } else {
      lines.push(`DTSTART;VALUE=DATE:${day}`, `DTEND;VALUE=DATE:${addDaysISO(d.date, 1).replace(/-/g, '')}`);
    }
    lines.push(`SUMMARY:${esc(title)}`, `DESCRIPTION:${esc(desc)}`);
    if (d.place) lines.push(`LOCATION:${esc(d.place)}`);
    // Reminders: 7 days before and 1 day before (9 am for all-day items), plus 2 hours before a timed hearing.
    const alarms = d.time ? ['-P7D', '-P1D', '-PT2H'] : ['-P6DT15H', '-PT15H'];
    for (const tr of alarms) lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(title)}`, `TRIGGER:${tr}`, 'END:VALARM');
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}

export function googleCalendarLink(d) {
  const day = d.date.replace(/-/g, '');
  let dates = `${day}/${addDaysISO(d.date, 1).replace(/-/g, '')}`;
  if (d.time) { const start = albertaToUTC(d.date, d.time); const end = new Date(Date.parse(start.replace(/(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z/, '$1-$2-$3T$4:$5:$6Z')) + 3600000).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); dates = `${start}/${end}`; }
  const p = new URLSearchParams({ action: 'TEMPLATE', text: eventTitle(d), dates, details: d.source === 'COURT_ORDER' ? 'From a court order — the order controls.' : '', location: d.place || '' });
  return 'https://calendar.google.com/calendar/render?' + p.toString();
}

// ---------- What happened at a hearing ----------
export const OUTCOMES = Object.freeze([
  { value: 'ADJOURNED', label: 'It was postponed (adjourned) to another day', hint: 'Nothing was decided yet. You get a new date.' },
  { value: 'INTERIM_ORDER', label: 'The judge made a temporary (interim) order', hint: 'It applies for now, until a later decision.' },
  { value: 'FINAL_ORDER', label: 'The judge made a final order', hint: 'It decides the issue unless it is changed or appealed.' },
  { value: 'AGREEMENT', label: 'We reached an agreement', hint: 'It can become a consent order.' },
  { value: 'DIRECTIONS', label: 'The judge gave instructions or deadlines, but no order about the issue yet', hint: 'For example: file more documents, give disclosure, attend mediation.' },
  { value: 'NOT_HEARD', label: 'It did not go ahead, or I could not attend', hint: '' }
]);
export const outcomeLabel = v => (OUTCOMES.find(o => o.value === v) || { label: '' }).label;
export const needsOutcome = (d, today) => d.source === 'COURT_ORDER' && d.kind === 'HEARING' && d.date < today && !d.outcome;
