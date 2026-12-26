import { readdir, readFile, access, writeFile } from 'node:fs/promises';

const stages = ['Understand','Plan','Build','Test','Review','Document','Ship','Automate'];
const records = await Promise.all((await readdir('evidence/sessions')).filter(f => f.endsWith('.json'))
  .sort().map(async file => JSON.parse(await readFile('evidence/sessions/' + file, 'utf8'))));
const reviewed = records.filter(record => record.reviewedForPublic === true);
const coverage = Object.fromEntries(stages.map(stage => {
  const matches = reviewed.filter(record => String(record.stage).split(/\s*\/\s*/).includes(stage));
  if (!matches.length) throw new Error('Missing reviewed stage: ' + stage);
  return [stage, { records:matches.length, recent:matches.slice(-4).map(record => record.id) }];
}));
const references = [
  'docs/LOW-HIGH-REVIEW.md', 'docs/JUDGING-PROOF-AUDIT.md', 'docs/REPEATED-EFFORT-REVIEW.md',
  'docs/CONTINUITY-REVIEW.md', 'docs/JUDGE-WALKTHROUGH.md', 'docs/ORIGINALITY-REVIEW.md',
  'docs/USER-STUDY.md', 'docs/RELEASE-READINESS.md', 'docs/EVIDENCE.md', 'AGENTS.md',
  'scripts/evaluate-source-conflicts.mjs', 'src/lib/decision-replay.js',
  'scripts/persona-walkthrough.mjs', 'scripts/workspace-backup-check.mjs',
  'scripts/source-observation-check.mjs', 'evidence/benchmarks/source-conflicts.json'
];
await Promise.all(references.map(path => access(path)));
const report = { reviewedRecords:reviewed.length, stageCoverage:coverage,
  recordsWithObservedModel:reviewed.filter(r => typeof r.model === 'string' && r.model).length,
  recordsWithObservedEffort:reviewed.filter(r => typeof r.reasoningEffort === 'string' && r.reasoningEffort).length,
  recordsWithCapabilityFit:reviewed.filter(r => typeof r.capabilityFit === 'string' && r.capabilityFit).length,
  references, limitation:'Record counts can overlap across stages. File existence does not prove the quality of a claim or a judging score.' };
const output = JSON.stringify(report, null, 2) + '\n';
if (process.argv.includes('--check')) {
  const stored = (await readFile('evidence/benchmarks/judging-evidence-map.json', 'utf8')).replace(/\r\n/g, '\n');
  if (stored !== output) throw new Error('Evidence map is out of date.');
} else if (process.argv.includes('--write')) await writeFile('evidence/benchmarks/judging-evidence-map.json', output);
console.log(JSON.stringify({ reviewedRecords:report.reviewedRecords, stages:Object.keys(coverage).length,
  recordsWithObservedModel:report.recordsWithObservedModel, recordsWithObservedEffort:report.recordsWithObservedEffort }, null, 2));
