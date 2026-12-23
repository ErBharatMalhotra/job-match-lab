import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { skillGapAction } from '../src/lib/skill-gap-action.js';
import { locationStatus } from '../src/lib/matching.js';

const bytes = await readFile('evidence/benchmarks/practice-validation-fixture.json');
const fixture = JSON.parse(bytes);
const prior = JSON.parse(await readFile('evidence/benchmarks/practice-validation.json', 'utf8'));
assert.equal(createHash('sha256').update(bytes.toString().replace(/\r\n/g, '\n')).digest('hex'), prior.fixtureSha256);
const profiles = {
  SQL:{ generalist:['Python','Git','Excel'], analyst:['Excel','Statistics','Financial analysis','Financial reporting','Python'],
    'data engineer':['Python','Pandas','PostgreSQL','Docker','AWS','Git'] },
  JavaScript:{ frontend:['TypeScript','React','Git'], 'web developer':['TypeScript','React','Git','HTML','CSS','Node.js','REST'],
    backend:['TypeScript','Node.js','SQL','PostgreSQL','Docker','AWS','Git','REST'] }
};
const scenarios = [], partialIds = new Set(), linked = new Set();
for (const row of prior.scenarios) {
  const base = profiles[row.skill]?.[row.profile];
  assert.ok(base);
  const actual = skillGapAction(fixture.jobs, base, [row.skill], row.country, row.basis);
  const expected = [];
  for (const job of fixture.jobs) {
    if (locationStatus(job.location, row.country) !== 'supported') continue;
    const cues = [...new Set(job.skills || [])].filter(skill => row.basis === 'mentions' || job.skillEvidence?.[skill] === 'required');
    const before = cues.filter(skill => !base.includes(skill));
    const remaining = before.filter(skill => skill !== row.skill);
    if (remaining.length > 0 && remaining.length < before.length) expected.push({ id:job.id, remaining });
  }
  assert.deepEqual(actual.partial.map(item => ({ id:item.job.id, remaining:item.remaining })), expected);
  assert.equal(actual.complete.length, row.newlyCovered);
  for (const item of actual.recommendations) {
    const matches = expected.filter(job => job.remaining.includes(item.skill));
    assert.equal(item.postings, matches.length);
    assert.equal(item.completes, matches.filter(job => job.remaining.length === 1).length);
    if (item.taskId) linked.add(item.skill);
  }
  actual.partial.forEach(item => partialIds.add(item.job.id));
  scenarios.push({ skill:row.skill, profile:row.profile, country:row.country, basis:row.basis,
    partial:actual.partial.length, complete:actual.complete.length,
    suggestedSkills:actual.recommendations.length, linkedPracticeSkills:actual.recommendations.filter(item => item.taskId).length });
}
const report = { collectedAt:fixture.collectedAt, fixtureSha256:prior.fixtureSha256,
  summary:{ scenarios:scenarios.length, scenariosWithPartial:scenarios.filter(s => s.partial).length,
    distinctPartiallyImprovedPostings:partialIds.size, scenariosWithLinkedPractice:scenarios.filter(s => s.linkedPracticeSkills).length,
    linkedPracticeSkills:[...linked].sort() }, scenarios,
  limitations:'Synthetic profiles and hypothetical skills on one accepted source. Scenarios overlap. Geography and skill cues are heuristic. Partial coverage does not establish proficiency or hiring outcomes.' };
const output = JSON.stringify(report, null, 2) + '\n';
const path = 'evidence/benchmarks/skill-gap-actions.json';
if (process.argv.includes('--check')) {
  if ((await readFile(path, 'utf8')).replace(/\r\n/g, '\n') !== output) throw new Error('Skill gap action report is out of date');
} else await writeFile(path, output);
console.log(JSON.stringify(report.summary));
