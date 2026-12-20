import { describe, expect, it } from 'vitest';
import { auditFeedSnapshot } from '../src/lib/feed-audit.js';

const now = Date.parse('2026-12-20T12:00:00Z');
const recent = { lastSeenAt: '2026-12-20T11:00:00Z', feedState: 'seen' };

describe('feed audit', () => {
  it('reports partial outages while retaining healthy recent observations', () => {
    const report = auditFeedSnapshot({
      sourceStatus: [{ state: 'ok' }, { state: 'failed' }],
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
    expect(report.warnings).toHaveLength(2);
  });
});
