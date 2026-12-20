import { readFile, writeFile } from 'node:fs/promises';
import { candidateSkills, compareLearningBudgets, locationStatus, simulationSkills } from '../src/lib/matching.js';
import { postingFreshness } from '../src/lib/freshness.js';

const snapshot = JSON.parse(await readFile(new URL('../src/data/jobs.json', import.meta.url), 'utf8'));
const asOf = Date.parse(snapshot.generatedAt);
if (!Number.isFinite(asOf)) throw new Error('Snapshot needs a valid generatedAt timestamp.');
const jobs = snapshot.jobs.filter(job => postingFreshness(job, asOf) === 'recent');
const profiles = [
  { label: 'Illustrative frontend', country: 'India', skills: ['JavaScript', 'TypeScript', 'React', 'Git'] },
  { label: 'Illustrative backend', country: 'United States', skills: ['Python', 'SQL', 'Docker'] },
  { label: 'Illustrative data', country: 'United Kingdom', skills: ['Python', 'SQL', 'Pandas'] }
];

// Exhaustive recursive oracle for the selected candidate pool. It evaluates
// coverage directly, independently of recommendSkills and its bit-mask search.
function optimum(jobs, profile, candidates, costs, budget, mode) {
  const requirements = jobs.filter(job => locationStatus(job.location, profile.country) === 'supported')
    .map(job => simulationSkills(job, mode)).filter(skills => skills.length);
  const covered = known => requirements.filter(skills => skills.every(skill => known.has(skill))).length;
  const baseline = covered(new Set(profile.skills));
  let best = { unlocked: 0, hours: 0 };
  function visit(index, selected, hours) {
    if (hours > budget) return;
    if (index === candidates.length) {
      const unlocked = covered(new Set([...profile.skills, ...selected])) - baseline;
      if (unlocked > best.unlocked || (unlocked === best.unlocked && hours < best.hours)) best = { unlocked, hours };
      return;
    }
    const skill = candidates[index];
    visit(index + 1, selected, hours);
    visit(index + 1, [...selected, skill], hours + costs[skill]);
  }
  visit(0, [], 0);
  return best;
}

const results = [];
for (const profile of profiles) {
  for (const mode of ['required', 'mentions']) {
    const candidates = candidateSkills(jobs, profile.skills, profile.country, 8, mode);
    const costs = Object.fromEntries(candidates.map((skill, index) => [skill, 10 + (index % 4) * 5]));
    const plans = compareLearningBudgets(jobs, profile.skills, profile.country, 40, costs, candidates, mode);
    for (const plan of plans) {
      const expected = optimum(jobs, profile, candidates, costs, plan.hoursAvailable, mode);
      const passed = plan.unlocked === expected.unlocked && plan.hours === expected.hours;
      results.push({ profile: profile.label, country: profile.country, mode, candidates, costs,
        ...plan, oracle: expected, passed });
    }
  }
}
const report = {
  snapshotGeneratedAt: snapshot.generatedAt,
  scope: 'Stored recent postings at snapshot time, illustrative profiles and assumed learning costs.',
  limitations: 'Coverage reflects detected cues and location support only. The oracle checks optimization over the selected candidates, not extraction accuracy, hiring probability or user outcomes.',
  passed: results.filter(result => result.passed).length,
  total: results.length,
  results
};
console.log(report.passed + '/' + report.total + ' plan comparisons match the independent oracle.');
if (!process.argv.includes('--check')) {
  await writeFile(new URL('../evidence/benchmarks/learning-plans.json', import.meta.url), JSON.stringify(report, null, 2) + '\n');
}
if (report.passed !== report.total) process.exitCode = 1;
