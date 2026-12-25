import { execFileSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { isRevision, sha256 } from './lib/build-provenance.js';
import { groupListings } from '../src/lib/listings.js';
import { buildDecision } from '../src/lib/decision.js';
import { comparisonListings, employerConcentration } from '../src/lib/employer-concentration.js';

const args = process.argv.slice(2);
const reportPath = 'evidence/benchmarks/employer-concentration.json';
const check = args.includes('--check');
const revision = check ? JSON.parse(await readFile(reportPath, 'utf8')).sourceRevision :
  args[args.indexOf('--revision') + 1];
if ((!check && !args.includes('--revision')) || !isRevision(revision)) throw new Error('Provide a full source revision.');
const raw = execFileSync('git', ['show', revision + ':src/data/jobs.json'], { maxBuffer:40 * 1024 * 1024 });
const snapshot = JSON.parse(raw);
const now = Date.parse(snapshot.generatedAt);
if (!Number.isFinite(now)) throw new Error('Invalid index timestamp.');
const jobs = groupListings(snapshot.jobs, now);
const cases = [
  ['India', 'Technology', ['JavaScript', 'React', 'Git']],
  ['United States', 'Marketing & Content', ['Copywriting', 'SEO']],
  ['United Kingdom', 'Finance & Accounting', ['Excel', 'Accounting']],
  ['India', 'Customer Support', ['Customer service']],
  ['United States', 'Technology', ['Python', 'SQL']],
  ['United Kingdom', 'Design & Creative', ['Figma']]
];
const summarize = rows => {
  const result = employerConcentration(rows);
  return { covered:result.total, named:result.named, unknown:result.unknown,
    names:result.employers.length, largest:result.largestCount,
    remainingNamed:result.assessable ? result.remainingNamed : null };
};
const scenarios = cases.map(([country, field, skills]) => {
  const decision = buildDecision(jobs, { country, skills }, { now, field, budget:40 });
  return { country, field, skills, planner:summarize(decision.newly),
    baselines:Object.fromEntries(Object.entries(decision.strategyComparisons).map(([name, comparison]) =>
      [name, summarize(comparisonListings(decision.newly, comparison))])) };
});
const report = { sourceRevision:revision, indexSha256:sha256(raw), indexGeneratedAt:snapshot.generatedAt,
  method:'Six fixed synthetic profiles, required cues, 40-hour budget and default 20-hour estimates. Names are source labels. No hiring outcomes or user study.',
  scenarios };
if (check) {
  const saved = JSON.parse(await readFile(reportPath, 'utf8'));
  if (JSON.stringify(saved) !== JSON.stringify(report)) throw new Error('Stored report differs.');
  console.log('Employer concentration report reproduced.');
} else if (args.includes('--write')) {
  await writeFile(reportPath, JSON.stringify(report, null, 2) + '\n');
  console.log('Employer concentration report written.');
} else console.log(JSON.stringify(report, null, 2));
