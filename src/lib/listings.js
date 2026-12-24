// Group only exact, cross-source matches. Ambiguous same-source roles remain
// separate, since employers can publish multiple requisitions with one title.
function normalizeKey(value) {
  return String(value || '').normalize('NFKC').toLowerCase()
    .replace(/[^\p{L}\p{N}+#]+/gu, ' ').trim();
}

export function listingKey(job) {
  const title = String(job.title || '').replace(/\s*\((?:remote|fully remote|work from home)\)\s*$/i, '');
  const location = String(job.location || '')
    .replace(/^remote\s*[-–—:]\s*/i, '')
    .replace(/\s*\((?:remote|fully remote)\)\s*$/i, '')
    .replace(/\s*[-–—]\s*remote\s*$/i, '')
    .replace(/\b(?:USA|United States of America|US)\b/gi, 'United States')
    .replace(/\b(?:UK|Great Britain|GB)\b/gi, 'United Kingdom');
  const parts = [job.company, title, location].map(normalizeKey);
  if (parts.some(part => !part) || /^(unspecified|unknown|remote)$/.test(parts[2])) return null;
  return parts.join('|');
}

export function sourceObservation(job, source = 'all') {
  if (!job) return null;
  if (source === 'all' || !source || job.source === source) return job;
  return job.alternates?.find(alternate => alternate.source === source) || null;
}

// Keep the canonical role identity while carrying the provider selected for application actions.
export function listingForSource(job, source = 'all') {
  const observation = sourceObservation(job, source);
  if (!job || !observation || observation === job) return job;
  return { ...job, source: observation.source, url: observation.url,
    feedState: observation.feedState, lastSeenAt: observation.lastSeenAt,
    lastCheckedAt: observation.lastCheckedAt };
}

function quality(job, now) {
  const seen = Date.parse(job.lastSeenAt || job.lastCheckedAt || '');
  const recent = job.feedState === 'seen' && Number.isFinite(seen) &&
    seen <= now + 300000 && now - seen <= 48 * 60 * 60 * 1000;
  const state = recent ? 4 : job.feedState === 'seen' ? 2 : 0;
  return state + (job.descriptionHash ? 0.5 : 0) +
    Math.min(Object.values(job.skillEvidence || {}).filter(v => v === 'required').length, 20) / 100;
}

export function groupListings(jobs, now = Date.now()) {
  const buckets = new Map();
  for (const job of jobs) {
    const key = listingKey(job) || 'id:' + job.id;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(job);
  }
  return [...buckets.values()].flatMap(bucket => {
    const sources = new Set(bucket.map(job => job.source));
    if (sources.size !== bucket.length || bucket.length < 2) return bucket;
    const ranked = [...bucket].sort((a, b) => quality(b, now) - quality(a, now) || String(a.id).localeCompare(String(b.id)));
    const [primary, ...others] = ranked;
    return [{ ...primary, alternates: others.map(({ id, source, url, feedState, lastSeenAt, lastCheckedAt }) =>
      ({ id, source, url, feedState, lastSeenAt, lastCheckedAt })) }];
  });
}

// Retain each provider's observation for future refreshes and source health.
export function uniquePostingIds(jobs) {
  const seen = new Set();
  return jobs.filter(job => {
    if (!job || seen.has(job.id)) return false;
    seen.add(job.id);
    return true;
  });
}
