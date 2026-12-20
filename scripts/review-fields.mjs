import { readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import * as current from '../src/lib/fields.js';

const baselineRef = process.argv.includes('--baseline') ? 'b2bf2e7' : null;
const source = baselineRef
  ? execFileSync('git', ['show', baselineRef + ':src/lib/fields.js'])
  : await readFile('src/lib/fields.js');
const matcher = baselineRef ? await import('data:text/javascript;base64,' + source.toString('base64')) : current;
const fixture = JSON.parse(await readFile('evidence/benchmarks/field-review-cases.json', 'utf8'));
const results = fixture.cases.filter(c => c.expected).map(c => {
  const actual = matcher.classifyField(c.title, c.category);
  return { ...c, actual, passed: c.expected.includes(actual) };
});
const passed = results.filter(r => r.passed).length;
const report = {
  method: fixture.method, limitations: 'Small developer-labeled sample from one snapshot. Ambiguous cases accept multiple fields. No independent review.',
  matcherSha256: createHash('sha256').update(source).digest('hex'),
  passed, total: results.length, excluded: fixture.cases.length - results.length, results
};
await writeFile('evidence/benchmarks/field-' + (baselineRef ? 'baseline' : 'regression') + '.json', JSON.stringify(report, null, 2) + '\n');
console.log(passed + '/' + results.length + ' field cases passed; ' + report.excluded + ' excluded.');
for (const r of results.filter(r => !r.passed)) console.log(r.title, '=>', r.actual, 'expected', r.expected.join(' / '));
if (process.argv.includes('--check') && passed !== results.length) process.exitCode = 1;
