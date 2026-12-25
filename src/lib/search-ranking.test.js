import { describe, expect, it } from 'vitest';
import { compareSearchResults, rankSearchResults } from './saved-searches.js';
import { listingForSource } from './listings.js';
import { postingFreshness } from './freshness.js';
import { locationStatus, skillCoverage } from './matching.js';

const now = Date.parse('2026-12-25T08:00:00Z');
const recent = '2026-12-25T07:00:00Z';
const profile = { country: 'India', skills: ['Python'], isSample: false };
function group(id, primaryState, selectedState) {
  const base = { title: 'Engineer', company: 'Example', location: 'India', skills: ['Python'], lastSeenAt: recent };
  return { ...base, id, source: 'Primary', feedState: primaryState,
    alternates: [{ ...base, id: id + '-alt', source: 'Selected', feedState: selectedState }] };
}

describe('provider-specific result ranking', () => {
  it('preserves the prior comparator order across providers, ties and sample profiles', () => {
    const jobs = Array.from({ length:80 }, (_, i) => {
      const job = group(String(i), i % 3 ? 'seen' : 'not_in_latest_feed', i % 4 ? 'seen' : 'source_unavailable');
      job.location = i % 5 ? 'India' : 'Canada';
      job.skills = i % 2 ? ['Python'] : ['SQL'];
      job.alternates[0].location = i % 6 ? 'India' : 'Canada';
      job.alternates[0].skills = i % 3 ? ['SQL'] : ['Python'];
      return job;
    });
    for (const source of ['all', 'Selected']) for (const person of [profile, { ...profile, isSample:true }]) {
      const original = (a, b) => {
        const x = listingForSource(a, source), y = listingForSource(b, source);
        const recent = Number(postingFreshness(y, now) === 'recent') - Number(postingFreshness(x, now) === 'recent');
        if (recent || person.isSample) return recent;
        const location = Number(locationStatus(y.location, person.country) === 'supported') -
          Number(locationStatus(x.location, person.country) === 'supported');
        return location || skillCoverage(y, person.skills).ratio - skillCoverage(x, person.skills).ratio;
      };
      expect(rankSearchResults(jobs, source, person, now)).toEqual([...jobs].sort(original));
    }
  });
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
