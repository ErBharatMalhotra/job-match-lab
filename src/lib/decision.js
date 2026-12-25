import { JOB_FIELDS, jobField } from './fields.js';
import { postingFreshness } from './freshness.js';
import { decisionScopeFilter } from './decision-scope.js';
import { SKILLS, locationStatus, simulationSkills } from './matching.js';

const bounded = (value, fallback, min, max) => {
  const number = Number(value);
  return value !== '' && Number.isFinite(number) ? Math.max(min, Math.min(max, number)) : fallback;
};

// Keep arithmetic in integer units so decimal input does not create false
// budget violations or tie breaks. Inputs are rounded to ten decimal places.
const HOUR_UNITS = 10_000_000_000;
const hourUnits = hours => Math.round(hours * HOUR_UNITS);
const unitHours = units => units / HOUR_UNITS;

// In-place subset sums. Contiguous blocks avoid testing every mask for each bit.
function sumSubsets(values) {
  for (let bit = 1; bit < values.length; bit *= 2) {
    for (let base = bit; base < values.length; base += bit * 2) {
      for (let offset = 0; offset < bit; offset++) values[base + offset] += values[base - bit + offset];
    }
  }
}

export function decisionSettings(value = {}) {
  const input = value && typeof value === 'object' ? value : {};
  const costs = Object.fromEntries(Object.entries(input.costs && typeof input.costs === 'object' ? input.costs : {})
    .filter(([skill]) => SKILLS.includes(skill))
    .map(([skill, hours]) => [skill, bounded(hours, 20, 1, 1000)]));
  const upperCosts = Object.fromEntries(Object.entries(input.upperCosts && typeof input.upperCosts === 'object' ? input.upperCosts : {})
    .filter(([skill]) => SKILLS.includes(skill))
    .map(([skill, hours]) => [skill, bounded(hours, 20, 1, 1000)]));
  return { field: JOB_FIELDS.includes(input.field) ? input.field : 'all',
    query: typeof input.query === 'string' ? input.query.slice(0, 120) : '',
    basis: input.basis === 'mentions' ? 'mentions' : 'required',
    goal: input.goal === 'resilient' ? 'resilient' : 'coverage',
    budget: bounded(input.budget === '' ? 0 : input.budget ?? 40, 40, 0, 1000), costs, upperCosts };
}

export const CANDIDATE_LIMIT = 16;

// Invalidate a reviewed plan when planning inputs change or a posting crosses
// the freshness boundary. Clock ticks alone leave the key unchanged.
export function planningDataKey(jobs, now) {
  return JSON.stringify(jobs.map(job => [job.id, job.title, job.company, job.url,
    jobField(job), job.category, job.location, job.source, job.skills, job.skillEvidence, postingFreshness(job, now),
    job.feedState, Number.isFinite(Date.parse(job.lastSeenAt || '')), (job.alternates || []).map(a => [a.title, a.company, a.url, a.category, a.field,
      a.location, a.source, a.skills, a.skillEvidence, a.feedState, Number.isFinite(Date.parse(a.lastSeenAt || '')), postingFreshness(a, now)])]));
}

