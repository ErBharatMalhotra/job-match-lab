import { comparePosting } from './changes.js';
import { uniquePostingIds } from './listings.js';

const DAY = 24 * 60 * 60 * 1000;
export const RECENT_WINDOW_MS = 2 * DAY;
export const MISSING_RETENTION_MS = 7 * DAY;
export const FAILURE_RETENTION_MS = 14 * DAY;

function timestamp(value) {
  const time = Date.parse(value || '');
  return Number.isFinite(time) ? time : null;
}

// Only a provider's explicit expiry establishes this boundary.
export function isExplicitlyExpired(job, now = Date.now()) {
  const expires = timestamp(job?.expiresAt);
  return expires !== null && expires <= now;
}

export function postingFreshness(job, now = Date.now()) {
  if (isExplicitlyExpired(job, now)) return 'unknown';
  const seen = timestamp(job.lastSeenAt || job.lastCheckedAt);
  if (seen === null || seen > now + 5 * 60 * 1000) return 'unknown';
  if (job.feedState === 'source_unavailable') return 'source_unavailable';
  if (job.feedState === 'not_in_latest_feed') return 'not_in_latest_feed';
  if (job.feedState && job.feedState !== 'seen') return 'unknown';
  return now - seen > RECENT_WINDOW_MS ? 'stale' : 'recent';
}

export function sourceKeyFor(job) {
  return String(job.sourceKey || job.source || '').toLowerCase();
}

// A rolling feed omitting a posting does not establish that it has closed.
export function mergeFeedSnapshots(previous, incoming, statuses, now = new Date().toISOString()) {
  const nowMs = timestamp(now);
  if (nowMs === null) throw new Error('Invalid sync timestamp');
  const oldJobs = Array.isArray(previous?.jobs) ? previous.jobs : [];
  const oldStatus = new Map((previous?.sourceStatus || []).map(s => [s.source.toLowerCase(), s]));
  const sourceStatus = statuses.map(status => {
    const old = oldStatus.get(status.source.toLowerCase());
    return { ...status, lastSuccessAt: status.state === 'ok' ? status.checkedAt :
      (old?.lastSuccessAt || (old?.state === 'ok' ? old.checkedAt : null) || null) };
  });
  const bySource = new Map(sourceStatus.map(s => [s.source.toLowerCase(), s]));
  const oldById = new Map(oldJobs.map(job => [job.id, job]));
  // Partial responses from a failed or unrecognized source cannot establish
  // a new observation or overwrite a previously retained record.
  const validIncoming = incoming.filter(job => bySource.get(sourceKeyFor(job))?.state === 'ok');
  const expiredIds = new Set(validIncoming.filter(job => isExplicitlyExpired(job, nowMs)).map(job => job.id));
  const confirmed = validIncoming.filter(job => !expiredIds.has(job.id));
  const observedIds = new Set(confirmed.map(job => job.id));
  const fresh = confirmed.map(job => {
    const old = oldById.get(job.id);
    const key = sourceKeyFor(job);
    const seenAt = bySource.get(key)?.checkedAt || now;
    const change = comparePosting(old, job, seenAt);
    const { description, ...metadata } = job;
    return { ...metadata, sourceKey: key, firstSeenAt: old?.firstSeenAt || old?.lastSeenAt || old?.lastCheckedAt || seenAt,
      lastSeenAt: seenAt, lastCheckedAt: seenAt, feedState: 'seen',
      changes: change ? [change, ...(old?.changes || [])].slice(0, 5) : (old?.changes || []) };
  });
  const retained = [];
  for (const job of oldJobs) {
    if (expiredIds.has(job.id) || isExplicitlyExpired(job, nowMs)) continue;
    if (observedIds.has(job.id)) continue;
    const key = sourceKeyFor(job);
    const status = bySource.get(key);
    if (!status) continue; // Disabled or removed source.
    const seenAt = job.lastSeenAt || job.lastCheckedAt;
    const seen = timestamp(seenAt);
    const failed = status.state !== 'ok';
    const retention = failed ? FAILURE_RETENTION_MS : MISSING_RETENTION_MS;
    if (seen === null || seen > nowMs + 5 * 60 * 1000 || nowMs - seen > retention) continue;
    const { description, ...metadata } = job;
    retained.push({ ...metadata, sourceKey: key, lastSeenAt: seenAt,
      firstSeenAt: job.firstSeenAt || seenAt,
      feedState: failed ? 'source_unavailable' : 'not_in_latest_feed' });
  }
  return { generatedAt: now, sourceStatus, jobs: uniquePostingIds([...fresh, ...retained])
    .sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || '')) };
}
