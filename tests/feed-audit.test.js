import { describe, expect, it } from 'vitest';
import { auditFeedSnapshot, indexFreshness, sourceHealth, sourceIssue } from '../src/lib/feed-audit.js';
import { readFeedJson } from '../src/lib/feed-response.js';

const now = Date.parse('2026-12-20T12:00:00Z');
const recent = { lastSeenAt: '2026-12-20T11:00:00Z', feedState: 'seen' };

describe('feed audit', () => {
  it('reports age of the last success independently of the latest check outcome', () => {
    const rows = sourceHealth({ sourceStatus: [
      { source:'A', state:'ok', checkedAt:'2026-12-20T11:00:00Z' },
      { source:'B', state:'failed', lastSuccessAt:'2026-12-18T11:00:00Z' },
      { source:'C', state:'ok', checkedAt:'2026-12-21T11:00:00Z' },
      { source:'D', state:'failed' }
    ] }, now);
    expect(rows.find(row => row.source === 'A').freshness).toBe('current');
    expect(rows.find(row => row.source === 'B').freshness).toBe('stale');
    expect(rows.find(row => row.source === 'C').freshness).toBe('unknown');
    expect(rows.find(row => row.source === 'D').freshness).toBe('unknown');
  });
  it('reports partial outages while retaining healthy recent observations', () => {
    const report = auditFeedSnapshot({
      generatedAt: '2026-12-20T11:00:00Z', sourceStatus: [{ state: 'ok' }, { state: 'failed' }],
      jobs: [recent, { ...recent, feedState: 'source_unavailable' }]
    }, now);
    expect(report.healthy).toBe(true);
    expect(report.sourceCounts).toEqual({ ok: 1, failed: 1 });
    expect(report.postingCounts).toMatchObject({ recent: 1, source_unavailable: 1 });
    expect(report.warnings).toHaveLength(1);
  });

  it('flags missing sources and stale or unknown observations', () => {
    const report = auditFeedSnapshot({
      jobs: [{ lastSeenAt: '2026-12-15T00:00:00Z' }, {}]
    }, now);
    expect(report.healthy).toBe(false);
    expect(report.postingCounts).toMatchObject({ stale: 1, unknown: 1 });
    expect(report.warnings).toHaveLength(3);
  });
  it('detects missed refreshes even when some observations remain recent', () => {
    expect(indexFreshness('2026-12-19T07:00:00Z', now)).toBe('due');
    expect(indexFreshness('2026-12-18T11:00:00Z', now)).toBe('stale');
    expect(indexFreshness('2026-12-20T12:10:00Z', now)).toBe('unknown');
    expect(auditFeedSnapshot({ generatedAt: '2026-12-18T11:00:00Z',
      sourceStatus: [{ state: 'ok' }], jobs: [recent] }, now).healthy).toBe(false);
    expect(auditFeedSnapshot({ generatedAt:'2026-12-20T11:00:00Z', lastPartialRepairAt:'2026-12-20T11:00:00Z',
      lastFeedAttemptAt:'2026-12-18T11:00:00Z', sourceStatus:[{ state:'ok' }], jobs:[recent] }, now).indexState).toBe('stale');
  });
  it('separates retained records from recent and explains failures safely', () => {
    const rows = sourceHealth({ sourceStatus: [
      { source: 'A', state: 'ok', checkedAt: '2026-12-20T11:00:00Z' },
      { source: 'B', state: 'failed', error: 'HTTP 403', lastSuccessAt: '2026-12-19T11:00:00Z' }
    ], jobs: [{ ...recent, sourceKey: 'a' }, { ...recent, sourceKey: 'b', feedState: 'source_unavailable' }] }, now);
    expect(rows[0]).toMatchObject({ source: 'B', recent: 0, retained: 1, issue: 'Access denied by source' });
    expect(rows[1]).toMatchObject({ source: 'A', recent: 1, retained: 0 });
    expect(sourceIssue('Unexpected token <secret>')).toBe('Source returned an unexpected response');
    expect(sourceIssue('HTTP 429')).toBe('Source rate limit reached');
  });
  it('rejects HTML and malformed JSON without leaking response bodies', async () => {
    await expect(readFeedJson(new Response('<html>private</html>'))).rejects.toThrow('Expected JSON but received HTML');
    await expect(readFeedJson(new Response('private'))).rejects.toThrow('Invalid JSON response');
    await expect(readFeedJson(new Response('{"jobs":[]}'))).resolves.toEqual({ jobs: [] });
  });
  it('separates rolling-feed omissions, failed checks, old and unknown records', () => {
    const rows = sourceHealth({ sourceStatus: [
      { source: 'A', state: 'failed', retryAt: '2026-12-20T13:00:00Z' },
      { source: 'B', state: 'ok', retryAt: '2026-12-20T11:00:00Z' }
    ], jobs: [
      { ...recent, source: 'A', feedState: 'source_unavailable' },
      { ...recent, source: 'A', feedState: 'not_in_latest_feed' },
      { source: 'A', lastSeenAt: '2026-12-15T00:00:00Z' }, { source: 'A' }
    ] }, now);
    expect(rows[0]).toMatchObject({ retained: 4, retryAt: '2026-12-20T13:00:00Z',
      retainedStates: { source_unavailable: 1, not_in_latest_feed: 1, stale: 1, unknown: 1 } });
    expect(rows[1]).toMatchObject({ retained: 0, retryAt: null,
      retainedStates: { source_unavailable: 0, not_in_latest_feed: 0, stale: 0, unknown: 0 } });
  });
});
