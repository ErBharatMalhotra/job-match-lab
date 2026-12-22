import { readFile, writeFile } from 'node:fs/promises';
import { buildDecision } from '../src/lib/decision.js';
import { jobField } from '../src/lib/fields.js';
import { locationStatus, simulationSkills, SKILLS } from '../src/lib/matching.js';

const train = JSON.parse(await readFile('evidence/benchmarks/source-transfer-fixture.json', 'utf8'));
const fresh = JSON.parse(await readFile('evidence/benchmarks/fresh-transfer-fixture.json', 'utf8'));
const ids = new Set(train.jobs.map(job => String(job.id).replace(/^himalayas:/, '')));
if (fresh.jobs.some(job => ids.has(job.id))) throw new Error('Training and test IDs overlap');
const profiles = [
  { field: 'Technology', skills: ['JavaScript', 'React', 'Git'] },
  { field: 'Design & Creative', skills: ['Figma'] },
  { field: 'Finance & Accounting', skills: ['Excel', 'Accounting'] },
  { field: 'Customer Support', skills: ['Customer support'] },
  { field: 'Marketing & Content', skills: ['Writing', 'SEO'] },
  { field: 'Education', skills: ['Teaching'] }
];
const costs = Object.fromEntries(SKILLS.map((skill, i) => [skill, [15, 20, 30][i % 3]]));
function gaps(rows, profile, basis) {
  return rows.filter(job => jobField(job) === profile.field &&
    locationStatus(job.location, profile.country) === 'supported')
    .map(job => simulationSkills(job, basis).filter(skill => !profile.skills.includes(skill)))
    .filter(row => row.length);
}
function frequencyPlan(rows, budget) {
  const counts = new Map();
  for (const row of rows) for (const skill of row) counts.set(skill, (counts.get(skill) || 0) + 1);
  const selected = [];
  let hours = 0;
  for (const [skill] of [...counts].sort((a,b) => b[1] - a[1] || a[0].localeCompare(b[0]))) {
    if (hours + costs[skill] <= budget) { selected.push(skill); hours += costs[skill]; }
  }
  return selected;
}
const results = [];
for (const base of profiles) for (const country of ['India', 'United States', 'United Kingdom', 'Canada']) {
  const profile = { ...base, country };
  for (const basis of ['required', 'mentions']) {
    const training = gaps(train.jobs, profile, basis), heldout = gaps(fresh.jobs, profile, basis);
    for (const budget of [40, 80]) {
      const scope = { country, field: base.field, basis, budget, trainingGaps: training.length, heldoutGaps: heldout.length };
      if (!training.length || !heldout.length) { results.push({ ...scope, status: 'insufficient data' }); continue; }
      const decision = buildDecision(train.jobs, profile, { now: Date.parse(train.snapshotAt), field: base.field, basis, budget, costs });
      const baseline = frequencyPlan(training, budget);
      const covered = skills => heldout.filter(row => row.every(skill => skills.includes(skill))).length;
      results.push({ ...scope, status: 'evaluated', plannerSkills: decision.selected, baselineSkills: baseline,
        plannerCovered: covered(decision.selected), baselineCovered: covered(baseline) });
    }
  }
}
const evaluated = results.filter(row => row.status === 'evaluated');
const summary = { evaluated: evaluated.length, insufficient: results.length - evaluated.length,
  better: evaluated.filter(r => r.plannerCovered > r.baselineCovered).length,
  tied: evaluated.filter(r => r.plannerCovered === r.baselineCovered).length,
  worse: evaluated.filter(r => r.plannerCovered < r.baselineCovered).length };
const report = { trainingSnapshotAt: train.snapshotAt, collectedAt: fresh.collectedAt, summary,
  method: 'Train on frozen indexed postings. Score complete detected skill gaps on a later, ID-disjoint Himalayas sample. Compare with frequency ranking under the same illustrative costs and budget.',
  limitation: 'Small query-selected sample, synthetic profiles and costs, heuristic cues, and overlapping scenarios. This does not measure hiring or user outcomes.',
  results };
const content = JSON.stringify(report, null, 2) + '\n';
const path = 'evidence/benchmarks/fresh-transfer.json';
if (process.argv.includes('--check')) {
  if ((await readFile(path, 'utf8')).replace(/\r\n/g, '\n') !== content) throw new Error('Fresh transfer report is out of date');
} else await writeFile(path, content);
console.log(JSON.stringify(summary));
