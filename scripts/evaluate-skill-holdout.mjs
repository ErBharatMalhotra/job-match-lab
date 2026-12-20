import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { classifySkillEvidence, normalizeText } from '../src/lib/matching.js';

const arg = name => process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : undefined;
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const canonical = bytes => bytes.toString('utf8').replace(/\r\n/g, '\n');
const bytes = await readFile(arg('--snapshot') || '.evidence-private/skill-holdout-20261220.json');
const labelBytes = await readFile('evidence/benchmarks/skill-holdout-cases.json');
const labels = JSON.parse(labelBytes);
if (hash(bytes) !== labels.snapshotSha256) throw new Error('Snapshot hash mismatch');
const original = execFileSync('git', ['show', `${labels.baselineCommit}:src/lib/matching.js`]);
const current = await readFile('src/lib/matching.js');
if (canonical(current) !== canonical(original)) throw new Error('Matcher changed since holdout freeze. Preserve this result and use a separate regression study.');
const jobs = new Map(JSON.parse(bytes).jobs.map(job => [job.id, job]));
const confusion = {}, byBoard = {};
const results = labels.cases.flatMap(row => {
  const job = jobs.get(row.id);
  if (!job) throw new Error('Missing posting ' + row.id);
  const evidence = classifySkillEvidence(normalizeText(job.description), job.title);
  return Object.entries(row.expected).map(([skill, expected]) => {
    const actual = evidence[skill] || 'missing';
    confusion[expected] ||= {};
    confusion[expected][actual] = (confusion[expected][actual] || 0) + 1;
    byBoard[row.board] ||= { correct: 0, total: 0 };
    byBoard[row.board].total++;
    if (actual === expected) byBoard[row.board].correct++;
    return { id: row.id, board: row.board, skill, expected, actual, passed: actual === expected };
  });
});
const perClass = Object.fromEntries(['required','preferred','mentioned','missing'].map(label => {
  const tp = results.filter(r => r.expected === label && r.actual === label).length;
  const support = results.filter(r => r.expected === label).length;
  const predicted = results.filter(r => r.actual === label).length;
  return [label, { support, predicted, truePositive: tp, precision: predicted ? tp / predicted : null, recall: support ? tp / support : null }];
}));
const report = { schemaVersion: 1, baselineCommit: labels.baselineCommit, matcherGitSha256: hash(canonical(original)),
  snapshotSha256: hash(bytes), labelsSha256: hash(canonical(labelBytes)), collectedAt: labels.collectedAt,
  scope: `${labels.cases.length} postings across ${new Set(labels.cases.map(row => row.board)).size} Greenhouse boards. See cases for selection and failed boards.`,
  limitations: 'Assistant-labeled selected cues, no independent human adjudication. Nonrepresentative remote-labelled postings. Same source platform and overlapping employer templates. Metrics do not measure all-skill recall or eligibility.',
  correct: results.filter(r => r.passed).length, total: results.length, confusion, perClass, byBoard, results };
if (arg('--output')) await writeFile(arg('--output'), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ correct: report.correct, total: report.total, perClass, byBoard, errors: results.filter(r => !r.passed) }, null, 2));
