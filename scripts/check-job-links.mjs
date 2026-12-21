import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { lookup } from 'node:dns/promises';
import { allowedLink, linkResult, publicAddress } from '../src/lib/link-health.js';

const hash = value => createHash('sha256').update(String(value)).digest('hex');
const snapshot = JSON.parse(await readFile('src/data/jobs.json', 'utf8'));
const perSource = Number(process.env.LINKS_PER_SOURCE || 2);
if (!Number.isInteger(perSource) || perSource < 1 || perSource > 5) throw new Error('LINKS_PER_SOURCE must be 1–5');
const groups = new Map();
for (const job of snapshot.jobs.filter(j => j.feedState === 'seen' && allowedLink(j.url))) {
  if (!groups.has(job.source)) groups.set(job.source, []);
  groups.get(job.source).push(job);
}
const sample = [...groups.values()].flatMap(jobs =>
  jobs.sort((a, b) => hash(a.id).localeCompare(hash(b.id))).slice(0, perSource));

async function check(job) {
  let url = job.url;
  const base = { source: job.source, postingHash: hash(job.id) };
  try {
    for (let hop = 0; hop <= 4; hop++) {
      if (!allowedLink(url)) throw new Error('Destination rejected');
      const host = new URL(url).hostname.replace(/^\[|\]$/g, '');
      const addresses = await lookup(host, { all: true });
      if (!addresses.length || addresses.some(item => !publicAddress(item.address))) throw new Error('Nonpublic destination');
      const options = { redirect: 'manual', signal: AbortSignal.timeout(10000),
        headers: { 'User-Agent': 'JobMatchLab-LinkAudit/1.0', Range: 'bytes=0-0' } };
      let response = await fetch(url, { ...options, method: 'HEAD' });
      if ([405, 501].includes(response.status)) {
        response = await fetch(url, { ...options, method: 'GET' });
        await response.body?.cancel();
      }
      if ([301, 302, 303, 307, 308].includes(response.status)) {
        const next = response.headers.get('location');
        if (!next) throw new Error('Redirect without location');
        url = new URL(next, url).href;
        continue;
      }
      return { ...base, status: response.status, result: linkResult(response.status), redirects: hop };
    }
    throw new Error('Redirect limit');
  } catch (error) {
    return { ...base, status: null, result: 'inconclusive', reason: error.name === 'TimeoutError' ? 'timeout' : 'request failed' };
  }
}
const results = [];
for (let i = 0; i < sample.length; i += 3) results.push(...await Promise.all(sample.slice(i, i + 3).map(check)));
const counts = Object.fromEntries(['reachable', 'missing', 'inconclusive'].map(key =>
  [key, results.filter(item => item.result === key).length]));
const report = { checkedAt: new Date().toISOString(), snapshotAt: snapshot.generatedAt,
  method: 'Deterministic per-source sample, bounded HEAD requests with limited redirects. HTTP reachability does not establish vacancy.',
  perSource, counts, results };
await writeFile(process.env.LINK_AUDIT_OUTPUT || 'evidence/benchmarks/link-health.json', JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ sampled: results.length, counts }, null, 2));
if (process.argv.includes('--fail-on-missing') && counts.missing > 0) process.exitCode = 1;
