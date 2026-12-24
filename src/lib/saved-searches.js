import { jobField } from './fields.js';
import { postingFreshness } from './freshness.js';
import { locationStatus } from './matching.js';
import { sourceObservation } from './listings.js';

export function matchesSearch(job, criteria, now, includeOlder = false) {
  const { query = '', country = '', source = 'all', field = 'all' } = criteria;
  const text = [job.title, job.company, jobField(job), ...(job.skills || [])].join(' ').toLowerCase();
  const observation = sourceObservation(job, source);
  return !!observation && (includeOlder || postingFreshness(observation, now) === 'recent') &&
    text.includes(query.trim().toLowerCase()) &&
    (!country || locationStatus(job.location, country) === 'supported') &&
    (field === 'all' || jobField(job) === field);
}

export function searchListingIds(job) {
  return [job.id, ...(job.alternates || []).map(a => a.id)].filter(Boolean);
}

export function markSearchSeen(search, jobs) {
  const ids = jobs.flatMap(searchListingIds);
  return { ...search, seen: [...new Set([...(search.seen || []), ...ids])] };
}

export function newSearchMatches(search, jobs, now) {
  const seen = new Set(search.seen || []);
  return jobs.filter(job => matchesSearch(job, search.criteria, now) &&
    !searchListingIds(job).some(id => seen.has(id)));
}

export function searchKey(criteria) {
  return JSON.stringify([criteria.query.trim().toLowerCase(), criteria.country || '', criteria.source, criteria.field]);
}
