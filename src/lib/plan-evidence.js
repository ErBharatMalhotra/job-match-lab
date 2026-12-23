import { safeUrl, simulationSkills } from './matching.js';

// Explain the exact change already calculated by the planner. Never turn
// hypothetical skills into profile facts or infer eligibility from cues.
export function planEvidence(jobs, profile, selected, basis, limit = 3) {
  const known = new Set(profile.skills || []);
  const proposed = new Set(selected || []);
  const ranked = (jobs || []).map(job => {
    const cues = simulationSkills(job, basis);
    const missing = cues.filter(skill => !known.has(skill));
    return { job, cues, missing, coveredCount: cues.length - missing.length, url: safeUrl(job.url) };
  }).filter(row => row.cues.length && row.missing.length && row.missing.every(skill => proposed.has(skill)))
    .sort((a, b) => Number(b.coveredCount > 0) - Number(a.coveredCount > 0) ||
      a.missing.length - b.missing.length || b.coveredCount - a.coveredCount ||
      String(a.job.id).localeCompare(String(b.job.id)));
  const seen = new Set();
  return ranked.filter(row => {
    const key = JSON.stringify([...row.missing].sort());
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, Math.max(0, limit));
}
