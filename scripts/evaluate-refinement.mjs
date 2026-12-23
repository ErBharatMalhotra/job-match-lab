import { readFile, writeFile } from 'node:fs/promises';
import { refineDecision } from '../src/lib/decision.js';
import { coveredIds, validationGaps } from '../src/lib/validation-baselines.js';
import { SKILLS } from '../src/lib/matching.js';
import { assertDisjoint } from './lib/validation-provenance.mjs';

// Fixed illustrative scopes. The holdout was previously inspected in other
// studies, so these results are exploratory and cannot establish superiority.
const read = async path => JSON.parse(await readFile(path, 'utf8'));
const train = await read('evidence/benchmarks/source-transfer-fixture.json');
const fresh = process.argv.includes('--fresh');
const test = await read(fresh ? 'evidence/benchmarks/refinement-holdout-fixture.json' :
  'evidence/benchmarks/fresh-quality-fixture.json');
const trainIds = new Set(train.jobs.map(j => j.id));
if (test.jobs.some(j => trainIds.has(j.id))) throw new Error('Overlapping posting IDs');
assertDisjoint(test.jobs, test.exclusions);
const profiles = [
  ['Technology', 'India', ['JavaScript', 'React', 'Git']],
  ['Design & Creative', 'United States', ['Figma', 'Graphic design']],
  ['Finance & Accounting', 'United Kingdom', ['Excel', 'Accounting']],
  ['Customer Support', 'India', ['Customer support', 'Customer service']],
  ['Marketing & Content', 'United Kingdom', ['SEO', 'Copywriting']],
  ['Education', 'United States', ['Teaching', 'Curriculum development']]
];
const costs = Object.fromEntries(SKILLS.map((s, i) => [s, [15, 20, 30][i % 3]]));
const rows = [];
for (const [field, country, skills] of profiles) for (const basis of ['required', 'mentions']) for (const budget of [20, 40]) {
  const profile = { field, country, skills };
  const heldout = validationGaps(test.jobs, profile, basis, Date.parse(test.collectedAt));
  const result = refineDecision(train.jobs, profile, { field, basis, budget, costs, now: Date.parse(train.snapshotAt) });
  const baseline = coveredIds(heldout, result.baselineSelected).length;
  const refined = coveredIds(heldout, result.selected).length;
  rows.push({ field, country, basis, budget, heldoutGaps: heldout.length, baseline, refined,
    trainBaseline: result.baselineCount, trainRefined: result.newly.length,
    complete: result.complete, visited: result.visited });
}
const comparable = rows.filter(r => r.heldoutGaps > 0);
const report = { method: fresh ? 'Fixed illustrative scopes on a separately collected holdout. Overlapping scenarios; no human outcomes.' :
  'Fixed illustrative scopes on previously inspected holdout. Overlapping scenarios; no human outcomes.',
  scenarios: rows.length, comparable: comparable.length, insufficient: rows.length - comparable.length,
  better: comparable.filter(r => r.refined > r.baseline).length,
  tied: comparable.filter(r => r.refined === r.baseline).length,
  worse: comparable.filter(r => r.refined < r.baseline).length, rows };
const path = fresh ? 'evidence/benchmarks/refinement-holdout-results.json' : 'evidence/benchmarks/refinement-validation.json';
if (process.argv.includes('--check')) {
  if (JSON.stringify(await read(path)) !== JSON.stringify(report)) throw new Error('Refinement report differs');
} else await writeFile(path, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ ...report, rows: undefined }));
