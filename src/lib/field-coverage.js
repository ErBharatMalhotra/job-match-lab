import { JOB_FIELDS, jobField } from './fields.js';
import { postingFreshness, sourceKeyFor } from './freshness.js';

// Counts are observations in the stored index, not the full job market.
export function fieldCoverage(snapshot) {
  const now = Date.parse(snapshot?.generatedAt || '');
  if (!Number.isFinite(now)) throw new Error('Invalid snapshot time');
  const fields = Object.fromEntries(JOB_FIELDS.map(field => [field, { recent: 0, retained: 0, sources: {} }]));
  for (const job of snapshot.jobs || []) {
    const row = fields[jobField(job)];
    const state = postingFreshness(job, now) === 'recent' ? 'recent' : 'retained';
    row[state]++;
    const source = sourceKeyFor(job) || 'unknown';
    row.sources[source] ||= { recent: 0, retained: 0 };
    row.sources[source][state]++;
  }
  return { generatedAt: snapshot.generatedAt, method: 'Heuristic fields; recent means observed within 48 hours at snapshot time. Retained includes unconfirmed and older records. Counts describe indexed postings only.', fields };
}
