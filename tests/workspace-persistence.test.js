import { describe, expect, it } from 'vitest';
import { createWorkspaceWriter } from '../src/lib/workspace-persistence.js';

function storage() {
  const data = new Map();
  return { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key) };
}
const keys = ['profile', 'saved'];
const keyFor = key => 'account:' + key;
const writer = store => createWorkspaceWriter(() => store, keyFor, keys);

describe('workspace cross-tab persistence', () => {
  it('never rewrites an unchanged key when another tab updates it', () => {
    const store = storage(), a = writer(store);
    a.write({ profile: { name:'A' }, saved: {} });
    const b = writer(store);
    b.write({ profile: { name:'A' }, saved: {} });
    a.write({ profile: { name:'Updated' }, saved: {} });
    expect(b.observe(keyFor('profile')).conflicts).toEqual(['profile']);
    expect(b.write({ profile: { name:'A' }, saved: { job: 1 } }).conflicts).toEqual(['profile']);
    expect(JSON.parse(store.getItem(keyFor('profile'))).name).toBe('Updated');
    expect(JSON.parse(store.getItem(keyFor('saved')))).toEqual({ job: 1 });
  });
  it('retains the stored version when both tabs edit the same key', () => {
    const store = storage(), a = writer(store);
    a.write({ profile: {}, saved: {} });
    const b = writer(store);
    b.write({ profile: {}, saved: {} });
    a.write({ profile: { name:'A' }, saved: {} });
    expect(b.write({ profile: { name:'B' }, saved: {} }).conflicts).toEqual(['profile']);
    expect(JSON.parse(store.getItem(keyFor('profile'))).name).toBe('A');
    expect(b.write({ profile: { name:'A' }, saved: {} }).conflicts).toEqual([]);
  });
  it('detects external removal and ignores other namespaces', () => {
    const store = storage(), a = writer(store);
    a.write({ profile: {}, saved: {} });
    store.removeItem(keyFor('profile'));
    expect(a.observe('other:profile').conflicts).toEqual([]);
    expect(a.observe(null).conflicts).toEqual(['profile']);
    expect(a.write({ profile: { name:'New' }, saved: {} }).conflicts).toEqual(['profile']);
    expect(store.getItem(keyFor('profile'))).toBeNull();
  });
  it('reports unavailable storage and retries after recovery', () => {
    const store = storage();
    let available = false;
    const a = createWorkspaceWriter(() => { if (!available) throw Error('blocked'); return store; }, keyFor, keys);
    expect(a.write({ profile: {}, saved: {} }).unavailable).toBe(true);
    available = true;
    expect(a.write({ profile: {}, saved: {} })).toEqual({ unavailable:false, conflicts:[] });
  });
  it('resolves a conflict when another tab saves the pending value', () => {
    const store = storage(), a = writer(store);
    a.write({ profile: {}, saved: {} });
    const b = writer(store);
    b.write({ profile: {}, saved: {} });
    a.write({ profile: { name:'A' }, saved: {} });
    expect(b.write({ profile: { name:'B' }, saved: {} }).conflicts).toEqual(['profile']);
    a.write({ profile: { name:'B' }, saved: {} });
    expect(b.observe(keyFor('profile')).conflicts).toEqual([]);
    expect(b.write({ profile: { name:'C' }, saved: {} }).conflicts).toEqual([]);
    expect(JSON.parse(store.getItem(keyFor('profile'))).name).toBe('C');
  });
  it('retries a failed write without overwriting a newer tab', () => {
    const store = storage();
    let blocked = false;
    const a = createWorkspaceWriter(() => ({ ...store, setItem: (key, value) => {
      if (blocked) throw Error('full');
      store.setItem(key, value);
    } }), keyFor, keys);
    a.write({ profile: {}, saved: {} });
    blocked = true;
    expect(a.write({ profile: { name:'Pending' }, saved: {} }).unavailable).toBe(true);
    store.setItem(keyFor('profile'), JSON.stringify({ name:'Other tab' }));
    blocked = false;
    expect(a.write({ profile: { name:'Pending' }, saved: {} }).conflicts).toEqual(['profile']);
    expect(JSON.parse(store.getItem(keyFor('profile'))).name).toBe('Other tab');
  });
  it('keeps a pending edit visible when the other tab returns to baseline', () => {
    const store = storage(), a = writer(store), initial = { profile:{ name:'Original' }, saved:{} };
    a.write(initial);
    const b = writer(store);
    b.write(initial);
    a.write({ ...initial, profile:{ name:'Other' } });
    b.observe(keyFor('profile'));
    const pending = { ...initial, profile:{ name:'Pending' } };
    expect(b.write(pending).conflicts).toEqual(['profile']);
    a.write(initial);
    expect(b.observe(keyFor('profile')).conflicts).toEqual(['profile']);
    expect(JSON.parse(store.getItem(keyFor('profile'))).name).toBe('Original');
    expect(b.write(pending).conflicts).toEqual([]);
    expect(JSON.parse(store.getItem(keyFor('profile'))).name).toBe('Pending');
  });
});