// Prepare the same candidate pool for every budget in a comparison.
function prepareDecision(jobs, profile, options) {
  const { field = 'all', query = '', costs = {}, now = Date.now() } = options;
  const basis = options.basis === 'mentions' ? 'mentions' : 'required';
  const known = new Set(profile.skills || []);
  const inScope = decisionScopeFilter({ field, query, now });
  const counts = { recent: 0, restricted: 0, unknown: 0, noCues: 0, comparable: 0 };
  const apply = [], gaps = [], frequency = new Map();
  for (const job of jobs) {
    if (!inScope(job)) continue;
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
  const skillHours = skill => unitHours(hourUnits(bounded(costs[skill] ?? 20, 20, 1, 1000)));
  const candidates = [...frequency].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, CANDIDATE_LIMIT).map(([skill, count]) => ({ skill, count, hours: skillHours(skill) }));
  const positions = new Map(candidates.map((candidate, i) => [candidate.skill, i]));
  const eligible = gaps.filter(gap => gap.missing.every(skill => positions.has(skill)))
    .map(gap => ({ job: gap.job, mask: gap.missing.reduce((mask, skill) => mask | (1 << positions.get(skill)), 0) }));
  const size = 2 ** candidates.length;
  const coverage = new Uint32Array(size);
  const usedHours = new Float64Array(size);
  const sourceCounts = new Map();
  let unknownSource = 0;
  for (const gap of gaps) {
    const source = typeof gap.job.source === 'string' ? gap.job.source.trim() : '';
    if (!source) unknownSource++;
    else sourceCounts.set(source, (sourceCounts.get(source) || 0) + 1);
  }
  const assessable = sourceCounts.size >= 2 && unknownSource === 0;
  const goal = options.goal === 'resilient' && assessable ? 'resilient' : 'coverage';
  const sourceCoverage = goal === 'resilient' ? new Map() : null;
  for (const gap of eligible) coverage[gap.mask]++;
  if (sourceCoverage) for (const gap of eligible) {
    const source = gap.job.source.trim();
    if (!sourceCoverage.has(source)) sourceCoverage.set(source, new Uint32Array(size));
    sourceCoverage.get(source)[gap.mask]++;
  }
  // Subset sums give the number of postings covered by each skill combination.
  sumSubsets(coverage);
  if (sourceCoverage) for (const countsByMask of sourceCoverage.values()) sumSubsets(countsByMask);
  for (let mask = 1; mask < size; mask++) {
    const bit = mask & -mask;
    usedHours[mask] = usedHours[mask ^ bit] + hourUnits(candidates[31 - Math.clz32(bit)].hours);
  }
  const gapHours = gaps.map(gap => ({ ...gap, inPool: gap.missing.every(s => positions.has(s)),
    units: gap.missing.reduce((sum, skill) => sum + hourUnits(skillHours(skill)), 0) }));
  return { basis, counts, apply, candidates, positions, eligible, coverage, usedHours, gapHours, skillHours,
    totalMissingSkills: frequency.size, sourceCounts, unknownSource, assessable, goal, sourceCoverage };
}

function planScore(prepared, mask, hours) {
  const count = prepared.coverage[mask];
  let floor = count;
  if (prepared.sourceCoverage) {
    let largest = 0;
    for (const byMask of prepared.sourceCoverage.values()) largest = Math.max(largest, byMask[mask]);
    floor = count - largest;
  }
  return { mask, hours, count, floor };
}

function betterPlan(a, b, goal) {
  if (!b) return true;
  if (goal === 'resilient' && a.floor !== b.floor) return a.floor > b.floor;
  if (a.count !== b.count) return a.count > b.count;
  if (a.hours !== b.hours) return a.hours < b.hours;
  return a.mask < b.mask;
}

