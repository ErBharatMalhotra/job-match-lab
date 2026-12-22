import { readFile, writeFile } from 'node:fs/promises';
import { buildDecision } from '../src/lib/decision.js';
import { groupListings } from '../src/lib/listings.js';
import { jobField } from '../src/lib/fields.js';
import { postingFreshness } from '../src/lib/freshness.js';
import { locationStatus, simulationSkills } from '../src/lib/matching.js';

const snapshot = JSON.parse(await readFile('src/data/jobs.json', 'utf8'));
const now = Date.parse(snapshot.generatedAt);
const jobs = groupListings(snapshot.jobs, now);
const profiles = [
  { country: 'India', field: 'Technology', skills: ['JavaScript', 'React', 'Git'] },
  { country: 'United States', field: 'Design & Creative', skills: ['Figma'] },
  { country: 'United Kingdom', field: 'Finance & Accounting', skills: ['Excel', 'Accounting'] },
  { country: 'Canada', field: 'Customer Support', skills: ['Customer support'] },
  { country: 'India', field: 'Education', skills: ['Teaching'] }
];
const results = [];
for (const profile of profiles) for (const basis of ['required', 'mentions']) {
  const rows = jobs.filter(j => postingFreshness(j, now) === 'recent' &&
    jobField(j) === profile.field && locationStatus(j.location, profile.country) === 'supported')
    .map(j => simulationSkills(j, basis)).filter(s => s.length)
    .map(s => [...new Set(s)].filter(skill => !profile.skills.includes(skill))).filter(s => s.length);
  const frequency = new Map();
  for (const row of rows) for (const skill of row) frequency.set(skill, (frequency.get(skill) || 0) + 1);
  const ranked = [...frequency].sort((a,b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([s]) => s);
  for (const budget of [10, 40, 80]) {
    const plan = buildDecision(jobs, profile, { now, field: profile.field, basis, budget });
    const greedy = ranked.slice(0, Math.floor(budget / 20));
    const covered = skills => rows.filter(row => row.every(s => skills.includes(s))).length;
    results.push({ country: profile.country, field: profile.field, basis, budget,
      comparableGaps: rows.length, frequencyBaseline: covered(greedy),
      planner: covered(plan.selected), upperBound: plan.optimality.upperBound });
  }
}
const report = { snapshotAt: snapshot.generatedAt, method: 'Synthetic profiles, fixed 20 hours per skill. Frequency baseline selects the most frequent missing skills within budget. Counts use detected cues.',
  limitation: 'No human participants. Coverage does not establish eligibility or hiring outcomes.', results };
await writeFile('evidence/benchmarks/usefulness-comparison.json', JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ scenarios: results.length,
  better: results.filter(r => r.planner > r.frequencyBaseline).length,
  equal: results.filter(r => r.planner === r.frequencyBaseline).length,
  worse: results.filter(r => r.planner < r.frequencyBaseline).length }));
