import { decisionScopeFilter } from './decision-scope.js';
import { listingKey } from './listings.js';
import { locationStatus, simulationSkills } from './matching.js';
import { observedCues, providerContinuity } from './provider-continuity.js';

// Add the indicator that the primary gap and at least one remaining
// observation are covered. Inclusion-exclusion combines overlapping masks.
function addUnion(values, primary, masks) {
  const terms = new Map();
  for (const mask of new Set(masks)) {
    const next = new Map([[primary | mask, 1]]);
    for (const [key, coefficient] of terms) {
      const union = key | mask;
      next.set(union, (next.get(union) || 0) - coefficient);
    }
    for (const [key, coefficient] of next) {
      const total = (terms.get(key) || 0) + coefficient;
      if (total) terms.set(key, total); else terms.delete(key);
    }
  }
  for (const [mask, coefficient] of terms) values[mask] += coefficient;
}

function sumSubsets(values) {
  for (let bit = 1; bit < values.length; bit *= 2)
    for (let base = bit; base < values.length; base += bit * 2)
      for (let offset = 0; offset < bit; offset++) values[base + offset] += values[base - bit + offset];
}

// Optimize newly covered primary listings that remain observable after any
// single provider loss. The search is exact within the supplied candidate pool.
export function optimizeObservedResilience(jobs, profile, options, candidates, current) {
  if (candidates.length > 16) throw new Error('Candidate pool exceeds 16 skills.');
  const { basis = 'required', now = Date.now(), field = 'all', query = '' } = options;
  const known = new Set(profile.skills || []), positions = new Map(candidates.map((c, i) => [c.skill, i]));
  const scope = { field, query }, inScope = decisionScopeFilter({ ...scope, now });
  const maskFor = cues => {
    const missing = cues.filter(skill => !known.has(skill));
    return missing.every(skill => positions.has(skill)) ? missing.reduce((m, skill) => m | (1 << positions.get(skill)), 0) : null;
  };
  const rows = [], sources = new Set();
  for (const job of jobs) {
    if (!inScope(job) || !observedLocation(job, profile)) continue;
    const primaryCues = simulationSkills(job, basis);
    const primary = maskFor(primaryCues);
    // The planner counts only newly covered primary listings.
    if (!primaryCues.length || !primary) continue;
    const key = listingKey(job), observations = [];
    for (const observation of [job, ...(job.alternates || [])]) {
      if (observation !== job && (!key || listingKey(observation) !== key)) continue;
      const cues = observedCues(observation, profile, basis, now, scope);
      if (!cues) continue;
      const mask = maskFor(cues);
      if (mask === null) continue;
      const source = observation.source.trim().toLowerCase();
      sources.add(source);
      observations.push({ source, mask });
    }
    rows.push({ job, primary, observations });
  }
  if (sources.size < 2) return { available: false, reason: 'At least two observed providers are needed in the candidate pool.' };
  const size = 2 ** candidates.length;
  const coverage = new Uint32Array(size);
  const surviving = new Map([...sources].map(source => [source, new Float64Array(size)]));
  for (const row of rows) {
    coverage[row.primary]++;
    for (const [removed, values] of surviving)
      addUnion(values, row.primary, row.observations.filter(o => o.source !== removed).map(o => o.mask));
  }
  sumSubsets(coverage);
  for (const values of surviving.values()) sumSubsets(values);
  const scale = 10_000_000_000, units = candidates.map(c => Math.round(c.hours * scale));
  const budget = Math.round(Math.max(0, Math.min(1000, Number(options.budget) || 0)) * scale);
  const sourceArrays = [...surviving.values()];
  const hours = new Float64Array(size);
  let best = { mask: 0, floor: 0, count: 0, units: 0 };
  for (let mask = 1; mask < size; mask++) {
    const bit = mask & -mask;
    hours[mask] = hours[mask ^ bit] + units[31 - Math.clz32(bit)];
    if (hours[mask] > budget) continue;
    let floor = Infinity;
    for (const values of sourceArrays) floor = Math.min(floor, values[mask]);
    const count = coverage[mask];
    if (floor > best.floor || floor === best.floor && (count > best.count || count === best.count && hours[mask] < best.units))
      best = { mask, floor, count, units: hours[mask] };
  }
  const selected = candidates.filter((_, i) => best.mask & (1 << i)).map(c => c.skill);
  const currentSet = new Set(current);
  const currentJobs = jobs.filter(job => inScope(job) && simulationSkills(job, basis).some(s => !known.has(s)) &&
    simulationSkills(job, basis).every(s => known.has(s) || currentSet.has(s)) &&
    // The current planner's primary coverage also requires supported geography.
    observedLocation(job, profile));
  const currentContinuity = providerContinuity(currentJobs, profile, current, basis, now, scope);
  return { available: true, skills: selected, hours: best.units / scale, count: best.count, floor: best.floor,
    currentCount: currentJobs.length, currentFloor: currentContinuity.worstRemaining,
    verifiedCurrent: currentContinuity.rows.length, unverifiedCurrent: currentContinuity.unverified };
}

function observedLocation(job, profile) { return locationStatus(job.location, profile.country) === 'supported'; }
