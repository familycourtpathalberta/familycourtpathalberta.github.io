import { h, field, fmtDate, uid, announce, todayISO, add } from '../dom.js';
import { computePlan, routeTitle } from '../plan.js';
import { ORDER_KINDS, allDates, countdown, eventTitle, toICS, addDaysISO, OUTCOMES, outcomeLabel, needsOutcome } from '../calendar.js';

export function unlockPanel(store, after) {
  const pass = h('input', { type: 'password', autocomplete: 'current-password' });
  const msg = h('p', { class: 'warn', role: 'alert' });
  const btn = h('button', { class: 'btn btn-primary', type: 'submit' }, 'Open my saved case');
  const form = h('form', { class: 'card card-soft', onsubmit: async e => {
    e.preventDefault(); msg.textContent = ''; btn.disabled = true; btn.textContent = 'Opening…';
    try { await store.unlockVault(pass.value); pass.value = ''; announce('Your case is open'); after(); }
    catch (err) { msg.textContent = err.message; btn.disabled = false; btn.textContent = 'Open my saved case'; }
  } }, h('h2', {}, 'You have a saved case on this device'), field('Your passphrase', pass), btn, msg);
  return form;
}

function savePanel(store, rerender) {
  if (store.isSaved()) {
    return h('section', { class: 'card card-soft', 'aria-labelledby': 'sv-h' }, h('h2', { id: 'sv-h' }, 'Saved and locked on this device'),
      h('p', {}, 'Your case is encrypted with your passphrase. It locks after 10 minutes away.'),
      h('div', { class: 'row' },
        h('button', { class: 'btn', onclick: () => { store.lock(); announce('Locked'); location.hash = 'home'; } }, 'Lock now')));
  }
  const p1 = h('input', { type: 'password', autocomplete: 'new-password' });
  const p2 = h('input', { type: 'password', autocomplete: 'new-password' });
  const msg = h('p', { class: 'warn', role: 'alert' });
  const btn = h('button', { class: 'btn btn-primary', type: 'submit' }, 'Save on this device');
  return h('form', { class: 'card', onsubmit: async e => {
    e.preventDefault(); msg.textContent = '';
    if (p1.value.length < 12) { msg.textContent = 'Use at least 12 characters.'; return; }
    if (p1.value !== p2.value) { msg.textContent = 'The two passphrases do not match.'; return; }
    if (await store.hasSavedCase()) { msg.textContent = 'There is already a saved case on this phone. Open it above, or delete it under Backup first.'; return; }
    btn.disabled = true; btn.textContent = 'Saving…';
    try { await store.createVault(p1.value); p1.value = p2.value = ''; announce('Saved'); rerender(); }
    catch (err) { msg.textContent = err.message; btn.disabled = false; btn.textContent = 'Save on this device'; }
  } },
  h('h2', {}, 'Not saved yet'),
  h('p', {}, 'Choose a passphrase to save your case on this phone. It is encrypted and never leaves the device.'),
  h('p', { class: 'warn' }, 'We cannot reset a forgotten passphrase. Keep it somewhere only you can reach.'),
  field('Passphrase (12 characters or more)', p1), field('Type it again', p2), btn, msg);
}

let monthCursor = null; // 'YYYY-MM'
export let focusOrderForm = false;

