import { describe, expect, it } from 'vitest';
import { applicationMatches, wasSubmitted } from '../src/lib/application-duplicates.js';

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
});
