import { mergeFeedSnapshots, sourceKeyFor } from './freshness.js';
import { uniquePostingIds } from './listings.js';

// Only attempted sources change. A partial repair never advances the full-sync clock.
export function mergeTargetedRecovery(previous, incoming, attempts, now) {
  const keys = new Set(attempts.map(s => s.source.toLowerCase()));
  if (!keys.size) return previous;
  if (incoming.some(job => !keys.has(sourceKeyFor(job)))) throw new Error('Unexpected recovery source');
  const selected = { jobs:previous.jobs.filter(job => keys.has(sourceKeyFor(job))),
    sourceStatus:previous.sourceStatus.filter(s => keys.has(s.source.toLowerCase())) };
  const repaired = mergeFeedSnapshots(selected, incoming, attempts, now);
  const updated = new Map(repaired.jobs.map(job => [job.id, job]));
  const jobs = [];
  for (const old of previous.jobs) {
    if (!keys.has(sourceKeyFor(old))) jobs.push(old);
    else if (updated.has(old.id)) { jobs.push(updated.get(old.id)); updated.delete(old.id); }
  }
  jobs.push(...updated.values());
  return { ...previous, generatedAt:now, lastFeedAttemptAt:previous.lastFeedAttemptAt || previous.generatedAt,
    lastPartialRepairAt:now,
    sourceStatus:[...previous.sourceStatus.filter(s => !keys.has(s.source.toLowerCase())), ...repaired.sourceStatus],
    jobs:uniquePostingIds(jobs).sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || '')) };
}

export function fullSyncTime(snapshot) {
  return snapshot?.lastPartialRepairAt ? snapshot.lastFeedAttemptAt || snapshot.generatedAt : snapshot?.generatedAt;
}
