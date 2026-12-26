import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { coverageAudit } from '../src/lib/coverage-audit.js';
import { COUNTRIES } from '../src/lib/scenarios.js';
import { groupListings } from '../src/lib/listings.js';
import { isExplicitlyExpired } from '../src/lib/freshness.js';
import { TASK_ROLES, taskFocusEvidence } from '../src/lib/task-focus.js';

const path = 'evidence/benchmarks/coverage-recommendation-audit.json';
const check = process.argv.includes('--check');
const revision = check ? JSON.parse(readFileSync(path, 'utf8')).revision
  : JSON.parse(readFileSync('evidence/benchmarks/first-steps-case.json', 'utf8')).revision;
const raw = execFileSync('git', ['show', revision + ':src/data/jobs.json'], { maxBuffer:30_000_000 });
const index = JSON.parse(raw), now = Date.parse(index.generatedAt);
const jobs = groupListings(index.jobs.filter(job => !isExplicitlyExpired(job, now)), now);
const fields = coverageAudit(jobs, COUNTRIES, now);
const tasks = Object.fromEntries(COUNTRIES.map(country => [country, Object.fromEntries(TASK_ROLES.map(role => {
  const summarize = mode => {
    const result = taskFocusEvidence(jobs, { country, skills:[] }, role.id, now, mode);
    return { listings:result.listings, tasks:result.tasks.map(task => ({
      id:task.id, supportedSkills:task.options.map(option => ({ skill:option.skill, mentions:option.matches.length }))
    })) };
  };
  return [role.id, { mentions:summarize('mentions'), explicit:summarize('explicit') }];
}))]));
const report = { revision, indexSha256:createHash('sha256').update(raw).digest('hex'),
  observedAt:index.generatedAt, groupedListings:jobs.length, fields, tasks,
  limitation:'Heuristic field and title matching; country support is text evidence only. Counts are grouped recent listings at snapshot time, not market totals or validated proficiency.' };
if (check) assert.deepEqual(report, JSON.parse(readFileSync(path, 'utf8')));
else writeFileSync(path, JSON.stringify(report, null, 2) + '\n');
console.table(Object.entries(fields).map(([field, row]) => ({ field, recent:row.recent,
  countriesWithCues:Object.values(row.countries).filter(c => c.withMentions > 0).length })));
