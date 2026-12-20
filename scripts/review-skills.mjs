import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { classifySkillEvidence } from '../src/lib/matching.js';

const args = process.argv.slice(2);
const option = name => args[args.indexOf(name) + 1];
if (!args.includes('--snapshot') || !option('--snapshot')) {
  console.error('Provide --snapshot with a private JSON snapshot of {id,title,description} records.');
  process.exit(1);
}
const readJson = async path => JSON.parse((await readFile(path, 'utf8')).replace(/^\uFEFF/, ''));
const snapshot = await readJson(option('--snapshot'));
const cases = await readJson(new URL('../evidence/benchmarks/skill-review-cases.json', import.meta.url));
const baseline = args.includes('--baseline')
  ? (await import(pathToFileURL(resolve(option('--baseline'))).href)).classifySkillEvidence : null;
const results = [];
for (const row of cases) {
  const job = snapshot.find(j => j.id === row.id);
  if (!job) throw new Error('Missing snapshot record: ' + row.id);
  const actual = classifySkillEvidence(job.description, job.title);
  const prior = baseline?.(job.description, job.title);
  for (const [skill, expected] of Object.entries(row.expected)) {
    results.push({ id: row.id, skill, expected, actual: actual[skill] || 'missing',
      ...(prior ? { baseline: prior[skill] || 'missing' } : {}) });
  }
}
const passed = results.filter(r => r.actual === r.expected).length;
const report = { generatedAt: new Date().toISOString(),
  scope: 'Hand-labeled skill cues in four selected Himalayas postings. Labels describe explicit individual skill cues.',
  limitations: 'Small, non-random, assistant-labeled sample. Raw source text is kept private. No independent validation.',
  passed, total: results.length,
  ...(baseline ? { baselinePassed: results.filter(r => r.baseline === r.expected).length } : {}), results };
await writeFile(new URL('../evidence/benchmarks/skill-review.json', import.meta.url), JSON.stringify(report, null, 2) + '\n');
console.log(passed + '/' + results.length + ' reviewed skill labels matched.' + (baseline ? ' Baseline: ' + report.baselinePassed : ''));
if (passed !== results.length) process.exitCode = 1;
