import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { groupListings } from '../src/lib/listings.js';
import { isExplicitlyExpired } from '../src/lib/freshness.js';
import { TASK_ROLES, taskFocusEvidence } from '../src/lib/task-focus.js';

const path = 'evidence/benchmarks/task-focus-case.json';
const check = process.argv.includes('--check');
const revision = check ? JSON.parse(readFileSync(path, 'utf8')).revision
  : JSON.parse(readFileSync('evidence/benchmarks/first-steps-case.json', 'utf8')).revision;
const raw = execFileSync('git', ['show', revision + ':src/data/jobs.json'], { maxBuffer:30_000_000 });
const index = JSON.parse(raw), now = Date.parse(index.generatedAt);
const jobs = groupListings(index.jobs.filter(job => !isExplicitlyExpired(job, now)), now);
const profile = { country:'United States', skills:['SQL','Git'] };
const roles = TASK_ROLES.map(role => {
  const result = taskFocusEvidence(jobs, profile, role.id, now);
  return { role:role.title, listings:result.listings, scenarios:result.tasks.map((assumed, index) => {
    const focus = result.tasks[1 - index];
    return { assumeAssistanceWith:assumed.label, practiceFocus:focus.label,
      options:focus.options.map(option => ({ skill:option.skill, count:option.matches.length,
        examples:option.matches.slice(0, 3).map(({ id, title, source, url }) => ({ id, title, source, url })) })) };
  }) };
});
const report = { revision, indexSha256:createHash('sha256').update(raw).digest('hex'),
  observedAt:index.generatedAt, profile, roles,
  limitation:'Illustrative task priorities and editorial skill links. Counts are detected mentions in title-matched listings, not AI exposure or hiring predictions.' };
if (check) assert.deepEqual(report, JSON.parse(readFileSync(path, 'utf8')));
else writeFileSync(path, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(roles.map(r => ({ role:r.role, listings:r.listings,
  focus:r.scenarios.map(s => ({ task:s.practiceFocus, top:s.options[0]?.skill || null })) })), null, 2));
