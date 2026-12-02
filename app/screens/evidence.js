// Evidence and documents: what each item proves, which issue it is for, and optional photos / PDFs.
// Files stay on this phone: in memory until the case is saved, then inside the encrypted vault. Nothing is uploaded.
import { h, field, fmtDate, uid, announce, todayISO, add } from '../dom.js';
import { ISSUES } from '../content/intake.js';

export const MAX_FILE = 5 * 1024 * 1024;   // 5 MB per file
export const MAX_TOTAL = 25 * 1024 * 1024; // 25 MB for all files
const OK_TYPES = /^(image\/(jpeg|png|heic|heif|webp|gif)|application\/pdf)$/;
const kb = n => n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
export const totalBytes = st => (st.evidence || []).reduce((a, e) => a + (e.files || []).reduce((b, f) => b + (f.size || 0), 0), 0);
const issueLabel = k => k === 'GENERAL' ? 'General / more than one' : (ISSUES.find(i => i.key === k) || { label: k }).label;

function readFile(f) { return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(f); }); }
function openFile(f) {
  try {
    const [head, b64] = f.data.split(','); const bin = atob(b64); const u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    const url = URL.createObjectURL(new Blob([u], { type: head.slice(5, head.indexOf(';')) }));
    window.open(url, '_blank', 'noopener'); setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch { announce('This file could not be opened.'); }
}

export function renderEvidence({ store }) {
  const root = h('div', { class: 'screen' });
  const draw = () => {
    const st = store.getState(); const list = st.evidence || [];
    const chosen = (st.intake.issues || []).filter(k => k !== 'SERVED' && k !== 'SAFETY');
    const kids = [h('p', {}, h('a', { href: '#case' }, '← My case')), h('h1', {}, 'Evidence and documents'),
      h('p', { class: 'lede' }, 'Keep each proof in one place: what it is, what it shows, and a photo or PDF of it.'),
      store.isSaved() ? h('p', { class: 'hint' }, 'Saved encrypted on this phone. Nothing is uploaded.')
        : h('p', { class: 'warn' }, 'Not saved yet: your list and files disappear when you close the app. Save your case in “My case” first.')];
    const form = evidenceForm(store, draw, chosen);
    if (!list.length) kids.push(h('section', { class: 'card' }, h('p', {}, 'No evidence yet. Add your first item below.')));
    const groups = [...new Set(list.map(e => e.issue))];
    for (const g of groups) {
      kids.push(h('section', { class: 'card' }, h('h2', {}, issueLabel(g)),
        h('ul', { class: 'plain evidence' }, list.filter(e => e.issue === g).sort((a, b) => (a.date || '').localeCompare(b.date || '')).map(e => h('li', {},
          h('p', {}, h('strong', {}, e.title)), e.date ? h('p', { class: 'hint' }, fmtDate(e.date)) : null,
          e.proves ? h('p', {}, 'Shows: ', e.proves) : null,
          e.where ? h('p', { class: 'hint' }, 'Original kept: ', e.where) : null,
          (e.files || []).length ? h('div', { class: 'files' }, e.files.map(f => h('div', { class: 'file' },
            /^data:image\//.test(f.data) ? h('img', { src: f.data, alt: f.name, class: 'thumb' }) : h('span', { class: 'pdf-badge', 'aria-hidden': 'true' }, 'PDF'),
            h('button', { type: 'button', class: 'btn btn-small', onclick: () => openFile(f) }, 'Open ' + f.name.slice(0, 28)),
            h('span', { class: 'hint' }, kb(f.size))))) : null,
          h('button', { type: 'button', class: 'btn btn-small btn-ghost', 'aria-label': 'Remove ' + e.title, onclick: () => { if (!confirm('Remove “' + e.title + '” and its files?')) return; store.update(s => { s.evidence = s.evidence.filter(x => x.id !== e.id); }); draw(); } }, 'Remove'))))));
    }
    kids.push(form, h('section', { class: 'card card-soft' }, h('h2', {}, 'Tips'),
      h('ul', {}, h('li', {}, 'Keep the original paper or file safe. A photo here is your copy.'),
        h('li', {}, 'If a document is mentioned in a sworn Statement or Affidavit, attach it to that form before you swear it.'),
        h('li', {}, 'Bring the documents you will rely on to every court date.')),
      h('p', { class: 'hint' }, `Space used: ${kb(totalBytes(st))} of ${kb(MAX_TOTAL)}.`)));
    root.replaceChildren(...kids);
  };
  draw();
  return root;
}

function evidenceForm(store, draw, chosen) {
  const title = h('input', { type: 'text', id: 'ev-title', maxlength: 100, placeholder: 'For example: Bank statement March 2026' });
  const date = h('input', { type: 'date', id: 'ev-date', max: todayISO() });
  const issue = h('select', { id: 'ev-issue' }, [...chosen, 'GENERAL'].map(k => h('option', { value: k }, issueLabel(k))));
  const proves = h('textarea', { id: 'ev-proves', maxlength: 400, rows: 3, placeholder: 'For example: my income for March; that I paid the rent' });
  const where = h('input', { type: 'text', id: 'ev-where', maxlength: 100, placeholder: 'For example: blue folder at home' });
  const files = h('input', { type: 'file', id: 'ev-files', multiple: true, accept: 'image/*,application/pdf' });
  const msg = h('p', { class: 'warn', role: 'alert' });
  const btn = h('button', { class: 'btn btn-primary', type: 'submit' }, 'Add to my evidence');
  return h('form', { class: 'card', onsubmit: async e => {
    e.preventDefault(); msg.textContent = '';
    if (!title.value.trim()) { msg.textContent = 'Give it a short name.'; title.focus(); return; }
    const picked = [...(files.files || [])];
    let used = totalBytes(store.getState());
    for (const f of picked) {
      if (!OK_TYPES.test(f.type)) { msg.textContent = `“${f.name}” is not a photo or PDF.`; return; }
      if (f.size > MAX_FILE) { msg.textContent = `“${f.name}” is larger than 5 MB. Take a smaller photo or split the PDF.`; return; }
      used += f.size; if (used > MAX_TOTAL) { msg.textContent = 'Not enough space: all files together can be up to 25 MB.'; return; }
    }
    btn.disabled = true; btn.textContent = 'Adding…';
    try {
      const stored = [];
      for (const f of picked) stored.push({ name: f.name, type: f.type, size: f.size, data: await readFile(f) });
      store.update(s => { (s.evidence = s.evidence || []).push({ id: uid(), at: new Date().toISOString(), title: title.value.trim(), date: date.value, issue: issue.value, proves: proves.value.trim(), where: where.value.trim(), files: stored }); });
      announce('Added to your evidence'); draw();
    } catch { msg.textContent = 'A file could not be read. Try again.'; btn.disabled = false; btn.textContent = 'Add to my evidence'; }
  } }, h('h2', {}, 'Add evidence'), field('Name', title), field('Date of the document or event', date), field('What part of your case is it for?', issue),
  field('What does it show?', proves), field('Where is the original?', where), field('Photos or PDF (optional)', files, 'Up to 5 MB each. Stays on this phone.'), btn, msg);
}