function outcomeForm(store, d, rerender) {
  let picked = '';
  const box = h('div', { class: 'outcome-form' });
  const draw = () => {
    const nd = h('input', { type: 'date', id: 'oc-date-' + d.id });
    const nt = h('input', { type: 'time', id: 'oc-time-' + d.id });
    const np = h('input', { type: 'text', id: 'oc-place-' + d.id, maxlength: 120, value: d.place || '' });
    const note = h('input', { type: 'text', id: 'oc-note-' + d.id, maxlength: 200, placeholder: 'Short note (optional)' });
    const err = h('p', { class: 'warn', role: 'alert' });
    box.replaceChildren(
      h('h3', {}, 'What happened at this hearing?'),
      h('div', { class: 'choices', role: 'radiogroup', 'aria-label': 'What happened at this hearing?' }, OUTCOMES.map(o =>
        h('button', { type: 'button', role: 'radio', 'aria-checked': String(picked === o.value), class: 'choice' + (picked === o.value ? ' on' : ''), onclick: () => { picked = o.value; draw(); } },
          h('span', { class: 'dot', 'aria-hidden': 'true' }), h('span', {}, o.label, o.hint ? h('small', {}, o.hint) : null)))),
      picked === 'ADJOURNED' ? h('div', {}, field('New hearing date', nd), field('Time (if given)', nt), field('Where', np)) : null,
      picked ? field('Anything to remember?', note) : null,
      picked ? h('button', { type: 'button', class: 'btn btn-primary', onclick: () => {
        if (picked === 'ADJOURNED' && !nd.value) { err.textContent = 'Enter the new hearing date.'; return; }
        store.update(st => {
          const it = st.dates.find(x => x.id === d.id);
          it.outcome = { type: picked, note: note.value.trim(), at: new Date().toISOString() };
          if (picked === 'ADJOURNED') st.dates.push({ id: uid(), source: 'COURT_ORDER', kind: 'HEARING', what: (d.what || 'Hearing').replace(/ \(new date after adjournment\)$/, '') + ' (new date after adjournment)', date: nd.value, time: nt.value || '', place: np.value.trim(), adjournedFrom: d.id });
        });
        if (['INTERIM_ORDER', 'FINAL_ORDER', 'DIRECTIONS', 'AGREEMENT'].includes(picked)) focusOrderForm = true;
        announce('Saved. Your path is updated.'); rerender();
      } }, 'Save what happened') : null, err);
  };
  draw();
  return box;
}

function exportICS(list, msg) {
  if (!list.length) { msg.textContent = 'There are no upcoming dates to add.'; return; }
  const blob = new Blob([toICS(list)], { type: 'text/calendar' });
  const url = URL.createObjectURL(blob);
  // iPhone Safari opens .ics files with “Add to Calendar”. Other phones download the file and open it in the calendar app.
  const a = h('a', { href: url, download: list.length === 1 ? 'court-date.ics' : 'court-dates.ics' });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  msg.textContent = 'Your phone should offer to add ' + (list.length === 1 ? 'this date' : `${list.length} dates`) + ' to your calendar, with reminders 7 days and 1 day before.';
}

