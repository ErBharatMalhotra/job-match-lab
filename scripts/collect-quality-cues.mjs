import { readFile, writeFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { normalizeText } from '../src/lib/matching.js';

const output = process.argv[2];
if (!output?.startsWith('.evidence-private/')) throw new Error('Supply a new private snapshot path');
const read = async path => JSON.parse(await readFile(path, 'utf8'));
const index = await read('src/data/jobs.json');
const seen = new Set(index.jobs.map(j => j.title.trim().toLowerCase()));
// Exclude titles in prior private posting studies when their snapshots are available.
for (const file of await readdir('.evidence-private')) {
  if (!/^(?:heldout-snapshot|external-validation-deduplicated|planner-audit-|skill-(?:holdout|confirmation|final)-\d{8}|decision-review-|broad-fixture-)/.test(file) || !file.endsWith('.json')) continue;
  const data = await read('.evidence-private/' + file);
  for (const job of data.jobs || []) if (typeof job.title === 'string') seen.add(job.title.trim().toLowerCase());
}
const boards = ['notion', 'hubspot', 'zapier', 'monday', 'doordash', 'lyft'];
const jobs = [], failures = [], signatures = [];
const signature = text => {
  const words = text.toLowerCase().match(/[a-z0-9]+/g) || [];
  return new Set(words.slice(0,-4).map((_,i) => words.slice(i,i+5).join(' ')));
};
const similar = set => signatures.some(other => {
  let n = 0;
  for (const word of set) if (other.has(word)) n++;
  return n / Math.max(1, set.size + other.size - n) >= 0.65;
});
for (const board of boards) {
  await new Promise(resolve => setTimeout(resolve, 2000));
  try {
    const response = await fetch(`https://boards-api.greenhouse.io/v1/boards/${board}/jobs?content=true`, {
      signal: AbortSignal.timeout(30000), headers: { 'User-Agent': 'JobMatchLab-Validation/1.0' }
    });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const data = await response.json();
    if (!Array.isArray(data.jobs)) throw new Error('Invalid response');
    let count = 0;
    for (const job of [...data.jobs].sort((a,b) => b.id-a.id)) {
      if (count >= 2) break;
      const title = String(job.title || '').trim(), location = String(job.location?.name || '');
      if (!job.id || !title || !job.content || !job.absolute_url || seen.has(title.toLowerCase()) ||
          !/remote|distributed|anywhere|worldwide/i.test(title + ' ' + location)) continue;
      const description = normalizeText(job.content), sig = signature(description);
      if (!description || similar(sig)) continue;
      seen.add(title.toLowerCase()); signatures.push(sig);
      jobs.push({ id: String(job.id), board, title, location, url: job.absolute_url, description }); count++;
    }
    console.log(board, count);
  } catch (error) { failures.push({ board, error: error.message }); console.log(board, error.message); }
}
if (!jobs.length) throw new Error('No usable postings');
const matcherSha256 = createHash('sha256').update(await readFile('src/lib/matching.js')).digest('hex');
await writeFile(output, JSON.stringify({ collectedAt: new Date().toISOString(), matcherSha256,
  source: 'Greenhouse public Job Board API', boards, failures,
  selection: 'Up to two remote-labelled posts per board, descending ID, excluding indexed and available prior-study titles and near duplicates within the sample.',
  jobs }, null, 2) + '\n', { flag: 'wx' });
console.log('Frozen', jobs.length, 'postings.');
