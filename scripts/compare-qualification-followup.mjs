import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import * as candidate from '../src/lib/matching.js';

const hash = text => createHash('sha256').update(text).digest('hex');
const canonical = text => text.replace(/\r\n/g, '\n');
const baselineCommit = '1940136';
const original = canonical(execFileSync('git', ['show', baselineCommit + ':src/lib/matching.js'], { encoding: 'utf8' }));
const moduleSource = original.replace("from './fields.js'", "from '" + pathToFileURL(resolve('src/lib/fields.js')).href + "'");
const baseline = await import('data:text/javascript;base64,' + Buffer.from(moduleSource).toString('base64'));
const candidateHash = hash(canonical(await readFile('src/lib/matching.js', 'utf8')));
const readJson = async path => JSON.parse(await readFile(path, 'utf8'));
const studies = [];
for (const [name, snapshotPath, labelsPath] of [
  ['development', '.evidence-private/decision-review-20261221.json', 'evidence/benchmarks/decision-cue-labels.json'],
  ['followup', '.evidence-private/qualification-followup-20261221.json', 'evidence/benchmarks/qualification-followup-labels.json']
]) {
  const snapshot = await readJson(snapshotPath), labels = await readJson(labelsPath);
  const rows = labels.labels.flatMap(label => {
    const job = snapshot.jobs.find(j => j.id === label.id);
    if (!job) throw new Error('Missing posting ' + label.id);
    const before = baseline.classifySkillEvidence(job.description, job.title);
    const after = candidate.classifySkillEvidence(job.description, job.title);
    return [...(label.required || []).map(skill => ({ skill, expectedRequired: true })),
      ...(label.notRequired || []).map(skill => ({ skill, expectedRequired: false }))]
      .map(row => ({ id: label.id, ...row, before: before[row.skill] || 'missing', after: after[row.skill] || 'missing' }));
  });
  const summarize = key => ({
    requiredCorrect: rows.filter(r => r.expectedRequired && r[key] === 'required').length,
    requiredTotal: rows.filter(r => r.expectedRequired).length,
    falseRequired: rows.filter(r => !r.expectedRequired && r[key] === 'required').length,
    nonRequiredTotal: rows.filter(r => !r.expectedRequired).length
  });
  studies.push({ name, collectedAt: snapshot.collectedAt, labelsSha256: hash(canonical(await readFile(labelsPath, 'utf8'))),
    baseline: summarize('before'), candidate: summarize('after'), rows });
}
const report = { schemaVersion: 1, baselineCommit, baselineMatcherSha256: hash(original), candidateMatcherSha256: candidateHash,
  scope: 'Selected assistant-labeled cues. Development examples informed the fix. Followup labels were frozen before candidate scoring. Small samples, no independent human review.',
  studies };
if (process.argv.includes('--write')) await writeFile('evidence/benchmarks/qualification-followup.json', JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(studies.map(({ name, baseline, candidate }) => ({ name, baseline, candidate })), null, 2));
