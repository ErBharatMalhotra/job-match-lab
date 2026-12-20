import { readFile, writeFile } from 'node:fs/promises';
import { locationStatus } from '../src/lib/matching.js';

const fixture = JSON.parse(await readFile(new URL('../evidence/benchmarks/location-review-cases.json', import.meta.url), 'utf8'));
const results = fixture.map(row => {
  const actual = locationStatus(row.location, row.country);
  return { ...row, actual, passed: actual === row.expected };
});
const passed = results.filter(row => row.passed).length;
const report = {
  generatedAt: new Date().toISOString(),
  scope: 'Hand-reviewed location labels from the stored job feed snapshot. Labels describe location text only, not work authorization.',
  limitations: 'Small, non-random sample. Repeated postings test different countries. No independent human review.',
  passed, total: results.length, results
};
await writeFile(new URL('../evidence/benchmarks/location-review.json', import.meta.url), JSON.stringify(report, null, 2) + '\n');
console.log(passed + '/' + results.length + ' reviewed location cases passed.');
for (const row of results.filter(row => !row.passed)) console.log(row.location, '/', row.country, 'expected', row.expected, 'got', row.actual);
if (passed !== results.length) process.exitCode = 1;
