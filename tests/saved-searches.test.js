import { describe, expect, it } from 'vitest';
import { matchesSearch, markSearchSeen, newSearchMatches, searchKey } from '../src/lib/saved-searches.js';
import { groupListings } from '../src/lib/listings.js';

const now = Date.parse('2026-12-20T12:00:00Z');
const job = { id: 'a', title: 'Data Analyst', company: 'Acme', field: 'Technology', skills: ['SQL'],
  source: 'Feed', location: 'India', feedState: 'seen', lastSeenAt: '2026-12-20T11:00:00Z',
  alternates: [{ id: 'b', source: 'Other', title:'Data Analyst', company:'Acme', field:'Technology',
    skills:['SQL'], location:'India', feedState: 'seen', lastSeenAt: '2026-12-20T11:00:00Z' }] };
const criteria = { query: 'SQL', country: 'India', source: 'Other', field: 'Technology' };
describe('saved searches', () => {
  it('does not match primary skills against a link-only alternate', () => {
    const legacy = { ...job, alternates:[{ id:'b', source:'Other', feedState:'seen', lastSeenAt:job.lastSeenAt }] };
    expect(matchesSearch(legacy, criteria, now)).toBe(false);
  });
  it('uses the same location, freshness, field and alternate source filters', () => {
    expect(matchesSearch(job, criteria, now)).toBe(true);
    expect(matchesSearch(job, { ...criteria, country: 'United States' }, now)).toBe(false);
    expect(matchesSearch(job, { ...criteria, field: 'Healthcare' }, now)).toBe(false);
    expect(matchesSearch(job, criteria, now + 3 * 86400000)).toBe(false);
    expect(matchesSearch(job, criteria, now + 3 * 86400000, true)).toBe(true);
  });
  it('requires the selected provider observation itself to be recent', () => {
    const recent = { ...job, id: 'recent', source: 'Feed', location: 'India',
      lastSeenAt: '2026-12-20T11:00:00Z', feedState: 'seen' };
    const failed = { ...recent, id: 'failed', source: 'Other', feedState: 'source_unavailable',
      lastSeenAt: '2026-12-19T11:00:00Z' };
    const grouped = groupListings([recent, failed], now)[0];
    const fromOther = { ...criteria, source: 'Other' };
    expect(grouped.alternates[0]).toMatchObject({ feedState: 'source_unavailable', lastSeenAt: failed.lastSeenAt });
    expect(matchesSearch(grouped, fromOther, now)).toBe(false);
    expect(matchesSearch(grouped, fromOther, now, true)).toBe(true);
    expect(matchesSearch(grouped, { ...fromOther, source: 'all' }, now)).toBe(true);
  });
  it('does not alert again when an alternate becomes the primary listing', () => {
    const search = markSearchSeen({ criteria, seen: [] }, [job]);
    const alternate = { ...job, id: 'b', alternates: [{ id: 'a', source: 'Feed' }] };
    expect(newSearchMatches(search, [alternate], now)).toEqual([]);
    expect(newSearchMatches(search, [{ ...job, id: 'c', alternates: [] }], now)).toHaveLength(0);
    expect(newSearchMatches({ criteria: { ...criteria, source: 'all' }, seen: ['a', 'b'] },
      [{ ...job, id: 'c', alternates: [] }], now)).toHaveLength(1);
  });
  it('alerts when a selected provider publishes a new observation for an already seen role', () => {
    const search = markSearchSeen({ criteria, seen: [] }, [job]);
    expect(search.seen).toEqual(['b']);
    const republished = { ...job, alternates: [{ ...job.alternates[0], id: 'b-new' }] };
    expect(newSearchMatches(search, [republished], now)).toEqual([republished]);
    expect(newSearchMatches(markSearchSeen(search, [republished]), [republished], now)).toEqual([]);
    const all = markSearchSeen({ criteria: { ...criteria, source: 'all' }, seen: [] }, [job]);
    expect(newSearchMatches(all, [republished], now)).toEqual([]);
  });
  it('normalizes search keys for duplicate detection', () => {
    expect(searchKey(criteria)).toBe(searchKey({ ...criteria, query: ' sql ' }));
    expect(matchesSearch(job, { ...criteria, query: ' SQL ' }, now)).toBe(matchesSearch(job, criteria, now));
  });
  it('matches pasted skill lists and deduplicates separator variants', () => {
    const role = { ...job, skills:['Python', 'SQL', 'C++', 'Node.js'], alternates:[] };
    const search = { ...criteria, source:'Feed', query:'Python, SQL; C++ | Node.js' };
    expect(matchesSearch(role, search, now)).toBe(true);
    expect(searchKey(search)).toBe(searchKey({ ...search, query:'Node.js C++ SQL Python' }));
    expect(matchesSearch(role, { ...search, query:'Python, Java' }, now)).toBe(false);
  });
  it('matches all search words across indexed fields regardless of order and accents', () => {
    const role = { ...job, title:'Senior Developer', company:'Montréal Labs', skills:['Python', 'Node.js', 'C++'], alternates:[] };
    const criteria = { query:'', country:'India', source:'Feed', field:'Technology' };
    expect(matchesSearch(role, { ...criteria, query:'python developer' }, now)).toBe(true);
    expect(matchesSearch(role, { ...criteria, query:'montreal node.js' }, now)).toBe(true);
    expect(matchesSearch(role, { ...criteria, query:'C++ senior-developer' }, now)).toBe(true);
    expect(matchesSearch(role, { ...criteria, query:'python rust developer' }, now)).toBe(false);
    expect(searchKey({ ...criteria, query:'developer Python' })).toBe(searchKey({ ...criteria, query:'PYTHON  developer' }));
  });
  it('keeps recognized skill names distinct from longer words', () => {
    const role = { ...job, title:'JavaScript developer', company:'Google', skills:['PostgreSQL', 'C++'], alternates:[] };
    const criteria = { query:'', country:'India', source:'Feed', field:'Technology' };
    for (const query of ['Java', 'Go', 'SQL']) expect(matchesSearch(role, { ...criteria, query }, now)).toBe(false);
    for (const query of ['JavaScript', 'PostgreSQL', 'C++', 'develop']) expect(matchesSearch(role, { ...criteria, query }, now)).toBe(true);
    expect(matchesSearch({ ...role, title:'Java / SQL developer' }, { ...criteria, query:'Java SQL' }, now)).toBe(true);
  });
});
