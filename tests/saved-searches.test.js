import { describe, expect, it } from 'vitest';
import { matchesSearch, markSearchSeen, newSearchMatches, searchKey } from '../src/lib/saved-searches.js';

const now = Date.parse('2026-12-20T12:00:00Z');
const job = { id: 'a', title: 'Data Analyst', company: 'Acme', field: 'Technology', skills: ['SQL'],
  source: 'Feed', location: 'India', feedState: 'seen', lastSeenAt: '2026-12-20T11:00:00Z',
  alternates: [{ id: 'b', source: 'Other' }] };
const criteria = { query: 'SQL', country: 'India', source: 'Other', field: 'Technology' };
describe('saved searches', () => {
  it('uses the same location, freshness, field and alternate source filters', () => {
    expect(matchesSearch(job, criteria, now)).toBe(true);
    expect(matchesSearch(job, { ...criteria, country: 'United States' }, now)).toBe(false);
    expect(matchesSearch(job, { ...criteria, field: 'Healthcare' }, now)).toBe(false);
    expect(matchesSearch(job, criteria, now + 3 * 86400000)).toBe(false);
    expect(matchesSearch(job, criteria, now + 3 * 86400000, true)).toBe(true);
  });
  it('does not alert again when an alternate becomes the primary listing', () => {
    const search = markSearchSeen({ criteria, seen: [] }, [job]);
    const alternate = { ...job, id: 'b', alternates: [{ id: 'a', source: 'Feed' }] };
    expect(newSearchMatches(search, [alternate], now)).toEqual([]);
    expect(newSearchMatches(search, [{ ...job, id: 'c', alternates: [] }], now)).toHaveLength(0);
    expect(newSearchMatches({ criteria: { ...criteria, source: 'all' }, seen: ['a', 'b'] },
      [{ ...job, id: 'c', alternates: [] }], now)).toHaveLength(1);
  });
  it('normalizes search keys for duplicate detection', () => {
    expect(searchKey(criteria)).toBe(searchKey({ ...criteria, query: ' sql ' }));
  });
});
