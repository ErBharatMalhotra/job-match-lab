import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fromHimalayas, fromJobicy } from '../src/lib/adapters.js';
import { readFeedJson } from '../src/lib/feed-response.js';
import { pairKey, textKey } from './lib/validation-provenance.mjs';

// Explicit, bounded collection. Never run this in CI or the scheduled sync.
const output = process.argv[2];
if (!output?.startsWith('evidence/benchmarks/') || !output.endsWith('.json'))
  throw new Error('Supply a new public metadata fixture path');
const bytes = await readFile('src/data/jobs.json');
const index = JSON.parse(bytes);
const prior = await Promise.all(['fresh-transfer-fixture.json', 'broad-validation-fixture.json']
  .map(async name => JSON.parse(await readFile('evidence/benchmarks/' + name, 'utf8'))));
const known = [...index.jobs, ...prior.flatMap(sample => sample.jobs)];
const ids = new Set(known.map(job => job.id));
const urls = new Set(known.map(job => job.url));
const pairs = new Set(known.map(pairKey));
const titles = new Set(prior.flatMap(sample => sample.jobs).map(job => textKey(job.title)));
const startedAt = new Date().toISOString(), jobs = [], sources = [];
let requests = 0;
for (const [source, limit, adapt] of [['Himalayas', 5, fromHimalayas], ['Jobicy', 1, fromJobicy]]) {
  const stats = { source, pages:0, received:0, excluded:0, accepted:0, error:null };
  let cursor;
  for (let page = 0; page < limit; page++) {
    if (requests) await new Promise(resolve => setTimeout(resolve, 2500));
    const url = new URL(source === 'Himalayas' ? 'https://himalayas.app/jobs/api' : 'https://jobicy.com/api/jobs');
    url.searchParams.set(source === 'Himalayas' ? 'limit' : 'count', source === 'Himalayas' ? '20' : '100');
    if (cursor) url.searchParams.set('cursor', cursor);
    try {
      requests++;
      const response = await fetch(url, { redirect:'error', signal:AbortSignal.timeout(30000),
        headers:{ 'User-Agent':'JobMatchLab-Validation/1.0', Accept:'application/json' } });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const data = await readFeedJson(response);
      if (!Array.isArray(data.jobs)) throw new Error('Invalid feed shape');
      stats.pages++; stats.received += data.jobs.length;
      for (const raw of data.jobs) {
        const job = adapt(raw);
        if (!job?.description || ids.has(job.id) || urls.has(job.url) || pairs.has(pairKey(job)) || titles.has(textKey(job.title))) {
          stats.excluded++; continue;
        }
        ids.add(job.id); urls.add(job.url); pairs.add(pairKey(job));
        const { id, source:publisher, title, company, url:link, location, field, skills, skillEvidence, publishedAt } = job;
        jobs.push({ id, source:publisher, title, company, url:link, location, field, skills, skillEvidence, publishedAt });
        stats.accepted++;
      }
      if (!data.nextCursor || data.nextCursor === cursor) break;
      cursor = data.nextCursor;
    } catch (error) { stats.error = String(error.message).slice(0, 120); break; }
  }
  sources.push(stats);
}
const fixture = { startedAt, collectedAt:new Date().toISOString(), requests, sources,
  indexSha256:createHash('sha256').update(bytes).digest('hex'),
  exclusion:'Current index IDs, URLs and company/title pairs, plus prior public study IDs, URLs, pairs and titles. Related roles may remain.', jobs };
await writeFile(output, JSON.stringify(fixture, null, 2) + '\n', { flag:'wx' });
console.log(JSON.stringify({ requests, sources, accepted:jobs.length }));