function monthGrid(items, today, rerender) {
  const ym = monthCursor || today.slice(0, 7);
  const [y, m] = ym.split('-').map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1));
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lead = first.getUTCDay();
  const byDay = {};
  for (const d of items) if (d.date.startsWith(ym)) (byDay[d.date] = byDay[d.date] || []).push(d);
  const shift = n => { const t = new Date(Date.UTC(y, m - 1 + n, 1)); monthCursor = t.toISOString().slice(0, 7); rerender(); };
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push(h('span', { class: 'cal-cell empty', 'aria-hidden': 'true' }));
  for (let d = 1; d <= days; d++) {
    const iso = `${ym}-${String(d).padStart(2, '0')}`;
    const ev = byDay[iso] || [];
    const kinds = ev.map(e => e.source === 'COURT_ORDER' ? (e.kind === 'HEARING' ? 'hearing' : 'order') : e.source === 'CALCULATED' ? 'deadline' : 'own');
    cells.push(h('span', { class: ['cal-cell', iso === today ? 'today' : '', ev.length ? 'has' : '', ...kinds.map(k => 'k-' + k)].join(' '),
      'aria-label': `${fmtDate(iso)}${ev.length ? ': ' + ev.map(eventTitle).join('; ') : ''}`, role: 'gridcell' }, String(d), ev.length ? h('i', { 'aria-hidden': 'true' }) : null));
  }
  const title = first.toLocaleDateString('en-CA', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  return h('div', { class: 'cal' },
    h('div', { class: 'cal-head' }, h('button', { type: 'button', class: 'btn btn-small btn-ghost', 'aria-label': 'Previous month', onclick: () => shift(-1) }, '‹'),
      h('strong', {}, title), h('button', { type: 'button', class: 'btn btn-small btn-ghost', 'aria-label': 'Next month', onclick: () => shift(1) }, '›')),
    h('div', { class: 'cal-grid', role: 'grid', 'aria-label': title },
      ['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((w, i) => h('span', { class: 'cal-dow', 'aria-hidden': 'true', key: i }, w)), cells),
    h('p', { class: 'cal-key hint' }, h('span', { class: 'key k-hearing' }), 'Court date ', h('span', { class: 'key k-order' }), 'Court order ', h('span', { class: 'key k-deadline' }), 'Deadline ', h('span', { class: 'key k-own' }), 'My date'));
}

function calendarPanel(store, rerender) {
  const s = store.getState();
  const today = todayISO();
  const calculated = computePlan(s.intake).filter(p => p.deadline?.dueDate).map(p => ({ id: 'calc-' + p.route, date: p.deadline.dueDate, label: `Deadline: ${routeTitle(p)}`, source: 'CALCULATED', readOnly: true }));
  const items = allDates(s, calculated);
  const upcoming = items.filter(d => d.date >= today);
  const msg = h('p', { class: 'hint', role: 'status' });

  const list = h('ul', { class: 'plain agenda' });
  if (!items.length) add(list, h('li', { class: 'muted' }, 'No dates yet. Add what the judge ordered below.'));
  for (const d of items) {
    const past = d.date < today;
    add(list, h('li', { class: (past ? 'past ' : '') + 'src-' + d.source },
      h('div', { class: 'ag-date' }, h('strong', {}, fmtDate(d.date)), d.time ? h('span', {}, ' · ' + d.time) : null, h('span', { class: 'ag-count' }, countdown(d.date, today))),
      h('p', { class: 'ag-title' }, eventTitle(d)),
      d.place ? h('p', { class: 'hint' }, 'Where: ' + d.place) : null,
      h('p', { class: 'hint' }, d.source === 'COURT_ORDER' ? 'From a court order — the order’s exact words control.' : d.source === 'CALCULATED' ? 'Calculated by the app — confirm with the registry. A court order replaces it.' : 'Added by you'),
      d.outcome ? h('p', { class: 'outcome' }, h('strong', {}, 'What happened: '), outcomeLabel(d.outcome.type), d.outcome.note ? ' — ' + d.outcome.note : '') : null,
      needsOutcome(d, today) ? outcomeForm(store, d, rerender) : null,
      h('div', { class: 'row' },
        !past ? h('button', { type: 'button', class: 'btn btn-small', onclick: () => exportICS([d], msg) }, 'Add to my phone calendar') : null,
        d.readOnly ? null : h('button', { type: 'button', class: 'btn btn-small btn-ghost', 'aria-label': `Remove ${eventTitle(d)}`, onclick: () => { store.update(st => { st.dates = st.dates.filter(x => x.id !== d.id); }); rerender(); } }, 'Remove'))));
  }

  // Add what the judge ordered
  const kind = h('select', { id: 'ord-kind' }, ORDER_KINDS.map(k => h('option', { value: k.value }, k.label)));
  const what = h('input', { type: 'text', id: 'ord-what', maxlength: 140, placeholder: 'For example: file my Affidavit; hearing in courtroom 12' });
  const mode = h('select', { id: 'ord-mode' }, h('option', { value: 'DATE' }, 'The order gives a date'), h('option', { value: 'DAYS' }, 'The order says “… days after” a date'));
  const date = h('input', { type: 'date', id: 'ord-date' });
  const days = h('input', { type: 'text', inputmode: 'numeric', id: 'ord-days', placeholder: 'Number of days' });
  const from = h('input', { type: 'date', id: 'ord-from' });
  const time = h('input', { type: 'time', id: 'ord-time' });
  const place = h('input', { type: 'text', id: 'ord-place', maxlength: 120, placeholder: 'Courthouse, courtroom or online link' });
  const orderDate = h('input', { type: 'date', id: 'ord-made', max: today });
  const err = h('p', { class: 'warn', role: 'alert' });
  const daysBox = h('div', { class: 'days-box', hidden: true }, field('Number of days', days), field('…after this date', from), h('p', { class: 'hint' }, 'We count calendar days. Check the result against your order — if the order says “business days” or “clear days”, the date can be different, so type the exact date instead.'));
  const dateBox = h('div', {}, field('Date', date));
  mode.addEventListener('change', () => { daysBox.hidden = mode.value !== 'DAYS'; dateBox.hidden = mode.value === 'DAYS'; });
  const orderForm = h('form', { class: 'inline-form order-form', onsubmit: e => {
    e.preventDefault(); err.textContent = '';
    let iso = date.value;
    if (mode.value === 'DAYS') {
      const n = Number(days.value);
      if (!Number.isInteger(n) || n < 0 || n > 3650 || !from.value) { err.textContent = 'Enter the number of days and the date they count from.'; return; }
      iso = addDaysISO(from.value, n);
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) { err.textContent = 'Enter the date from the order.'; return; }
    store.update(st => { st.dates.push({ id: uid(), source: 'COURT_ORDER', kind: kind.value, what: what.value.trim(), date: iso, time: time.value || '', place: place.value.trim(), orderDate: orderDate.value || '', countedFrom: mode.value === 'DAYS' ? `${days.value} days after ${from.value}` : '' }); });
    announce('Added to your calendar and your path'); rerender();
  } },
  h('h3', { id: 'ord-h' }, 'Add what the judge ordered'),
  h('p', { class: 'hint' }, 'Copy each date from the order exactly. Each one goes into your calendar and becomes a step in your path.'),
  field('What did the order say to do?', kind), field('Details', what), field('How is the date given?', mode), dateBox, daysBox,
  field('Time (if the order gives one)', time), field('Where (if it is a court date)', place), field('Date the order was made (optional)', orderDate),
  h('button', { class: 'btn btn-primary', type: 'submit' }, 'Add to my case'), err);

  // Add your own date
  const odate = h('input', { type: 'date', required: true });
  const olabel = h('input', { type: 'text', maxlength: 120, required: true, placeholder: 'For example: meeting with Legal Aid' });
  const otime = h('input', { type: 'time' });
  const ownForm = h('details', {}, h('summary', {}, 'Add another date (not from a court order)'),
    h('form', { class: 'inline-form', onsubmit: e => {
      e.preventDefault(); if (!odate.value || !olabel.value.trim()) return;
      store.update(st => { st.dates.push({ id: uid(), date: odate.value, time: otime.value || '', label: olabel.value.trim(), kind: 'OTHER', source: 'USER_ENTERED' }); });
      announce('Date added'); rerender();
    } }, field('Date', odate), field('What is it?', olabel), field('Time (optional)', otime), h('button', { class: 'btn', type: 'submit' }, 'Add date')));

  return h('section', { class: 'card', 'aria-labelledby': 'cal-h' }, h('h2', { id: 'cal-h' }, 'My court calendar'),
    monthGrid(items, today, rerender),
    upcoming.length ? h('button', { type: 'button', class: 'btn btn-primary', onclick: () => exportICS(upcoming, msg) }, `Add all ${upcoming.length} upcoming date${upcoming.length === 1 ? '' : 's'} to my phone calendar`) : null,
    msg, list, orderForm, ownForm);
}

const NOTE_KINDS = { NOTE: 'My note (what I remember)', EVIDENCE_ITEM: 'Evidence I have (describe it)', DOCUMENT: 'Court document I have (title and date)' };

function notesPanel(store, rerender) {
  const s = store.getState();
  const text = h('textarea', { rows: 3, maxlength: 2000, required: true });
  const kind = h('select', {}, Object.entries(NOTE_KINDS).map(([v, l]) => h('option', { value: v }, l)));
  const list = h('ul', { class: 'plain notes' });
  if (!s.notes.length) add(list, h('li', { class: 'muted' }, 'Nothing yet.'));
  for (const n of [...s.notes].reverse()) {
    add(list, h('li', {}, h('p', { class: 'eyebrow' }, NOTE_KINDS[n.kind] || 'Note', ' · ', new Date(n.at).toLocaleDateString('en-CA')), h('p', {}, n.text),
      h('button', { class: 'btn btn-small btn-ghost', 'aria-label': 'Remove this entry', onclick: () => { store.update(st => { st.notes = st.notes.filter(x => x.id !== n.id); }); rerender(); } }, 'Remove')));
  }
  return h('section', { class: 'card', 'aria-labelledby': 'nt-h' }, h('h2', { id: 'nt-h' }, 'Notes'),
    h('p', { class: 'hint' }, 'Keep your memories separate from your proof. A note is what you remember; evidence is something you can show the court.'),
    list,
    h('form', { class: 'inline-form', onsubmit: e => {
      e.preventDefault(); if (!text.value.trim()) return;
      store.update(st => { st.notes.push({ id: uid(), at: new Date().toISOString(), kind: kind.value, text: text.value.trim() }); });
      announce('Saved to your list'); rerender();
    } }, field('Type', kind), field('Write it here', text), h('button', { class: 'btn', type: 'submit' }, 'Add')));
}

function backupPanel(store, rerender) {
  const msg = h('p', { role: 'status' });
  const file = h('input', { type: 'file', accept: 'application/json,.json', class: 'sr-only', id: 'imp' });
  const pass = h('input', { type: 'password', autocomplete: 'current-password' });
  const exportBtn = h('button', { class: 'btn', disabled: !store.isSaved(), onclick: async () => {
    try {
      const env = await store.exportBackup();
      const blob = new Blob([JSON.stringify(env)], { type: 'application/json' });
      const name = `family-court-path-backup-${todayISO()}.json`;
      const f = new File([blob], name, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f], title: 'Encrypted backup' });
      else { const a = h('a', { href: URL.createObjectURL(blob), download: name }); add(document.body, a); a.click(); a.remove(); }
      msg.textContent = 'Backup created. It is encrypted with your passphrase.';
    } catch (err) { if (err?.name !== 'AbortError') msg.textContent = err.message; }
  } }, 'Make an encrypted backup');
  const importForm = h('form', { onsubmit: async e => {
    e.preventDefault(); msg.textContent = '';
    const f = file.files[0]; if (!f) { msg.textContent = 'Choose the backup file first.'; return; }
    if (f.size > 25_000_000) { msg.textContent = 'That file is too large to be a backup.'; return; }
    try { const env = JSON.parse(await f.text()); await store.importBackup(env, pass.value); pass.value = ''; msg.textContent = 'Backup restored.'; rerender(); }
    catch (err) { msg.textContent = err instanceof SyntaxError ? 'This file is not a Family Court Path backup.' : err.message; }
  } }, h('h3', {}, 'Restore a backup'), h('label', { for: 'imp', class: 'btn' }, 'Choose backup file'), file, field('Passphrase used for that backup', pass), h('button', { class: 'btn', type: 'submit' }, 'Restore'));
  return h('section', { class: 'card', 'aria-labelledby': 'bk-h' }, h('h2', { id: 'bk-h' }, 'Backup'),
    h('p', { class: 'hint' }, 'A backup lets you move your case to a new phone. Keep it somewhere private.'), exportBtn, importForm, msg,
    h('details', {}, h('summary', {}, 'Remove my case from this device'),
      h('p', {}, 'This deletes the saved case from this phone. Backups you made are not affected.'),
      h('button', { class: 'btn btn-danger', onclick: async () => { if (confirmDelete()) { await store.forgetDevice(); announce('Removed from this device'); location.hash = 'home'; } } }, 'Delete from this device')));
}

