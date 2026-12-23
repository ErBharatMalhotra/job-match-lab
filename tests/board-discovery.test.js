import { describe, expect, it } from 'vitest';
import { extractBoardLeads, mergeBoardLeads, boardCheckUrl, validBoardPayload, selectBoardChecks } from '../src/lib/board-discovery.js';

describe('employer board discovery', () => {
  it('constructs only supported public endpoints from safe identifiers', () => {
    expect(boardCheckUrl('lever', 'Acme')).toBe('https://api.lever.co/v0/postings/Acme?mode=json&limit=1');
    expect(boardCheckUrl('lever', '../secret')).toBeNull();
    expect(boardCheckUrl('unknown', 'Acme')).toBeNull();
  });
  it('checks provider-specific response shapes without treating them as permission', () => {
    expect(validBoardPayload('greenhouse', { name:'Acme' })).toBe(true);
    expect(validBoardPayload('lever', [])).toBe(true);
    expect(validBoardPayload('ashby', { jobs:[] })).toBe(true);
    expect(validBoardPayload('smartrecruiters', { content:[] })).toBe(true);
    expect(validBoardPayload('ashby', { error:'blocked' })).toBe(false);
    expect(validBoardPayload('unknown', [])).toBe(false);
  });
  it('limits checks per provider and revisits only stale checks', () => {
    const now = Date.parse('2026-12-23T00:00:00Z');
    const candidates = [
      { provider:'lever', slug:'a', endpointCheck:{ at:'2026-12-22T00:00:00Z' } },
      { provider:'lever', slug:'b', endpointCheck:{ at:'2026-12-01T00:00:00Z' } },
      { provider:'lever', slug:'c' }, { provider:'lever', slug:'d' },
      { provider:'ashby', slug:'e' }
    ];
    expect(selectBoardChecks(candidates, now, 2).map(b => b.slug)).toEqual(['c', 'd', 'e']);
  });
  it('extracts supported public board links and deduplicates case-insensitively', () => {
    const leads = extractBoardLeads('[A](https://boards.greenhouse.io/Acme/jobs/123) ' +
      'https://job-boards.greenhouse.io/acme https://jobs.lever.co/example/abc ' +
      'https://jobs.ashbyhq.com/team/123 https://jobs.smartrecruiters.com/Company/123');
    expect(leads.map(b => b.provider)).toEqual(['greenhouse', 'lever', 'ashby', 'smartrecruiters']);
    expect(leads[0].slug).toBe('Acme');
  });
  it('rejects lookalike hosts, credentials, internal routes and invalid slugs', () => {
    expect(extractBoardLeads('https://jobs.lever.co.evil.test/a https://user@jobs.lever.co/a ' +
      'http://jobs.lever.co/a https://boards.greenhouse.io/embed/job_board?for=a ' +
      'https://jobs.ashbyhq.com/%2e%2e https://jobs.lever.co:444/a')).toEqual([]);
  });
  it('keeps provenance, avoids registered boards and never enables candidates', () => {
    const board = { provider:'lever', slug:'Acme', boardUrl:'https://jobs.lever.co/Acme' };
    const discoveries = [{ board, repository:'https://github.com/a/b' }];
    const first = mergeBoardLeads({}, discoveries, { boards:[] }, '2026-12-23');
    expect(first[0]).toMatchObject({ status:'needs_review', firstSeenAt:'2026-12-23', repositories:['https://github.com/a/b'] });
    const second = mergeBoardLeads({ candidates:first }, discoveries, { boards:[] }, '2026-12-24');
    expect(second[0]).toMatchObject({ firstSeenAt:'2026-12-23', lastSeenAt:'2026-12-24', repositories:['https://github.com/a/b'] });
    expect(mergeBoardLeads({ candidates:second }, discoveries, { boards:[{ provider:'lever', slug:'acme' }] }, 'later')).toEqual([]);
  });
});
