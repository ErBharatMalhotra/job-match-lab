import { describe, expect, it } from 'vitest';
import { createFeedRequester, retryAfterTime, sourceBackoff, sourceRequestBudget } from '../src/lib/feed-request-policy.js';
import { fetchUsajobs, fromUsajobs, usajobsHeaders } from '../src/lib/usajobs-feed.js';

describe('scheduled feed request protection', () => {
  it('paces concurrent requests and enforces a per-host budget', async () => {
    expect(sourceRequestBudget('Himalayas')).toBe(20);
    expect(sourceRequestBudget('greenhouse:example')).toBe(1);
    let time = 1000;
    const starts = [];
    const request = createFeedRequester({ now:() => time, minGap:1200, maxPerHost:2,
      sleep:async ms => { time += ms; },
      fetchImpl:async () => { starts.push(time); return new Response('{}'); } });
    await Promise.all([request('https://example.org/a'), request('https://example.org/b')]);
    expect(starts).toEqual([1000,2200]);
    await expect(request('https://example.org/c')).rejects.toThrow('budget');
    await request('https://other.org/a');
    expect(starts).toHaveLength(3);
  });
  it('paces redirects and rejects credential forwarding or insecure redirects', async () => {
    const visited = [];
    const request = createFeedRequester({ minGap:0, fetchImpl:async url => {
      visited.push(String(url));
      return String(url).includes('start') ? new Response(null, { status:302, headers:{ location:'https://other.org/end' } }) : new Response('{}');
    } });
    await request('https://example.org/start');
    expect(visited).toEqual(['https://example.org/start','https://other.org/end']);
    await expect(request('https://example.org/start', { headers:{ Authorization:'test' } })).rejects.toThrow('redirect rejected');
  });
  it('honors Retry-After across sources and subsequent runs without retrying immediately', async () => {
    const now = () => 1000000;
    let calls = 0;
    const fetchImpl = async () => { calls++; return new Response('', { status:429, headers:{ 'Retry-After':'7200' } }); };
    const request = createFeedRequester({ now, fetchImpl });
    let failure;
    try { await request('https://example.org/a'); } catch (error) { failure = error; }
    expect(failure.retryAt).toBe(8200000);
    const backoff = sourceBackoff(null, failure, now());
    expect(backoff.hostRetryAt).toBe(new Date(8200000).toISOString());
    await expect(request('https://example.org/b')).rejects.toThrow('cooldown');
    const nextRun = createFeedRequester({ now, fetchImpl, previousStatuses:[backoff] });
    await expect(nextRun('https://example.org/c')).rejects.toThrow('cooldown');
    expect(calls).toBe(1);
    expect(sourceBackoff({ consecutiveFailures:10 }, null, now()).retryAt).toBe(new Date(now()+86400000).toISOString());
    expect(retryAfterTime('invalid', now())).toBeNull();
    expect(retryAfterTime(new Date(now()+60000).toUTCString(), now())).toBe(now()+60000);
  });
  it('keeps USAJOBS disabled without credentials and maps public remote search results', async () => {
    expect(usajobsHeaders('', 'test@example.org')).toBeNull();
    const headers = usajobsHeaders('test-key','test@example.org');
    const item = { MatchedObjectId:'123', MatchedObjectDescriptor:{ PositionTitle:'Data Analyst',
      OrganizationName:'Agency', PositionURI:'https://www.usajobs.gov/GetJob/ViewDetails/123',
      PositionLocationDisplay:'United States', QualificationSummary:'SQL required' } };
    expect(fromUsajobs(item)).toMatchObject({ source:'USAJOBS', remote:true, skills:['SQL'] });
    expect(fromUsajobs({})).toBeNull();
    const result = await fetchUsajobs(async (url, options) => {
      expect(url).toContain('RemoteIndicator=True');
      expect(options.headers).toEqual(headers);
      expect(options.redirect).toBe('error');
      return {};
    }, async () => ({ SearchResult:{ SearchResultItems:[item] } }), headers);
    expect(result).toHaveLength(1);
  });
});
