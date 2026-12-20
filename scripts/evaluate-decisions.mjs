import { readFile, writeFile } from 'node:fs/promises';
import { buildDecision } from '../src/lib/decision.js';
import { locationStatus, simulationSkills } from '../src/lib/matching.js';
import { jobField } from '../src/lib/fields.js';
import { groupListings } from '../src/lib/listings.js';
import { postingFreshness } from '../src/lib/freshness.js';

const snapshot = JSON.parse(await readFile('src/data/jobs.json', 'utf8'));
const now = Date.parse(snapshot.generatedAt);
if (!Number.isFinite(now)) throw new Error('Invalid snapshot timestamp');
const scenarios = [
  { name: 'Frontend learner', country: 'India', field: 'Technology', skills: ['JavaScript', 'React', 'Git'] },
  { name: 'Finance learner', country: 'United Kingdom', field: 'Finance & Accounting', skills: ['Excel', 'Accounting'] },
  { name: 'Design learner', country: 'United States', field: 'Design & Creative', skills: ['Figma', 'Graphic design'] },
  { name: 'Education learner', country: 'India', field: 'Education', skills: ['Teaching', 'Curriculum development'] },
  { name: 'Support learner', country: 'Canada', field: 'Customer Support', skills: ['Customer support', 'Zendesk'] }
];
const listings = groupListings(snapshot.jobs, now);
const results = scenarios.flatMap(profile => ['required', 'mentions'].map(basis => {
  const costs = Object.fromEntries([...new Set(snapshot.jobs.flatMap(job => job.skills || []))]
    .map((skill, i) => [skill, 5 + (i % 4) * 5]));
  const result = buildDecision(listings, profile, { field: profile.field, budget: 40, costs, basis, now });
  const known = new Set(profile.skills);
  const selected = new Set(result.selected);
  const all = [...result.apply, ...result.newly];
  const valid = result.hours <= 40 && new Set(all.map(job => job.id)).size === all.length &&
    all.every(job => locationStatus(job.location, profile.country) === 'supported' &&
      simulationSkills(job, basis).length > 0 &&
      simulationSkills(job, basis).every(skill => known.has(skill) || selected.has(skill)));
  // Independently enumerate candidate subsets and count coverage.
  let bestCount = 0, bestHours = 0;
  const pool = listings.filter(job => jobField(job) === profile.field && postingFreshness(job, now) === 'recent' &&
    locationStatus(job.location, profile.country) === 'supported')
    .map(job => simulationSkills(job, basis)).filter(skills => skills.length);
  const baseline = pool.filter(skills => skills.every(skill => known.has(skill))).length;
  for (let mask = 0; mask < 2 ** result.candidates.length; mask++) {
    const chosen = result.candidates.filter((_, i) => Math.floor(mask / 2 ** i) % 2);
    const hours = chosen.reduce((sum, item) => sum + item.hours, 0);
    if (hours > 40) continue;
    const skills = new Set([...known, ...chosen.map(item => item.skill)]);
    const count = pool.filter(required => required.every(skill => skills.has(skill))).length - baseline;
    if (count > bestCount || (count === bestCount && hours < bestHours)) { bestCount = count; bestHours = hours; }
  }
  const passed = valid && result.apply.length === baseline && result.newly.length === bestCount && result.hours === bestHours;
  return { profile: profile.name, country: profile.country, field: profile.field, basis, counts: result.counts,
    applyNow: result.apply.length, additional: result.newly.length, hours: result.hours,
    selected: result.selected, passed };
}));
const report = { snapshotAt: snapshot.generatedAt, method: 'Synthetic profiles and estimated costs on the stored snapshot. No human participants.',
  limitations: 'Detected skill cues and location text only. Counts do not establish eligibility or hiring outcomes. Optimization is limited to eight candidates.',
  results };
if (process.argv.includes('--write')) await writeFile('evidence/benchmarks/decision-plans.json', JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ scenarios: results.length, passed: results.filter(r => r.passed).length }, null, 2));
if (results.some(result => !result.passed)) process.exitCode = 1;
