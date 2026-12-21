import { readFile, writeFile } from 'node:fs/promises';
import { classifySkillEvidence } from '../src/lib/matching.js';
const labels = JSON.parse(await readFile('evidence/benchmarks/decision-cue-labels.json', 'utf8'));
const path = process.argv[2] || '.evidence-private/decision-review-20261221.json';
const snapshot = JSON.parse(await readFile(path, 'utf8'));
const rows = labels.labels.map(label => {
  const job = snapshot.jobs.find(job => job.id === label.id);
  if (!job) throw new Error('Missing labeled posting ' + label.id);
  const cues = classifySkillEvidence(job.description, job.title);
  return { id: label.id, expectedRequired: label.required || [], expectedNotRequired: label.notRequired || [],
    detected: Object.fromEntries([...(label.required || []), ...(label.notRequired || [])].map(skill => [skill, cues[skill] || null])),
    missedRequired: (label.required || []).filter(skill => cues[skill] !== 'required'),
    falseRequired: (label.notRequired || []).filter(skill => cues[skill] === 'required') };
});
const report = { scope: labels.scope, collectedAt: snapshot.collectedAt, postings: rows.length,
  checkedRequired: rows.reduce((n,r) => n+r.expectedRequired.length,0),
  missedRequired: rows.reduce((n,r) => n+r.missedRequired.length,0),
  checkedNotRequired: rows.reduce((n,r) => n+r.expectedNotRequired.length,0),
  falseRequired: rows.reduce((n,r) => n+r.falseRequired.length,0), rows };
if (process.argv.includes('--write')) throw new Error('Pass a private snapshot path before --write.');
if (process.env.WRITE_CUE_REPORT === '1') await writeFile('evidence/benchmarks/decision-cue-review.json', JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
