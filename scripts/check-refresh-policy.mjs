import { readFile, appendFile } from 'node:fs/promises';
import { refreshPolicy, MIN_REFRESH_INTERVAL } from '../src/lib/refresh-policy.js';

const mode = process.argv[2];
if (!['primary', 'recovery'].includes(mode)) throw new Error('Expected primary or recovery');
const { GITHUB_REPOSITORY: repo, GITHUB_TOKEN: token, GITHUB_RUN_ID: current, GITHUB_RUN_ATTEMPT: attempt } = process.env;
if (!repo || !token || !current) throw new Error('GitHub Actions context is required');
const base = process.env.GITHUB_API_URL || 'https://api.github.com';
async function api(path) {
  const response = await fetch(base + '/repos/' + repo + '/actions/' + path, {
    headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'User-Agent': 'JobMatchLab' },
    signal: AbortSignal.timeout(30000)
  });
  if (!response.ok) throw new Error('GitHub Actions API HTTP ' + response.status);
  return response.json();
}
const now = Date.now();
const runs = [];
for (let page = 1; page <= 10; page++) {
  const data = await api('workflows/sync.yml/runs?per_page=50&page=' + page);
  if (!Array.isArray(data.workflow_runs)) throw new Error('Invalid workflow response');
  runs.push(...data.workflow_runs.filter(run => String(run.id) !== current));
  if (data.workflow_runs.length < 50 || Date.parse(data.workflow_runs.at(-1).created_at) < now - MIN_REFRESH_INTERVAL) break;
  if (page === 10) throw new Error('Too many recent workflow runs to verify cooldown');
}
let lastAttemptAt = null;
for (const run of runs) {
  // A queued run can start long after it was created.
  if (Date.parse(run.updated_at || run.created_at) < now - MIN_REFRESH_INTERVAL) continue;
  const data = await api('runs/' + run.id + '/jobs?per_page=100');
  if (!Array.isArray(data.jobs)) throw new Error('Invalid jobs response');
  for (const job of data.jobs) for (const step of job.steps || []) {
    if (step.name === 'Refresh feeds' && step.started_at && step.status !== 'queued' && step.conclusion !== 'skipped') {
      if (!lastAttemptAt || Date.parse(step.started_at) > Date.parse(lastAttemptAt)) lastAttemptAt = step.started_at;
    }
  }
}
const active = runs.some(run => ['queued', 'in_progress', 'requested', 'waiting', 'pending'].includes(run.status));
const snapshot = JSON.parse(await readFile('src/data/jobs.json', 'utf8'));
const result = mode === 'primary' && Number(attempt || 1) > 1
  ? { allow: false, reason: 'Reruns cannot repeat feed requests; use a new scheduled run after cooldown' }
  : refreshPolicy({ mode, snapshot, lastAttemptAt, active, now });
console.log(JSON.stringify({ ...result, lastAttemptAt, active }, null, 2));
if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, 'allow=' + result.allow + '\n');
