import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { classifySkillEvidence } from '../src/lib/matching.js';
import { summarizeCueResults } from './lib/quality-cue-metrics.mjs';
const read = async p => JSON.parse(await readFile(p,'utf8'));
const hash = b => createHash('sha256').update(b).digest('hex');
const labels = await read('evidence/benchmarks/quality-cue-labels.json');
const errata = await read('evidence/benchmarks/quality-cue-errata.json');
const original = await read('evidence/benchmarks/quality-cue-results.json');
const paths = ['.evidence-private/quality-cues-20261222.json','.evidence-private/quality-cues-himalayas-20261222.json'];
const bytes = await Promise.all(paths.map(p => readFile(p)));
if (bytes.some((b,i) => hash(b) !== labels.snapshotSha256[i])) throw new Error('Snapshot changed');
const jobs = new Map(bytes.flatMap(b => JSON.parse(b).jobs).map(j => [j.id,j]));
const corrections = new Map(errata.changes.map(c => [c.id + '|' + c.skill,c.expected]));
const baseline = original.results.map(r => ({ ...r, expected:corrections.get(r.id + '|' + r.skill) || r.expected }));
const results = baseline.map(r => {
  const job = jobs.get(r.id);
  if (!job) throw new Error('Missing case');
  return { ...r, baseline:r.actual, actual:classifySkillEvidence(job.description,job.title)[r.skill] || 'missing' };
});
const report = { scope:'Development regression after post-scoring label corrections and matcher changes. No fresh validation claim.',
  matcherSha256:hash(await readFile('src/lib/matching.js')), baseline:summarizeCueResults(baseline),
  candidate:summarizeCueResults(results), results };
const content = JSON.stringify(report,null,2)+'\n';
if (process.argv.includes('--check')) {
  if ((await readFile('evidence/benchmarks/quality-cue-development.json','utf8')).replace(/\r\n/g,'\n') !== content)
    throw new Error('Development report is out of date');
} else await writeFile('evidence/benchmarks/quality-cue-development.json',content);
console.log(JSON.stringify({baseline:report.baseline.correct,candidate:report.candidate.correct,total:results.length,
  errors:results.filter(r=>r.actual!==r.expected).map(({skill,expected,actual})=>({skill,expected,actual}))},null,2));