function solveDecision(prepared, budget, override = null) {
  const { basis, counts, apply, candidates, positions, eligible, coverage, usedHours, gapHours, totalMissingSkills } = prepared;
  const hours = unitHours(hourUnits(bounded(budget === '' ? 0 : budget, 40, 0, 1000)));
  const budgetUnits = hourUnits(hours);
  let best = { mask: 0, hours: 0, count: 0, floor: 0 }, maxPoolCount = 0;
  for (let mask = 1; mask < coverage.length; mask++) {
    const used = usedHours[mask];
    if (used > budgetUnits) continue;
    const count = coverage[mask];
    maxPoolCount = Math.max(maxPoolCount, count);
    // Masks are visited in ascending order, so equal count and hours cannot win.
    if (prepared.goal === 'coverage' && (count < best.count || count === best.count && used >= best.hours)) continue;
    const plan = planScore(prepared, mask, used);
    if (betterPlan(plan, best, prepared.goal)) best = plan;
  }
  const standard = candidates.filter((_, i) => best.mask & (1 << i));
  const allSkills = new Set(gapHours.flatMap(gap => gap.missing));
  const requested = Array.isArray(override) ? [...new Set(override)] : null;
  const requestedUnits = requested?.reduce((sum, skill) => sum + hourUnits(prepared.skillHours(skill)), 0);
  const useOverride = requested && requested.every(skill => allSkills.has(skill)) && requestedUnits <= budgetUnits;
  const selected = useOverride ? requested.map(skill => ({ skill, hours: prepared.skillHours(skill),
    count: gapHours.filter(gap => gap.missing.includes(skill)).length })) : standard;
  const selectedUnits = useOverride ? requestedUnits : best.hours;
  const chosen = new Set(selected.map(c => c.skill));
  const newly = gapHours.filter(gap => gap.missing.every(skill => chosen.has(skill))).map(gap => gap.job);
  const contributions = selected.map(candidate => {
    return { skill: candidate.skill, postingsLost: gapHours.filter(gap =>
      gap.missing.includes(candidate.skill) && gap.missing.every(skill => chosen.has(skill))).length };
  });
  const affordable = gapHours.filter(gap => gap.units <= budgetUnits);
  const omittedAffordable = affordable.filter(gap => !gap.inPool).length;
  // Any plan covers at most the best in-pool count plus all affordable
  // postings that require an omitted skill. This is a coverage bound.
  const upperBound = Math.min(affordable.length, maxPoolCount + omittedAffordable);
  const optimality = { candidateLimit: CANDIDATE_LIMIT, totalMissingSkills, omittedAffordable,
    upperBound, lowerBound: newly.length, coverageProven: upperBound === newly.length };
  // Keep the chosen skills fixed. Every additional posting requires its entire
  // remaining gap, so the cheapest nonempty gap is an exact next step.
  const bySource = new Map([...prepared.sourceCounts].map(([source, gaps]) => [source, { source, gaps, covered: 0 }]));
  for (const job of newly) {
    const source = typeof job.source === 'string' ? job.source.trim() : '';
    if (bySource.has(source)) bySource.get(source).covered++;
  }
  const sourceRows = [...bySource.values()].sort((a, b) => b.covered - a.covered || a.source.localeCompare(b.source));
  const largestSourceLoss = prepared.assessable ? sourceRows[0].covered : null;
  const sourceSensitivity = { assessable: prepared.assessable, unknownSource: prepared.unknownSource, sources: sourceRows,
    largestSourceLoss, remainingWithoutLargest: prepared.assessable ? newly.length - largestSourceLoss : null,
    goal: prepared.goal };
  const frequency = new Map();
  for (const gap of gapHours) for (const skill of gap.missing) {
    frequency.set(skill, (frequency.get(skill) || 0) + 1);
  }
  const plannedIds = new Set(newly.map(job => job.id));
  const compareStrategy = order => {
    const ranked = [...frequency].sort(([a, fa], [b, fb]) => order === 'cheapest'
      ? hourUnits(prepared.skillHours(a)) - hourUnits(prepared.skillHours(b)) || fb - fa || a.localeCompare(b)
      : fb - fa || a.localeCompare(b));
    const skills = [];
    let units = 0;
    for (const [skill] of ranked) {
      const cost = hourUnits(prepared.skillHours(skill));
      if (units + cost <= budgetUnits) { skills.push(skill); units += cost; }
    }
    const set = new Set(skills);
    const covered = gapHours.filter(gap => gap.missing.every(skill => set.has(skill))).map(gap => gap.job);
    const coveredIds = new Set(covered.map(job => job.id));
    const sourceCounts = new Map([...prepared.sourceCounts.keys()].map(source => [source, 0]));
    for (const job of covered) {
      const source = typeof job.source === 'string' ? job.source.trim() : '';
      if (sourceCounts.has(source)) sourceCounts.set(source, sourceCounts.get(source) + 1);
    }
    return { skills, hours: unitHours(units), covered: covered.length,
      remainingWithoutLargest: prepared.assessable ? covered.length - Math.max(...sourceCounts.values()) : null,
      plannerOnly: newly.filter(job => !coveredIds.has(job.id)),
      baselineOnly: covered.filter(job => !plannedIds.has(job.id)) };
  };
  const strategyComparisons = {
    frequency: compareStrategy('frequency'), cheapest: compareStrategy('cheapest')
  };
  let nextStep = null;
  for (const gap of gapHours) {
    const skills = gap.missing.filter(s => !chosen.has(s));
    if (!skills.length) continue;
    const costUnits = skills.reduce((sum, s) => sum + hourUnits(prepared.skillHours(s)), 0);
    const cost = unitHours(costUnits);
    if (!nextStep || costUnits < hourUnits(nextStep.cost)) {
      const extra = Math.max(0, selectedUnits + costUnits - budgetUnits);
      nextStep = { job: gap.job, skills, cost, extra: unitHours(extra),
        exceedsBudgetLimit: selectedUnits + costUnits > hourUnits(1000),
        outsidePool: skills.some(skill => !positions.has(skill)) };
    }
  }
  if (nextStep && prepared.assessable) {
    const extended = new Set([...chosen, ...nextStep.skills]);
    const counts = new Map([...prepared.sourceCounts.keys()].map(source => [source, 0]));
    let covered = 0;
    for (const gap of gapHours) {
      if (!gap.missing.every(skill => extended.has(skill))) continue;
      covered++;
      const source = gap.job.source.trim();
      counts.set(source, counts.get(source) + 1);
    }
    const remaining = covered - Math.max(...counts.values());
    nextStep.impact = { additional: covered - newly.length, remainingWithoutLargest: remaining,
      resilienceChange: remaining - sourceSensitivity.remainingWithoutLargest };
  }
  const visibleCandidates = useOverride ? [...candidates, ...selected.filter(c => !positions.has(c.skill))] : candidates;
  return { basis, counts, apply, newly, candidates: visibleCandidates, missingSkills: [...allSkills], nextStep, selected: [...chosen],
    hours: unitHours(selectedUnits), budget: hours, contributions, optimality, strategyComparisons, sourceSensitivity,
    customPlan: !!useOverride };
}