let deleteArmed = 0;
function confirmDelete() {
  // No browser dialogs: require a second tap within 5 seconds.
  const now = Date.now();
  if (now - deleteArmed < 5000) return true;
  deleteArmed = now; announce('Tap delete again to confirm');
  const b = document.querySelector('.btn-danger:focus') || document.activeElement; if (b) b.textContent = 'Tap again to confirm delete';
  return false;
}

export function renderCase({ store }) {
  const root = h('div', { class: 'screen' });
  const draw = () => {
    const kids = [h('h1', {}, 'My case')];
    const locked = h('div');
    kids.push(locked);
    const saveSlot = h('div');
    if (!store.isSaved()) store.hasSavedCase().then(has => { if (has) { add(locked, unlockPanel(store, draw)); saveSlot.replaceChildren(); } });
    const st = store.getState();
    const nEv = (st.evidence || []).length, P = st.property || { assets: [], debts: [] };
    kids.push(h('nav', { class: 'case-links', 'aria-label': 'My case sections' },
      h('a', { href: '#prep', class: 'card tool' }, h('strong', {}, 'Get ready for court'), h('span', { class: 'hint' }, 'Your points, proof, what to bring, how it goes')),
      h('a', { href: '#evidence', class: 'card tool' }, h('strong', {}, `Evidence and documents (${nEv})`), h('span', { class: 'hint' }, 'Photos and PDFs, and what each one shows')),
      h('a', { href: '#property', class: 'card tool' }, h('strong', {}, `Property and debts (${P.assets.length + P.debts.length})`), h('span', { class: 'hint' }, 'What you own and owe, and records to gather'))));
    saveSlot.append(savePanel(store, draw));
    kids.push(calendarPanel(store, draw), saveSlot, notesPanel(store, draw), backupPanel(store, draw));
    root.replaceChildren(...kids);
    if (focusOrderForm) { focusOrderForm = false; const f = root.querySelector('.order-form'); if (f) { f.classList.add('attention'); f.scrollIntoView({ block: 'start' }); f.querySelector('select')?.focus(); add(f.querySelector('h3'), h('span', { class: 'hint block' }, 'Now add each date or task the order gave you, one at a time.')); } }
  };
  draw();
  return root;
}
