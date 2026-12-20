import { readFile, writeFile } from 'node:fs/promises';
import { normalizeText } from '../src/lib/matching.js';

const output = process.argv[process.argv.indexOf('--output') + 1];
if (!process.argv.includes('--output') || !output?.startsWith('.evidence-private/')) {
  throw new Error('Specify a new .evidence-private/ file with --output.');
}
const index = JSON.parse(await readFile('src/data/jobs.json', 'utf8'));
const seen = new Set(index.jobs.flatMap(j => [j.id, j.url, j.id?.replace(/^himalayas:/, '')]));
for (const path of ['.evidence-private/heldout-snapshot.json', '.evidence-private/external-validation-deduplicated.json']) {
  try {
    const data = JSON.parse(await readFile(path, 'utf8'));
    for (const job of data.jobs || []) { seen.add(job.id); seen.add('himalayas:' + job.id); }
  } catch (error) { if (error.code !== 'ENOENT') throw error; }
}
const queries = ['data analyst', 'accountant', 'customer support', 'marketing specialist', 'product designer', 'software engineer'];
const jobs = [];
for (const [index, query] of queries.entries()) {
  if (index) await new Promise(resolve => setTimeout(resolve, 1500));
  const url = new URL('https://himalayas.app/jobs/api/search');
  for (const [key, value] of Object.entries({ q: query, sort: 'recent', ai_training: 'hide', page: '1' })) url.searchParams.set(key, value);
  const response = await fetch(url, { signal: AbortSignal.timeout(30000), headers: { 'User-Agent': 'JobMatchLab-Validation/1.0' } });
  if (!response.ok) throw new Error('Himalayas HTTP ' + response.status + '. Collection stopped.');
  const data = await response.json();
  let count = 0;
  for (const job of data.jobs || []) {
    if (count === 2) break;
    if (!job.guid || !job.title || !job.description || seen.has(job.guid) || seen.has('himalayas:' + job.guid)) continue;
    const description = normalizeText(job.description);
    if (!description || jobs.some(j => j.description === description)) continue;
    seen.add(job.guid);
    jobs.push({ id: job.guid, title: job.title, url: job.applicationLink || job.guid,
      location: job.locationRestrictions?.join(', ') || 'Unspecified', description, query });
    count++;
  }
}
await writeFile(output, JSON.stringify({ collectedAt: new Date().toISOString(), source: 'Himalayas public search API',
  selection: 'First two unseen unique records per fixed query, one page each.', queries, requests: queries.length, jobs }, null, 2) + '\n', { flag: 'wx' });
console.log('Private audit sample:', jobs.length, 'postings from', queries.length, 'requests.');