export function buildDecision(jobs, profile, options = {}) {
  return solveDecision(prepareDecision(jobs, profile, options), options.budget ?? 40, options.selectedSkills);
}

// Compare the active nominal plan with a plan optimized under simultaneous
// upper estimates. Upper estimates are assumptions supplied by the user.
export function analyzeEstimateBounds(jobs, profile, options = {}, upperOverrides = options.upperCosts || {}) {
  const nominal = buildDecision(jobs, profile, options);
  const settings = decisionSettings(options);
  const bounds = Object.fromEntries(nominal.missingSkills.map(skill => {
    const lower = settings.costs[skill] ?? 20;
    const fallback = Math.max(lower, Math.min(1000, Math.round(lower * 1.25 * 100) / 100));
    const upper = bounded(upperOverrides[skill] ?? fallback, fallback, lower, 1000);
    return [skill, { lower, upper }];
  }));
  const upperCosts = Object.fromEntries(Object.entries(bounds).map(([skill, range]) => [skill, range.upper]));
  const cautious = buildDecision(jobs, profile, { ...options, costs: upperCosts, selectedSkills: undefined });
  const upperUnits = nominal.selected.reduce((sum, skill) => sum + hourUnits(bounds[skill].upper), 0);
  const nominalIds = new Set(nominal.newly.map(job => job.id));
  const cautiousIds = new Set(cautious.newly.map(job => job.id));
  return { bounds, nominal, cautious, activeUpperHours: unitHours(upperUnits),
    activeWithinBudget: upperUnits <= hourUnits(nominal.budget),
    gained: cautious.newly.filter(job => !nominalIds.has(job.id)),
    lost: nominal.newly.filter(job => !cautiousIds.has(job.id)) };
}

