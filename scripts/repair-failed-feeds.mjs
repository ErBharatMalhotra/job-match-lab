import { readFile, writeFile, rename } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { additionalSources } from './additional-sources.mjs';
import { createFeedRequester, sourceBackoff, sourceRequestBudget } from '../src/lib/feed-request-policy.js';
import { readFeedJson } from '../src/lib/feed-response.js';
import { mergeTargetedRecovery } from '../src/lib/targeted-feed-recovery.js';
import { verifyRefreshedIndex } from '../src/lib/refresh-verification.js';

const file = 'src/data/jobs.json';
const previous = JSON.parse(await readFile(file, 'utf8'));
const allowed = new Set(['Arbeitnow UK', 'RemoShift', 'RemoteCategory']);
const requester = createFeedRequester({ previousStatuses:previous.sourceStatus,
  headers:{ 'User-Agent':'JobMatchLab/1.0 (scheduled public feed reader)', Accept:'application/json' } });
let name = '', count = 0;
const request = url => {
  if (++count > sourceRequestBudget(name)) throw new Error('Source request budget exhausted');
  return requester(url);
};
const sources = additionalSources(async url => readFeedJson(await request(url)), async url => (await request(url)).text());
const incoming = [], attempts = [];
for (const [source, fetchJobs] of sources) {
  const prior = previous.sourceStatus.find(s => s.source === source);
  if (!allowed.has(source) || prior?.state !== 'failed' || Date.parse(prior.retryAt || '') > Date.now()) continue;
  name = source; count = 0;
  try {
    const jobs = (await fetchJobs()).filter(Boolean).filter(job => job.remote !== false).map(job => ({
      ...job, sourceKey:source.toLowerCase(),
      ...(job.description ? { descriptionHash:createHash('sha256').update(job.description).digest('hex') } : {})
    }));
    incoming.push(...jobs);
    attempts.push({ source, state:'ok', records:jobs.length, requests:count, checkedAt:new Date().toISOString() });
    console.log(source, 'recovered', jobs.length);
  } catch (error) {
    attempts.push({ source, state:'failed', error:error.message, requests:count,
      checkedAt:new Date().toISOString(), ...sourceBackoff(prior, error) });
    console.error(source, error.message);
  }
}
if (!attempts.length) { console.log('No eligible failed sources'); process.exit(0); }
const current = mergeTargetedRecovery(previous, incoming, attempts, new Date().toISOString());
const check = verifyRefreshedIndex(previous, current);
if (!check.valid) throw new Error(check.errors.join('; '));
console.log(JSON.stringify(check.counts));
if (process.argv.includes('--write')) {
  await writeFile(file + '.tmp', JSON.stringify(current, null, 2) + '\n');
  await rename(file + '.tmp', file);
} else console.log('Dry run. Pass --write to publish the local snapshot.');
