import { sourceKeyFor } from './freshness.js';

export function verifyRefreshedIndex(previous, current) {
  const errors = [];
  const before = Date.parse(previous?.generatedAt || '');
  const generated = Date.parse(current?.generatedAt || '');
  if (!Number.isFinite(generated) || (Number.isFinite(before) && generated <= before))
    errors.push('Index generation time did not advance');
  if (!Array.isArray(current?.jobs) || !Array.isArray(current?.sourceStatus))
    return { valid: false, errors: [...errors, 'Index arrays are missing'], counts: {} };

  const sources = new Map();
  for (const source of current.sourceStatus) {
    const key = String(source.source || '').toLowerCase();
    const checked = Date.parse(source.checkedAt || '');
    if (!key || sources.has(key) || !['ok', 'failed'].includes(source.state) ||
        !Number.isFinite(checked) || checked > generated)
      errors.push('Invalid source status');
    sources.set(key, source);
  }
  if (!sources.size) errors.push('No source statuses');
  const oldJobs = new Map((Array.isArray(previous?.jobs) ? previous.jobs : []).map(job => [job.id, job]));
  const ids = new Set();
  const counts = { seen: 0, retained: 0, successfulSources: 0, failedSources: 0, requiredCues: 0 };
  for (const source of sources.values()) counts[source.state === 'ok' ? 'successfulSources' : 'failedSources']++;
  for (const job of current.jobs) {
    const source = sources.get(sourceKeyFor(job));
    const seen = Date.parse(job.lastSeenAt || job.lastCheckedAt || '');
    if (!job.id || ids.has(job.id)) errors.push('Missing or duplicate posting ID');
    ids.add(job.id);
    if (Object.hasOwn(job, 'description')) errors.push('Full posting description in public index');
    if (!source || !Number.isFinite(seen) || seen > generated) errors.push('Invalid posting observation');
    if (job.feedState === 'seen') {
      counts.seen++;
      if (source?.state !== 'ok' || seen !== Date.parse(source.checkedAt))
        errors.push('Seen posting lacks a successful source observation');
    } else if (['source_unavailable', 'not_in_latest_feed'].includes(job.feedState)) {
      counts.retained++;
      const old = oldJobs.get(job.id);
      if (!old || seen !== Date.parse(old.lastSeenAt || old.lastCheckedAt || ''))
        errors.push('Retained posting observation changed');
      if (source && (job.feedState === 'source_unavailable') !== (source.state !== 'ok'))
        errors.push('Retained posting source state disagrees');
    } else errors.push('Unknown posting feed state');
    counts.requiredCues += Object.values(job.skillEvidence || {}).filter(value => value === 'required').length;
  }
  return { valid: !errors.length, errors: [...new Set(errors)], counts };
}
