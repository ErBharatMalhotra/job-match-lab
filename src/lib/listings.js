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
export function listingForSource(job, source = 'all', includeAlternates = true) {
  const observation = sourceObservation(job, source);
  if (!job || !observation || observation === job) return job;
  const observations = [job, ...(job.alternates || [])];
  const alternates = includeAlternates ? observations.filter(candidate => candidate !== observation).map(candidate => {
    const { alternates: nested, selectedSourceId, ...metadata } = candidate;
    return { ...metadata, id:selectedSourceId || candidate.id };
  }) : [];
  // Never attribute the primary provider's skills to a link-only alternate.
  const complete = !observation.sourceMetadataIncomplete && observation.title && observation.company &&
    typeof observation.location === 'string' && Array.isArray(observation.skills);
  const selected = complete ? observation : { ...observation,
    title:observation.title || job.title, company:observation.company || job.company,
    location:observation.location || 'Unknown', skills:[], skillEvidence:undefined,
    sourceMetadataIncomplete:true };
  return { ...selected, id:job.id, source: observation.source, url: observation.url, selectedSourceId: observation.id,
    feedState: observation.feedState, lastSeenAt: observation.lastSeenAt,
    lastCheckedAt: observation.lastCheckedAt, alternates };
}

export function listingForApplication(job, existingJob, applicationId) {
  if (!job) return job;
  const observations = new Map();
  for (const item of [existingJob, job].filter(Boolean)) {
    const { alternates: nested, selectedSourceId, ...metadata } = item;
    const primary = { ...metadata, id:selectedSourceId || item.id };
    for (const observation of [primary, ...(item.alternates || [])]) {
      if (!observation.id || !observation.source) continue;
      const key = observation.source + '|' + observation.id;
      observations.set(key, { ...observation });
    }
  }
  const selectedId = job.selectedSourceId || job.id;
  const selectedKey = job.source + '|' + selectedId;
  const selected = observations.get(selectedKey) || { id: selectedId, source: job.source, url: job.url,
    feedState: job.feedState, lastSeenAt: job.lastSeenAt, lastCheckedAt: job.lastCheckedAt };
  const alternates = [...observations.entries()].filter(([key]) => key !== selectedKey).map(([, value]) => value);
  return { ...job, id: applicationId || job.id, selectedSourceId: selected.id,
    source: selected.source, url: selected.url, feedState: selected.feedState,
    lastSeenAt: selected.lastSeenAt, lastCheckedAt: selected.lastCheckedAt, alternates };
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
    return [{ ...primary, alternates: others.map(job => ({ ...job })) }];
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
