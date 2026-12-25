import { jobField } from './fields.js';
import { postingFreshness } from './freshness.js';
import { locationStatus, SKILLS, skillCoverage } from './matching.js';
import { listingForSource, sourceObservation } from './listings.js';

// Separate pasted skill lists while preserving C++, C#, Node.js and CI/CD.
const searchText = value => String(value || '').normalize('NFKD').replace(/\p{M}/gu, '')
  .toLowerCase().replace(/[\s\p{Pd}_,;|]+/gu, ' ').trim();
const searchWords = value => [...new Set(searchText(value).split(' ').filter(Boolean))];
const escapePattern = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const skillPatterns = new Map(SKILLS.map(searchText).filter(skill => !skill.includes(' ')).map(skill =>
  [skill, new RegExp('(?:^|[^\\p{L}\\p{N}+#])' + escapePattern(skill) + '(?=$|[^\\p{L}\\p{N}+#])', 'u')]));
const matchesWord = (text, word) => skillPatterns.has(word) ? skillPatterns.get(word).test(text) : text.includes(word);

export function matchesSearch(job, criteria, now, includeOlder = false) {
  const { query = '', country = '', source = 'all', field = 'all' } = criteria;
  const words = searchWords(query);
  const observation = sourceObservation(job, source);
  const selected = listingForSource(job, source, false) || job;
  const text = words.length ? searchText([selected.title, selected.company, jobField(selected), ...(selected.skills || [])].join(' ')) : '';
  return !!observation && (includeOlder || postingFreshness(observation, now) === 'recent') &&
    words.every(word => matchesWord(text, word)) &&
    (!country || locationStatus(selected.location, country) === 'supported') &&
    (field === 'all' || jobField(selected) === field);
}

function searchRank(job, source, profile, now) {
  const selected = listingForSource(job, source, false);
  const recent = Number(postingFreshness(selected, now) === 'recent');
  return [recent, profile.isSample ? 0 : Number(locationStatus(selected.location, profile.country) === 'supported'),
    profile.isSample ? 0 : skillCoverage(selected, profile.skills).ratio];
}
const compareRanks = (a, b) => b[0] - a[0] || b[1] - a[1] || b[2] - a[2];

// Compute each selected provider's rank once, keeping equal ranks in input order.
export function rankSearchResults(jobs, source, profile, now) {
  return jobs.map(job => ({ job, rank:searchRank(job, source, profile, now) }))
    .sort((a, b) => compareRanks(a.rank, b.rank)).map(item => item.job);
}
export function compareSearchResults(a, b, source, profile, now) {
  return compareRanks(searchRank(a, source, profile, now), searchRank(b, source, profile, now));
}

export function searchListingIds(job) {
  return [job.id, ...(job.alternates || []).map(a => a.id)].filter(Boolean);
}

// A provider-filtered search follows that provider's observation. A role seen
// through another provider must not suppress a newly matching observation.
function searchObservationIds(job, source) {
  if (!source || source === 'all') return searchListingIds(job);
  const observation = sourceObservation(job, source);
  return observation?.id ? [observation.id] : [];
}

export function markSearchSeen(search, jobs) {
  const ids = jobs.flatMap(job => searchObservationIds(job, search.criteria?.source));
  return { ...search, seen: [...new Set([...(search.seen || []), ...ids])] };
}

export function newSearchMatches(search, jobs, now) {
  const seen = new Set(search.seen || []);
  return jobs.filter(job => matchesSearch(job, search.criteria, now) &&
    !searchObservationIds(job, search.criteria?.source).some(id => seen.has(id)));
}

export function searchKey(criteria) {
  return JSON.stringify([searchWords(criteria.query).sort().join(' '), criteria.country || '', criteria.source || 'all', criteria.field || 'all']);
}
