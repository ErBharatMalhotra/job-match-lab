import { describe, expect, it } from 'vitest';
import { coverageAudit } from '../src/lib/coverage-audit.js';

describe('coverage audit', () => {
  it('separates recent supported, unknown, restricted and cue evidence', () => {
    const now = Date.parse('2026-12-26T12:00:00Z');
    const base = { title:'Data Analyst', field:'Technology', location:'India', skills:['SQL'],
      skillEvidence:{ SQL:'required' }, url:'https://example.com/job', lastSeenAt:'2026-12-26T10:00:00Z' };
    const jobs = [{ ...base, id:'a' }, { ...base, id:'a' }, { ...base, id:'b', location:'Unspecified' },
      { ...base, id:'c', location:'United States' }, { ...base, id:'d', feedState:'not_in_latest_feed' }];
    const row = coverageAudit(jobs, ['India'], now).Technology;
    expect(row.recent).toBe(3);
    expect(row.countries.India).toMatchObject({ supported:1, unknown:1, restricted:1,
      withMentions:1, withRequired:1, linked:1 });
  });
});
