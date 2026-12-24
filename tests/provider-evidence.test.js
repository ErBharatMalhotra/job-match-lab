import { describe, expect, it } from 'vitest';
import { groupListings, listingForSource } from '../src/lib/listings.js';
import { matchesSearch } from '../src/lib/saved-searches.js';
import { applyListingReview, updateListingReview } from '../src/lib/listing-skill-review.js';

const now = Date.parse('2026-12-24T12:00:00Z');
const base = { title:'Data Analyst', company:'Acme', location:'India', field:'Data & Analytics',
  feedState:'seen', lastSeenAt:'2026-12-24T11:00:00Z' };
const a = { ...base, id:'a', source:'A', url:'https://example.com/a', skills:['SQL'], skillEvidence:{ SQL:'required' }, descriptionHash:'a' };
const b = { ...base, id:'b', source:'B', url:'https://example.com/b', skills:['Python'], skillEvidence:{ Python:'preferred' }, descriptionHash:'b' };

describe('provider-specific evidence', () => {
  it('uses selected source cues, URL and fingerprint while retaining the role ID', () => {
    const grouped = groupListings([a, b], now)[0];
    const selected = listingForSource(grouped, 'B');
    expect(selected).toMatchObject({ id:'a', selectedSourceId:'b', source:'B', url:b.url,
      skills:['Python'], skillEvidence:{ Python:'preferred' }, descriptionHash:'b' });
    expect(matchesSearch(grouped, { source:'B', query:'Python' }, now)).toBe(true);
    expect(matchesSearch(grouped, { source:'B', query:'SQL' }, now)).toBe(false);
    expect(matchesSearch(grouped, { source:'A', query:'Python' }, now)).toBe(false);
  });

  it('keeps corrections scoped to the source observation and its version', () => {
    const reviews = updateListingReview({}, b, 'Python', 'required');
    const grouped = groupListings([a, b], now)[0];
    const reviewed = { ...applyListingReview(grouped, reviews),
      alternates:grouped.alternates.map(item => applyListingReview(item, reviews)) };
    expect(listingForSource(reviewed, 'A').skillEvidence.SQL).toBe('required');
    expect(listingForSource(reviewed, 'B')).toMatchObject({ skillEvidence:{ Python:'required' },
      listingReview:{ labels:{ Python:'required' } } });
    expect(applyListingReview({ ...b, descriptionHash:'changed' }, reviews).listingReview.stale).toBe(true);
    expect(groupListings([a, b], now)[0].id).toBe(grouped.id);
  });
});
