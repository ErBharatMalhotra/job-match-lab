import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fromHimalayas, fromJobicy, fromRemotive, fromRemoteOK, fromGreenhouse, fromLever, fromAshby, fromSmartRecruiters } from '../src/lib/adapters.js';
import { deduplicate } from '../src/lib/matching.js';
import { comparePosting } from '../src/lib/changes.js';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const output = root + '/src/data/jobs.json';
const results = [];
const status = [];
const techTitle = /engineer|developer|software|frontend|front.end|backend|back.end|full.stack|data scien|data analy|devops|cloud|machine learning|product design|security|quality assurance|\bqa\b|technical|architect|\bsre\b|\bit\b/i;
const headers = { 'User-Agent': 'JobMatchLab/1.0 (scheduled public feed reader)', Accept: 'application/json' };

async function get(url) {
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error('HTTP ' + response.status + (response.headers.get('retry-after') ? ' retry-after=' + response.headers.get('retry-after') : ''));
  return response.json();
}

async function run(name, fetchJobs) {
  try {
    const jobs = (await fetchJobs()).filter(Boolean).filter(j => j.remote !== false && techTitle.test(j.title));
    const checkedAt = new Date().toISOString();
    results.push(...jobs.map(job => ({ ...job, lastCheckedAt: checkedAt })));
    status.push({ source: name, state: 'ok', records: jobs.length, checkedAt: new Date().toISOString() });
    console.log(name, jobs.length, 'technology postings');
  } catch (error) {
    status.push({ source: name, state: 'failed', error: error.message, checkedAt: new Date().toISOString() });
    console.error(name, error.message);
  }
}

await run('Himalayas', async () => {
  const jobs = [];
  let cursor;
  for (let page = 0; page < 5; page++) {
    const url = new URL('https://himalayas.app/jobs/api');
    url.searchParams.set('limit', '20');
    if (cursor) url.searchParams.set('cursor', cursor);
    const data = await get(url);
    jobs.push(...(data.jobs || []).map(fromHimalayas));
    cursor = data.nextCursor;
    if (!cursor) break;
  }
  for (const query of ['software', 'frontend', 'data engineer', 'devops']) {
    const url = new URL('https://himalayas.app/jobs/api/search');
    url.searchParams.set('q', query);
    url.searchParams.set('country', 'IN');
    url.searchParams.set('sort', 'recent');
    const data = await get(url);
    jobs.push(...(data.jobs || []).map(fromHimalayas));
  }
  return jobs;
});
await run('Jobicy', async () => {
  const data = await get('https://jobicy.com/api/jobs?count=100');
  return (data.jobs || []).map(fromJobicy);
});
await run('Remotive', async () => {
  const data = await get('https://remotive.com/api/remote-jobs?category=software-dev');
  return (data.jobs || []).map(fromRemotive);
});
await run('Remote OK', async () => {
  const data = await get('https://remoteok.com/api');
  return Array.isArray(data) ? data.filter(j => j.id && j.position).map(fromRemoteOK) : [];
});

const config = JSON.parse(await readFile(root + '/config/company-boards.json', 'utf8'));
for (const board of config.boards.filter(b => b.enabled)) {
  const slug = encodeURIComponent(board.slug);
  await run(board.provider + ':' + board.slug, async () => {
    if (board.provider === 'greenhouse') {
      const d = await get('https://boards-api.greenhouse.io/v1/boards/' + slug + '/jobs?content=true');
      return d.jobs.map(j => fromGreenhouse(j, board.company));
    }
    if (board.provider === 'lever') {
      const d = await get('https://api.lever.co/v0/postings/' + slug + '?mode=json');
      return d.map(j => fromLever(j, board.company));
    }
    if (board.provider === 'ashby') {
      const d = await get('https://api.ashbyhq.com/posting-api/job-board/' + slug);
      return d.jobs.map(j => fromAshby(j, board.company));
    }
    if (board.provider === 'smartrecruiters') {
      const d = await get('https://api.smartrecruiters.com/v1/companies/' + slug + '/postings?limit=100');
      return (d.content || []).map(j => fromSmartRecruiters(j, board.company));
    }
    throw new Error('Unknown board provider');
  });
}

// Preserve previously indexed data for a failed provider, with its old timestamp.
let previous = { jobs: [], sourceStatus: [] };
try { previous = JSON.parse(await readFile(output, 'utf8')); } catch {}
const failed = new Set(status.filter(s => s.state === 'failed').map(s => s.source.split(':')[0]));
const retained = previous.jobs.filter(j => failed.has(j.source) || failed.has(j.source.toLowerCase()));
if (!status.some(s => s.state === 'ok')) throw new Error('All sources failed; keeping existing index');
const previousById = new Map(previous.jobs.map(job => [job.id, job]));
const jobs = deduplicate([...results, ...retained]).map(job => {
  if (job.description) job.descriptionHash = createHash('sha256').update(job.description).digest('hex');
  const old = previousById.get(job.id);
  const change = comparePosting(old, job, job.lastCheckedAt);
  const history = old?.changes || [];
  const { description, ...metadata } = job;
  return { ...metadata, changes: change ? [change, ...history].slice(0, 5) : history };
}).sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''));
await mkdir(dirname(output), { recursive: true });
await writeFile(output, JSON.stringify({ generatedAt: new Date().toISOString(), sourceStatus: status, jobs }, null, 2) + '\n');
console.log('Wrote', jobs.length, 'jobs to', output);