// Search unions of posting gaps across all skills. Every minimum-cost useful
// plan is such a union. Limits keep this optional search bounded in the browser.
export function refineDecision(jobs, profile, options = {}, limits = {}) {
  const prepared = prepareDecision(jobs, profile, options);
  const seed = solveDecision(prepared, options.budget ?? 40);
  const budget = hourUnits(seed.budget);
  const names = [...new Set(prepared.gapHours.flatMap(g => g.missing))].sort();
  const bits = new Map(names.map((name, i) => [name, 1n << BigInt(i)]));
  const prices = new Map(names.map(name => [bits.get(name), hourUnits(prepared.skillHours(name))]));
  const maskFor = skills => skills.reduce((mask, name) => mask | (bits.get(name) || 0n), 0n);
  const groupsByMask = new Map();
  for (const gap of prepared.gapHours) {
    const mask = maskFor(gap.missing);
    if (!groupsByMask.has(mask)) groupsByMask.set(mask, []);
    groupsByMask.get(mask).push(gap.job);
  }
  const groups = [...groupsByMask].map(([mask, rows]) => ({ mask, rows }));
  const costOf = mask => {
    let cost = 0;
    while (mask) { const bit = mask & -mask; cost += prices.get(bit); mask ^= bit; }
    return cost;
  };
  const score = (mask, hours) => {
    let count = 0;
    const sources = new Map();
    for (const group of groups) if ((group.mask & mask) === group.mask) {
      count += group.rows.length;
      if (prepared.goal === 'resilient') for (const job of group.rows) {
        const source = job.source.trim();
        sources.set(source, (sources.get(source) || 0) + 1);
      }
    }
    return { mask, hours, count, floor: count - Math.max(0, ...sources.values()) };
  };
  let best = score(maskFor(seed.selected), hourUnits(seed.hours));
  const maxNodes = Math.max(1, Math.min(2000, Math.floor(limits.nodes ?? 300)));
  const branches = Math.max(1, Math.min(32, Math.floor(limits.branches ?? 12)));
  const stack = [{ mask: 0n, hours: 0 }], seen = new Set([0n]);
  let visited = 0, truncated = false;
  while (stack.length && visited < maxNodes) {
    const state = stack.pop();
    visited++;
    const plan = score(state.mask, state.hours);
    if (betterPlan(plan, best, prepared.goal)) best = plan;
    const children = [];
    for (const group of groups) {
      const missing = group.mask & ~state.mask;
      if (!missing) continue;
      const extra = costOf(missing);
      if (state.hours + extra > budget) continue;
      const mask = state.mask | group.mask;
      if (seen.has(mask)) continue;
      children.push({ mask, hours: state.hours + extra, priority: group.rows.length / extra });
    }
    children.sort((a, b) => b.priority - a.priority || a.hours - b.hours ||
      (a.mask < b.mask ? -1 : a.mask > b.mask ? 1 : 0));
    if (children.length > branches) truncated = true;
    for (const child of children.slice(0, branches).reverse()) {
      if (seen.has(child.mask)) continue;
      seen.add(child.mask);
      stack.push(child);
    }
  }
  const complete = !truncated && stack.length === 0;
  const selected = names.filter(name => (best.mask & bits.get(name)) !== 0n);
  const newly = prepared.gapHours.filter(g => (maskFor(g.missing) & best.mask) === maskFor(g.missing)).map(g => g.job);
  return { selected, newly, hours: unitHours(best.hours), remainingWithoutLargest: prepared.assessable && prepared.goal === 'resilient' ? best.floor : null,
    baselineCount: seed.newly.length, baselineHours: seed.hours, baselineSelected: seed.selected,
    baselineRemainingWithoutLargest: seed.sourceSensitivity.remainingWithoutLargest, goal: prepared.goal,
    upperBound: complete && prepared.goal === 'coverage' ? best.count : seed.optimality.upperBound,
    complete, visited, truncated: truncated || stack.length > 0 };
}

