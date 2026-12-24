import { afterEach, describe, it, expect, vi } from 'vitest';
import { setWorkspaceAccount, workspaceKey, clearAccountWorkspace, readGuestProfile, loadAccount } from '../src/lib/account-workspace.js';
const a = '11111111-1111-4111-8111-111111111111';
const b = '22222222-2222-4222-8222-222222222222';
function storage() {
  const values = new Map();
  return { get length() { return values.size; }, key: i => [...values.keys()][i],
    getItem: k => values.get(k) ?? null, setItem: (k,v) => values.set(k,v), removeItem: k => values.delete(k) };
}
describe('local account workspaces', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('treats unavailable or malformed account responses as unavailable', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    fetch.mockResolvedValueOnce(new Response('{}', { status:503 }));
    fetch.mockResolvedValueOnce(Response.json({ available:['google'], user:{ id:a, name:'Account' } }));
    fetch.mockResolvedValueOnce(Response.json({ configured:true, available:['google'], linked:[], user:null, profile:null }));
    expect(await loadAccount()).toBeNull();
    expect(await loadAccount()).toBeNull();
    expect(await loadAccount()).toMatchObject({ configured:true, available:['google'], user:null });
  });
  it('separates guest, account A and account B while sharing the public index', () => {
    setWorkspaceAccount(null);
    const guest = workspaceKey('jml-profile');
    setWorkspaceAccount(a);
    const first = workspaceKey('jml-profile');
    expect(workspaceKey('jml-index-cache')).toBe('jml-index-cache');
    setWorkspaceAccount(b);
    expect(workspaceKey('jml-profile')).not.toBe(first);
    expect(first).not.toBe(guest);
    setWorkspaceAccount(null);
    expect(workspaceKey('jml-profile')).toBe(guest);
  });
  it('clears only the selected account and preserves guest data', () => {
    const s = storage();
    s.setItem('jml-profile', JSON.stringify({name:'Guest',country:'India',skills:[]}));
    setWorkspaceAccount(a); s.setItem(workspaceKey('jml-profile'), 'A');
    const reviewA = workspaceKey('jml-listing-reviews'); s.setItem(reviewA, 'private A review');
    setWorkspaceAccount(b); s.setItem(workspaceKey('jml-profile'), 'B');
    const reviewB = workspaceKey('jml-listing-reviews'); s.setItem(reviewB, 'private B review');
    clearAccountWorkspace(a, s);
    expect(s.getItem('jml:user:' + a + ':jml-profile')).toBeNull();
    expect(s.getItem(workspaceKey('jml-profile'))).toBe('B');
    expect(s.getItem(reviewA)).toBeNull();
    expect(s.getItem(reviewB)).toBe('private B review');
    expect(readGuestProfile(s).name).toBe('Guest');
    setWorkspaceAccount(null);
  });
});
