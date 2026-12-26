import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { firstSteps } from '../src/lib/first-steps.js';
import { groupListings } from '../src/lib/listings.js';
import { isExplicitlyExpired } from '../src/lib/freshness.js';

const path = 'evidence/benchmarks/first-steps-case.json';
const checking = process.argv.includes('--check');
const stored = checking ? JSON.parse(readFileSync(path, 'utf8')) : null;
// Pin the source to a Git revision so a daily feed refresh cannot change the case.
const revision = stored?.revision || execFileSync('git', ['rev-parse', 'HEAD'], { encoding:'utf8' }).trim();
const raw = execFileSync('git', ['show', revision + ':src/data/jobs.json'], { maxBuffer:30_000_000 });
const index = JSON.parse(raw.toString('utf8'));
const profile = { country:'India', skills:['JavaScript','TypeScript','React','Git'] };
const now = Date.parse(index.generatedAt);
const listings = groupListings(index.jobs.filter(job => !isExplicitlyExpired(job, now)), now);
const result = firstSteps(listings, profile, now);
const report = { revision, indexSha256:createHash('sha256').update(raw).digest('hex'),
  observedAt:index.generatedAt, profile, comparable:result.comparable, covered:result.covered,
  suggestion:result.suggestion && { skill:result.suggestion.skill, additional:result.suggestion.jobs.length,
    examples:result.suggestion.jobs.slice(0, 5).map(({ id, title, company, source, url, skills, location }) =>
      ({ id, title, company, source, url, skills, location })) },
  limitation:'Example profile. Counts describe detected mentions in a historical index, not eligibility or current vacancies.' };
if (checking) assert.deepEqual(report, stored);
else writeFileSync(path, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ revision, comparable:report.comparable, covered:report.covered,
  skill:report.suggestion?.skill, additional:report.suggestion?.additional }, null, 2));
