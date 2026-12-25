import { describe, expect, it } from 'vitest';
import { comparisonListings, employerConcentration } from '../src/lib/employer-concentration.js';

const job = (id, company, url = 'https://example.com/' + id) => ({ id, company, title:'Role ' + id, url });

describe('employer concentration', () => {
  it('groups only normalized names, deduplicates IDs and separates unknown labels', () => {
    const result = employerConcentration([job('a', ' Acme  Inc '), job('b', 'ACME Inc'),
      job('c', 'Other'), job('d', 'Confidential'), job('d', 'Confidential'), job('e', '')]);
    expect(result).toMatchObject({ total:5, named:3, unknown:2, assessable:true, largestCount:2, remainingNamed:1 });
    expect(result.employers.map(row => row.listings.length)).toEqual([2, 1]);
  });
  it('does not assess diversity with one named employer or unsafe links', () => {
    const result = employerConcentration([job('a', 'Acme', 'javascript:alert(1)'), job('b', 'Unknown')]);
    expect(result.assessable).toBe(false);
    expect(result.employers[0].listings[0].url).toBe('');
    expect(employerConcentration([]).total).toBe(0);
  });
  it('reconstructs each baseline without counting removed or duplicate listings', () => {
    const a = job('a', 'A'), b = job('b', 'B'), c = job('c', 'C');
    expect(comparisonListings([a, b], { plannerOnly:[a], baselineOnly:[c, c] }).map(j => j.id))
      .toEqual(['b', 'c']);
  });
});
