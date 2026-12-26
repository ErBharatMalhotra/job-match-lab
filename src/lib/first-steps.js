import { locationStatus, simulationSkills } from './matching.js';
import { postingFreshness } from './freshness.js';

// A deliberately small explanation of one hypothetical skill, using the same
// mention and location rules as the explorer. A mention is not a requirement.
export function firstSteps(jobs, profile, now = Date.now()) {
  const known = new Set(profile.skills || []);
  const seen = new Set(), candidates = new Map(), mentions = new Map();
  let comparable = 0, covered = 0;
  for (const job of jobs) {
    if (!job.id || seen.has(job.id)) continue;
    seen.add(job.id);
    if (postingFreshness(job, now) !== 'recent' || locationStatus(job.location, profile.country) !== 'supported') continue;
    const skills = simulationSkills(job);
    if (!skills.length) continue;
    comparable++;
    for (const skill of skills) mentions.set(skill, (mentions.get(skill) || 0) + 1);
    const missing = skills.filter(skill => !known.has(skill));
    if (!missing.length) covered++;
    if (missing.length === 1) {
      const list = candidates.get(missing[0]) || [];
      list.push(job);
      candidates.set(missing[0], list);
    }
  }
  const best = [...candidates].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))[0];
  const aiSkills = [...mentions].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([skill]) => skill);
  return { comparable, covered, aiSkills, suggestion: best ? { skill:best[0], jobs:best[1] } : null };
}

// User-selected assumptions describe assistance only. They never alter the
// confirmed profile or the normal coverage count.
export function assistedScenario(jobs, profile, skill, now = Date.now()) {
  if (!skill) return null;
  const known = new Set(profile.skills || []), seen = new Set();
  let mentions = 0, withAssistance = 0;
  for (const job of jobs) {
    if (!job.id || seen.has(job.id)) continue;
    seen.add(job.id);
    if (postingFreshness(job, now) !== 'recent' || locationStatus(job.location, profile.country) !== 'supported') continue;
    const skills = simulationSkills(job);
    if (!skills.includes(skill)) continue;
    mentions++;
    if (skills.every(s => s === skill || known.has(s))) withAssistance++;
  }
  return { mentions, withAssistance };
}
