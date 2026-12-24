import { describe, expect, it } from 'vitest';
import { applyListingReview, listingReviewFingerprint, updateListingReview, validListingReviews } from '../src/lib/listing-skill-review.js';
import { simulationSkills, skillCoverage } from '../src/lib/matching.js';
import { buildDecision, planningDataKey } from '../src/lib/decision.js';

const job = { id: 'test-1', title: 'Analyst', company: 'Example', url: 'https://example.com/1',
  location: 'India', source: 'Example', descriptionHash: 'v1', feedState: 'seen',
  lastSeenAt: '2026-12-23T12:00:00Z', skills: ['SQL', 'Excel'],
  skillEvidence: { SQL: 'required', Excel: 'preferred' } };
const now = Date.parse('2026-12-23T13:00:00Z');

describe('local listing signal reviews', () => {
  it('keeps source evidence intact while applying exclusions and additions to comparisons', () => {
    let reviews = updateListingReview({}, job, 'SQL', 'exclude');
    reviews = updateListingReview(reviews, job, 'Python', 'required');
    expect(validListingReviews(reviews)).toBe(true);
    const reviewed = applyListingReview(job, reviews);
    expect(simulationSkills(reviewed, 'required')).toEqual(['Python']);
    expect(skillCoverage(reviewed, ['Python']).matched).toEqual(['Python']);
    expect(reviewed.listingReview.originalEvidence.SQL).toBe('required');
    expect(job.skills).toEqual(['SQL', 'Excel']);
    expect(job.skillEvidence.SQL).toBe('required');
    expect(planningDataKey([reviewed], now)).not.toBe(planningDataKey([job], now));
    const result = buildDecision([reviewed], { country: 'India', skills: ['Python'] }, { now, basis: 'required', budget: 40 });
    expect(result.apply.length).toBe(1);
  });

  it('expires corrections on changed listing evidence and starts a fresh review', () => {
    const reviews = updateListingReview({}, job, 'SQL', 'optional');
    const changed = { ...job, descriptionHash: 'v2' };
    expect(listingReviewFingerprint(changed)).not.toBe(listingReviewFingerprint(job));
    const result = applyListingReview(changed, reviews);
    expect(result.listingReview.stale).toBe(true);
    expect(result.skillEvidence.SQL).toBe('required');
    const next = updateListingReview(reviews, changed, 'Excel', 'required');
    expect(next[job.id].labels).toEqual({ Excel: 'required' });
  });

  it('restores the source signal when removed and rejects unsupported inputs', () => {
    const reviews = updateListingReview({}, job, 'SQL', 'preferred');
    expect(updateListingReview(reviews, job, 'SQL', null)).toEqual({});
    expect(updateListingReview(reviews, job, 'Invented skill', 'required')).toBe(reviews);
    expect(updateListingReview(reviews, job, 'SQL', 'certain')).toBe(reviews);
    expect(validListingReviews({ x: { fingerprint: 'x', labels: { SQL: 'certain' } } })).toBe(false);
  });
});
