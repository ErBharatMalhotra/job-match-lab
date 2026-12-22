import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { summarizeCueResults } from './lib/quality-cue-metrics.mjs';
const prefix = process.argv.includes('--verification') ? 'quality-verification' :
  process.argv.includes('--confirmation') ? 'quality-confirmation' :
  process.argv.includes('--followup') ? 'quality-followup' : 'quality-cue';
const labelsBytes = await readFile('evidence/benchmarks/' + prefix + '-labels.json','utf8');
const labels = JSON.parse(labelsBytes);
const report = JSON.parse(await readFile('evidence/benchmarks/' + prefix + '-results.json','utf8'));
assert.equal(report.labelsSha256,createHash('sha256').update(labelsBytes.replace(/\r\n/g,'\n')).digest('hex'));
assert.equal(report.matcherSha256,labels.matcherSha256);
assert.deepEqual(report.snapshotSha256,labels.snapshotSha256);
const expected = labels.cases.flatMap(c => Object.entries(c.expected).map(([skill,expected]) => ({id:c.id,source:c.source,skill,expected})));
assert.deepEqual(report.results.map(({id,source,skill,expected}) => ({id,source,skill,expected})),expected);
const summary = summarizeCueResults(report.results);
for (const [key,value] of Object.entries(summary)) assert.deepEqual(report[key],value);
console.log('Frozen cue report verified:',report.correct+'/'+report.total);
