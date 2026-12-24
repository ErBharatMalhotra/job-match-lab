let accountId = null;
const workspaceKeys = new Set([
  'jml-profile', 'jml-saved', 'jml-versions', 'jml-decision', 'jml-kits',
  'jml-kit-target', 'jml-searches', 'jml-scenarios', 'jml-assessments', 'jml-listing-reviews'
]);

export function setWorkspaceAccount(id) {
  accountId = typeof id === 'string' && /^[a-f0-9-]{36}$/i.test(id) ? id : null;
}
export function workspaceKey(key) {
  return accountId && workspaceKeys.has(key) ? 'jml:user:' + accountId + ':' + key : key;
}
export function clearAccountWorkspace(id, storage = localStorage) {
  if (typeof id !== 'string' || !/^[a-f0-9-]{36}$/i.test(id)) return;
  const prefix = 'jml:user:' + id + ':';
  for (let i = storage.length - 1; i >= 0; i--) {
    const key = storage.key(i);
    if (key?.startsWith(prefix)) storage.removeItem(key);
  }
}
export function readGuestProfile(storage) {
  try {
    storage ||= localStorage;
    const p = JSON.parse(storage.getItem('jml-profile') || 'null');
    return p && typeof p.name === 'string' && typeof p.country === 'string' && Array.isArray(p.skills) ? p : null;
  } catch { return null; }
}
export function notifyAccountChange() {
  try { localStorage.setItem('jml-auth-change', String(Date.now()) + '-' + Math.random()); } catch { /* Storage may be blocked. */ }
}
export async function loadAccount() {
  try {
    const response = await fetch('/api/account', { credentials: 'same-origin', cache: 'no-store',
      signal: AbortSignal.timeout(5000) });
    if (!response.ok || !response.headers.get('Content-Type')?.includes('application/json')) return null;
    const data = await response.json();
    if (!Array.isArray(data.available) || !Array.isArray(data.linked) ||
      (data.user && (!/^[a-f0-9-]{36}$/i.test(data.user.id) || typeof data.user.name !== 'string'))) return null;
    return data;
  } catch { return null; }
}
export async function accountRequest(path, method, body, expectedUserId) {
  const response = await fetch('/api/account/' + path, {
    method, credentials: 'same-origin', cache: 'no-store',
    headers: { 'Content-Type': 'application/json', 'X-JML-Account': expectedUserId || '' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) })
  });
  if (!response.ok || !response.headers.get('Content-Type')?.includes('application/json')) {
    const error = new Error('Account request failed');
    try { error.code = (await response.json()).error; } catch { /* Non-JSON response. */ }
    throw error;
  }
  return response.json();
}
