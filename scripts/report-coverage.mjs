import { readFile, writeFile } from 'node:fs/promises';
import { JOB_FIELDS, jobField } from '../src/lib/fields.js';
import { postingFreshness } from '../src/lib/freshness.js';

const snapshot = JSON.parse(await readFile('src/data/jobs.json', 'utf8'));
const now = Date.parse(snapshot.generatedAt);
if (!Number.isFinite(now)) throw new Error('Invalid snapshot time');
const fields = Object.fromEntries(JOB_FIELDS.map(field => [field, { total: 0, recent: 0 }]));
const sources = Object.fromEntries(snapshot.sourceStatus.map(source => [source.source, {
  state: source.state, fetched: source.records || 0, indexed: 0, recent: 0
}]));
for (const job of snapshot.jobs) {
  const recent = postingFreshness(job, now) === 'recent';
  const field = jobField(job);
  fields[field].total++;
  if (recent) fields[field].recent++;
  const source = sources[job.source];
  if (source) {
    source.indexed++;
    if (recent) source.recent++;
  }
}
const report = { generatedAt: snapshot.generatedAt, totalIndexed: snapshot.jobs.length,
  method: 'Field labels are heuristic. Recent means observed within 48 hours at snapshot time.',
  sources, fields };
await writeFile('evidence/benchmarks/feed-coverage.json', JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ totalIndexed: report.totalIndexed, sources: Object.keys(sources).length,
  fieldsWithRecentJobs: Object.values(fields).filter(field => field.recent > 0).length }, null, 2));
