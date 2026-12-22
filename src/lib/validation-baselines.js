// Research baselines use the same missing-skill rows, hours and budget as
// the planner. Both greedily add affordable skills in their fixed order.
export function greedyBaseline(rows, costs, budget, order) {
  const frequency = new Map();
  for (const row of rows) for (const skill of row) frequency.set(skill, (frequency.get(skill) || 0) + 1);
  const ranked = [...frequency].sort(([a, fa], [b, fb]) => order === 'cheapest'
    ? costs[a] - costs[b] || fb - fa || a.localeCompare(b)
    : fb - fa || a.localeCompare(b));
  const selected = [];
  let hours = 0;
  for (const [skill] of ranked) {
    if (hours + costs[skill] <= budget) { selected.push(skill); hours += costs[skill]; }
  }
  return selected;
}

export function coveredIds(rows, skills) {
  const selected = new Set(skills);
  return rows.filter(row => row.missing.every(skill => selected.has(skill))).map(row => row.id);
}
import { jobField } from './fields.js';
import { postingFreshness } from './freshness.js';
import { locationStatus, simulationSkills } from './matching.js';

export function validationGaps(jobs, profile, basis, now) {
  return jobs.filter(job => postingFreshness(job, now) === 'recent' && jobField(job) === profile.field &&
    locationStatus(job.location, profile.country) === 'supported')
    .map(job => ({ id: job.id, missing: simulationSkills(job, basis).filter(s => !profile.skills.includes(s)) }))
    .filter(row => row.missing.length);
}

