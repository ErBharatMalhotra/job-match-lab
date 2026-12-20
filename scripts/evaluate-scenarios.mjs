import { readFile, writeFile } from 'node:fs/promises';
import { compareScenarios } from '../src/lib/scenarios.js';
import { groupListings } from '../src/lib/listings.js';
import { locationStatus, simulationSkills } from '../src/lib/matching.js';

const snapshot = JSON.parse(await readFile('src/data/jobs.json', 'utf8'));
const now = Date.parse(snapshot.generatedAt);
if (!Number.isFinite(now)) throw new Error('Invalid snapshot timestamp');
const jobs = groupListings(snapshot.jobs, now);
const profiles = [
  { country: 'India', field: 'Technology', skills: ['JavaScript', 'React', 'Git'] },
  { country: 'United Kingdom', field: 'Finance & Accounting', skills: ['Excel', 'Accounting'] },
  { country: 'United States', field: 'Design & Creative', skills: ['Figma', 'Graphic design'] },
  { country: 'Canada', field: 'Customer Support', skills: ['Customer support', 'Zendesk'] }
];
const results = profiles.flatMap(profile => ['required', 'mentions'].map(basis => {
  const scenarios = [0, 10, 40].map(hours => ({ country: profile.country, field: profile.field, query: '', hours }));
  const costs = Object.fromEntries([...new Set(jobs.flatMap(j => j.skills || []))].map((s, i) => [s, 5 + i % 4 * 5]));
  const comparisons = compareScenarios(jobs, profile, scenarios, { now, basis, costs });
  const rows = comparisons.map(({ scenario, decision: d }) => {
    const covered = [...d.apply, ...d.newly];
    const skills = new Set([...profile.skills, ...d.selected]);
    const valid = d.hours <= scenario.hours && new Set(covered.map(j => j.id)).size === covered.length &&
      covered.every(j => locationStatus(j.location, profile.country) === 'supported' &&
        simulationSkills(j, basis).length > 0 && simulationSkills(j, basis).every(s => skills.has(s)));
    return { budget: scenario.hours, current: d.apply.length, additional: d.newly.length, used: d.hours, valid };
  });
  const passed = rows.every((r, i) => r.valid && (i === 0 ? r.additional === 0 :
    r.current === rows[0].current && r.additional >= rows[i - 1].additional));
  return { country: profile.country, field: profile.field, basis, rows, passed };
}));
const report = { snapshotAt: snapshot.generatedAt, method: 'Synthetic profiles, estimated hours and fixed-scope budgets. Checks coverage, location, budget and monotonicity.',
  limitations: 'No human outcomes. Candidate search is limited to eight frequent missing skills.', results };
if (process.argv.includes('--write')) await writeFile('evidence/benchmarks/opportunity-scenarios.json', JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ comparisons: results.length, passed: results.filter(r => r.passed).length }));
if (results.some(r => !r.passed)) process.exitCode = 1;
