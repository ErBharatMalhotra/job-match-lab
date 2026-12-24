import { readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { JOB_FIELDS } from '../src/lib/fields.js';
import * as current from '../src/lib/fields.js';

const fixture = JSON.parse(await readFile('evidence/benchmarks/field-other-review-cases.json', 'utf8'));
const baselineIndex = process.argv.indexOf('--baseline');
const baselineRef = baselineIndex >= 0 ? process.argv[baselineIndex + 1] : null;
if (baselineIndex >= 0 && !baselineRef) throw new Error('--baseline requires a git ref');
const sourceBytes = baselineRef
  ? execFileSync('git', ['show', baselineRef + ':src/lib/fields.js'])
  : await readFile('src/lib/fields.js');
// Normalize line endings so the reviewed-code fingerprint is stable on Windows
// and Linux CI runners.
const source = Buffer.from(sourceBytes.toString().replace(/\r\n/g, '\n'));
const matcher = baselineRef
  ? await import('data:text/javascript;base64,' + source.toString('base64'))
  : current;
const ids = new Set();
for (const item of fixture.cases) {
  if (!item.id || ids.has(item.id)) throw new Error('Missing or duplicate fixture ID: ' + item.id);
  ids.add(item.id);
  if (item.expected === null && !item.exclusionReason) throw new Error('Excluded case needs a reason: ' + item.id);
  if (item.expected !== null && (!Array.isArray(item.expected) || !item.expected.length ||
      item.expected.some(field => !JOB_FIELDS.includes(field)))) {
    throw new Error('Invalid expected field: ' + item.id);
  }
}

const reviewed = fixture.cases.filter(item => item.expected !== null);
const results = reviewed.map(item => {
  const actual = matcher.classifyField(item.title, item.category);
  return { ...item, actual, passed: item.expected.includes(actual) };
});
const passed = results.filter(item => item.passed).length;
const report = {
  method: fixture.method,
  sourceSnapshotGeneratedAt: fixture.sourceSnapshotGeneratedAt,
  sourceSnapshotSha256: fixture.sourceSnapshotSha256,
  limitations: 'Developer-labeled retrospective sample. Multiple plausible fields are accepted, ambiguous titles are excluded, and no independent reviewer or hiring outcome is included.',
  baselineRef,
  matcherSha256: createHash('sha256').update(source).digest('hex'),
  passed,
  total: reviewed.length,
  excluded: fixture.cases.length - reviewed.length,
  results
};
const outputPath = 'evidence/benchmarks/field-other-' + (baselineRef ? 'baseline' : 'validation') + '.json';
const output = JSON.stringify(report, null, 2) + '\n';
if (process.argv.includes('--write')) {
  await writeFile(outputPath, output);
} else if (process.argv.includes('--check')) {
  const saved = await readFile(outputPath, 'utf8');
  if (saved.replace(/\r\n/g, '\n') !== output) throw new Error('Field Other validation report is out of date');
  if (passed !== reviewed.length) process.exitCode = 1;
} else {
  console.log(output);
}
console.log(`${passed}/${reviewed.length} labeled cases passed; ${fixture.cases.length - reviewed.length} ambiguous cases excluded.`);
for (const result of results.filter(item => !item.passed)) {
  console.log(`${result.source}: ${result.title} => ${result.actual}; expected ${result.expected.join(' / ')}`);
}
