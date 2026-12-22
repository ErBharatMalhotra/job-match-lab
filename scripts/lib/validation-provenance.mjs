import { createHash } from 'node:crypto';

export const digest = value => createHash('sha256').update(String(value)).digest('hex');
export const textKey = value => String(value || '').normalize('NFKC').toLowerCase()
  .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
export const titleKey = value => String(value || '').normalize('NFKC').trim().toLowerCase();
export const idKey = value => String(value || '').replace(/^himalayas:/, '');
export const pairKey = job => textKey(job.company) + '|' + textKey(job.title);

export function assertDisjoint(jobs, exclusions) {
  for (const key of ['indexIds', 'indexUrls', 'indexPairs', 'priorIds', 'priorUrls', 'priorTitles']) {
    if (!Array.isArray(exclusions?.[key])) throw new Error('Missing exclusion manifest: ' + key);
  }
  const sets = Object.fromEntries(Object.entries(exclusions).map(([key, values]) => [key, new Set(values)]));
  for (const job of jobs) {
    if (sets.indexIds.has(digest(idKey(job.id))) ||
        sets.indexUrls.has(digest(job.url)) ||
        sets.indexPairs.has(digest(pairKey(job))) ||
        sets.priorIds.has(digest(idKey(job.id))) ||
        sets.priorUrls.has(digest(job.url)) ||
        sets.priorTitles.has(digest(titleKey(job.title)))) {
      throw new Error('Validation overlap: ' + job.id);
    }
    sets.indexIds.add(digest(idKey(job.id)));
    sets.indexUrls.add(digest(job.url));
    sets.indexPairs.add(digest(pairKey(job)));
  }
}
