import { jobField } from './fields.js';
import { postingFreshness } from './freshness.js';
import { locationStatus, SKILLS } from './matching.js';
import { sourceObservation } from './listings.js';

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
  const text = words.length ? searchText([job.title, job.company, jobField(job), ...(job.skills || [])].join(' ')) : '';
  const observation = sourceObservation(job, source);
  return !!observation && (includeOlder || postingFreshness(observation, now) === 'recent') &&
    words.every(word => matchesWord(text, word)) &&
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
  return JSON.stringify([searchWords(criteria.query).sort().join(' '), criteria.country || '', criteria.source || 'all', criteria.field || 'all']);
}
