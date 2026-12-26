import { postingFreshness, sourceKeyFor } from './freshness.js';
import { fullSyncTime } from './targeted-feed-recovery.js';

export const INDEX_DUE_MS = 28 * 60 * 60 * 1000;
export const INDEX_STALE_MS = 48 * 60 * 60 * 1000;

export function indexFreshness(generatedAt, now = Date.now()) {
  const time = Date.parse(generatedAt || '');
  if (!Number.isFinite(time) || time > now + 300000) return 'unknown';
  const age = now - time;
  return age > INDEX_STALE_MS ? 'stale' : age > INDEX_DUE_MS ? 'due' : 'current';
}

export function sourceIssue(error = '') {
  const text = String(error);
  const status = text.match(/\bHTTP\s+(\d{3})\b/i)?.[1];
  if (status === '403' || status === '401') return 'Access denied by source';
  if (status === '429') return 'Source rate limit reached';
  if (status) return `Source returned HTTP ${status}`;
  if (/html|unexpected token|invalid json|not valid json|json response/i.test(text)) return 'Source returned an unexpected response';
  if (/timeout|timed out|abort/i.test(text)) return 'Source request timed out';
  return 'Source request failed';
}

export function sourceHealth(snapshot, now = Date.now()) {
  const jobs = Array.isArray(snapshot?.jobs) ? snapshot.jobs : [];
  const sources = Array.isArray(snapshot?.sourceStatus) ? snapshot.sourceStatus : [];
  const counts = new Map();
  for (const job of jobs) {
    const key = sourceKeyFor(job);
    if (!counts.has(key)) counts.set(key, { recent: 0, retained: 0,
      retainedStates: { stale: 0, unknown: 0, source_unavailable: 0, not_in_latest_feed: 0 } });
    const row = counts.get(key);
    const state = postingFreshness(job, now);
    if (state === 'recent') row.recent++;
    else { row.retained++; row.retainedStates[state]++; }
  }
  return sources.map(source => {
    const key = String(source.source || '').toLowerCase();
    const lastSuccessAt = source.lastSuccessAt || (source.state === 'ok' ? source.checkedAt : null) || null;
    return { source: source.source, state: source.state === 'ok' ? 'ok' : 'failed',
      checkedAt: source.checkedAt || null, lastSuccessAt,
      freshness: indexFreshness(lastSuccessAt, now),
      retryAt: Number.isFinite(Date.parse(source.retryAt || '')) && Date.parse(source.retryAt) > now ? source.retryAt : null,
      issue: source.state === 'ok' ? null : sourceIssue(source.error),
      ...(counts.get(key) || { recent: 0, retained: 0,
        retainedStates: { stale: 0, unknown: 0, source_unavailable: 0, not_in_latest_feed: 0 } }) };
  }).sort((a, b) => Number(a.state === 'ok') - Number(b.state === 'ok') || String(a.source).localeCompare(String(b.source)));
}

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
  const indexState = indexFreshness(fullSyncTime(snapshot), now);
  return {
    checkedAt: new Date(now).toISOString(),
    generatedAt: snapshot?.generatedAt || null,
    indexState,
    sourceCounts,
    postingCounts: counts,
    healthy: sourceCounts.ok > 0 && counts.recent > 0 && !['stale', 'unknown'].includes(indexState),
    warnings: [
      ...(indexState !== 'current' ? ['Index refresh is overdue or its timestamp is unknown.'] : []),
      ...(sourceCounts.failed ? ['Some sources are unavailable.'] : []),
      ...(!counts.recent ? ['No recently observed postings.'] : []),
      ...(!sourceCounts.ok ? ['No successful source status.'] : [])
    ]
  };
}
