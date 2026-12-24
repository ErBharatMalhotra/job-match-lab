import { describe, expect, it } from 'vitest';
import { applicationMatches, savedApplicationId, wasSubmitted } from '../src/lib/application-duplicates.js';
import { groupListings, listingForSource } from '../src/lib/listings.js';

describe('application duplicate warnings', () => {
  const job = { id:'a', company:'Acme', title:'Analyst', location:'Remote - United States',
    url:'https://example.org/job/1?utm_source=x' };
  it('recognizes tracking links and possible cross-source matches', () => {
    const saved = {
      b:{ job:{ ...job, id:'b', url:'https://example.org/job/1' }, status:'Applied' },
      c:{ job:{ ...job, id:'c', url:'https://other.org/123' }, status:'Saved' },
      d:{ job:{ ...job, id:'d', title:'Engineer', url:'https://other.org/456' }, status:'Applied' }
    };
    expect(applicationMatches(job, saved)).toMatchObject([
      { id:'b', submitted:true, certainty:'same listing' },
      { id:'c', submitted:false, certainty:'possible same role' }
    ]);
    expect(applicationMatches(job, saved, 'b')).toHaveLength(1);
  });
  it('remembers previous submissions after closing', () => {
    expect(wasSubmitted({ status:'Closed', activity:[{ type:'status', text:'Applied' }] })).toBe(true);
    expect(wasSubmitted({ status:'Saved' })).toBe(false);
  });
  it('preserves hash routes when comparing job URLs', () => {
    const role = { ...job, id: 'hash-a', url: 'https://example.org/jobs#/role/one' };
    const saved = { hashB: { job: { ...role, id: 'hash-b', url: 'https://example.org/jobs#/role/two' }, status: 'Saved' } };
    expect(applicationMatches(role, saved)[0]).toMatchObject({ certainty: 'possible same role' });
    expect(applicationMatches({ ...role, title: 'Writer', company: 'Elsewhere' }, {
      hashB: { job: { ...role, id: 'hash-b', title: 'Designer', company: 'Other',
        url: 'https://example.org/jobs#/role/two' }, status: 'Saved' }
    })).toEqual([]);
  });
  it('retains the primary URL when the alternate provider is selected', () => {
    const a = { id: 'a', source: 'A', company: 'Acme', title: 'Analyst', location: 'India', url: 'https://example.org/role-a' };
    const b = { ...a, id: 'b', source: 'B', url: 'https://example.org/role-b' };
    const grouped = groupListings([a, b], 0)[0];
    const selected = listingForSource(grouped, 'B');
    expect(selected.url).toBe(b.url);
    expect(applicationMatches({ ...a, id: 'new-a', title: 'Senior Analyst' }, {
      a: { job: selected, status: 'Applied' }
    })).toMatchObject([{ id: 'a', certainty: 'same listing' }]);
  });
  it('finds saved source observations when the current index is no longer grouped', () => {
    const grouped = { ...job, id: 'a', source: 'A', alternates: [
      { id: 'b', source: 'B', url: 'https://example.org/job/1' }
    ] };
    const saved = { a: { job: grouped, status: 'Saved' } };
    expect(savedApplicationId({ id: 'b', source: 'B', url: 'https://example.org/job/1' }, saved, 'B')).toBe('a');
  });
  it('matches the selected provider ID retained in an application snapshot', () => {
    const saved = { a: { job: { id: 'a', selectedSourceId: 'b', source: 'B',
      url: 'https://example.org/old-link' }, status: 'Applied' } };
    expect(savedApplicationId({ id: 'b', source: 'B', url: 'https://example.org/new-link' }, saved, 'B')).toBe('a');
  });
  it('prefers the selected source when independent entries later become grouped', () => {
    const grouped = { ...job, id: 'a', source: 'A', alternates: [
      { id: 'b', source: 'B', url: 'https://example.org/job/2' }
    ] };
    const saved = {
      a: { job: { ...grouped, url: 'https://example.org/job/1', alternates: [] }, status: 'Applied' },
      b: { job: { ...grouped, id: 'b', source: 'B', url: 'https://example.org/job/2', alternates: [] }, status: 'Saved' }
    };
    expect(savedApplicationId(grouped, saved, 'B')).toBe('b');
  });
});
