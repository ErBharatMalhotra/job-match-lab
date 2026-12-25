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
  it('uses a verified matching alternate when the primary cannot be verified', () => {
    const result = check([job('A', { url: 'javascript:alert(1)', alternates: [
      job('B'), job('C'), job('D', { title: 'Different role' })
    ] })]);
    expect(result.unverified).toBe(0);
    expect(result.rows[0]).toMatchObject({ primary: 'B', url: 'https://example.com/B',
      alternatives: [{ source: 'C', url: 'https://example.com/C' }] });
    expect(result.withAlternates).toBe(1);
    expect(result.worstRemaining).toBe(1);
  });
  it('excludes the role when neither the primary nor a matching alternate is usable', () => {
    const result = check([job('A', { feedState: 'source_unavailable', alternates: [
      job('B', { title: 'Different role' }), job('C', { skillEvidence: {} })
    ] })]);
    expect(result.unverified).toBe(1);
    expect(result.rows).toEqual([]);
    expect(result.worstRemaining).toBeNull();
  });
  it('requires each observation to match the active title and field scope', () => {
    const primary = job('A', { title: 'Associate (Remote)', category: 'Technology', alternates: [
      job('B', { title: 'Associate', category: 'Technology' }),
      job('C', { title: 'Associate (Remote)', category: 'Finance & Accounting' })
    ] });
    const result = providerContinuity([primary], profile, ['Python'], 'required', now,
      { field: 'Technology', query: 'remote' });
    expect(result.rows).toHaveLength(1);
    expect(result.withAlternates).toBe(0);
  });
  it('does not treat a check timestamp as a successful observation', () => {
    const result = check([job('A', { feedState: 'source_unavailable', alternates: [
      job('B', { feedState: undefined, lastSeenAt: null, lastCheckedAt: '2026-12-24T10:00:00Z' }),
      job('C', { feedState: undefined })
    ] })]);
    expect(result.unverified).toBe(1);
    expect(result.rows).toEqual([]);
  });
});
