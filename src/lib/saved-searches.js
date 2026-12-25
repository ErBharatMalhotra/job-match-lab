import { jobField } from './fields.js';
import { postingFreshness } from './freshness.js';
import { locationStatus, SKILLS, skillCoverage } from './matching.js';
import { listingForSource, sourceObservation } from './listings.js';

// Keep technology punctuation such as C++, C#, Node.js and CI/CD intact.
const searchText = value => String(value || '').normalize('NFKD').replace(/\p{M}/gu, '')
  .toLowerCase().replace(/[\s\p{Pd}_]+/gu, ' ').trim();
const searchWords = value => [...new Set(searchText(value).split(' ').filter(Boolean))];
const escapePattern = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const skillPatterns = new Map(SKILLS.map(searchText).filter(skill => !skill.includes(' ')).map(skill =>
  [skill, new RegExp('(?:^|[^\\p{L}\\p{N}+#])' + escapePattern(skill) + '(?=$|[^\\p{L}\\p{N}+#])', 'u')]));
const matchesWord = (text, word) => skillPatterns.has(word) ? skillPatterns.get(word).test(text) : text.includes(word);

export function matchesSearch(job, criteria, now, includeOlder = false) {
  const { query = '', country = '', source = 'all', field = 'all' } = criteria;
  const words = searchWords(query);
  const observation = sourceObservation(job, source);
  const selected = listingForSource(job, source) || job;
  const text = words.length ? searchText([selected.title, selected.company, jobField(selected), ...(selected.skills || [])].join(' ')) : '';
  return !!observation && (includeOlder || postingFreshness(observation, now) === 'recent') &&
    words.every(word => matchesWord(text, word)) &&
    (!country || locationStatus(selected.location, country) === 'supported') &&
    (field === 'all' || jobField(selected) === field);
}

// Rank the same provider observation that the result row and detail display.
export function compareSearchResults(a, b, source, profile, now) {
  const selectedA = listingForSource(a, source), selectedB = listingForSource(b, source);
  const recent = Number(postingFreshness(selectedB, now) === 'recent') -
    Number(postingFreshness(selectedA, now) === 'recent');
  if (recent || profile.isSample) return recent;
  const location = Number(locationStatus(selectedB.location, profile.country) === 'supported') -
    Number(locationStatus(selectedA.location, profile.country) === 'supported');
  return location || skillCoverage(selectedB, profile.skills).ratio - skillCoverage(selectedA, profile.skills).ratio;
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
