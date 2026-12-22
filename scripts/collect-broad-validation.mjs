import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fromHimalayas, fromJobicy } from '../src/lib/adapters.js';
import { readFeedJson } from '../src/lib/feed-response.js';
import { textKey, pairKey } from './lib/validation-provenance.mjs';

const output = process.argv[2];
if (!output?.startsWith('.evidence-private/')) throw new Error('Supply a new private output path');
const index = JSON.parse(await readFile('src/data/jobs.json', 'utf8'));
const earlier = JSON.parse(await readFile('evidence/benchmarks/fresh-transfer-fixture.json', 'utf8'));
const key = textKey;
const pair = pairKey;
const ids = new Set(index.jobs.map(j => j.id));
const urls = new Set(index.jobs.map(j => j.url));
const pairs = new Set(index.jobs.map(pair));
const oldTitles = new Set(earlier.jobs.map(j => key(j.title)));
const jobs = [], sources = [];
const startedAt = new Date().toISOString();
const delay = () => new Promise(resolve => setTimeout(resolve, 2500));
let requests = 0;
for (const [source, limit, adapt] of [['Himalayas', 12, fromHimalayas], ['Jobicy', 3, fromJobicy]]) {
  const stats = { source, pages: 0, received: 0, excluded: 0, accepted: 0, error: null };
  let cursor;
  for (let page = 0; page < limit; page++) {
    if (requests) await delay();
    const url = new URL(source === 'Himalayas' ? 'https://himalayas.app/jobs/api' : 'https://jobicy.com/api/jobs');
    url.searchParams.set(source === 'Himalayas' ? 'limit' : 'count', source === 'Himalayas' ? '20' : '100');
    if (cursor) url.searchParams.set('cursor', cursor);
    try {
      requests++;
      const response = await fetch(url, { signal: AbortSignal.timeout(30000),
        headers: { 'User-Agent': 'JobMatchLab-Validation/1.0', Accept: 'application/json' } });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const data = await readFeedJson(response);
      if (!Array.isArray(data.jobs)) throw new Error('Invalid feed shape');
      stats.pages++; stats.received += data.jobs.length;
      for (const raw of data.jobs) {
        const job = adapt(raw);
        if (!job || !job.description || ids.has(job.id) || urls.has(job.url) ||
            pairs.has(pair(job)) || oldTitles.has(key(job.title))) { stats.excluded++; continue; }
        ids.add(job.id); urls.add(job.url); pairs.add(pair(job));
        jobs.push(job); stats.accepted++;
      }
      if (!data.nextCursor || data.nextCursor === cursor) break;
      cursor = data.nextCursor;
    } catch (error) { stats.error = error.message; break; }
  }
  sources.push(stats);
}
const payload = { startedAt, collectedAt: new Date().toISOString(), requests, sources, jobs };
const bytes = JSON.stringify(payload, null, 2) + '\n';
await writeFile(output, bytes, { flag: 'wx' });
console.log(JSON.stringify({ requests, sources, sha256: createHash('sha256').update(bytes).digest('hex') }));
