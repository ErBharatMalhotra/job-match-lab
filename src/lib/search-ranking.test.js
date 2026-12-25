import { describe, expect, it } from 'vitest';
import { compareSearchResults } from './saved-searches.js';

const now = Date.parse('2026-12-25T08:00:00Z');
const recent = '2026-12-25T07:00:00Z';
const profile = { country: 'India', skills: ['Python'], isSample: false };
function group(id, primaryState, selectedState) {
  const base = { title: 'Engineer', company: 'Example', location: 'India', skills: ['Python'], lastSeenAt: recent };
  return { ...base, id, source: 'Primary', feedState: primaryState,
    alternates: [{ ...base, id: id + '-alt', source: 'Selected', feedState: selectedState }] };
}

describe('provider-specific result ranking', () => {
  it('ranks the selected provider freshness even when primary observations disagree', () => {
    const a = group('a', 'seen', 'not_in_latest_feed');
    const b = group('b', 'not_in_latest_feed', 'seen');
    expect(compareSearchResults(a, b, 'Selected', profile, now)).toBeGreaterThan(0);
    expect(compareSearchResults(a, b, 'all', profile, now)).toBeLessThan(0);
  });
  it('keeps sample profiles independent of personal skill ranking', () => {
    const a = group('a', 'seen', 'seen');
    const b = group('b', 'seen', 'seen');
    b.alternates[0].skills = [];
    expect(compareSearchResults(a, b, 'Selected', { ...profile, isSample: true }, now)).toBe(0);
    expect(compareSearchResults(a, b, 'Selected', profile, now)).toBeLessThan(0);
  });
});
