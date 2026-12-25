import { describe, expect, it } from 'vitest';
import { reviewApplicationListing, adoptApplicationListing } from '../src/lib/application-listing-review.js';
import { applyListingReview, updateListingReview } from '../src/lib/listing-skill-review.js';

const now = Date.parse('2026-12-24T12:00:00Z');
const job = { id:'a', source:'Board', title:'Analyst', company:'Example', location:'India',
  url:'https://example.com/a', skills:['SQL'], skillEvidence:{ SQL:'required' },
  descriptionHash:'old', feedState:'seen', lastSeenAt:'2026-12-24T10:00:00Z' };
const entry = { status:'Applied', job, activity:[{ id:'old', type:'note', text:'Interview booked' }] };
const index = current => new Map([[current.id, current]]);

describe('saved application listing review', () => {
  it('does not report local cue corrections as provider changes and preserves current corrections on adoption', () => {
    const reviews = updateListingReview({}, job, 'SQL', 'exclude');
    const corrected = applyListingReview(job, reviews);
    const localEntry = { ...entry, job:corrected };
    expect(corrected.skills).toEqual([]);
    expect(reviewApplicationListing(localEntry, index(job), now).state).toBe('unchanged');
    const current = { ...job, title:'Senior Analyst' };
    const currentReviews = updateListingReview({}, current, 'SQL', 'preferred');
    const adopted = adoptApplicationListing(localEntry, index(current), now, true, currentReviews);
    expect(adopted.job.skillEvidence.SQL).toBe('preferred');
    expect(reviewApplicationListing(adopted, index(current), now).state).toBe('unchanged');
  });
  it('compares source cues and preserves application history on explicit adoption', () => {
    const current = { ...job, skills:['SQL','Python'], skillEvidence:{ SQL:'preferred', Python:'required' },
      location:'India or Canada', descriptionHash:'new' };
    const review = reviewApplicationListing(entry, index(current), now);
    expect(review).toMatchObject({ state:'changed', added:['Python'], removed:[], descriptionChanged:true,
      changedCues:[{ skill:'SQL', before:'required', after:'preferred' }] });
    const adopted = adoptApplicationListing(entry, index(current), now);
    expect(adopted.status).toBe('Applied');
    expect(adopted.activity[0]).toEqual(entry.activity[0]);
    expect(adopted.activity[1]).toMatchObject({ type:'listing' });
    expect(adopted.job.skills).toEqual(['SQL','Python']);
    expect(reviewApplicationListing(adopted, index(current), now).state).toBe('unchanged');
    expect(entry.job.descriptionHash).toBe('old');
  });
  it('matches the selected provider ID and never a similar role', () => {
    const selected = { ...entry, job:{ ...job, id:'canonical', selectedSourceId:'a' } };
    expect(reviewApplicationListing(selected, index(job), now).state).toBe('unchanged');
    expect(reviewApplicationListing(entry, index({ ...job, source:'Other' }), now).state).toBe('unmatched');
    expect(reviewApplicationListing(entry, index({ ...job, id:'different' }), now).state).toBe('unmatched');
  });
  it('never adopts stale, failed, absent, or unavailable observations', () => {
    for (const current of [{ ...job, feedState:'source_unavailable' }, { ...job, feedState:'not_in_latest_feed' },
      { ...job, lastSeenAt:'2026-12-20T00:00:00Z' }]) {
      expect(reviewApplicationListing(entry, index(current), now).state).toBe('unverified');
      expect(adoptApplicationListing(entry, index(current), now)).toBe(entry);
    }
    expect(adoptApplicationListing(entry, index({ ...job, title:'Changed' }), now, false)).toBe(entry);
    expect(adoptApplicationListing(entry, new Map(), now)).toBe(entry);
  });
  it('does not infer description changes from missing fingerprints or accept unsafe links', () => {
    expect(reviewApplicationListing(entry, index({ ...job, descriptionHash:null }), now))
      .toMatchObject({ state:'unchanged', descriptionComparable:false, descriptionChanged:false });
    expect(adoptApplicationListing(entry, index({ ...job, url:'javascript:alert(1)' }), now)).toBe(entry);
  });
});
