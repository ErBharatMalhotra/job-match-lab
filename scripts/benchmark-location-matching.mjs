// Compare location decisions against a frozen Git revision on the same index.
import { execFileSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { performance } from 'node:perf_hooks';
import { createHash } from 'node:crypto';
import { locationStatus } from '../src/lib/matching.js';
import { COUNTRIES } from '../src/lib/scenarios.js';

const revision = process.argv[2];
if (!/^[a-f0-9]{40}$/.test(revision || '')) throw new Error('Supply a full baseline commit.');
const source = execFileSync('git', ['show', revision + ':src/lib/matching.js'], { encoding:'utf8' })
  .replace("'./fields.js'", JSON.stringify(pathToFileURL(process.cwd() + '/src/lib/fields.js').href));
const baseline = (await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'))).locationStatus;
const indexBytes = await readFile('src/data/jobs.json');
const index = JSON.parse(indexBytes);
const locations = [...new Set(index.jobs.map(job => job.location))];
const fixtures = [...locations, 'Indianapolis, IN, United States', 'Worldwide except India',
  'USA, Canada, USA timezones', 'Remote', 'UK only', 'Worldwide', 'Europe'];
let comparisons = 0;
for (const location of fixtures) for (const country of COUNTRIES) {
  const before = baseline(location, country), after = locationStatus(location, country);
  if (before !== after) throw new Error(`Location decision changed: ${location} / ${country}: ${before} -> ${after}`);
  comparisons++;
}
const run = fn => {
  let supported = 0;
  const start = performance.now();
  for (const job of index.jobs) for (const country of COUNTRIES)
    supported += Number(fn(job.location, country) === 'supported');
  return { milliseconds:Math.round(performance.now() - start), supported };
};
const rounds = [];
for (let i = 0; i < 3; i++) {
  const before = run(baseline), after = run(locationStatus);
  if (before.supported !== after.supported) throw new Error('Index counts differ.');
  rounds.push({ before, after });
}
const report = { baseline:revision, indexSha256:createHash('sha256').update(indexBytes).digest('hex'),
  node:process.version, jobs:index.jobs.length,
  distinctLocations:locations.length, countries:COUNTRIES.length, comparisons, rounds,
  limitation:'Local Node timings include JIT and machine load. No browser latency claim.' };
const output = process.argv[3];
if (output) await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag:'wx' });
console.log(JSON.stringify(report, null, 2));
