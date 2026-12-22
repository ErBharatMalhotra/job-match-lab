import { readFile, writeFile } from 'node:fs/promises';
import { buildBudgetFrontier } from '../src/lib/decision.js';
import { jobField } from '../src/lib/fields.js';
import { SKILLS } from '../src/lib/matching.js';
import { greedyBaseline, coveredIds, validationGaps } from '../src/lib/validation-baselines.js';
import { assertDisjoint } from './lib/validation-provenance.mjs';

const read = async p => JSON.parse(await readFile(p, 'utf8'));
const train = await read('evidence/benchmarks/source-transfer-fixture.json');
const fresh = await read('evidence/benchmarks/resilience-holdout-fixture.json');
assertDisjoint(fresh.jobs, fresh.exclusions);
const profiles = [
  ['Technology', ['JavaScript', 'React', 'Git']], ['Design & Creative', ['Figma', 'Graphic design']],
  ['Finance & Accounting', ['Excel', 'Accounting']], ['Customer Support', ['Customer support', 'Customer service']],
  ['Marketing & Content', ['SEO', 'Copywriting']], ['Sales & Business Development', ['Sales', 'CRM']],
  ['Operations & Administration', ['Administration', 'Data entry']], ['Education', ['Teaching', 'Curriculum development']],
  ['Healthcare', ['Patient care', 'Nursing']], ['People & HR', ['Recruiting', 'HR management']]
];
const schedules = { uniform: Object.fromEntries(SKILLS.map(s => [s, 20])),
  varied: Object.fromEntries(SKILLS.map((s, i) => [s, [15, 20, 30][i % 3]])) };
const sourceById = new Map(fresh.jobs.map(j => [j.id, j.source]));
const results = [], distinct = new Set();
const sourceCounts = {}, fields = {};
for (const job of fresh.jobs) {
  sourceCounts[job.source] = (sourceCounts[job.source] || 0) + 1;
  fields[jobField(job)] = (fields[jobField(job)] || 0) + 1;
}
for (const [field, skills] of profiles) for (const country of ['India', 'United States', 'United Kingdom', 'Canada', 'Germany', 'Australia']) {
  const profile = { field, skills, country };
  for (const basis of ['required', 'mentions']) {
    const training = validationGaps(train.jobs, profile, basis, Date.parse(train.snapshotAt));
    const heldout = validationGaps(fresh.jobs, profile, basis, Date.parse(fresh.collectedAt));
    const providerCount = new Set(heldout.map(row => sourceById.get(row.id)).filter(Boolean)).size;
    for (const [costModel, costs] of Object.entries(schedules)) {
      const budgets = [20, 40, 80];
      const options = { now: Date.parse(train.snapshotAt), field, basis, costs };
      const plans = training.length && heldout.length ? {
        coverage: buildBudgetFrontier(train.jobs, profile, { ...options, goal: 'coverage' }, budgets),
        resilient: buildBudgetFrontier(train.jobs, profile, { ...options, goal: 'resilient' }, budgets)
      } : null;
      for (const [i, budget] of budgets.entries()) {
        const scope = { field, country, basis, costModel, budget, trainingGaps: training.length, heldoutGaps: heldout.length, providerCount };
        if (!plans) { results.push({ ...scope, status: 'insufficient data' }); continue; }
        heldout.forEach(row => distinct.add(row.id));
        const selected = { coverage: plans.coverage[i].decision.selected, resilient: plans.resilient[i].decision.selected,
          frequency: greedyBaseline(training.map(r => r.missing), costs, budget, 'frequency'),
          cheapest: greedyBaseline(training.map(r => r.missing), costs, budget, 'cheapest') };
        const scores = Object.fromEntries(Object.entries(selected).map(([name, skills]) => {
          const ids = coveredIds(heldout, skills), counts = new Map();
          for (const id of ids) counts.set(sourceById.get(id), (counts.get(sourceById.get(id)) || 0) + 1);
          return [name, { total: ids.length, remaining: providerCount >= 2 ? ids.length - Math.max(0, ...counts.values()) : null }];
        }));
        results.push({ ...scope, status: 'evaluated', effectiveGoal: plans.resilient[i].decision.sourceSensitivity.goal, selected, scores });
      }
    }
  }
}
const evaluated = results.filter(r => r.status === 'evaluated');
const compare = (key, metric) => {
  const rows = evaluated.filter(r => r.scores.resilient[metric] !== null);
  return { evaluated: rows.length,
    better: rows.filter(r => r.scores.resilient[metric] > r.scores[key][metric]).length,
    tied: rows.filter(r => r.scores.resilient[metric] === r.scores[key][metric]).length,
    worse: rows.filter(r => r.scores.resilient[metric] < r.scores[key][metric]).length };
};
const summary = { scenarios: results.length, evaluated: evaluated.length, insufficient: results.length - evaluated.length,
  distinctHeldoutPostings: distinct.size, trainingFallbacks: evaluated.filter(r => r.effectiveGoal !== 'resilient').length,
  comparisons: Object.fromEntries(['coverage', 'frequency', 'cheapest'].map(key => [key, {
    total: compare(key, 'total'), remaining: compare(key, 'remaining') }])) };
const report = { trainingSnapshotAt: train.snapshotAt, collectedAt: fresh.collectedAt, sourceCounts, fields,
  requests: fresh.requests, collection: fresh.sources, additionalExcludedAtFreeze: fresh.additionalExcludedAtFreeze,
  method: 'Fixed synthetic profiles and costs. Train on frozen index; score complete detected gaps on new disjoint postings. Remaining removes the largest primary provider separately for each plan.',
  limitation: 'Overlapping scenarios are correlated. Provider labels do not establish independent supply. Title-only and description cues differ. No user or hiring outcomes measured.',
  summary, results };
const content = JSON.stringify(report) + '\n', path = 'evidence/benchmarks/resilience-holdout.json';
if (process.argv.includes('--check')) {
  if ((await readFile(path, 'utf8')).replace(/\r\n/g, '\n') !== content) throw new Error('Resilience report is out of date');
} else await writeFile(path, content);
console.log(JSON.stringify({ sourceCounts, summary }));
