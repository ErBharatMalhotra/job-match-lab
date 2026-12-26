import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile, rename, unlink } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fromHimalayas, fromJobicy, fromRemotive, fromRemoteOK, fromGreenhouse, fromLever, fromAshby, fromSmartRecruiters } from '../src/lib/adapters.js';
import { mergeFeedSnapshots } from '../src/lib/freshness.js';
import { readFeedJson } from '../src/lib/feed-response.js';
import { createFeedRequester, sourceBackoff, sourceRequestBudget } from '../src/lib/feed-request-policy.js';
import { fetchUsajobs, usajobsHeaders } from '../src/lib/usajobs-feed.js';
import { refreshPolicy } from '../src/lib/refresh-policy.js';
import { additionalSources } from './additional-sources.mjs';
import { enabledBoards } from '../src/lib/board-registry.js';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const boardConfig = JSON.parse(await readFile(root + '/config/company-boards.json', 'utf8'));
const boards = enabledBoards(boardConfig);
const output = root + '/src/data/jobs.json';
const results = [];
const status = [];
const headers = { 'User-Agent': 'JobMatchLab/1.0 (scheduled public feed reader)', Accept: 'application/json' };

// Load persisted cooldowns before making any provider request.
let previous = { jobs: [], sourceStatus: [] };
try {
  previous = JSON.parse(await readFile(output, 'utf8'));
  if (!Array.isArray(previous.jobs) || !Array.isArray(previous.sourceStatus)) throw new Error('Invalid existing index');
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
const priorStatus = new Map(previous.sourceStatus.map(s => [s.source.toLowerCase(), s]));
const policy = refreshPolicy({ mode:'primary', snapshot:previous });
if (!policy.allow) { console.log('Feed sync skipped:', policy.reason); process.exit(0); }
const attemptTime = new Date().toISOString();
const guardedRequest = createFeedRequester({ headers, previousStatuses:previous.sourceStatus });
let currentSource = '', sourceRequests = 0;
const request = (url, options) => {
  if (!currentSource || sourceRequests >= sourceRequestBudget(currentSource)) throw new Error('Source request budget exhausted');
  sourceRequests++;
  return guardedRequest(url, options);
};
const get = async url => readFeedJson(await request(url));
const getText = async url => (await request(url)).text();

function list(value, name) {
  if (!Array.isArray(value)) throw new Error('Unexpected response shape for ' + name);
  return value;
}

async function run(name, fetchJobs) {
  const prior = priorStatus.get(name.toLowerCase());
  if (Date.parse(prior?.retryAt || '') > Date.now()) {
    status.push({ ...prior, source:name, state:'failed', skipped:true, requests:0, checkedAt:new Date().toISOString(),
      error:'Source cooldown active' });
    console.log(name, 'skipped until', prior.retryAt);
    return;
  }
  currentSource = name; sourceRequests = 0;
  try {
    const jobs = (await fetchJobs()).filter(Boolean).filter(j => j.remote !== false);
    const checkedAt = new Date().toISOString();
    results.push(...jobs.map(job => ({ ...job, sourceKey: name.toLowerCase() })));
    status.push({ source: name, state:'ok', records:jobs.length, requests:sourceRequests, checkedAt });
    console.log(name, jobs.length, 'remote postings');
  } catch (error) {
    status.push({ source: name, state:'failed', requests:sourceRequests, error:error.message, checkedAt:new Date().toISOString(),
      ...sourceBackoff(prior, error) });
    console.error(name, error.message);
  } finally { currentSource = ''; }
}

await run('Himalayas', async () => {
  const jobs = [];
  let cursor;
  for (let page = 0; page < 5; page++) {
    const url = new URL('https://himalayas.app/jobs/api');
    url.searchParams.set('limit', '20');
    if (cursor) url.searchParams.set('cursor', cursor);
    const data = await get(url);
    jobs.push(...list(data.jobs, 'Himalayas').map(fromHimalayas));
    cursor = data.nextCursor;
    if (!cursor) break;
  }
  for (const query of ['software', 'design', 'marketing', 'sales', 'customer support', 'finance',
    'accounting', 'operations', 'education', 'healthcare', 'human resources', 'legal',
    'project manager', 'management analyst', 'business intelligence']) {
    const url = new URL('https://himalayas.app/jobs/api/search');
    url.searchParams.set('q', query);
    url.searchParams.set('sort', 'recent');
    const data = await get(url);
    jobs.push(...list(data.jobs, 'Himalayas').map(fromHimalayas));
  }
  return jobs;
});
await run('Jobicy', async () => {
  const data = await get('https://jobicy.com/api/jobs?count=100');
  return list(data.jobs, 'Jobicy').map(fromJobicy);
});
await run('Remotive', async () => {
  const data = await get('https://remotive.com/api/remote-jobs');
  return list(data.jobs, 'Remotive').map(fromRemotive);
});
await run('Remote OK', async () => {
  const data = await get('https://remoteok.com/api');
  return list(data, 'Remote OK').filter(j => j.id && j.position).map(fromRemoteOK);
});

for (const [name, fetchJobs] of additionalSources(get, getText)) await run(name, fetchJobs);

const federalHeaders = usajobsHeaders(process.env.USAJOBS_API_KEY, process.env.USAJOBS_EMAIL);
if (federalHeaders) await run('USAJOBS', () => fetchUsajobs(request, readFeedJson, federalHeaders));
else if (priorStatus.has('usajobs')) await run('USAJOBS', async () => {
  throw new Error('USAJOBS credentials unavailable');
});

for (const board of boards) {
  const slug = encodeURIComponent(board.slug);
  await run(board.provider + ':' + board.slug, async () => {
    if (board.provider === 'greenhouse') {
      const d = await get('https://boards-api.greenhouse.io/v1/boards/' + slug + '/jobs?content=true');
      return list(d.jobs, 'Greenhouse').map(j => fromGreenhouse(j, board.company));
    }
    if (board.provider === 'lever') {
      const d = await get('https://api.lever.co/v0/postings/' + slug + '?mode=json');
      return list(d, 'Lever').map(j => fromLever(j, board.company));
    }
    if (board.provider === 'ashby') {
      const d = await get('https://api.ashbyhq.com/posting-api/job-board/' + slug);
      return list(d.jobs, 'Ashby').map(j => fromAshby(j, board.company));
    }
    if (board.provider === 'smartrecruiters') {
      const d = await get('https://api.smartrecruiters.com/v1/companies/' + slug + '/postings?limit=100');
      return list(d.content, 'SmartRecruiters').map(j => fromSmartRecruiters(j, board.company));
    }
    throw new Error('Unknown board provider');
  });
}

// Keep the last known observations when a feed fails or omits a posting.
// Older indexes predate per-board source keys.
previous.jobs = previous.jobs.map(job => {
  if (job.sourceKey) return job;
  const board = boardConfig.boards.find(b => b.provider.toLowerCase() === job.source.toLowerCase() && b.company === job.company);
  return { ...job, sourceKey: board ? (board.provider + ':' + board.slug).toLowerCase() : job.source.toLowerCase() };
});
const incoming = results.map(job => ({
  ...job, ...(job.description ? { descriptionHash: createHash('sha256').update(job.description).digest('hex') } : {})
}));
const index = mergeFeedSnapshots(previous, incoming, status);
index.lastFeedAttemptAt = attemptTime;
await mkdir(dirname(output), { recursive: true });
const serialized = JSON.stringify(index, null, 2) + '\n';
await writeFile(output + '.tmp', serialized);
try {
  await rename(output + '.tmp', output);
} catch (error) {
  // Windows file watchers can deny replacement while allowing a write.
  if (!['EPERM', 'EACCES', 'EEXIST'].includes(error.code)) throw error;
  await writeFile(output, serialized);
  await unlink(output + '.tmp');
}
console.log('Wrote', index.jobs.length, 'jobs to', output);
if (!status.some(s => s.state === 'ok')) {
  console.error('All sources failed. Retained eligible cached observations and recorded the outage.');
  process.exitCode = 2;
}
