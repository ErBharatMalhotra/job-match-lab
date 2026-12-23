import { readFile, writeFile } from 'node:fs/promises';
import { buildDecision } from '../src/lib/decision.js';
import { SKILLS, simulationSkills } from '../src/lib/matching.js';

// A selected in-sample illustration, chosen after inspecting prior results.
// It demonstrates the calculation, and makes no generalization claim.
const fixture = JSON.parse(await readFile('evidence/benchmarks/source-transfer-fixture.json', 'utf8'));
const profile = { field: 'Technology', country: 'Australia', skills: ['JavaScript', 'React', 'Git'] };
const costs = Object.fromEntries(SKILLS.map((skill, i) => [skill, [15, 20, 30][i % 3]]));
const options = { now: Date.parse(fixture.snapshotAt), field: profile.field, basis: 'mentions', budget: 40, costs };
const plans = Object.fromEntries(['coverage', 'resilient'].map(goal => {
  const result = buildDecision(fixture.jobs, profile, { ...options, goal });
  return [goal, { selected: result.selected, hours: result.hours, additional: result.newly.length,
    remainingWithoutLargest: result.sourceSensitivity.remainingWithoutLargest,
    providers: result.sourceSensitivity.sources,
    examples: [...result.newly].sort((a, b) => String(a.id).localeCompare(String(b.id))).slice(0, 3).map(job => ({
      id: job.id, title: job.title, source: job.source, url: job.url,
      hypotheticalGaps: simulationSkills(job, 'mentions').filter(skill => !profile.skills.includes(skill))
    })) }];
}));
const report = { snapshotAt: fixture.snapshotAt, profile, basis: options.basis, budget: options.budget,
  costs, plans, limitation: 'Selected after inspection as an in-sample illustration. Mentions can be optional. Provider labels may share listings. This is not a competitor benchmark or a hiring forecast.' };
const content = JSON.stringify(report, null, 2) + '\n';
const path = 'evidence/benchmarks/planner-tradeoff.json';
if (process.argv.includes('--check')) {
  if ((await readFile(path, 'utf8')).replace(/\r\n/g, '\n') !== content) throw new Error('Tradeoff report is out of date');
} else await writeFile(path, content);
console.log(JSON.stringify(Object.fromEntries(Object.entries(plans).map(([k, v]) => [k, {
  hours: v.hours, additional: v.additional, remainingWithoutLargest: v.remainingWithoutLargest
}]))));
