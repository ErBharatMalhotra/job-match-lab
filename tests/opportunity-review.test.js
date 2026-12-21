import { describe, expect, it } from 'vitest';
import { reviewOpportunity } from '../src/lib/opportunity-review.js';

const now = Date.parse('2026-12-21T06:00:00Z');
const job = { location: 'India', feedState: 'seen', lastSeenAt: '2026-12-21T05:00:00Z',
  skills: ['React', 'SQL', 'Python'], skillEvidence: { React: 'required', SQL: 'required', Python: 'preferred' } };
const profile = { country: 'India', skills: ['React'], isSample: false };

describe('opportunity review', () => {
  it('explains required gaps without treating preferred skills as mandatory', () => {
    expect(reviewOpportunity(job, profile, now)).toMatchObject({ status: 'verify_or_learn',
      matched: ['React'], missing: ['SQL'], preferred: ['Python'], location: 'supported' });
    expect(profile.skills).toEqual(['React']);
    expect(reviewOpportunity(job, { ...profile, skills: ['React', 'SQL'] }, now).status).toBe('review_to_apply');
  });
  it('prioritizes stale listings, sample profiles and uncertain locations', () => {
    expect(reviewOpportunity({ ...job, feedState: 'source_unavailable' }, profile, now).status).toBe('verify_listing');
    expect(reviewOpportunity(job, { ...profile, isSample: true }, now)).toMatchObject({ status: 'set_profile', matched: [], missing: [] });
    expect(reviewOpportunity({ ...job, location: 'United States' }, profile, now).status).toBe('location_restricted');
    expect(reviewOpportunity({ ...job, location: 'Remote' }, profile, now).status).toBe('check_location');
  });
  it('requests source review when explicit requirements are missing', () => {
    expect(reviewOpportunity({ ...job, skillEvidence: {} }, profile, now).status).toBe('review_requirements');
    expect(reviewOpportunity({ ...job, skillEvidence: undefined }, profile, now).required).toEqual([]);
  });
});
