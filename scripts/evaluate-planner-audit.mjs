import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { classifySkillEvidence, normalizeText } from '../src/lib/matching.js';

const path = process.argv.includes('--snapshot') ? process.argv[process.argv.indexOf('--snapshot') + 1]
  : '.evidence-private/planner-audit-20261220.json';
const bytes = await readFile(path);
const frozen = JSON.parse(await readFile('evidence/benchmarks/planner-audit-cases.json', 'utf8'));
const hash = createHash('sha256').update(bytes).digest('hex');
if (hash !== frozen.snapshotSha256) throw new Error('Private snapshot hash mismatch');
const jobs = new Map(JSON.parse(bytes).jobs.map(job => [job.id, job]));
const confusion = {};
const results = frozen.cases.flatMap(row => {
  const job = jobs.get(row.id);
  if (!job) throw new Error('Missing audit case ' + row.id);
  const evidence = classifySkillEvidence(normalizeText(job.description), job.title);
  return Object.entries(row.expected).map(([skill, expected]) => {
    const actual = evidence[skill] || 'missing';
    confusion[expected] ||= {};
    confusion[expected][actual] = (confusion[expected][actual] || 0) + 1;
    return { id: row.id, skill, expected, actual, passed: actual === expected };
  });
});
const report = { snapshotSha256: hash, collectedAt: frozen.collectedAt, scope: frozen.scope,
  limitations: 'Selected assistant-labeled cues from one source. No independent human review. Not a recall or market-wide accuracy estimate.',
  correct: results.filter(r => r.passed).length, total: results.length, confusion, results };
const output = process.argv.includes('--output') ? process.argv[process.argv.indexOf('--output') + 1] : null;
if (output) await writeFile(output, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ correct: report.correct, total: report.total, confusion }));
