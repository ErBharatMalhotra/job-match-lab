import { describe, expect, it } from 'vitest';
import { FAILURE_RETENTION_MS, MISSING_RETENTION_MS, RECENT_WINDOW_MS, isExplicitlyExpired, mergeFeedSnapshots, postingFreshness } from '../src/lib/freshness.js';
import { fromHimalayas } from '../src/lib/adapters.js';

const now = '2026-12-20T12:00:00.000Z';
const ago = ms => new Date(Date.parse(now) - ms).toISOString();
const job = (id, source = 'Himalayas', extra = {}) => ({
  id, source, title: 'Role ' + id, company: 'Company ' + id, location: 'India',
  skills: ['React'], lastCheckedAt: ago(1000), ...extra
});
const status = (source, state = 'ok') => ({ source, state, checkedAt: now });

describe('feed observations', () => {
  it('honors explicit provider expiry without treating missing or failed feeds as closure', () => {
    const at = Date.parse(now);
    const mapped = fromHimalayas({ guid: 'x', title: 'Engineer', companyName: 'Example',
      expiryDate: at / 1000, applicationLink: 'https://example.com/job' });
    expect(mapped.expiresAt).toBe(now);
    expect(isExplicitlyExpired(mapped, at - 1)).toBe(false);
    expect(isExplicitlyExpired(mapped, at)).toBe(true);
    expect(isExplicitlyExpired({ expiresAt: 'invalid' }, at)).toBe(false);
    const old = job(mapped.id);
    expect(mergeFeedSnapshots({ jobs: [old] }, [{ ...mapped, source: 'Himalayas' }], [status('Himalayas')], now).jobs).toEqual([]);
    const retained = mergeFeedSnapshots({ jobs: [job('unknown'), { ...job('expired'), expiresAt: now }] },
      [], [status('Himalayas', 'failed')], now).jobs;
    expect(retained.map(item => item.id)).toEqual(['unknown']);
    expect(retained[0].feedState).toBe('source_unavailable');
    expect(postingFreshness({ ...mapped, lastSeenAt: now }, at)).toBe('unknown');
  });
  it('does not refresh records from failed or unrecognized sources', () => {
    const old = job('a');
    const partial = { ...old, title: 'Partial response' };
    const result = mergeFeedSnapshots({ jobs: [old], sourceStatus: [] },
      [partial, job('unknown', 'Unknown')], [status('Himalayas', 'failed')], now);
    expect(result.jobs).toHaveLength(1);
    expect(result.jobs[0]).toMatchObject({ title: old.title, feedState: 'source_unavailable',
      lastSeenAt: old.lastCheckedAt });
  });
  it('retains omitted postings without declaring them closed', () => {
    const previous = { jobs: [job('a')], sourceStatus: [status('Himalayas')] };
    const result = mergeFeedSnapshots(previous, [], [status('Himalayas')], now);
    expect(result.jobs[0]).toMatchObject({ feedState: 'not_in_latest_feed', lastSeenAt: ago(1000) });
    expect(postingFreshness(result.jobs[0], Date.parse(now))).toBe('not_in_latest_feed');
    expect(previous.jobs[0].feedState).toBeUndefined();
  });
  it('records outages and preserves the last successful source check', () => {
    const previous = { jobs: [job('a')], sourceStatus: [{ ...status('Himalayas'), checkedAt: ago(1000) }] };
    const result = mergeFeedSnapshots(previous, [], [status('Himalayas', 'failed')], now);
    expect(result.jobs[0].feedState).toBe('source_unavailable');
    expect(result.sourceStatus[0]).toMatchObject({ state: 'failed', lastSuccessAt: ago(1000) });
    const again = mergeFeedSnapshots(result, [], [status('Himalayas', 'failed')], now);
    expect(again.sourceStatus[0].lastSuccessAt).toBe(ago(1000));
  });
  it('restores a reobserved posting and preserves its first observation and changes', () => {
    const old = job('a', 'Himalayas', { firstSeenAt: ago(5000), feedState: 'source_unavailable', descriptionHash: 'old' });
    const fresh = job('a', 'Himalayas', { descriptionHash: 'new', description: 'private source text' });
    const result = mergeFeedSnapshots({ jobs: [old], sourceStatus: [] }, [fresh], [status('Himalayas')], now);
    expect(result.jobs[0]).toMatchObject({ feedState: 'seen', firstSeenAt: ago(5000), lastSeenAt: now });
    expect(result.jobs[0].description).toBeUndefined();
    expect(result.jobs[0].changes[0].descriptionChanged).toBe(true);
    expect(result.sourceStatus[0].lastSuccessAt).toBe(now);
  });
  it('expires retained observations by policy and removes disabled sources', () => {
    const old = [job('missing', 'Himalayas', { lastCheckedAt: ago(MISSING_RETENTION_MS + 1) }),
      job('failed', 'Jobicy', { lastCheckedAt: ago(FAILURE_RETENTION_MS + 1) }), job('disabled', 'Lever')];
    expect(mergeFeedSnapshots({ jobs: old, sourceStatus: [] }, [],
      [status('Himalayas'), status('Jobicy', 'failed')], now).jobs).toEqual([]);
  });
  it('isolates separate company boards from one another', () => {
    const a = job('a', 'Greenhouse', { sourceKey: 'greenhouse:a' });
    const b = job('b', 'Greenhouse', { sourceKey: 'greenhouse:b' });
    const result = mergeFeedSnapshots({ jobs: [a, b], sourceStatus: [] }, [],
      [status('greenhouse:a', 'failed'), status('greenhouse:b')], now);
    expect(result.jobs.find(j => j.id === 'a').feedState).toBe('source_unavailable');
    expect(result.jobs.find(j => j.id === 'b').feedState).toBe('not_in_latest_feed');
  });
  it('rejects invalid sync times and drops observations with unknown times', () => {
    expect(() => mergeFeedSnapshots({}, [], [], 'invalid')).toThrow();
    const result = mergeFeedSnapshots({ jobs: [job('a', 'Himalayas', { lastCheckedAt: null })], sourceStatus: [] },
      [], [status('Himalayas')], now);
    expect(result.jobs).toEqual([]);
  });
});

describe('freshness labels', () => {
  it('distinguishes recent, stale, failed, omitted and unknown observations', () => {
    const at = Date.parse(now);
    expect(postingFreshness(job('a', 'Himalayas', { lastSeenAt: ago(RECENT_WINDOW_MS) }), at)).toBe('recent');
    expect(postingFreshness(job('a', 'Himalayas', { lastSeenAt: ago(RECENT_WINDOW_MS + 1) }), at)).toBe('stale');
    expect(postingFreshness(job('a', 'Himalayas', { feedState: 'source_unavailable' }), at)).toBe('source_unavailable');
    expect(postingFreshness(job('a', 'Himalayas', { feedState: 'not_in_latest_feed' }), at)).toBe('not_in_latest_feed');
    expect(postingFreshness(job('a', 'Himalayas', { lastCheckedAt: 'invalid' }), at)).toBe('unknown');
    expect(postingFreshness(job('a', 'Himalayas', { lastCheckedAt: new Date(at + 600000).toISOString() }), at)).toBe('unknown');
  });
});
