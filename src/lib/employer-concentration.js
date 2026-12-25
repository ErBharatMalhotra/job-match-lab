import { safeUrl } from './matching.js';

// Names are source labels, not verified employer identities.
function employerLabel(value) {
  if (typeof value !== 'string') return null;
  const label = value.normalize('NFKC').trim().replace(/\s+/g, ' ');
  if (!label || /^(?:unknown|unspecified|undisclosed|confidential|anonymous|not specified|n\/a|company confidential)$/i.test(label)) return null;
  return { label, key:label.toLocaleLowerCase('en-US') };
}

export function employerConcentration(jobs = []) {
  const groups = new Map(), seen = new Set();
  let unknown = 0;
  for (const job of jobs) {
    if (!job || !job.id || seen.has(job.id)) continue;
    seen.add(job.id);
    const employer = employerLabel(job.company);
    if (!employer) { unknown++; continue; }
    if (!groups.has(employer.key)) groups.set(employer.key, { name:employer.label, listings:[] });
    groups.get(employer.key).listings.push({ id:job.id, title:job.title, url:safeUrl(job.url) });
  }
  const employers = [...groups.values()].sort((a, b) => b.listings.length - a.listings.length || a.name.localeCompare(b.name));
  const named = seen.size - unknown;
  return { total:seen.size, named, unknown, employers, assessable:employers.length >= 2,
    largestCount:employers[0]?.listings.length || 0,
    remainingNamed:named - (employers[0]?.listings.length || 0) };
}

// Baseline comparisons already contain the set differences from the active plan.
export function comparisonListings(active, comparison) {
  const removed = new Set(comparison.plannerOnly.map(job => job.id));
  const rows = new Map(active.filter(job => !removed.has(job.id)).map(job => [job.id, job]));
  for (const job of comparison.baselineOnly) rows.set(job.id, job);
  return [...rows.values()];
}
