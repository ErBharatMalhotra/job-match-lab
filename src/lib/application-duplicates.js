import { listingKey } from './listings.js';

function canonicalUrl(value) {
  try {
    const url = new URL(value);
    if (!['https:', 'http:'].includes(url.protocol)) return '';
    url.hash = '';
    for (const key of [...url.searchParams.keys()])
      if (/^(utm_.+|gclid|fbclid|msclkid)$/i.test(key)) url.searchParams.delete(key);
    url.searchParams.sort();
    return url.href.replace(/\/$/, '');
  } catch { return ''; }
}
export function wasSubmitted(entry) {
  return ['Applied','Interview','Offer'].includes(entry?.status) ||
    (entry?.activity || []).some(item => item.type === 'status' && ['Applied','Interview','Offer'].includes(item.text));
}
export function applicationMatches(job, saved = {}, excludeId = '') {
  if (!job) return [];
  const ids = new Set([job.id, ...(job.alternates || []).map(a => a.id)]);
  const urls = new Set([job.url, ...(job.alternates || []).map(a => a.url)].map(canonicalUrl).filter(Boolean));
  const key = listingKey(job);
  return Object.entries(saved).flatMap(([id, entry]) => {
    if (id === excludeId || !entry.job) return [];
    const other = entry.job;
    const exact = ids.has(id) || ids.has(other.id) || (canonicalUrl(other.url) && urls.has(canonicalUrl(other.url))) ||
      (other.alternates || []).some(a => ids.has(a.id) || urls.has(canonicalUrl(a.url)));
    if (!exact && !(key && key === listingKey(other))) return [];
    return [{ id, title:other.title, company:other.company, status:entry.status,
      submitted:wasSubmitted(entry), certainty:exact ? 'same listing' : 'possible same role' }];
  });
}
