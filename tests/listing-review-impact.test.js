import { describe, expect, it } from 'vitest';
import { listingReviewImpact } from '../src/lib/listing-review-impact.js';
import { applyListingReview, updateListingReview } from '../src/lib/listing-skill-review.js';
import { buildDecision } from '../src/lib/decision.js';

const now = Date.parse('2026-12-23T13:00:00Z');
const make = (id, skills, skillEvidence, extra = {}) => ({ id, title: 'Analyst', company: 'Example',
  source: 'Example', url: 'https://example.com/' + id, location: 'India', feedState: 'seen',
  lastSeenAt: '2026-12-23T12:00:00Z', skills, skillEvidence, ...extra });

describe('listing review impact', () => {
  it('matches the planner scope and reports gains and losses without changing source data', () => {
    const source = [
      make('a', ['SQL'], { SQL: 'required' }),
      make('b', ['Python'], { Python: 'required' }),
      make('c', ['Excel'], { Excel: 'preferred' }),
      make('outside', ['SQL'], { SQL: 'required' }, { location: 'United States' }),
      make('old', ['SQL'], { SQL: 'required' }, { feedState: 'not_in_latest_feed' })
    ];
    let reviews = updateListingReview({}, source[0], 'SQL', 'exclude');
    reviews = updateListingReview(reviews, source[0], 'Python', 'required');
    reviews = updateListingReview(reviews, source[1], 'SQL', 'required');
    const local = source.map(job => applyListingReview(job, reviews));
    const profile = { country: 'India', skills: ['Python'] };
    const options = { now, basis: 'required', field: 'all', query: 'analyst', budget: 0 };
    const impact = listingReviewImpact(local, profile, options);
    const originalPlan = buildDecision(source, profile, options);
    const localPlan = buildDecision(local, profile, options);
    expect(impact.sourceCovered).toBe(originalPlan.apply.length);
    expect(impact.localCovered).toBe(localPlan.apply.length);
    expect(impact.sourceComparable).toBe(originalPlan.counts.comparable);
    expect(impact.localComparable).toBe(localPlan.counts.comparable);
    expect(impact.reviewed).toBe(2);
    expect(impact.changes.map(c => [c.id, c.sourceCovered, c.localCovered]))
      .toEqual([['a', false, true], ['b', true, false]]);
    expect(source[0].skills).toEqual(['SQL']);
  });

  it('holds hypothetical skills fixed and respects title and cue basis', () => {
    const job = make('a', ['SQL'], { SQL: 'preferred' });
    const local = applyListingReview(job, updateListingReview({}, job, 'SQL', 'required'));
    const profile = { country: 'India', skills: [] };
    expect(listingReviewImpact([local], profile, { now, basis: 'required' }, ['SQL']))
      .toMatchObject({ sourceComparable: 0, sourceCovered: 0, localComparable: 1, localCovered: 1 });
    expect(listingReviewImpact([local], profile, { now, basis: 'mentions' }, ['SQL']).changes).toEqual([]);
    expect(listingReviewImpact([local], profile, { now, query: 'designer' }).reviewed).toBe(0);
  });
});
