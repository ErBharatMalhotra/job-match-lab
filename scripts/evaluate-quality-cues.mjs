import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { classifySkillEvidence } from '../src/lib/matching.js';
import { summarizeCueResults } from './lib/quality-cue-metrics.mjs';
const hash = b => createHash('sha256').update(b).digest('hex');
const canonical = b => Buffer.from(b.toString('utf8').replace(/\r\n/g, '\n'));
const paths = ['.evidence-private/quality-cues-20261222.json','.evidence-private/quality-cues-himalayas-20261222.json'];
const bytes = await Promise.all(paths.map(p => readFile(p)));
const labelBytes = await readFile('evidence/benchmarks/quality-cue-labels.json');
const labels = JSON.parse(labelBytes);
if (hash(await readFile('src/lib/matching.js')) !== labels.matcherSha256 ||
    bytes.some((b,i) => hash(b) !== labels.snapshotSha256[i])) throw new Error('Frozen input or matcher changed');
const jobs = new Map(bytes.flatMap(b => JSON.parse(b).jobs).map(j => [j.id,j]));
const results = [];
for (const row of labels.cases) {
  const job = jobs.get(row.id);
  if (!job) throw new Error('Missing case ' + row.id);
  const actual = classifySkillEvidence(job.description, job.title);
  for (const [skill, expected] of Object.entries(row.expected)) {
    const predicted = actual[skill] || 'missing';
    results.push({ id:row.id, source:row.source, skill, expected, actual:predicted });
  }
}
const report = { schemaVersion:1, matcherSha256:labels.matcherSha256, snapshotSha256:labels.snapshotSha256,
  labelsSha256:hash(canonical(labelBytes)), scope:labels.scope,
  limitations:'Assistant labels, selected cues only, small nonrepresentative sample. No independent review. No hiring outcomes.',
  ...summarizeCueResults(results), results };
await writeFile('evidence/benchmarks/quality-cue-results.json',JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({correct:report.correct,total:report.total,perClass:report.perClass,
  errors:results.filter(r => r.expected !== r.actual)},null,2));
