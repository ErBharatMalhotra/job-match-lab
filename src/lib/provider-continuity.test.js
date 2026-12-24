import { describe, expect, it } from 'vitest';
import { providerContinuity } from './provider-continuity.js';

const now = Date.parse('2026-12-24T12:00:00Z');
const profile = { country: 'India', skills: ['SQL'] };
const job = (source, overrides = {}) => ({
  id: source, source, title: 'Data Analyst', company: 'Acme', location: 'India',
  url: 'https://example.com/' + source, skills: ['SQL', 'Python'],
  skillEvidence: { SQL: 'required', Python: 'required' },
  feedState: 'seen', lastSeenAt: '2026-12-24T10:00:00Z', ...overrides
});
const check = jobs => providerContinuity(jobs, profile, ['Python'], 'required', now);

describe('observed provider continuity', () => {
  it('counts a comparable alternate once and calculates the worst provider loss', () => {
    const result = check([job('A', { alternates: [job('B'), job('b')] }), job('A', { id: 'other', title: 'Engineer' }), job('C')]);
    expect(result.withAlternates).toBe(1);
    expect(result.worstRemaining).toBe(2);
    expect(result.sources.find(row => row.source === 'A').remaining).toBe(2);
  });
  it('rejects stale, restricted, unmatched, incomplete and uncovered alternate evidence', () => {
    const result = check([job('A', { alternates: [
      job('B', { feedState: 'source_unavailable' }), job('C', { location: 'US' }),
      job('D', { title: 'Other' }), { source: 'E', url: 'https://example.com' },
      job('F', { skills: ['Rust'], skillEvidence: { Rust: 'required' } }),
      job('G', { url: 'javascript:alert(1)' }), job('H', { skillEvidence: {} })
    ] })]);
    expect(result.withAlternates).toBe(0);
    expect(result.worstRemaining).toBe(0);
  });
  it('excludes unverifiable primaries and respects the cue basis', () => {
    const result = check([job('A', { lastSeenAt: null }), job('B', { source: '' })]);
    expect(result.unverified).toBe(2);
    expect(result.worstRemaining).toBeNull();
    expect(providerContinuity([job('A', { skills: ['SQL'], skillEvidence: {} })], profile, [], 'mentions', now).rows).toHaveLength(1);
  });
});
