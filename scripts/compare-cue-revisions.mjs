import { readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { classifySkillEvidence } from '../src/lib/matching.js';
import { summarizeCueResults } from './lib/quality-cue-metrics.mjs';
const read = async p => JSON.parse(await readFile(p,'utf8'));
const hash = x => createHash('sha256').update(x).digest('hex');
const labels = await read('evidence/benchmarks/quality-verification-labels.json');
const bytes = await readFile('.evidence-private/quality-verification-20261222.json');
if (hash(bytes) !== labels.snapshotSha256[0]) throw new Error('Snapshot changed');
const source = execFileSync('git',['show','a90a5ac:src/lib/matching.js'],{encoding:'utf8'});
const baselineModule = source.replace("'./fields.js'", JSON.stringify(pathToFileURL(resolve('src/lib/fields.js')).href));
const baseline = await import('data:text/javascript;base64,' + Buffer.from(baselineModule).toString('base64'));
const jobs = new Map(JSON.parse(bytes).jobs.map(j=>[j.id,j]));
const results = labels.cases.flatMap(c => {
  const j=jobs.get(c.id);
  const before=baseline.classifySkillEvidence(j.description,j.title);
  const after=classifySkillEvidence(j.description,j.title);
  return Object.entries(c.expected).map(([skill,expected])=>({id:c.id,skill,expected,
    baseline:before[skill] || 'missing',candidate:after[skill] || 'missing'}));
});
const report={scope:'Same frozen verification labels against the previous release and candidate. Assistant labels, selected cues only.',
  baselineRevision:'a90a5ac',baselineSourceSha256:hash(source),candidateSourceSha256:hash(await readFile('src/lib/matching.js')),
  snapshotSha256:labels.snapshotSha256,
  baseline:summarizeCueResults(results.map(r=>({...r,actual:r.baseline}))),
  candidate:summarizeCueResults(results.map(r=>({...r,actual:r.candidate}))),
  improvements:results.filter(r=>r.baseline!==r.expected && r.candidate===r.expected).length,
  regressions:results.filter(r=>r.baseline===r.expected && r.candidate!==r.expected).length,results};
const path='evidence/benchmarks/quality-verification-comparison.json';
const content=JSON.stringify(report,null,2)+'\n';
if (process.argv.includes('--check')) {
  if ((await readFile(path,'utf8')).replace(/\r\n/g,'\n')!==content) throw new Error('Comparison differs');
} else await writeFile(path,content);
console.log(JSON.stringify({baseline:report.baseline.correct,candidate:report.candidate.correct,total:results.length,
  improvements:report.improvements,regressions:report.regressions}));
