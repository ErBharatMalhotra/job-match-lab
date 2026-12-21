import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { reviewOpportunity } from '../src/lib/opportunity-review.js';

const bytes = await readFile('src/data/jobs.json', 'utf8');
const snapshot = JSON.parse(bytes);
const asOf = process.argv.includes('--as-of') ? process.argv[process.argv.indexOf('--as-of') + 1] : null;
const now = asOf ? Date.parse(asOf) : Date.parse(snapshot.generatedAt) + 60000;
if (!Number.isFinite(now)) throw new Error('Invalid snapshot date');
const profiles = [
  { country: 'India', skills: ['Python', 'SQL', 'Git'] },
  { country: 'United States', skills: ['Excel', 'Accounting', 'Financial reporting'] },
  { country: 'United Kingdom', skills: ['Customer support', 'Zendesk', 'Salesforce'] },
  { country: 'Canada', skills: ['Figma', 'UX research', 'Graphic design'] },
  { country: 'India', skills: ['React'], isSample: true }
];
const results = profiles.map(profile => {
  const counts = {};
  for (const job of snapshot.jobs) {
    const review = reviewOpportunity(job, profile, now);
    counts[review.status] = (counts[review.status] || 0) + 1;
    const known = new Set(profile.skills);
    const required = (job.skills || []).filter(skill => job.skillEvidence?.[skill] === 'required');
    const valid = (review.status !== 'review_to_apply' ||
      (!profile.isSample && review.freshness === 'recent' && review.location === 'supported' &&
       required.length > 0 && required.every(skill => known.has(skill)))) &&
      (review.status !== 'verify_or_learn' || required.some(skill => !known.has(skill))) &&
      (!profile.isSample || (!review.matched.length && !review.missing.length));
    if (!valid) throw new Error(`Review invariant failed for ${job.id}`);
  }
  return { profile, counts };
});
const report = { schemaVersion: 1, snapshotGeneratedAt: snapshot.generatedAt,
  snapshotSha256: createHash('sha256').update(bytes.replace(/\r\n/g, '\n')).digest('hex'),
  evaluatedAsOf: new Date(now).toISOString(), postings: snapshot.jobs.length, results,
  scope: 'Synthetic profiles over stored posting metadata. Checks decision invariants, not hiring outcomes or label accuracy.' };
if (process.argv.includes('--write')) await writeFile('evidence/benchmarks/opportunity-review.json', JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
