import { readFile, writeFile } from 'node:fs/promises';
import { fromRemotive } from '../src/lib/adapters.js';
import { fromRemoteCategory } from '../src/lib/additional-feeds.js';
import { readFeedJson } from '../src/lib/feed-response.js';
import { idKey, pairKey } from './lib/validation-provenance.mjs';

const output = process.argv[2];
if (!output?.startsWith('.evidence-private/')) throw new Error('Supply a new private output path');
const index = JSON.parse(await readFile('src/data/jobs.json', 'utf8'));
const previous = JSON.parse(await readFile('evidence/benchmarks/broad-validation-fixture.json', 'utf8'));
const priorFresh = JSON.parse(await readFile('evidence/benchmarks/fresh-transfer-fixture.json', 'utf8'));
const ids = new Set([...index.jobs, ...previous.jobs, ...priorFresh.jobs].map(j => idKey(j.id)));
const urls = new Set([...index.jobs, ...previous.jobs, ...priorFresh.jobs].map(j => j.url).filter(Boolean));
const pairs = new Set([...index.jobs, ...previous.jobs].map(pairKey));
const titles = new Set(priorFresh.jobs.map(j => j.title.trim().toLowerCase()));
const jobs = [], sources = [];
let requests = 0;
for (const [source, pages, adapter] of [['Remotive', 1, fromRemotive], ['RemoteCategory', 3, fromRemoteCategory]]) {
  const stats = { source, pages: 0, received: 0, excluded: 0, accepted: 0, error: null };
  for (let page = 1; page <= pages; page++) {
    if (requests) await new Promise(resolve => setTimeout(resolve, 5000));
    const url = source === 'Remotive' ? 'https://remotive.com/api/remote-jobs' :
      'https://remotecategory.com/jobs-api/v1/jobs/?limit=100&page=' + page;
    try {
      requests++;
      const response = await fetch(url, { signal: AbortSignal.timeout(30000),
        headers: { 'User-Agent': 'JobMatchLab-Research/1.0', Accept: 'application/json' } });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const data = await readFeedJson(response);
      if (!Array.isArray(data.jobs)) throw new Error('Invalid feed shape');
      stats.pages++; stats.received += data.jobs.length;
      for (const raw of data.jobs) {
        const job = adapter(raw);
        if (!job || ids.has(idKey(job.id)) || urls.has(job.url) || pairs.has(pairKey(job)) ||
            titles.has(job.title.trim().toLowerCase())) { stats.excluded++; continue; }
        ids.add(idKey(job.id)); urls.add(job.url); pairs.add(pairKey(job));
        jobs.push({ ...job, cueSource: source === 'RemoteCategory' ? 'title only' : 'description and title' });
        stats.accepted++;
      }
      if (source === 'RemoteCategory' && !data.pagination?.has_more) break;
    } catch (error) { stats.error = error.message; break; }
  }
  sources.push(stats);
}
await writeFile(output, JSON.stringify({ collectedAt: new Date().toISOString(), requests, sources, jobs }, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ requests, sources }));
