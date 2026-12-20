import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const arg = name => process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : undefined;
const bytes = await readFile(arg('--snapshot') || '.evidence-private/external-validation-deduplicated.json');
const frozen = JSON.parse(await readFile('evidence/benchmarks/external-cases.json', 'utf8'));
const errata = JSON.parse(await readFile('evidence/benchmarks/external-errata.json', 'utf8'));
const hash = createHash('sha256').update(bytes).digest('hex');
if (hash !== frozen.snapshotSha256) throw new Error('Snapshot hash mismatch');
const current = process.argv.includes('--current');
const matcherCommit = current ? execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim() : frozen.baselineCommit;
const workingTreeModified = current && Boolean(execFileSync('git', ['status', '--porcelain', '--', 'src/lib/matching.js'], { encoding: 'utf8' }).trim());
const source = current ? await readFile('src/lib/matching.js') :
  execFileSync('git', ['show', matcherCommit + ':src/lib/matching.js']);
const matcher = current ? await import('../src/lib/matching.js') :
  await import('data:text/javascript;base64,' + source.toString('base64'));
const jobs = new Map(JSON.parse(bytes.toString('utf8')).jobs.map(job => [job.id, job]));
let locationCorrect = 0, skillCorrect = 0, skillTotal = 0;
const confusion = {};
const results = frozen.cases.map(item => {
  const job = jobs.get(item.id);
  if (!job) throw new Error('Missing posting: ' + item.id);
  const actualLocation = matcher.locationStatus(job.location, item.country);
  if (actualLocation === item.expectedLocation) locationCorrect++;
  const description = current ? matcher.normalizeText(job.description) : job.description;
  const evidence = matcher.classifySkillEvidence(description, job.title);
  const skills = item.skills.map(({ skill, expected }) => {
    const actual = evidence[skill] || 'missing';
    skillTotal++;
    if (actual === expected) skillCorrect++;
    confusion[expected] ||= {};
    confusion[expected][actual] = (confusion[expected][actual] || 0) + 1;
    return { skill, expected, actual };
  });
  return { id: item.id, expectedLocation: item.expectedLocation, actualLocation, skills };
});
const report = {
  schemaVersion: 1, evaluatedAt: new Date().toISOString(), matcherCommit, workingTreeModified,
  mode: current ? 'Post-tuning regression replay of normalized snapshot' : 'Frozen baseline',
  matcherSha256: createHash('sha256').update(source).digest('hex'), snapshotSha256: hash,
  scope: frozen.scope, labeler: frozen.labeler,
  location: { correct: locationCorrect, total: results.length },
  selectedSkillCues: { correct: skillCorrect, total: skillTotal, confusion }, results
};
let adjustedLocation = locationCorrect;
for (const correction of errata.locationCorrections) {
  const result = results[correction.caseIndex];
  if (!result || result.expectedLocation !== correction.original) throw new Error('Invalid location erratum');
  adjustedLocation += Number(result.actualLocation === correction.corrected) -
    Number(result.actualLocation === correction.original);
}
report.adjudicatedLocation = { correct: adjustedLocation, total: results.length, errata: 'external-errata.json' };
await writeFile(arg('--output') || (current ? 'evidence/benchmarks/external-regression.json' :
  'evidence/benchmarks/external-results.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ location: report.location, adjudicatedLocation: report.adjudicatedLocation,
  selectedSkillCues: report.selectedSkillCues }, null, 2));
