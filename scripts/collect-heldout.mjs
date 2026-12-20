import { readFile, writeFile, access, mkdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { normalizeText } from '../src/lib/matching.js';

// Private, fixed-quota sample. Do not overwrite an existing holdout.
const output = new URL('../.evidence-private/heldout-snapshot.json', import.meta.url);
try {
  await access(output);
  throw new Error('Held-out snapshot already exists. Preserve the frozen sample.');
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
const readJson = async path => JSON.parse((await readFile(path, 'utf8')).replace(/^\uFEFF/, ''));
const index = await readJson(new URL('../src/data/jobs.json', import.meta.url));
const seen = new Set(index.jobs.flatMap(j => [j.id, j.url, j.id?.replace(/^himalayas:/, '')]));
for (const path of ['../.evidence-private/skill-review-snapshot.json',
  '../evidence/benchmarks/skill-review-cases.json', '../evidence/benchmarks/location-review-cases.json']) {
  try {
    for (const job of await readJson(new URL(path, import.meta.url))) {
      seen.add(job.id);
      seen.add(job.id?.replace(/^himalayas:/, ''));
    }
  } catch (error) { if (error.code !== 'ENOENT') throw error; }
}
const queries = ['software engineer', 'data engineer', 'frontend engineer', 'devops engineer', 'backend engineer'];
const jobs = [];
let requests = 0;
for (const query of queries) {
  let count = 0;
  for (let page = 1; page <= 2 && count < 5; page++) {
    if (requests) await new Promise(resolve => setTimeout(resolve, 1500));
    const url = new URL('https://himalayas.app/jobs/api/search');
    for (const [key, value] of Object.entries({ q: query, sort: 'recent', ai_training: 'hide', page: String(page) }))
      url.searchParams.set(key, value);
    const response = await fetch(url, { signal: AbortSignal.timeout(30000), headers: { 'User-Agent': 'JobMatchLab-Validation/1.0' } });
    requests++;
    if (!response.ok) throw new Error('Himalayas HTTP ' + response.status + '; stop and respect rate limits.');
    const data = await response.json();
    for (const job of data.jobs || []) {
      if (count >= 5) break;
      if (!job.guid || !job.title || !job.description || seen.has(job.guid) || seen.has('himalayas:' + job.guid)) continue;
      seen.add(job.guid);
      jobs.push({ id: job.guid, title: job.title, location: job.locationRestrictions?.join(', ') || 'Unspecified',
        description: normalizeText(job.description), query });
      count++;
    }
  }
}
const snapshot = {
  collectedAt: new Date().toISOString(),
  baselineCommit: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  source: 'Himalayas public search API',
  selection: 'First five unique unseen postings per fixed query, up to two pages per query; existing index and prior review IDs excluded.',
  queries, requests, jobs
};
await mkdir(new URL('../.evidence-private/', import.meta.url), { recursive: true });
await writeFile(output, JSON.stringify(snapshot, null, 2) + '\n', { flag: 'wx' });
console.log('Private held-out snapshot:', jobs.length, 'postings from', requests, 'requests.');
