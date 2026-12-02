// State + optional encrypted local vault.
// Nothing is written to the device until the person chooses "Save on this device" and sets a passphrase.
// Encryption: PBKDF2-SHA256 (600,000 iterations) -> AES-GCM 256. Same hardening level as the rescued build.

export const KDF_ITERATIONS = 600000;
export const VAULT_FORMAT = 'fcpa-vault-v2';
const DB_NAME = 'fcpa2';
const STORE = 'vault';
const KEY = 'primary';

export function emptyState() {
  return {
    intake: { relationship: '', issues: [], answers: {}, facts: {} },
    progress: {},      // { [routeKey]: { [stepKey]: 'DONE_BY_USER' } }
    dates: [],         // { id, date, label, kind: 'COURT_DATE'|'DEADLINE'|'OTHER', source: 'USER_ENTERED'|'CALCULATED' }
    notes: [],         // { id, at, kind: 'NOTE'|'EVIDENCE_ITEM'|'DOCUMENT', text }
    property: { assets: [], debts: [], startDate: '', separationDate: '' },
    evidence: [],      // { id, at, title, date, issue, proves, where, files: [{ name, type, size, data }] }
    prep: {},          // { ask, points[3], questions, proofs{}, ticks{} }
    updatedAt: null
  };
}

let state = emptyState();
let key = null;       // CryptoKey when unlocked
let salt = null;
const listeners = new Set();

export const getState = () => state;
export const isSaved = () => key !== null;
export function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }

export function update(mutator) {
  mutator(state);
  state.updatedAt = new Date().toISOString();
  listeners.forEach(fn => fn(state));
  scheduleSave();
}

export function resetInMemory() { state = emptyState(); key = null; salt = null; listeners.forEach(fn => fn(state)); }

// ---------- crypto ----------
const enc = new TextEncoder();
const dec = new TextDecoder();
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

async function deriveKey(passphrase, saltBytes) {
  const base = await crypto.subtle.importKey('raw', enc.encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: saltBytes, iterations: KDF_ITERATIONS }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

export async function sealJson(obj, cryptoKey, saltBytes) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, cryptoKey, enc.encode(JSON.stringify(obj)));
  return { format: VAULT_FORMAT, kdf: 'PBKDF2-SHA256', iterations: KDF_ITERATIONS, saltB64: b64(saltBytes), ivB64: b64(iv), ctB64: b64(ct) };
}

export function validateEnvelope(env) {
  if (!env || typeof env !== 'object') return 'This file is not a Family Court Path backup.';
  if (env.format !== VAULT_FORMAT) return 'This file is not a Family Court Path backup (wrong format).';
  if (env.iterations !== KDF_ITERATIONS || env.kdf !== 'PBKDF2-SHA256') return 'This backup uses unsupported security settings.';
  for (const k of ['saltB64', 'ivB64', 'ctB64']) if (typeof env[k] !== 'string' || env[k].length < 8 || env[k].length > 20_000_000) return 'This backup file is damaged.';
  return '';
}

export async function openEnvelope(env, passphrase) {
  const err = validateEnvelope(env);
  if (err) throw new Error(err);
  const s = unb64(env.saltB64);
  const k = await deriveKey(passphrase, s);
  let plain;
  try { plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(env.ivB64) }, k, unb64(env.ctB64)); }
  catch { throw new Error('That passphrase does not open this case.'); }
  const data = JSON.parse(dec.decode(plain));
  return { data: { ...emptyState(), ...data }, key: k, salt: s };
}

// ---------- IndexedDB ----------
function db() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function idb(mode, fn) {
  const d = await db();
  return new Promise((resolve, reject) => {
    const tx = d.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(req?.result);
    tx.onerror = () => reject(tx.error);
  });
}
export const readVault = () => idb('readonly', s => s.get(KEY)).catch(() => null);
const writeVault = env => idb('readwrite', s => s.put(env, KEY));
const deleteVault = () => idb('readwrite', s => s.delete(KEY));

export async function hasSavedCase() { return !!(await readVault()); }

export async function createVault(passphrase) {
  if (String(passphrase).length < 12) throw new Error('Use at least 12 characters.');
  salt = crypto.getRandomValues(new Uint8Array(16));
  key = await deriveKey(passphrase, salt);
  await saveNow();
}

export async function unlockVault(passphrase) {
  const env = await readVault();
  if (!env) throw new Error('No saved case on this device.');
  const opened = await openEnvelope(env, passphrase);
  state = opened.data; key = opened.key; salt = opened.salt;
  listeners.forEach(fn => fn(state));
}

export function lock() { resetInMemory(); }

export async function forgetDevice() { await deleteVault(); resetInMemory(); }

let saveTimer = null;
function scheduleSave() {
  if (!key) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { saveNow().catch(() => {}); }, 400);
}
export async function saveNow() {
  if (!key) return;
  await writeVault(await sealJson(state, key, salt));
}

export async function exportBackup() {
  if (!key) throw new Error('Save your case first.');
  return sealJson(state, key, salt);
}

export async function importBackup(env, passphrase) {
  const opened = await openEnvelope(env, passphrase);
  state = opened.data; key = opened.key; salt = opened.salt;
  await saveNow();
  listeners.forEach(fn => fn(state));
}
