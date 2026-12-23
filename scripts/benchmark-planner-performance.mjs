import { readFile } from 'node:fs/promises';
import { performance } from 'node:perf_hooks';
import { buildDecision, refineDecision } from '../src/lib/decision.js';

const snapshot = JSON.parse(await readFile('src/data/jobs.json', 'utf8'));
const now = Date.parse(snapshot.generatedAt);
const profile = { country: 'India', skills: ['JavaScript', 'React', 'Git'] };
const options = { now, field: 'all', budget: 40, basis: 'mentions' };
const results = [];
for (const [name, run] of [['standard', buildDecision], ['broader', refineDecision]]) {
  run(snapshot.jobs, profile, options);
  const times = [];
  for (let i = 0; i < 5; i++) {
    const start = performance.now();
    run(snapshot.jobs, profile, options);
    times.push(Math.round(performance.now() - start));
  }
  times.sort((a, b) => a - b);
  results.push({ name, medianMs: times[2], maxMs: times[4], samplesMs: times });
}
console.log(JSON.stringify({ postings: snapshot.jobs.length, runs: results,
  limitation: 'Node timings on this machine. Browser worker and device performance can differ.' }, null, 2));
