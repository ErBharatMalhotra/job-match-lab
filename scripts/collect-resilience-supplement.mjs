import { readFile, writeFile } from 'node:fs/promises';
import { fromRemoteJobs } from '../src/lib/additional-feeds.js';
import { readFeedJson } from '../src/lib/feed-response.js';
import { idKey, pairKey } from './lib/validation-provenance.mjs';

const output = process.argv[2];
if (!output?.startsWith('.evidence-private/')) throw new Error('Supply a new private output path');
const paths = ['src/data/jobs.json', 'evidence/benchmarks/broad-validation-fixture.json',
  'evidence/benchmarks/fresh-transfer-fixture.json', '.evidence-private/resilience-holdout-20261222.json'];
const previous = (await Promise.all(paths.map(async p => JSON.parse(await readFile(p, 'utf8'))))).flatMap(x => x.jobs);
const ids = new Set(previous.map(j => idKey(j.id)));
const urls = new Set(previous.map(j => j.url).filter(Boolean));
const pairs = new Set(previous.map(pairKey));
const titles = new Set(previous.map(j => j.title.trim().toLowerCase()));
const jobs = [];
const stats = { source: 'RemoteJobs.org', pages: 0, received: 0, excluded: 0, accepted: 0, error: null };
for (const offset of [0, 50, 100]) {
  if (stats.pages) await new Promise(resolve => setTimeout(resolve, 5000));
  try {
    const response = await fetch('https://remotejobs.org/api/v1/jobs?limit=50&offset=' + offset, {
      signal: AbortSignal.timeout(30000), headers: { 'User-Agent': 'JobMatchLab-Research/1.0', Accept: 'application/json' }
    });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const data = await readFeedJson(response);
    if (!Array.isArray(data.data)) throw new Error('Invalid feed shape');
    stats.pages++; stats.received += data.data.length;
    for (const raw of data.data) {
      const job = fromRemoteJobs(raw);
      if (!job || ids.has(idKey(job.id)) || urls.has(job.url) || pairs.has(pairKey(job)) ||
          titles.has(job.title.trim().toLowerCase())) { stats.excluded++; continue; }
      ids.add(idKey(job.id)); urls.add(job.url); pairs.add(pairKey(job)); titles.add(job.title.trim().toLowerCase());
      jobs.push({ ...job, cueSource: raw.description ? 'description and title' : 'title only' });
      stats.accepted++;
    }
    if (!data.pagination?.has_more || !data.data.length) break;
  } catch (error) { stats.error = error.message; break; }
}
await writeFile(output, JSON.stringify({ collectedAt: new Date().toISOString(), requests: stats.pages + (stats.error ? 1 : 0),
  sources: [stats], jobs }, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify(stats));
