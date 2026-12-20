import { postingFreshness } from './freshness.js';

export function auditFeedSnapshot(snapshot, now = Date.now()) {
  const jobs = Array.isArray(snapshot?.jobs) ? snapshot.jobs : [];
  const sources = Array.isArray(snapshot?.sourceStatus) ? snapshot.sourceStatus : [];
  const counts = { recent: 0, stale: 0, unknown: 0, source_unavailable: 0, not_in_latest_feed: 0 };
  for (const job of jobs) {
    const state = postingFreshness(job, now);
    counts[state] += 1;
  }
  const sourceCounts = {
    ok: sources.filter(source => source.state === 'ok').length,
    failed: sources.filter(source => source.state !== 'ok').length
  };
  return {
    checkedAt: new Date(now).toISOString(),
    generatedAt: snapshot?.generatedAt || null,
    sourceCounts,
    postingCounts: counts,
    healthy: sourceCounts.ok > 0 && counts.recent > 0,
    warnings: [
      ...(sourceCounts.failed ? ['Some sources are unavailable.'] : []),
      ...(!counts.recent ? ['No recently observed postings.'] : []),
      ...(!sourceCounts.ok ? ['No successful source status.'] : [])
    ]
  };
}
