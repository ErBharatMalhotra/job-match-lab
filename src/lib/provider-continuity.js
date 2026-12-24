import { locationStatus, safeUrl, simulationSkills } from './matching.js';
import { postingFreshness } from './freshness.js';
import { listingKey } from './listings.js';

// Count only independently observed, comparable evidence for the active plan.
export function providerContinuity(jobs, profile, selected, basis, now = Date.now()) {
  const skills = new Set([...(profile.skills || []), ...selected]);
  const usable = observation => {
    if (!observation || typeof observation.source !== 'string' || !observation.source.trim() ||
      !observation.title || !Array.isArray(observation.skills) || !safeUrl(observation.url) ||
      postingFreshness(observation, now) !== 'recent' ||
      locationStatus(observation.location, profile.country) !== 'supported') return false;
    const cues = simulationSkills(observation, basis);
    return cues.length > 0 && cues.every(skill => skills.has(skill));
  };
  const rows = [];
  let unverified = 0;
  for (const job of jobs) {
    if (!usable(job)) { unverified++; continue; }
    const primary = job.source.trim();
    const seen = new Set([primary.toLowerCase()]);
    const key = listingKey(job);
    const alternatives = [];
    for (const observation of job.alternates || []) {
      if (!key || !usable(observation) || listingKey(observation) !== key) continue;
      const source = observation.source.trim();
      if (seen.has(source.toLowerCase())) continue;
      seen.add(source.toLowerCase());
      alternatives.push({ source, url: safeUrl(observation.url) });
    }
    rows.push({ id: job.id, title: job.title, company: job.company, primary,
      url: safeUrl(job.url), alternatives });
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
