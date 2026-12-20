import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { normalizeText } from '../src/lib/matching.js';

const output = '.evidence-private/external-validation-deduplicated.json';
try {
  await access(output);
  throw new Error('Preserve the frozen snapshot. Choose a new study before collecting again.');
} catch (error) { if (error.code !== 'ENOENT') throw error; }
const readJson = async path => JSON.parse(await readFile(path, 'utf8'));
const index = await readJson('src/data/jobs.json');
const previous = await readJson('.evidence-private/heldout-snapshot.json');
const seen = new Set([...index.jobs.map(j => j.title), ...previous.jobs.map(j => j.title)]
  .map(title => title.trim().toLowerCase()));
const boards = ['stripe', 'datadog', 'cloudflare'];
const jobs = [];
const shingles = text => {
  const words = normalizeText(normalizeText(text)).toLowerCase().match(/[a-z0-9]+/g) || [];
  return new Set(words.slice(0, -4).map((_, i) => words.slice(i, i + 5).join(' ')));
};
const acceptedText = [];
const similar = candidate => acceptedText.some(prior => {
  let overlap = 0;
  for (const word of candidate) if (prior.has(word)) overlap++;
  return overlap / Math.max(1, candidate.size + prior.size - overlap) >= 0.65;
});
for (const board of boards) {
  if (jobs.length) await new Promise(resolve => setTimeout(resolve, 1500));
  const url = 'https://boards-api.greenhouse.io/v1/boards/' + board + '/jobs?content=true';
  const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error('Board request failed: ' + board + ' HTTP ' + response.status);
  const data = await response.json();
  if (!Array.isArray(data.jobs)) throw new Error('Invalid board response');
  let count = 0;
  for (const job of [...data.jobs].sort((a, b) => b.id - a.id)) {
    const title = String(job.title || '').trim();
    const location = String(job.location?.name || '').trim();
    const key = title.toLowerCase();
    if (count >= 8) break;
    if (!job.id || !job.content || !job.absolute_url || seen.has(key) ||
        !/engineer|developer|scientist|architect/i.test(title) ||
        !/remote|distributed/i.test(location + ' ' + title)) continue;
    const signature = shingles(job.content);
    if (similar(signature)) continue;
    seen.add(key);
    acceptedText.push(signature);
    jobs.push({ id: job.absolute_url, board, title, location,
      description: normalizeText(job.content).slice(0, 18000) });
    count++;
  }
  console.log(board, count, 'distinct postings');
}
if (jobs.length < 12) throw new Error('Too few distinct postings for this study.');
const snapshot = {
  collectedAt: new Date().toISOString(),
  baselineCommit: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  source: 'Greenhouse public Job Board API',
  selection: 'Up to eight remote-labelled engineering postings per board, descending ID, excluding indexed or reviewed titles and 5-word shingle Jaccard similarity of 0.65 or higher.',
  boards, jobs
};
await mkdir('.evidence-private', { recursive: true });
await writeFile(output, JSON.stringify(snapshot, null, 2) + '\n', { flag: 'wx' });
console.log('Frozen private sample:', jobs.length, 'postings from', boards.length, 'boards.');