// Vary one candidate's estimated hours on an integer grid. Each combination
// containing it has a maximum affordable estimate. Sweep those thresholds
// once to find the same winner the planner would choose at each grid point.
export function buildSkillHourStability(jobs, profile, options = {}, skill) {
  const prepared = prepareDecision(jobs, profile, options);
  const position = prepared.positions.get(skill);
  if (position === undefined) return null;
  const bit = 1 << position;
  const currentHours = prepared.skillHours(skill);
  const currentUnits = hourUnits(currentHours);
  const budget = unitHours(hourUnits(bounded(options.budget === '' ? 0 : options.budget ?? 40, 40, 0, 1000)));
  const budgetUnits = hourUnits(budget);
  const buckets = Array(1001).fill(null);
  let baseline = planScore(prepared, 0, 0), excluded = baseline;
  for (let mask = 1; mask < prepared.coverage.length; mask++) {
    const hours = prepared.usedHours[mask];
    const plan = planScore(prepared, mask, hours);
    if (hours <= budgetUnits && betterPlan(plan, baseline, prepared.goal)) baseline = plan;
    if (!(mask & bit)) {
      if (hours <= budgetUnits && betterPlan(plan, excluded, prepared.goal)) excluded = plan;
      continue;
    }
    const baseHours = hours - currentUnits;
    const maxEstimate = Math.min(1000, Math.floor((budgetUnits - baseHours) / HOUR_UNITS));
    if (maxEstimate < 1) continue;
    const withoutEstimate = { ...plan, hours: baseHours };
    if (betterPlan(withoutEstimate, buckets[maxEstimate], prepared.goal)) buckets[maxEstimate] = withoutEstimate;
  }
  const masks = Array(1001).fill(0);
  let included = null;
  for (let estimate = 1000; estimate >= 1; estimate--) {
    if (buckets[estimate] && betterPlan(buckets[estimate], included, prepared.goal)) included = buckets[estimate];
    const adjusted = included && { ...included, hours: included.hours + hourUnits(estimate) };
    masks[estimate] = adjusted && betterPlan(adjusted, excluded, prepared.goal) ? adjusted.mask : excluded.mask;
  }
  const skillsFor = mask => prepared.candidates.filter((_, i) => mask & (1 << i)).map(c => c.skill);
  const baselineIds = new Set(prepared.eligible.filter(g => (g.mask & baseline.mask) === g.mask).map(g => g.job.id));
  const describe = mask => {
    const covered = prepared.eligible.filter(g => (g.mask & mask) === g.mask).map(g => g.job);
    const ids = new Set(covered.map(j => j.id));
    const gained = covered.filter(j => !baselineIds.has(j.id));
    const lost = prepared.eligible.filter(g => baselineIds.has(g.job.id) && !ids.has(g.job.id)).map(g => g.job);
    const score = planScore(prepared, mask, 0);
    return { skills: skillsFor(mask), covered: score.count, remaining: prepared.assessable ? score.count -
      Math.max(0, ...[...prepared.sourceCounts.keys()].map(source =>
        covered.filter(j => typeof j.source === 'string' && j.source.trim() === source).length)) : null,
      gained: gained.length, lost: lost.length, gainedExamples: gained.slice(0, 5), lostExamples: lost.slice(0, 5) };
  };
  const ranges = [];
  for (let estimate = 1; estimate <= 1000; estimate++) {
    const last = ranges.at(-1);
    if (last && last.mask === masks[estimate]) last.max = estimate;
    else ranges.push({ min: estimate, max: estimate, mask: masks[estimate] });
  }
  let nearest = null;
  for (const range of ranges) {
    if (range.mask === baseline.mask) continue;
    const estimate = Math.max(range.min, Math.min(range.max, Math.round(currentHours)));
    if (nearest === null || Math.abs(estimate - currentHours) < Math.abs(nearest - currentHours)) nearest = estimate;
  }
  return { skill, currentHours, budget, goal: prepared.goal, baseline: describe(baseline.mask), nearestChange: nearest,
    ranges: ranges.map(({ min, max, mask }) => ({ min, max, changed: mask !== baseline.mask, ...describe(mask) })) };
}

export function buildBudgetFrontier(jobs, profile, options = {}, budgets = []) {
  const prepared = prepareDecision(jobs, profile, options);
  const limits = [...new Set(budgets.map(b => bounded(b, 0, 0, 1000)))].sort((a, b) => a - b);
  let previous = new Map(), previousBudget = 0;
  return limits.map(budget => {
    const decision = solveDecision(prepared, budget);
    const current = new Map(decision.newly.map(job => [job.id, job]));
    const gainedJobs = [...current].filter(([id]) => !previous.has(id)).map(([, job]) => job);
    const lostJobs = [...previous].filter(([id]) => !current.has(id)).map(([, job]) => job);
    const row = { budget, decision, gained: gainedJobs.length, lost: lostJobs.length, gainedJobs, lostJobs,
      extraBudget: budget - previousBudget };
    previous = current;
    previousBudget = budget;
    return row;
  });
}
