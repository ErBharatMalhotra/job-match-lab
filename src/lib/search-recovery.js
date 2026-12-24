import { matchesSearch } from './saved-searches.js';

// Suggest the smallest filter changes that actually return indexed roles.
// Older observations are included only with an explicit user action.
export function searchRecovery(jobs, criteria, now, includeOlder = false) {
  if (!jobs.length) return [];
  const filters = [
    criteria.query?.trim() && { key: 'query', value: '', label: 'Clear search words' },
    criteria.country && { key: 'country', value: '', label: 'Clear location filter' },
    criteria.source && criteria.source !== 'all' && { key: 'source', value: 'all', label: 'Search all sources' },
    criteria.field && criteria.field !== 'all' && { key: 'field', value: 'all', label: 'Search all fields' },
    !includeOlder && { key: 'includeOlder', value: true, label: 'Include older or unverified listings' }
  ].filter(Boolean);
  const count = (scope, older) => jobs.reduce((n, job) => n + Number(matchesSearch(job, scope, now, older)), 0);
  if (count(criteria, includeOlder)) return [];
  const evaluate = changes => {
    const scope = { ...criteria };
    let older = includeOlder;
    for (const change of changes) {
      if (change.key === 'includeOlder') older = change.value;
      else scope[change.key] = change.value;
    }
    return { changes, count: count(scope, older) };
  };
  for (const size of [1, 2]) {
    const candidates = size === 1 ? filters.map(filter => [filter]) :
      filters.flatMap((filter, i) => filters.slice(i + 1).map(other => [filter, other]));
    const matches = candidates.map(evaluate).filter(row => row.count > 0);
    if (matches.length) return matches.sort((a, b) =>
      Number(a.changes.some(c => c.key === 'includeOlder')) - Number(b.changes.some(c => c.key === 'includeOlder')) ||
      b.count - a.count).slice(0, 3);
  }
  if (!filters.length) return [];
  const current = evaluate(filters.filter(c => c.key !== 'includeOlder'));
  if (current.count) return [{ ...current, label: 'Clear all search filters' }];
  const fallback = evaluate(filters);
  return fallback.count ? [{ ...fallback, label: 'Clear filters and include older or unverified listings' }] : [];
}
