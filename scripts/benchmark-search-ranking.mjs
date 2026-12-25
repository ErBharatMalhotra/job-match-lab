import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { performance } from 'node:perf_hooks';
import { groupListings, listingForSource } from '../src/lib/listings.js';
import { postingFreshness } from '../src/lib/freshness.js';
import { locationStatus, skillCoverage } from '../src/lib/matching.js';
import { matchesSearch, rankSearchResults } from '../src/lib/saved-searches.js';

const snapshot = JSON.parse(await readFile(new URL('../src/data/jobs.json', import.meta.url), 'utf8'));
const now = Date.parse(snapshot.generatedAt);
const jobs = groupListings(snapshot.jobs, now);
const profile = { country:'India', skills:['SQL', 'Python'], isSample:false };
const sources = ['all', ...new Set(jobs.flatMap(j => [j.source, ...(j.alternates || []).map(a => a.source)]))];
const results = [];
for (const source of sources) {
  const rows = jobs.filter(job => matchesSearch(job, { source }, now));
  const baseline = () => [...rows].sort((a, b) => {
    const x = listingForSource(a, source), y = listingForSource(b, source);
    const recent = Number(postingFreshness(y, now) === 'recent') - Number(postingFreshness(x, now) === 'recent');
    if (recent) return recent;
    const location = Number(locationStatus(y.location, profile.country) === 'supported') -
      Number(locationStatus(x.location, profile.country) === 'supported');
    return location || skillCoverage(y, profile.skills).ratio - skillCoverage(x, profile.skills).ratio;
  });
  const optimized = () => rankSearchResults(rows, source, profile, now);
  assert.deepEqual(optimized().map(j => j.id), baseline().map(j => j.id));
  const timings = { baseline:[], optimized:[] };
  for (let i = 0; i < 5; i++) {
    for (const [name, run] of i % 2 ? [['optimized', optimized], ['baseline', baseline]] : [['baseline', baseline], ['optimized', optimized]]) {
      const start = performance.now();
      run();
      timings[name].push(performance.now() - start);
    }
  }
  const median = values => Number([...values].sort((a, b) => a - b)[2].toFixed(2));
  results.push({ source, rows:rows.length, baselineMs:median(timings.baseline), optimizedMs:median(timings.optimized) });
}
console.log(JSON.stringify({ snapshotAt:snapshot.generatedAt, method:'Median of five local ranking runs; order checked against prior comparator.', results }, null, 2));
