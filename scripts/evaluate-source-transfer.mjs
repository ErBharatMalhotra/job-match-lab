import { readFile, writeFile } from 'node:fs/promises';
import { buildDecision } from '../src/lib/decision.js';
import { jobField } from '../src/lib/fields.js';
import { locationStatus, simulationSkills, SKILLS } from '../src/lib/matching.js';

// Freeze the split against the indexed snapshot, so CI can reproduce the report.
const snapshot = JSON.parse(await readFile('evidence/benchmarks/source-transfer-fixture.json', 'utf8'));
const now = Date.parse(snapshot.snapshotAt);
const jobs = snapshot.jobs;
const sourceCounts = new Map();
for (const job of jobs) sourceCounts.set(job.source, (sourceCounts.get(job.source) || 0) + 1);
const sources = [...sourceCounts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  .slice(0, 3).map(([source]) => source);
const profiles = [
  { country: 'India', field: 'Technology', skills: ['JavaScript', 'React', 'Git'] },
  { country: 'United States', field: 'Design & Creative', skills: ['Figma'] },
  { country: 'United Kingdom', field: 'Finance & Accounting', skills: ['Excel', 'Accounting'] },
  { country: 'Canada', field: 'Customer Support', skills: ['Customer support'] },
  { country: 'India', field: 'Education', skills: ['Teaching'] }
];
// Illustrative costs exercise unequal budgets. They are not measured learning times.
const costs = Object.fromEntries(SKILLS.map((skill, i) => [skill, [15, 20, 30][i % 3]]));
function gapsFor(rows, profile, basis) {
  return rows.filter(job => jobField(job) === profile.field &&
    locationStatus(job.location, profile.country) === 'supported')
    .map(job => simulationSkills(job, basis).filter(skill => !profile.skills.includes(skill)))
    .filter(skills => skills.length);
}
function frequencyPlan(rows, budget) {
  const counts = new Map();
  for (const row of rows) for (const skill of row) counts.set(skill, (counts.get(skill) || 0) + 1);
  const ranking = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const selected = [];
  let used = 0;
  for (const [skill] of ranking) {
    if (used + costs[skill] > budget) continue;
    selected.push(skill);
    used += costs[skill];
  }
  return selected;
}
const results = [];
for (const source of sources) {
  const training = jobs.filter(job => job.source !== source);
  const heldout = jobs.filter(job => job.source === source);
  for (const profile of profiles) for (const basis of ['required', 'mentions']) {
    const trainGaps = gapsFor(training, profile, basis);
    const testGaps = gapsFor(heldout, profile, basis);
    for (const budget of [40, 80]) {
      if (!trainGaps.length || !testGaps.length) {
        results.push({ source, country: profile.country, field: profile.field, basis, budget,
          trainingGaps: trainGaps.length, heldoutGaps: testGaps.length, status: 'insufficient data' });
        continue;
      }
      const plan = buildDecision(training, profile, { now, field: profile.field, basis, budget, costs });
      const baseline = frequencyPlan(trainGaps, budget);
      const selected = plan.selected;
      const covered = skills => testGaps.filter(row => row.every(skill => skills.includes(skill))).length;
      results.push({ source, country: profile.country, field: profile.field, basis, budget,
        trainingGaps: trainGaps.length, heldoutGaps: testGaps.length, status: 'evaluated',
        plannerSkills: selected, baselineSkills: baseline,
        plannerCovered: covered(selected), baselineCovered: covered(baseline) });
    }
  }
}
const evaluated = results.filter(row => row.status === 'evaluated');
const summary = { evaluated: evaluated.length, insufficient: results.length - evaluated.length,
  better: evaluated.filter(r => r.plannerCovered > r.baselineCovered).length,
  tied: evaluated.filter(r => r.plannerCovered === r.baselineCovered).length,
  worse: evaluated.filter(r => r.plannerCovered < r.baselineCovered).length };
const report = { snapshotAt: snapshot.snapshotAt, sources, summary,
  method: 'Leave one primary source out. Plan on other sources, then count fully covered missing-skill sets on the held-out source. Compare with frequency-ranked skills under the same illustrative costs and budget.',
  limitation: 'Synthetic profiles and costs, heuristic skill cues and a single stored snapshot. Grouped listings can have alternate source links. Source splits are not independent users or hiring outcomes. Scenarios overlap.',
  results };
const content = JSON.stringify(report, null, 2) + '\n';
const path = 'evidence/benchmarks/source-transfer.json';
if (process.argv.includes('--check')) {
  if ((await readFile(path, 'utf8')).replace(/\r\n/g, '\n') !== content) throw new Error('Source transfer report is out of date');
} else await writeFile(path, content);
console.log(JSON.stringify(summary));
