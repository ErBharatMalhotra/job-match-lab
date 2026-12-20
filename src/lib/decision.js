import { JOB_FIELDS, jobField } from './fields.js';
import { postingFreshness } from './freshness.js';
import { SKILLS, locationStatus, simulationSkills } from './matching.js';

const bounded = (value, fallback, min, max) => {
  const number = Number(value);
  return value !== '' && Number.isFinite(number) ? Math.max(min, Math.min(max, number)) : fallback;
};

export function decisionSettings(value = {}) {
  const input = value && typeof value === 'object' ? value : {};
  const costs = Object.fromEntries(Object.entries(input.costs && typeof input.costs === 'object' ? input.costs : {})
    .filter(([skill]) => SKILLS.includes(skill))
    .map(([skill, hours]) => [skill, bounded(hours, 20, 1, 1000)]));
  return { field: JOB_FIELDS.includes(input.field) ? input.field : 'all',
    query: typeof input.query === 'string' ? input.query.slice(0, 120) : '',
    basis: input.basis === 'mentions' ? 'mentions' : 'required',
    budget: bounded(input.budget ?? 40, 40, 0, 1000), costs };
}

// Optimize detected required-skill coverage over a bounded, visible candidate
// pool. Missing evidence and location uncertainty remain separate counts.
export function buildDecision(jobs, profile, options = {}) {
  const { field = 'all', query = '', budget = 40, costs = {}, now = Date.now() } = options;
  const basis = options.basis === 'mentions' ? 'mentions' : 'required';
  const hours = bounded(budget, 40, 0, 1000);
  const known = new Set(profile.skills || []);
  const terms = String(query).trim().toLowerCase().split(/\s+/).filter(Boolean);
  const counts = { recent: 0, restricted: 0, unknown: 0, noCues: 0, comparable: 0 };
  const apply = [], gaps = [], frequency = new Map();
  for (const job of jobs) {
    if (postingFreshness(job, now) !== 'recent' ||
        (field !== 'all' && jobField(job) !== field) ||
        !terms.every(term => String(job.title || '').toLowerCase().includes(term))) continue;
    counts.recent++;
    const location = locationStatus(job.location, profile.country);
    if (location !== 'supported') { counts[location]++; continue; }
    const required = simulationSkills(job, basis);
    if (!required.length) { counts.noCues++; continue; }
    counts.comparable++;
    const missing = required.filter(skill => !known.has(skill));
    if (!missing.length) apply.push(job);
    else {
      gaps.push({ job, missing });
      for (const skill of missing) frequency.set(skill, (frequency.get(skill) || 0) + 1);
    }
  }
  const candidates = [...frequency].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 8).map(([skill, count]) => ({ skill, count, hours: bounded(costs[skill] ?? 20, 20, 1, 1000) }));
  const positions = new Map(candidates.map((candidate, i) => [candidate.skill, i]));
  const eligible = gaps.filter(gap => gap.missing.every(skill => positions.has(skill)))
    .map(gap => ({ job: gap.job, mask: gap.missing.reduce((mask, skill) => mask | (1 << positions.get(skill)), 0) }));
  let best = { mask: 0, hours: 0, count: 0 };
  for (let mask = 1; mask < 2 ** candidates.length; mask++) {
    const used = candidates.reduce((sum, candidate, i) => sum + ((mask & (1 << i)) ? candidate.hours : 0), 0);
    if (used > hours) continue;
    const count = eligible.filter(gap => (gap.mask & mask) === gap.mask).length;
    if (count > best.count || (count === best.count && used < best.hours)) best = { mask, hours: used, count };
  }
  const selected = candidates.filter((_, i) => best.mask & (1 << i));
  const newly = eligible.filter(gap => (gap.mask & best.mask) === gap.mask).map(gap => gap.job);
  const contributions = selected.map(candidate => {
    const without = best.mask & ~(1 << positions.get(candidate.skill));
    return { skill: candidate.skill, postingsLost: best.count - eligible.filter(gap => (gap.mask & without) === gap.mask).length };
  });
  return { basis, counts, apply, newly, candidates, selected: selected.map(c => c.skill),
    hours: best.hours, budget: hours, contributions };
}
