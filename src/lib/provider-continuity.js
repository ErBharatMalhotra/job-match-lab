import { locationStatus, safeUrl, simulationSkills } from './matching.js';
import { decisionScopeFilter } from './decision-scope.js';
import { listingKey } from './listings.js';

export function observedCues(observation, profile, basis, now, scope = {}) {
  if (!observation || typeof observation.source !== 'string' || !observation.source.trim() ||
    !observation.title || !Array.isArray(observation.skills) || !safeUrl(observation.url) ||
    observation.feedState !== 'seen' || !Number.isFinite(Date.parse(observation.lastSeenAt || '')) ||
    !decisionScopeFilter({ ...scope, now })(observation) ||
    locationStatus(observation.location, profile.country) !== 'supported') return null;
  const cues = simulationSkills(observation, basis);
  return cues.length ? cues : null;
}

// Count only independently observed, comparable evidence for the active plan.
export function providerContinuity(jobs, profile, selected, basis, now = Date.now(), scope = {}) {
  const skills = new Set([...(profile.skills || []), ...selected]);
  const usable = observation => {
    const cues = observedCues(observation, profile, basis, now, scope);
    return !!cues && cues.every(skill => skills.has(skill));
  };
  const rows = [];
  let unverified = 0;
  for (const job of jobs) {
    const key = listingKey(job);
    const observations = [];
    const seen = new Set();
    for (const observation of [job, ...(job.alternates || [])]) {
      if (!usable(observation) || (observation !== job && (!key || listingKey(observation) !== key))) continue;
      const source = observation.source.trim();
      if (seen.has(source.toLowerCase())) continue;
      seen.add(source.toLowerCase());
      observations.push({ source, url: safeUrl(observation.url) });
    }
    if (!observations.length) { unverified++; continue; }
    const [primary, ...alternatives] = observations;
    rows.push({ id: job.id, title: job.title, company: job.company, primary: primary.source,
      url: primary.url, alternatives });
  }
  const sourceNames = new Map();
  for (const row of rows) for (const name of [row.primary, ...row.alternatives.map(a => a.source)]) {
    if (!sourceNames.has(name.toLowerCase())) sourceNames.set(name.toLowerCase(), name);
  }
  const sources = [...sourceNames].map(([key, source]) => ({
    source, remaining: rows.filter(row => [row.primary, ...row.alternatives.map(a => a.source)]
      .some(name => name.toLowerCase() !== key)).length
  })).sort((a, b) => a.remaining - b.remaining || a.source.localeCompare(b.source));
  return { rows, unverified, sources, withAlternates: rows.filter(row => row.alternatives.length).length,
    worstRemaining: sources[0]?.remaining ?? null };
}
