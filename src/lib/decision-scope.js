import { jobField } from './fields.js';
import { postingFreshness } from './freshness.js';

export function decisionScopeFilter({ field = 'all', query = '', now = Date.now() } = {}) {
  const terms = String(query).trim().toLowerCase().split(/\s+/).filter(Boolean);
  return job => postingFreshness(job, now) === 'recent' &&
    (field === 'all' || jobField(job) === field) &&
    terms.every(term => String(job.title || '').toLowerCase().includes(term));
}
