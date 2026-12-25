// Public feed data lives separately from private workspace localStorage.
const DATABASE = 'job-match-lab-public-index';
const STORE = 'snapshots';
const KEY = 'latest';
const LEGACY_KEY = 'jml-index-cache';

export function validPublicIndex(value) {
  if (!value || !Array.isArray(value.jobs) || !Array.isArray(value.sourceStatus) ||
      !Number.isFinite(Date.parse(value.generatedAt || ''))) return false;
  const ids = new Set();
  for (const job of value.jobs) {
    if (!job || !['id', 'title', 'company', 'url'].every(key =>
      typeof job[key] === 'string' && job[key].trim()) || ids.has(job.id)) return false;
    try {
      if (!['http:', 'https:'].includes(new URL(job.url).protocol)) return false;
    } catch { return false; }
    if (job.skills !== undefined && (!Array.isArray(job.skills) || !job.skills.every(s => typeof s === 'string'))) return false;
    if (job.skillEvidence !== undefined && (!job.skillEvidence || typeof job.skillEvidence !== 'object' ||
        Array.isArray(job.skillEvidence) || !Object.values(job.skillEvidence).every(s => typeof s === 'string'))) return false;
    ids.add(job.id);
  }
  return value.sourceStatus.every(row => row && typeof row.source === 'string' && typeof row.state === 'string');
}

export function newerPublicIndex(candidate, existing) {
  return validPublicIndex(candidate) && (!validPublicIndex(existing) ||
    Date.parse(candidate.generatedAt) >= Date.parse(existing.generatedAt));
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    let request, settled = false;
    const fail = () => { if (!settled) { settled = true; clearTimeout(timer); reject(new Error('Public cache unavailable')); } };
    const timer = setTimeout(fail, 3000);
    try { request = indexedDB.open(DATABASE, 1); } catch { fail(); return; }
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE);
    };
    request.onerror = fail;
    request.onblocked = fail;
    request.onsuccess = () => {
      if (settled) { request.result.close(); return; }
      settled = true; clearTimeout(timer); resolve(request.result);
    };
  });
}

async function transact(candidate) {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, candidate ? 'readwrite' : 'readonly');
      const store = tx.objectStore(STORE);
      const request = store.get(KEY);
      let result = null;
      request.onsuccess = () => {
        const existing = request.result;
        result = validPublicIndex(existing) ? existing : null;
        if (candidate && newerPublicIndex(candidate, existing)) {
          store.put(candidate, KEY);
          result = candidate;
        }
      };
      tx.oncomplete = () => resolve(result);
      tx.onerror = tx.onabort = () => reject(new Error('Public cache transaction failed'));
    });
  } finally { db.close(); }
}

function legacySnapshot() {
  try {
    const text = localStorage.getItem(LEGACY_KEY);
    const value = text ? JSON.parse(text) : null;
    return validPublicIndex(value) ? { text, value } : null;
  } catch { return null; }
}

function removeMigratedLegacy(legacy, stored) {
  if (!legacy || !newerPublicIndex(stored, legacy.value)) return;
  try {
    if (localStorage.getItem(LEGACY_KEY) === legacy.text) localStorage.removeItem(LEGACY_KEY);
  } catch { /* Storage may be blocked. */ }
}

export async function readPublicIndexCache() {
  const legacy = legacySnapshot();
  try {
    const stored = await transact(legacy?.value);
    removeMigratedLegacy(legacy, stored);
    return stored || legacy?.value || null;
  } catch { return legacy?.value || null; }
}

export async function writePublicIndexCache(value) {
  if (!validPublicIndex(value)) return false;
  const legacy = legacySnapshot();
  try {
    const stored = await transact(value);
    removeMigratedLegacy(legacy, stored);
    return !!stored;
  } catch { return false; }
}
