import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import * as currentMatcher from '../src/lib/matching.js';

const arg = name => {
  const index = process.argv.indexOf(name);
  return index < 0 ? undefined : process.argv[index + 1];
};
const snapshotBytes = await readFile(arg('--snapshot') || '.evidence-private/heldout-snapshot.json');
const snapshot = JSON.parse(snapshotBytes.toString('utf8'));
const frozen = JSON.parse(await readFile('evidence/benchmarks/heldout-cases.json', 'utf8'));
const errata = JSON.parse(await readFile('evidence/benchmarks/heldout-errata.json', 'utf8'));
const baseline = process.argv.includes('--baseline');
const matcherSource = baseline
  ? execFileSync('git', ['show', frozen.baselineCommit + ':src/lib/matching.js'])
  : await readFile('src/lib/matching.js');
const matcher = baseline
  ? await import('data:text/javascript;base64,' + matcherSource.toString('base64'))
  : currentMatcher;
const hash = createHash('sha256').update(snapshotBytes).digest('hex');
if (hash !== frozen.snapshotSha256) throw new Error('Snapshot does not match the frozen sample.');
const jobs = new Map(snapshot.jobs.map(job => [job.id, job]));
const confusion = {};
let skillTotal = 0, skillCorrect = 0, locationCorrect = 0;
const results = frozen.cases.map(item => {
  const job = jobs.get(item.id);
  if (!job) throw new Error('Missing frozen posting: ' + item.id);
  const locationActual = matcher.locationStatus(job.location, item.country);
  if (locationActual === item.expectedLocation) locationCorrect++;
  const evidence = item.duplicateOf === undefined ? matcher.classifySkillEvidence(job.description, job.title) : {};
  const skills = item.skills.map(({ skill, expected }) => {
    const actual = evidence[skill] || 'missing';
    if (item.duplicateOf === undefined) {
      skillTotal++;
      if (actual === expected) skillCorrect++;
      confusion[expected] ||= {};
      confusion[expected][actual] = (confusion[expected][actual] || 0) + 1;
    }
    return { skill, expected, actual };
  });
  return { id: item.id, country: item.country, expectedLocation: item.expectedLocation,
    locationActual, ...(item.duplicateOf === undefined ? {} : { duplicateOf: item.duplicateOf }), skills };
});
const report = {
  schemaVersion: 1, evaluatedAt: new Date().toISOString(),
  codeCommit: baseline ? frozen.baselineCommit : execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  matcherSha256: createHash('sha256').update(matcherSource).digest('hex'),
  baselineCommit: frozen.baselineCommit, snapshotSha256: hash,
  scope: frozen.scope, labeler: frozen.labeler,
  location: { correct: locationCorrect, total: results.length },
  selectedSkillCues: { correct: skillCorrect, total: skillTotal, confusion },
  results
};
let adjustedCorrect = skillCorrect;
for (const correction of errata.corrections) {
  const cue = results[correction.caseIndex]?.skills.find(item => item.skill === correction.skill);
  if (!cue || cue.expected !== correction.original) throw new Error('Invalid erratum');
  adjustedCorrect += Number(cue.actual === correction.corrected) - Number(cue.actual === correction.original);
}
report.adjudicatedSkillCues = { correct: adjustedCorrect, total: skillTotal, errata: 'heldout-errata.json' };
await writeFile(arg('--output') || 'evidence/benchmarks/heldout-results.json', JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ location: report.location, selectedSkillCues: report.selectedSkillCues,
  adjudicatedSkillCues: report.adjudicatedSkillCues }, null, 2));
