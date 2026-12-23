import { readFile, writeFile } from 'node:fs/promises';
import { buildDecision } from '../src/lib/decision.js';
import { jobField } from '../src/lib/fields.js';
import { SKILLS } from '../src/lib/matching.js';
import { greedyBaseline, coveredIds, validationGaps } from '../src/lib/validation-baselines.js';
import { assertDisjoint } from './lib/validation-provenance.mjs';

const train = JSON.parse(await readFile('evidence/benchmarks/source-transfer-fixture.json', 'utf8'));
const qualityPass = process.argv.includes('--fresh-quality');
const fresh = JSON.parse(await readFile(qualityPass ? 'evidence/benchmarks/fresh-quality-fixture.json' :
  'evidence/benchmarks/broad-validation-fixture.json', 'utf8'));
const ids = new Set(train.jobs.map(job => String(job.id)));
if (fresh.jobs.some(job => ids.has(job.id))) throw new Error('Training and test IDs overlap');
assertDisjoint(fresh.jobs, fresh.exclusions);
const profiles = [
  ['Technology', ['JavaScript', 'React', 'Git']],
  ['Design & Creative', ['Figma', 'Graphic design']],
  ['Finance & Accounting', ['Excel', 'Accounting']],
  ['Customer Support', ['Customer support', 'Customer service']],
  ['Marketing & Content', ['SEO', 'Copywriting']],
  ['Sales & Business Development', ['Sales', 'CRM']],
  ['Operations & Administration', ['Administration', 'Data entry']],
  ['Education', ['Teaching', 'Curriculum development']],
  ['Healthcare', ['Patient care', 'Nursing']],
  ['People & HR', ['Recruiting', 'HR management']]
];
const countries = ['India', 'United States', 'United Kingdom', 'Canada', 'Germany', 'Australia'];
const schedules = {
  uniform: Object.fromEntries(SKILLS.map(skill => [skill, 20])),
  varied: Object.fromEntries(SKILLS.map((skill, i) => [skill, [15, 20, 30][i % 3]]))
};
const results = [], distinct = new Set(), sources = {}, fields = {};
for (const job of fresh.jobs) {
  sources[job.source] = (sources[job.source] || 0) + 1;
  fields[jobField(job)] = (fields[jobField(job)] || 0) + 1;
}
for (const [field, skills] of profiles) for (const country of countries) {
  const profile = { field, skills, country };
  for (const basis of ['required', 'mentions']) {
    const training = validationGaps(train.jobs, profile, basis, Date.parse(train.snapshotAt));
    const heldout = validationGaps(fresh.jobs, profile, basis, Date.parse(fresh.collectedAt));
    for (const [costModel, costs] of Object.entries(schedules)) for (const budget of [20, 40, 80]) {
      const scope = { field, country, basis, costModel, budget, trainingGaps: training.length, heldoutGaps: heldout.length };
      if (!training.length || !heldout.length) { results.push({ ...scope, status: 'insufficient data' }); continue; }
      for (const row of heldout) distinct.add(row.id);
      const plan = buildDecision(train.jobs, profile, { now: Date.parse(train.snapshotAt), field, basis, budget, costs });
      const frequency = greedyBaseline(training.map(row => row.missing), costs, budget, 'frequency');
      const cheapest = greedyBaseline(training.map(row => row.missing), costs, budget, 'cheapest');
      const plannerIds = coveredIds(heldout, plan.selected);
      const frequencyIds = coveredIds(heldout, frequency);
      const cheapestIds = coveredIds(heldout, cheapest);
      results.push({ ...scope, status: 'evaluated', plannerSkills: plan.selected,
        frequencySkills: frequency, cheapestSkills: cheapest, heldoutIds: heldout.map(row => row.id),
        plannerIds, frequencyIds, cheapestIds });
    }
  }
}
const evaluated = results.filter(r => r.status === 'evaluated');
const compare = key => ({
  better: evaluated.filter(r => r.plannerIds.length > r[key].length).length,
  tied: evaluated.filter(r => r.plannerIds.length === r[key].length).length,
  worse: evaluated.filter(r => r.plannerIds.length < r[key].length).length
});
const summary = { scenarios: results.length, evaluated: evaluated.length,
  insufficient: results.length - evaluated.length, distinctHeldoutPostings: distinct.size,
  versusFrequency: compare('frequencyIds'), versusCheapest: compare('cheapestIds') };
const sourceById = new Map(fresh.jobs.map(job => [job.id, job.source]));
const sourceBreakdown = Object.fromEntries(Object.keys(sources).map(source => {
  const rows = evaluated.filter(r => r.heldoutIds.some(id => sourceById.get(id) === source));
  const count = ids => ids.filter(id => sourceById.get(id) === source).length;
  const compareSource = key => ({
    better: rows.filter(r => count(r.plannerIds) > count(r[key])).length,
    tied: rows.filter(r => count(r.plannerIds) === count(r[key])).length,
    worse: rows.filter(r => count(r.plannerIds) < count(r[key])).length
  });
  return [source, { evaluated: rows.length,
    distinctPostings: [...distinct].filter(id => sourceById.get(id) === source).length,
    versusFrequency: compareSource('frequencyIds'), versusCheapest: compareSource('cheapestIds') }];
}));
const report = { trainingSnapshotAt: train.snapshotAt, collectedAt: fresh.collectedAt,
  sources, fields, indexSnapshotSha256: fresh.indexSnapshotSha256,
  priorStudyAudit: fresh.priorStudyAudit, sourceBreakdown, summary,
  limitation: 'Overlapping synthetic scenarios on heuristic cues and illustrative costs. Counts do not measure user outcomes. Geography is text evidence only.',
  results };
const content = JSON.stringify(report, null, 2) + '\n';
const path = qualityPass ? 'evidence/benchmarks/fresh-quality.json' : 'evidence/benchmarks/broad-validation.json';
if (process.argv.includes('--check')) {
  if ((await readFile(path, 'utf8')).replace(/\r\n/g, '\n') !== content) throw new Error('Broad validation report is out of date');
} else await writeFile(path, content);
console.log(JSON.stringify(summary));
