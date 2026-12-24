import { describe, expect, it } from 'vitest';
import { searchRecovery } from '../src/lib/search-recovery.js';
import { matchesSearch } from '../src/lib/saved-searches.js';

const now = Date.parse('2026-12-24T12:00:00Z');
const job = { id: 'a', title: 'Data Analyst', company: 'Acme', source: 'Feed',
  location: 'India', skills: ['SQL'], field: 'Data & Analytics', feedState: 'seen',
  lastSeenAt: '2026-12-24T11:00:00Z' };
const scope = { query: '', country: '', source: 'all', field: 'all' };
describe('search recovery', () => {
  it('suggests only changes that return results and leaves matching searches alone', () => {
    expect(searchRecovery([job], scope, now)).toEqual([]);
    const suggestions = searchRecovery([job], { ...scope, query: 'Rust' }, now);
    expect(suggestions[0]).toMatchObject({ count: 1, changes: [{ key: 'query', value: '' }] });
    expect(matchesSearch(job, scope, now)).toBe(true);
  });
  it('finds a two-filter recovery when neither filter alone works', () => {
    const suggestions = searchRecovery([job], { ...scope, query: 'Rust', country: 'United States' }, now);
    expect(suggestions[0].changes.map(c => c.key)).toEqual(['query', 'country']);
    expect(suggestions[0].count).toBe(1);
  });
  it('requires explicit inclusion of retained observations', () => {
    const old = { ...job, feedState: 'not_in_latest_feed' };
    expect(searchRecovery([old], scope, now)[0]).toMatchObject({
      changes: [{ key: 'includeOlder', value: true }], count: 1
    });
    expect(searchRecovery([old], scope, now, true)).toEqual([]);
  });
  it('prefers clearing filters over including older observations', () => {
    const old = { ...job, id: 'old', feedState: 'source_unavailable' };
    const suggestions = searchRecovery([job, old], { ...scope, query: 'Rust' }, now);
    expect(suggestions[0].changes.map(c => c.key)).toEqual(['query']);
    expect(suggestions[0].count).toBe(1);
  });
  it('does not promise results from an empty index', () => {
    expect(searchRecovery([], scope, now)).toEqual([]);
  });
});
